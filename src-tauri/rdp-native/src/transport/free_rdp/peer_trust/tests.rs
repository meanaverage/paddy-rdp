use std::collections::VecDeque;
use std::future::{poll_fn, ready, Future};
use std::pin::Pin;
use std::sync::mpsc;
use std::thread;

use rustls::client::WebPkiServerVerifier;
use rustls::pki_types::PrivateKeyDer;
use rustls::sign::{CertifiedKey, SingleCertAndKey};
use rustls::{RootCertStore, ServerConfig, SupportedProtocolVersion};
use tokio::io::{duplex, AsyncReadExt, DuplexStream};
use tokio::sync::oneshot::{self, error::TryRecvError};
use tokio::task::JoinHandle;
use tokio::time::{timeout, Instant, Sleep};
use tokio_rustls::TlsAcceptor;

use super::*;
use crate::transport::free_rdp::{AuthorizedRoute, Revocation};
use crate::transport::{Proxies, SshFuture, SshHost, SshPage, SshRequest};
use uuid::Uuid;

const PANE: Uuid = Uuid::from_u128(71);
const NAME: &str = "rdp-cert.test";
const ORIGIN: &str = "https://engine.test";
const HYBRID: [u8; 19] = [3, 0, 0, 19, 14, 0xd0, 0, 0, 0, 0, 0, 2, 0, 8, 0, 2, 0, 0, 0];
const HYBRID_EX: [u8; 19] = [3, 0, 0, 19, 14, 0xd0, 0, 0, 0, 0, 0, 2, 0, 8, 0, 8, 0, 0, 0];
const AUTH: &[u8] = b"fixture CredSSP bytes";
const STAPLE: &[u8] = b"synthetic OCSP bytes";
static FIXTURE_VERIFICATION_SLOTS: Semaphore = Semaphore::const_new(32);

struct Ssh(Arc<FixturePage>);

impl SshHost for Ssh {
    fn capture(&self, owner: &str) -> Arc<dyn SshPage> {
        assert_eq!(owner, "workspace");
        self.0.clone()
    }
}

struct FixturePage(Mutex<VecDeque<DuplexStream>>);

impl SshPage for FixturePage {
    fn connect(&self, client: u32, request: SshRequest) -> SshFuture {
        assert_eq!(client, 17);
        let SshRequest::Tcp { host, port } = request else {
            panic!("expected the captured SSH TCP route");
        };
        assert_eq!((host.as_str(), port), ("inside.test", 3391));
        let stream = self
            .0
            .lock()
            .unwrap()
            .pop_front()
            .expect("fixture route exhausted");
        Box::pin(ready(Ok(Box::new(stream) as Box<dyn Duplex>)))
    }
}

struct NoGateway;

impl gateway::Hooks for NoGateway {
    fn log(&self, _: String) {
        panic!("fixture route has no gateway");
    }

    fn check_certificate(
        &self,
        _: String,
        _: bool,
    ) -> std::pin::Pin<Box<dyn Future<Output = Result<(), String>> + Send + '_>> {
        panic!("fixture route has no gateway consent");
    }
}

struct GatewayConsent {
    seen: Mutex<Option<oneshot::Sender<(String, bool)>>>,
    approve: bool,
}

impl gateway::Hooks for GatewayConsent {
    fn log(&self, _: String) {}

    fn check_certificate(
        &self,
        fingerprint: String,
        valid: bool,
    ) -> std::pin::Pin<Box<dyn Future<Output = Result<(), String>> + Send + '_>> {
        self.seen
            .lock()
            .unwrap()
            .take()
            .unwrap()
            .send((fingerprint, valid))
            .unwrap();
        Box::pin(ready(if self.approve {
            Ok(())
        } else {
            Err("gateway certificate refused".into())
        }))
    }
}

struct Fixture {
    remote: DuplexStream,
    acceptor: TlsAcceptor,
    client: DesktopTls,
    expected_key: Vec<u8>,
    expected_fingerprint: String,
}

#[derive(Debug)]
struct FixtureCa {
    verifier: Arc<WebPkiServerVerifier>,
    expected_staple: Vec<u8>,
}

impl ServerCertVerifier for FixtureCa {
    fn verify_server_cert(
        &self,
        leaf: &CertificateDer<'_>,
        intermediates: &[CertificateDer<'_>],
        name: &ServerName<'_>,
        staple: &[u8],
        now: UnixTime,
    ) -> Result<ServerCertVerified, rustls::Error> {
        assert_eq!(
            staple, self.expected_staple,
            "desktop verifier must receive the TLS staple"
        );
        self.verifier
            .verify_server_cert(leaf, intermediates, name, staple, now)
    }

    fn verify_tls12_signature(
        &self,
        _: &[u8],
        _: &CertificateDer<'_>,
        _: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        panic!("fixture CA must run after TLS signature verification");
    }

    fn verify_tls13_signature(
        &self,
        _: &[u8],
        _: &CertificateDer<'_>,
        _: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        panic!("fixture CA must run after TLS signature verification");
    }

    fn supported_verify_schemes(&self) -> Vec<SignatureScheme> {
        panic!("TLS schemes belong to the real handshake");
    }
}

fn fixture() -> (DuplexStream, Fixture) {
    fixture_peer(&fixture_issuer())
}

fn fixture_issuer() -> rcgen::CertifiedIssuer<'static, rcgen::KeyPair> {
    let mut ca = rcgen::CertificateParams::new(Vec::<String>::new()).unwrap();
    ca.is_ca = rcgen::IsCa::Ca(rcgen::BasicConstraints::Unconstrained);
    ca.distinguished_name
        .push(rcgen::DnType::CommonName, "Fixture root");
    let ca_key = rcgen::KeyPair::generate().unwrap();
    rcgen::CertifiedIssuer::self_signed(ca, ca_key).unwrap()
}

fn fixture_peer(issuer: &rcgen::CertifiedIssuer<'_, rcgen::KeyPair>) -> (DuplexStream, Fixture) {
    fixture_peer_with(issuer, &[&rustls::version::TLS13], &[], false)
}

fn fixture_peer_with(
    issuer: &rcgen::CertifiedIssuer<'_, rcgen::KeyPair>,
    versions: &[&'static SupportedProtocolVersion],
    staple: &[u8],
    wrong_signing_key: bool,
) -> (DuplexStream, Fixture) {
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let key = rcgen::KeyPair::generate().unwrap();
    let expected_key = key.public_key_raw().to_vec();
    let mut ca = rcgen::CertificateParams::new(Vec::<String>::new()).unwrap();
    ca.is_ca = rcgen::IsCa::Ca(rcgen::BasicConstraints::Unconstrained);
    ca.distinguished_name
        .push(rcgen::DnType::CommonName, "Fixture intermediate");
    let intermediate =
        rcgen::CertifiedIssuer::signed_by(ca, rcgen::KeyPair::generate().unwrap(), issuer).unwrap();
    let mut leaf = rcgen::CertificateParams::new(vec![NAME.into()]).unwrap();
    let now = rcgen::date_time_ymd(1970, 1, 1) + std::time::UNIX_EPOCH.elapsed().unwrap();
    leaf.not_before = now - Duration::from_secs(3600);
    leaf.not_after = now + Duration::from_secs(86400);
    leaf.extended_key_usages = vec![rcgen::ExtendedKeyUsagePurpose::ServerAuth];
    let leaf = leaf.signed_by(&key, &intermediate).unwrap();
    // Derive the expected fingerprint from the server's generated DER, independently of the request.
    let hash = ring::digest::digest(&ring::digest::SHA256, leaf.der().as_ref());
    let expected_fingerprint = format!("{:02X?}", hash.as_ref())
        .trim_matches(['[', ']'])
        .replace(", ", ":");
    let signing_key = if wrong_signing_key {
        rcgen::KeyPair::generate().unwrap()
    } else {
        key
    };
    let signing_key = provider
        .key_provider
        .load_private_key(PrivateKeyDer::Pkcs8(signing_key.serialize_der().into()))
        .unwrap();
    let mut cert = CertifiedKey::new(
        vec![leaf.der().clone(), intermediate.der().clone()],
        signing_key,
    );
    cert.ocsp = (!staple.is_empty()).then(|| staple.to_vec());
    let server = ServerConfig::builder_with_provider(provider.clone())
        .with_protocol_versions(versions)
        .unwrap()
        .with_no_client_auth()
        .with_cert_resolver(Arc::new(SingleCertAndKey::from(cert)));
    let mut roots = RootCertStore::empty();
    roots.add(issuer.der().clone()).unwrap();
    let verifier = WebPkiServerVerifier::builder_with_provider(Arc::new(roots), provider)
        .build()
        .unwrap();
    let ca = FixtureCa {
        verifier,
        expected_staple: staple.to_vec(),
    };
    let (raw, remote) = duplex(8192);
    (
        raw,
        Fixture {
            remote,
            acceptor: TlsAcceptor::from(Arc::new(server)),
            client: DesktopTls {
                verify: Box::new(move |evidence| evidence.verify_with(&ca)),
                verification_slots: &FIXTURE_VERIFICATION_SLOTS,
                handshake_timeout: HANDSHAKE_TIMEOUT,
                handshake_race: None,
            },
            expected_key,
            expected_fingerprint,
        },
    )
}

fn admit(proxies: &Proxies, raw: DuplexStream, name: &'static str) -> (Attempt, VerifiedPeer) {
    admit_route(proxies, [raw].into(), direct_route(name))
}

fn direct_route(name: &'static str) -> AuthorizedRoute {
    AuthorizedRoute {
        upstream: Upstream::SshTcp {
            client: 17,
            host: "inside.test".into(),
            port: 3391,
        },
        server_name: ServerName::try_from(name).unwrap(),
        gateway_owner: Arc::new(NoGateway),
    }
}

fn gateway_route(
    name: &'static str,
    account: gateway::Account,
    approve: bool,
    seen: oneshot::Sender<(String, bool)>,
) -> AuthorizedRoute {
    let mut route = direct_route(NAME);
    route.upstream = Upstream::Gateway {
        via: Box::new(route.upstream),
        gateway: gateway::Address {
            host: name.into(),
            port: 443,
        },
        account,
        target: gateway::Address {
            host: "desktop.test".into(),
            port: 3389,
        },
        client_name: "fixture".into(),
    };
    route.gateway_owner = Arc::new(GatewayConsent {
        seen: Mutex::new(Some(seen)),
        approve,
    });
    route
}

fn admit_route(
    proxies: &Proxies,
    raw: VecDeque<DuplexStream>,
    route: AuthorizedRoute,
) -> (Attempt, VerifiedPeer) {
    let host = Ssh(Arc::new(FixturePage(Mutex::new(raw))));
    let attempt = Attempt::begin(
        proxies,
        proxies.capture_page("workspace".into(), &host),
        PANE,
        route,
        &ORIGIN.parse().unwrap(),
    )
    .unwrap();
    let peer = VerifiedPeer {
        origin: ORIGIN.into(),
        generation: attempt.registration.0.generation.clone(),
    };
    (attempt, peer)
}

async fn negotiate(raw: &mut impl Duplex, confirm: &[u8]) -> bool {
    let mut request = [0; 19];
    if raw.read(&mut request[..1]).await.unwrap() == 0 {
        return false;
    }
    raw.read_exact(&mut request[1..]).await.unwrap();
    assert_eq!(
        request,
        [3, 0, 0, 19, 14, 0xe0, 0, 0, 0, 0, 0, 1, 0, 8, 0, 10, 0, 0, 0],
        "native request must offer only HYBRID and HYBRID_EX"
    );
    raw.write_all(confirm).await.unwrap();
    true
}

async fn soon<T>(future: impl Future<Output = T>) -> T {
    timeout(Duration::from_secs(3), future)
        .await
        .expect("fixture did not settle")
}

async fn serve(
    mut remote: DuplexStream,
    acceptor: TlsAcceptor,
    confirm: [u8; 19],
    marker: u8,
) -> Vec<u8> {
    if !negotiate(&mut remote, &confirm).await {
        return Vec::new();
    }
    let mut stream = acceptor.accept(remote).await.unwrap();
    assert_eq!(
        stream.get_ref().1.server_name(),
        None,
        "desktop TLS omits SNI"
    );
    let _ = stream.write_all(&[marker]).await;
    let mut received = Vec::new();
    match stream.read_to_end(&mut received).await {
        Ok(_) => {}
        Err(error) => assert_eq!(error.kind(), std::io::ErrorKind::UnexpectedEof),
    }
    received
}

struct Running {
    decision: oneshot::Receiver<CertificateDecision>,
    handoff: oneshot::Receiver<()>,
    driver: JoinHandle<Result<(), Error>>,
    server: JoinHandle<Vec<u8>>,
    expected_fingerprint: String,
}

impl Running {
    async fn decision(&mut self) -> CertificateDecision {
        let Ok(request) = soon(&mut self.decision).await else {
            panic!(
                "desktop policy must be requested, driver returned {:?}",
                soon(&mut self.driver).await.unwrap(),
            );
        };
        assert_eq!(
            request.certificate,
            DesktopCertificate {
                fingerprint: self.expected_fingerprint.clone(),
                valid: true,
                reason: String::new(),
                without_nla: false,
            },
            "the policy question must describe the authenticated leaf"
        );
        assert!(
            matches!(self.handoff.try_recv(), Err(TryRecvError::Empty)),
            "CredSSP continuation must wait for desktop policy"
        );
        assert!(
            !self.driver.is_finished(),
            "driver must wait for desktop policy"
        );
        assert!(
            !self.server.is_finished(),
            "native TLS stream must stay open for policy"
        );
        request
    }

    fn assert_no_policy_or_handoff(&mut self) {
        assert_eq!(
            self.decision.try_recv().map(|_| ()),
            Err(TryRecvError::Closed)
        );
        assert_eq!(self.handoff.try_recv(), Err(TryRecvError::Closed));
    }

    async fn finish(&mut self, result: Result<(), Error>, evidence: &[u8]) {
        let delivered = if evidence == AUTH {
            Ok(())
        } else {
            Err(TryRecvError::Closed)
        };
        assert_eq!(
            soon(&mut self.driver).await.unwrap(),
            result,
            "driver outcome"
        );
        assert_eq!(
            self.decision.try_recv().map(|_| ()),
            Err(TryRecvError::Closed),
            "no outstanding desktop policy"
        );
        assert_eq!(
            self.handoff.try_recv(),
            delivered,
            "one native CredSSP handoff"
        );
        assert_eq!(
            soon(&mut self.server).await.unwrap(),
            evidence,
            "peer authentication bytes"
        );
    }
}

fn start(
    fixture: Fixture,
    attempt: Attempt,
    peer: VerifiedPeer,
    confirm: [u8; 19],
    marker: u8,
) -> Running {
    start_with_result(fixture, attempt, peer, confirm, marker, Ok(()))
}

fn start_with_result(
    fixture: Fixture,
    attempt: Attempt,
    peer: VerifiedPeer,
    confirm: [u8; 19],
    marker: u8,
    drive_result: Result<(), Error>,
) -> Running {
    let Fixture {
        remote,
        acceptor,
        client,
        expected_key,
        expected_fingerprint,
        ..
    } = fixture;
    let server = tokio::spawn(serve(remote, acceptor, confirm, marker));
    let (policy, decision) = oneshot::channel();
    let (deliver, handoff) = oneshot::channel();
    let driver = tokio::spawn(attempt.run_tls(
        peer,
        client,
        move |request| assert!(policy.send(request).is_ok()),
        async move |accepted| {
            deliver.send(()).unwrap();
            assert_eq!(
                accepted.public_key, expected_key,
                "CredSSP key must match the peer"
            );
            assert_eq!(
                accepted.x224_confirm, confirm,
                "preserve the negotiated X.224 confirm"
            );
            let mut connection_marker = [0; 1];
            accepted
                .stream
                .read_exact(&mut connection_marker)
                .await
                .unwrap();
            assert_eq!(
                connection_marker,
                [marker],
                "continuation must use the approved TLS stream"
            );
            accepted.stream.write_all(AUTH).await.unwrap();
            drive_result
        },
    ));
    Running {
        decision,
        handoff,
        driver,
        server,
        expected_fingerprint,
    }
}

#[tokio::test]
async fn accepted_peer_keeps_its_stream_key_and_negotiation() {
    let (raw_a, first) = fixture();
    let (raw_b, second) = fixture();
    assert_ne!(first.expected_key, second.expected_key);
    let owner_a = Proxies::default();
    let owner_b = Proxies::default();
    let (attempt_a, proof_a) = admit(&owner_a, raw_a, NAME);
    let (attempt_b, proof_b) = admit(&owner_b, raw_b, NAME);
    let mut first = start(first, attempt_a, proof_a, HYBRID, 0x31);
    let mut second = start(second, attempt_b, proof_b, HYBRID_EX, 0x72);
    let first_request = first.decision().await;
    let second_request = second.decision().await;
    second_request.reply.send(Ok(())).unwrap();
    second.finish(Ok(()), AUTH).await;
    assert!(
        !first.driver.is_finished(),
        "the other policy must still be pending"
    );
    first_request.reply.send(Ok(())).unwrap();
    first.finish(Ok(()), AUTH).await;
}

#[tokio::test]
async fn approved_continuation_returns_its_error_and_closes_the_stream() {
    let proxies = Proxies::default();
    let (raw, fixture) = fixture();
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let mut running =
        start_with_result(fixture, attempt, peer, HYBRID, 0x31, Err(Error::Transport));
    running.decision().await.reply.send(Ok(())).unwrap();
    running.finish(Err(Error::Transport), AUTH).await;
}

#[tokio::test]
async fn approval_cannot_reopen_the_route_to_another_valid_tls_peer() {
    let issuer = fixture_issuer();
    let (first_raw, first) = fixture_peer(&issuer);
    let (second_raw, second) = fixture_peer(&issuer);
    assert_ne!(first.expected_key, second.expected_key);
    let proxies = Proxies::default();
    // A second dial could establish an ordinary verified TLS connection to a different peer.
    let (attempt, proof) =
        admit_route(&proxies, [first_raw, second_raw].into(), direct_route(NAME));
    let other = tokio::spawn(serve(second.remote, second.acceptor, HYBRID, 0x72));
    let mut running = start(first, attempt, proof, HYBRID, 0x31);
    running.decision().await.reply.send(Ok(())).unwrap();
    running.finish(Ok(()), AUTH).await;
    assert_eq!(
        soon(other).await.unwrap(),
        b"",
        "alternate peer authentication bytes"
    );
}

#[tokio::test]
async fn replacement_rejects_old_reply_and_keeps_its_own_policy_pending() {
    let proxies = Proxies::default();
    let (old_raw, old) = fixture();
    let (next_raw, next) = fixture();
    let (attempt, proof) = admit(&proxies, old_raw, NAME);
    let mut old = start(old, attempt, proof, HYBRID, 0x31);
    let old_request = old.decision().await;

    let (attempt, proof) = admit(&proxies, next_raw, NAME);
    let mut next = start(next, attempt, proof, HYBRID, 0x72);
    let next_request = next.decision().await;
    old.finish(Err(Error::Revoked(Revocation::Replaced)), b"")
        .await;
    assert_eq!(
        old_request.reply.send(Ok(())),
        Err(Ok(())),
        "late acceptance must be rejected"
    );
    assert!(
        !next.driver.is_finished(),
        "old acceptance must leave successor pending"
    );
    next_request.reply.send(Ok(())).unwrap();
    next.finish(Ok(()), AUTH).await;
}

#[tokio::test]
async fn refusal_and_closed_policy_never_release_transport() {
    for refusal in [Some("desktop pin changed"), None] {
        let proxies = Proxies::default();
        let (raw, remote) = fixture();
        let (attempt, proof) = admit(&proxies, raw, NAME);
        let mut running = start(remote, attempt, proof, HYBRID, 0x31);
        let decision = running.decision().await;
        let expected = match refusal {
            Some(reason) => {
                decision.reply.send(Err(reason.into())).unwrap();
                Error::CertificateRefused(reason.into())
            }
            None => {
                drop(decision);
                Error::PolicyClosed
            }
        };
        running.finish(Err(expected), b"").await;
    }
}

#[tokio::test]
async fn stopped_attempt_rejects_late_acceptance() {
    let proxies = Proxies::default();
    let (raw, remote) = fixture();
    let (attempt, proof) = admit(&proxies, raw, NAME);
    let stop = attempt.stop_handle();
    let mut running = start(remote, attempt, proof, HYBRID, 0x31);
    let request = running.decision().await;
    stop.stop();
    running
        .finish(Err(Error::Revoked(Revocation::Stopped)), b"")
        .await;
    assert_eq!(
        request.reply.send(Ok(())),
        Err(Ok(())),
        "stopped attempt's receipt is closed"
    );
}

#[tokio::test]
async fn retirement_during_policy_callback_prevents_same_poll_handoff() {
    let proxies = Proxies::default();
    let (
        raw,
        Fixture {
            remote,
            acceptor,
            client,
            ..
        },
    ) = fixture();
    let (attempt, proof) = admit(&proxies, raw, NAME);
    let server = tokio::spawn(serve(remote, acceptor, HYBRID, 0x31));
    let result = soon(attempt.run_tls(
        proof,
        client,
        |request| {
            proxies.reset("workspace");
            request.reply.send(Ok(())).unwrap();
        },
        async |accepted| {
            accepted.stream.write_all(AUTH).await.unwrap();
            panic!("retired attempt handed off its TLS stream");
        },
    ))
    .await;
    assert_eq!(result, Err(Error::Revoked(Revocation::PageRetired)));
    assert_eq!(
        soon(server).await.unwrap(),
        b"",
        "retired peer authentication bytes"
    );
}

#[tokio::test]
async fn channel_closure_during_policy_callback_prevents_handoff() {
    let proxies = Proxies::default();
    let (
        raw,
        Fixture {
            remote,
            acceptor,
            client,
            ..
        },
    ) = fixture();
    let (attempt, proof) = admit(&proxies, raw, NAME);
    let pane = attempt.registration.0.pane.clone();
    let server = tokio::spawn(serve(remote, acceptor, HYBRID, 0x31));
    let result = soon(attempt.run_tls(
        proof,
        client,
        |request| {
            let sender = proxies
                .table
                .lock()
                .unwrap()
                .free_rdp
                .0
                .remove(&pane)
                .unwrap();
            drop(sender);
            request.reply.send(Ok(())).unwrap();
        },
        async |accepted| {
            accepted.stream.write_all(AUTH).await.unwrap();
            panic!("closed attempt handed off its TLS stream");
        },
    ))
    .await;
    assert_eq!(result, Err(Error::Revoked(Revocation::PageRetired)));
    assert_eq!(
        soon(server).await.unwrap(),
        b"",
        "closed peer authentication bytes"
    );
}

#[tokio::test]
async fn tls_requires_captured_name_and_a_trusted_issuer() {
    for (name, use_fixture_roots, diagnostic) in [
        ("inside.test", true, "not valid for name"),
        (NAME, false, "certificate"),
    ] {
        let proxies = Proxies::default();
        let (
            raw,
            Fixture {
                remote,
                acceptor,
                client,
                ..
            },
        ) = fixture();
        let (attempt, proof) = admit(&proxies, raw, name);
        let server = tokio::spawn(serve(remote, acceptor, HYBRID, 0x31));
        let client = if use_fixture_roots {
            client
        } else {
            DesktopTls::platform()
        };
        let result = soon(attempt.run_tls(
            proof,
            client,
            |_| panic!("unverified TLS reached desktop policy"),
            async |_| panic!("unverified TLS entered CredSSP"),
        ))
        .await;
        assert!(
            matches!(result, Err(Error::Tls(ref message)) if message.contains(diagnostic)),
            "TLS should reject {diagnostic}: {result:?}"
        );
        assert_eq!(soon(server).await.unwrap(), b"", "untrusted peer bytes");
    }
}

#[cfg(not(target_os = "android"))]
#[tokio::test]
async fn platform_checks_fixture_chain_for_the_captured_name() {
    let issuer = fixture_issuer();
    for name in [NAME, "inside.test"] {
        let proxies = Proxies::default();
        let (raw, mut fixture) = fixture_peer(&issuer);
        let root = issuer.der().clone();
        fixture.client = DesktopTls::with_platform_verifier(move || {
            rustls_platform_verifier::Verifier::new_with_extra_roots(
                [root],
                rustls::crypto::ring::default_provider().into(),
            )
        });
        let (attempt, peer) = admit(&proxies, raw, name);
        let mut running = start(fixture, attempt, peer, HYBRID, 0x31);
        if name == NAME {
            running.decision().await.reply.send(Ok(())).unwrap();
            running.finish(Ok(()), AUTH).await;
        } else {
            let result = soon(running.driver).await.unwrap();
            assert!(
                matches!(result, Err(Error::Tls(ref message)) if message.contains("certificate")),
                "platform name mismatch must refuse: {result:?}"
            );
            assert_eq!(
                running.decision.try_recv().map(|_| ()),
                Err(TryRecvError::Closed)
            );
            assert_eq!(running.handoff.try_recv(), Err(TryRecvError::Closed));
            assert_eq!(soon(running.server).await.unwrap(), b"");
        }
    }
}

#[tokio::test]
async fn tls12_and_tls13_keep_the_staple_and_verify_peer_signatures() {
    let issuer = fixture_issuer();
    for version in [&rustls::version::TLS12, &rustls::version::TLS13] {
        let proxies = Proxies::default();
        let (raw, fixture) = fixture_peer_with(&issuer, &[version], STAPLE, false);
        let (attempt, peer) = admit(&proxies, raw, NAME);
        let mut running = start(fixture, attempt, peer, HYBRID, 0x31);
        running.decision().await.reply.send(Ok(())).unwrap();
        running.finish(Ok(()), AUTH).await;

        let (
            raw,
            Fixture {
                mut remote,
                acceptor,
                mut client,
                ..
            },
        ) = fixture_peer_with(&issuer, &[version], STAPLE, true);
        client.verify = Box::new(|_| panic!("invalid handshake reached the CA verifier"));
        let (attempt, peer) = admit(&proxies, raw, NAME);
        let server = tokio::spawn(async move {
            assert!(negotiate(&mut remote, &HYBRID).await);
            let _ = acceptor.accept(remote).await;
        });
        let result = soon(attempt.run_tls(
            peer,
            client,
            |_| panic!("invalid handshake reached desktop policy"),
            async |_| panic!("invalid handshake entered CredSSP"),
        ))
        .await;
        assert!(
            matches!(result, Err(Error::Tls(ref message)) if message.contains("BadSignature")),
            "invalid handshake signature in {version:?}: {result:?}"
        );
        soon(server).await.unwrap();
    }
}

struct HeldVerification {
    entered: oneshot::Receiver<thread::ThreadId>,
    release: mpsc::Sender<()>,
    finished: oneshot::Receiver<()>,
}

impl HeldVerification {
    fn install(client: &mut DesktopTls) -> Self {
        let (entered, started) = oneshot::channel();
        let (release, wait) = mpsc::channel();
        let (finished, returned) = oneshot::channel();
        let verify = std::mem::replace(&mut client.verify, Box::new(|_| unreachable!()));
        client.verify = Box::new(move |evidence| {
            entered.send(thread::current().id()).unwrap();
            let result = wait
                .recv_timeout(Duration::from_secs(6))
                .map_err(|error| rustls::Error::General(error.to_string()))
                .and_then(|()| verify(evidence));
            assert!(
                result.is_ok(),
                "held verifier should return a late CA success: {result:?}"
            );
            finished.send(()).unwrap();
            result
        });
        Self {
            entered: started,
            release,
            finished: returned,
        }
    }

    async fn assert_blocked(&mut self, running: &mut Running) {
        let verifier_thread = soon(&mut self.entered).await.unwrap();
        assert_ne!(
            verifier_thread,
            thread::current().id(),
            "CA work ran on the async executor"
        );
        assert_eq!(
            running.decision.try_recv().map(|_| ()),
            Err(TryRecvError::Empty),
            "desktop policy must wait for strict CA verification"
        );
        assert_eq!(running.handoff.try_recv(), Err(TryRecvError::Empty));
        assert!(
            !running.server.is_finished(),
            "TLS stream must wait for CA verification"
        );
    }

    async fn release(self) {
        self.release.send(()).unwrap();
        soon(self.finished).await.unwrap();
    }
}

#[tokio::test]
async fn strict_ca_finishes_before_desktop_policy() {
    let proxies = Proxies::default();
    let (raw, mut fixture) = fixture();
    let mut held = HeldVerification::install(&mut fixture.client);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let mut running = start(fixture, attempt, peer, HYBRID, 0x31);
    held.assert_blocked(&mut running).await;
    held.release().await;
    running.decision().await.reply.send(Ok(())).unwrap();
    running.finish(Ok(()), AUTH).await;
}

#[test]
fn policy_request_rechecks_liveness_at_the_handoff() {
    let proxies = Proxies::default();
    let (raw, _) = duplex(8192);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    attempt.stop_handle().stop();
    let result = CertificateDecision::request(
        &peer.generation,
        DesktopCertificate {
            fingerprint: "fixture fingerprint".into(),
            valid: true,
            reason: String::new(),
            without_nla: false,
        },
        |_| panic!("retired CA result reached desktop policy"),
    );
    assert_eq!(result.err(), Some(Error::Revoked(Revocation::Stopped)));
}

#[tokio::test]
async fn verifier_task_failure_closes_the_stream_before_policy() {
    let proxies = Proxies::default();
    let (raw, mut fixture) = fixture();
    fixture.client.verify = Box::new(|_| panic!("fixture verifier failure"));
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let server = tokio::spawn(serve(fixture.remote, fixture.acceptor, HYBRID, 0x31));
    let result = soon(attempt.run_tls(
        peer,
        fixture.client,
        |_| panic!("worker failure reached desktop policy"),
        async |_| panic!("worker failure entered CredSSP"),
    ))
    .await;
    assert!(
        matches!(result, Err(Error::Tls(ref message)) if message.contains("fixture verifier failure")),
        "worker failure must refuse before policy: {result:?}"
    );
    assert_eq!(soon(server).await.unwrap(), b"");
}

#[tokio::test]
async fn page_retirement_drops_the_tls_stream_while_ca_work_is_held() {
    let proxies = Proxies::default();
    let (raw, mut fixture) = fixture();
    let mut held = HeldVerification::install(&mut fixture.client);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let mut running = start(fixture, attempt, peer, HYBRID, 0x31);
    held.assert_blocked(&mut running).await;
    proxies.reset("workspace");
    running
        .finish(Err(Error::Revoked(Revocation::PageRetired)), b"")
        .await;
    held.release().await;
    running.assert_no_policy_or_handoff();
}

#[tokio::test]
async fn replacement_closes_the_old_stream_and_late_ca_cannot_accept_the_successor() {
    let proxies = Proxies::default();
    let (raw, mut old) = fixture();
    let mut held = HeldVerification::install(&mut old.client);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let mut old = start(old, attempt, peer, HYBRID, 0x31);
    held.assert_blocked(&mut old).await;

    let (raw, next) = fixture();
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let mut next = start(next, attempt, peer, HYBRID, 0x72);
    let decision = next.decision().await;
    old.finish(Err(Error::Revoked(Revocation::Replaced)), b"")
        .await;
    held.release().await;
    old.assert_no_policy_or_handoff();
    assert_eq!(next.handoff.try_recv(), Err(TryRecvError::Empty));
    assert!(
        !next.driver.is_finished(),
        "late CA completion changed the successor's policy"
    );
    decision.reply.send(Ok(())).unwrap();
    next.finish(Ok(()), AUTH).await;
}

#[tokio::test]
async fn stopped_ca_work_keeps_its_slot_and_the_next_attempt_times_out_waiting() {
    static SLOT: Semaphore = Semaphore::const_new(1);
    let proxies = Proxies::default();
    let (raw, mut first) = fixture();
    first.client.verification_slots = &SLOT;
    let mut held = HeldVerification::install(&mut first.client);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let stop = attempt.stop_handle();
    let mut first = start(first, attempt, peer, HYBRID, 0x31);
    held.assert_blocked(&mut first).await;
    stop.stop();
    first
        .finish(Err(Error::Revoked(Revocation::Stopped)), b"")
        .await;
    assert!(
        SLOT.try_acquire().is_err(),
        "cancellation freed an in-flight CA slot"
    );

    let (raw, mut next) = fixture();
    next.client.verification_slots = &SLOT;
    next.client.handshake_timeout = Duration::from_millis(300);
    next.client.verify = Box::new(|_| panic!("saturated CA slot admitted another verification"));
    let (attempt, peer) = admit(&proxies, raw, NAME);
    start(next, attempt, peer, HYBRID, 0x72)
        .finish(Err(Error::HandshakeTimedOut), b"")
        .await;
    held.release().await;
    let _permit = soon(SLOT.acquire()).await.unwrap();
    first.assert_no_policy_or_handoff();
}

#[tokio::test]
async fn handshake_deadline_closes_the_tls_stream_while_ca_work_is_held() {
    let proxies = Proxies::default();
    let (raw, mut fixture) = fixture();
    fixture.client.handshake_timeout = Duration::from_millis(300);
    let mut held = HeldVerification::install(&mut fixture.client);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let mut running = start(fixture, attempt, peer, HYBRID, 0x31);
    held.assert_blocked(&mut running).await;
    running.finish(Err(Error::HandshakeTimedOut), b"").await;
    held.release().await;
    running.assert_no_policy_or_handoff();
}

#[derive(Clone)]
pub(super) struct ControlledDeadline(Arc<Mutex<Pin<Box<Sleep>>>>);

impl ControlledDeadline {
    async fn wait(&self) {
        poll_fn(|cx| self.0.lock().unwrap().as_mut().poll(cx)).await;
    }
}

pub(super) async fn handshake_deadline(deadline: Sleep, controlled: Option<ControlledDeadline>) {
    match controlled {
        Some(deadline) => deadline.wait().await,
        None => deadline.await,
    }
}

pub(super) struct HandshakeRace {
    pub(super) deadline: ControlledDeadline,
    joined: oneshot::Sender<()>,
    resume: oneshot::Receiver<()>,
}

impl HandshakeRace {
    pub(super) async fn wait_after_verification(self) {
        self.joined.send(()).unwrap();
        self.resume.await.unwrap();
    }
}

#[tokio::test]
async fn expired_handshake_deadline_wins_over_a_ready_ca_result() {
    // An unbiased select can still choose the deadline first. Use fresh ties to exercise its order.
    for _ in 0..32 {
        let proxies = Proxies::default();
        let (raw, mut fixture) = fixture();
        let timer = Box::pin(tokio::time::sleep(Duration::from_secs(60)));
        let deadline = ControlledDeadline(Arc::new(Mutex::new(timer)));
        let (joined, verified) = oneshot::channel();
        let (release, resume) = oneshot::channel();
        fixture.client.handshake_race = Some(HandshakeRace {
            deadline: deadline.clone(),
            joined,
            resume,
        });
        let (attempt, peer) = admit(&proxies, raw, NAME);
        let server = tokio::spawn(serve(fixture.remote, fixture.acceptor, HYBRID, 0x31));
        let mut driver = std::pin::pin!(attempt.run_tls(
            peer,
            fixture.client,
            |_| panic!("late CA success reached desktop policy"),
            async |_| panic!("late CA success entered CredSSP"),
        ));
        soon(async {
            tokio::select! {
                verified = verified => verified.unwrap(),
                result = &mut driver => panic!("driver settled before successful verification: {result:?}"),
            }
        })
        .await;
        assert!(!server.is_finished(), "verified stream must still be open");

        // The blocking verifier has joined. Let the real timer expire while the driver is parked,
        // then release the verified result so both branches can finish on the next driver poll.
        deadline.0.lock().unwrap().as_mut().reset(Instant::now());
        soon(deadline.wait()).await;
        release.send(()).unwrap();
        assert_eq!(soon(driver).await, Err(Error::HandshakeTimedOut));
        assert_eq!(soon(server).await.unwrap(), b"");
    }
}

#[tokio::test]
async fn time_spent_before_tls_counts_toward_the_verifier_deadline() {
    let proxies = Proxies::default();
    let (raw, mut fixture) = fixture();
    fixture.client.handshake_timeout = Duration::from_secs(1);
    let mut held = HeldVerification::install(&mut fixture.client);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let started = tokio::time::Instant::now();
    let server = tokio::spawn(async move {
        tokio::time::sleep_until(started + Duration::from_millis(600)).await;
        serve(fixture.remote, fixture.acceptor, HYBRID, 0x31).await
    });
    let driver = tokio::spawn(attempt.run_tls(
        peer,
        fixture.client,
        |_| panic!("held CA verification reached desktop policy"),
        async |_| panic!("held CA verification entered CredSSP"),
    ));
    soon(&mut held.entered).await.unwrap();
    let outcome = tokio::time::timeout_at(started + Duration::from_millis(1300), driver).await;
    assert_eq!(
        outcome.ok().map(Result::unwrap),
        Some(Err(Error::HandshakeTimedOut)),
        "TLS must share the same deadline with CA verification"
    );
    assert_eq!(soon(server).await.unwrap(), b"");
    held.release().await;
}

#[tokio::test]
async fn non_nla_and_invalid_negotiation_never_start_tls() {
    for (field, invalid) in [
        (15, 1),
        (15, 0),
        (15, 10),
        (16, 1),
        (11, 3),
        (13, 7),
        (14, 1),
        (5, 0xe0),
        (4, 13),
        (1, 1),
        (10, 1),
    ] {
        let proxies = Proxies::default();
        let (
            raw,
            Fixture {
                mut remote, client, ..
            },
        ) = fixture();
        let (attempt, proof) = admit(&proxies, raw, NAME);
        let mut confirm = HYBRID;
        confirm[field] = invalid;
        let server = tokio::spawn(async move {
            assert!(negotiate(&mut remote, &confirm).await);
            let mut byte = [0];
            remote.read(&mut byte).await.unwrap()
        });
        let result = soon(attempt.run_tls(
            proof,
            client,
            |_| panic!("non-NLA reached desktop policy"),
            async |_| panic!("non-NLA entered CredSSP"),
        ))
        .await;
        assert_eq!(
            result,
            Err(Error::WithoutNla),
            "unsupported X.224 negotiation"
        );
        assert_eq!(
            soon(server).await.unwrap(),
            0,
            "non-NLA peer received TLS bytes"
        );
    }
}

#[tokio::test]
async fn gateway_uses_its_captured_consent_owner_before_desktop_tls() {
    let proxies = Proxies::default();
    let (
        raw,
        Fixture {
            remote,
            acceptor,
            client,
            expected_fingerprint,
            ..
        },
    ) = fixture();
    let (consent, mut requested) = oneshot::channel();
    let route = gateway_route(
        NAME,
        gateway::Account {
            username: String::new(),
            domain: None,
            password: String::new(),
        },
        false,
        consent,
    );
    let (attempt, proof) = admit_route(&proxies, [raw].into(), route);
    let server = tokio::spawn(async move {
        let Ok(mut tls) = acceptor.accept(remote).await else {
            return Vec::new();
        };
        let mut received = Vec::new();
        let _ = tls.read_to_end(&mut received).await;
        received
    });
    let outcome = soon(attempt.run_tls(
        proof,
        client,
        |_| panic!("refused gateway reached the desktop policy"),
        async |_| panic!("refused gateway entered CredSSP"),
    ))
    .await;
    assert_eq!(outcome, Err(Error::Transport));
    assert_eq!(
        requested.try_recv().ok(),
        Some((expected_fingerprint, false)),
        "captured gateway consent owner"
    );
    assert_eq!(
        soon(server).await.unwrap(),
        b"",
        "refused gateway authentication bytes"
    );
}

#[tokio::test]
async fn approved_gateway_carries_the_desktop_nla_and_tls_on_its_target_channel() {
    let proxies = Proxies::default();
    let (to_desktop, fixture) = fixture();
    let (raw, gateway_socket) = duplex(8192);
    let (account, gateway_leaf, gateway) = gateway::tests::tunnel(gateway_socket, to_desktop);
    let (consent, mut observed) = oneshot::channel();
    let route = gateway_route("gateway.test", account, true, consent);
    let (attempt, peer) = admit_route(&proxies, [raw].into(), route);
    let mut running = start(fixture, attempt, peer, HYBRID_EX, 0x72);
    let decision = running.decision().await;
    let (gateway_fingerprint, valid) = observed.try_recv().unwrap();
    assert_eq!(gateway_fingerprint, fingerprint_of(&gateway_leaf));
    assert!(!valid, "gateway fixture is self-signed");
    assert_ne!(decision.certificate.fingerprint, gateway_fingerprint);
    decision.reply.send(Ok(())).unwrap();
    running.finish(Ok(()), AUTH).await;
    assert_eq!(soon(gateway).await.unwrap(), ("desktop.test".into(), 3389));
}

#[tokio::test]
async fn stalled_negotiation_uses_the_native_handshake_deadline() {
    let proxies = Proxies::default();
    let (
        raw,
        Fixture {
            remote, mut client, ..
        },
    ) = fixture();
    client.handshake_timeout = Duration::ZERO;
    let (attempt, proof) = admit(&proxies, raw, NAME);
    let (policy, mut requested) = oneshot::channel();
    let result = timeout(
        Duration::from_secs(3),
        attempt.run_tls(
            proof,
            client,
            |request| assert!(policy.send(request).is_ok()),
            async |_| panic!("stalled handshake entered CredSSP"),
        ),
    )
    .await;
    assert_eq!(
        result.ok(),
        Some(Err(Error::HandshakeTimedOut)),
        "native handshake deadline"
    );
    assert!(matches!(requested.try_recv(), Err(TryRecvError::Closed)));
    drop(remote);
}

#[tokio::test]
async fn stalled_tls_after_nla_uses_the_native_handshake_deadline() {
    let proxies = Proxies::default();
    let (
        raw,
        Fixture {
            mut remote,
            mut client,
            ..
        },
    ) = fixture();
    client.handshake_timeout = Duration::from_millis(300);
    let (attempt, peer) = admit(&proxies, raw, NAME);
    let server = tokio::spawn(async move {
        assert!(negotiate(&mut remote, &HYBRID).await);
        let mut received = Vec::new();
        remote.read_to_end(&mut received).await.unwrap();
        assert_eq!(
            received.first(),
            Some(&0x16),
            "peer received a TLS handshake record"
        );
        assert_eq!(
            received.get(5),
            Some(&1),
            "peer received the TLS ClientHello before EOF"
        );
    });
    assert_eq!(
        soon(attempt.run_tls(
            peer,
            client,
            |_| panic!("stalled TLS reached desktop policy"),
            async |_| panic!("stalled TLS entered CredSSP"),
        ))
        .await,
        Err(Error::HandshakeTimedOut),
        "TLS handshake must still have a deadline",
    );
    soon(server).await.unwrap();
}

mod native_worker_tests;
