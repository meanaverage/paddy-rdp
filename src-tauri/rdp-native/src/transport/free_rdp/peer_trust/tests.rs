use std::collections::VecDeque;
use std::future::{ready, Future};
use std::sync::{Arc, Mutex};

use rustls::pki_types::{PrivateKeyDer, ServerName};
use rustls::{RootCertStore, ServerConfig};
use tokio::io::{duplex, AsyncReadExt, DuplexStream};
use tokio::sync::oneshot::{self, error::TryRecvError};
use tokio::task::JoinHandle;
use tokio::time::timeout;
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

struct RefuseGateway(Mutex<Option<oneshot::Sender<(String, bool)>>>);

impl gateway::Hooks for RefuseGateway {
    fn log(&self, _: String) {}

    fn check_certificate(
        &self,
        fingerprint: String,
        valid: bool,
    ) -> std::pin::Pin<Box<dyn Future<Output = Result<(), String>> + Send + '_>> {
        self.0
            .lock()
            .unwrap()
            .take()
            .unwrap()
            .send((fingerprint, valid))
            .unwrap();
        Box::pin(ready(Err("gateway certificate refused".into())))
    }
}

struct Fixture {
    remote: DuplexStream,
    acceptor: TlsAcceptor,
    client: DesktopTls,
    expected_key: Vec<u8>,
    expected_fingerprint: String,
}

fn fixture() -> (DuplexStream, Fixture) {
    fixture_peer(&fixture_issuer())
}

fn fixture_issuer() -> rcgen::CertifiedIssuer<'static, rcgen::KeyPair> {
    let mut ca = rcgen::CertificateParams::new(Vec::<String>::new()).unwrap();
    ca.is_ca = rcgen::IsCa::Ca(rcgen::BasicConstraints::Unconstrained);
    let ca_key = rcgen::KeyPair::generate().unwrap();
    rcgen::CertifiedIssuer::self_signed(ca, ca_key).unwrap()
}

fn fixture_peer(issuer: &rcgen::CertifiedIssuer<'_, rcgen::KeyPair>) -> (DuplexStream, Fixture) {
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let key = rcgen::KeyPair::generate().unwrap();
    let expected_key = key.public_key_raw().to_vec();
    let leaf = rcgen::CertificateParams::new(vec![NAME.into()])
        .unwrap()
        .signed_by(&key, issuer)
        .unwrap();
    // Derive the expected fingerprint from the server's generated DER, independently of the request.
    let hash = ring::digest::digest(&ring::digest::SHA256, leaf.der().as_ref());
    let expected_fingerprint = format!("{:02X?}", hash.as_ref())
        .trim_matches(['[', ']'])
        .replace(", ", ":");
    let server = ServerConfig::builder_with_provider(provider.clone())
        .with_safe_default_protocol_versions()
        .unwrap()
        .with_no_client_auth()
        .with_single_cert(
            vec![leaf.der().clone(), issuer.der().clone()],
            PrivateKeyDer::Pkcs8(key.serialize_der().into()),
        )
        .unwrap();
    let mut roots = RootCertStore::empty();
    roots.add(issuer.der().clone()).unwrap();
    let client = ClientConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()
        .unwrap()
        .with_root_certificates(roots)
        .with_no_client_auth();
    let (raw, remote) = duplex(8192);
    (
        raw,
        Fixture {
            remote,
            acceptor: TlsAcceptor::from(Arc::new(server)),
            client: DesktopTls {
                connector: TlsConnector::from(Arc::new(client)),
                handshake_timeout: HANDSHAKE_TIMEOUT,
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

async fn negotiate(raw: &mut DuplexStream, confirm: &[u8]) -> bool {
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
    stream.write_all(&[marker]).await.unwrap();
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
        let request = soon(&mut self.decision)
            .await
            .expect("desktop policy must be requested");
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

    async fn finish(mut self, result: Result<(), Error>, evidence: &[u8]) {
        let delivered = if result.is_ok() {
            Ok(())
        } else {
            Err(TryRecvError::Closed)
        };
        assert_eq!(soon(self.driver).await.unwrap(), result, "driver outcome");
        assert_eq!(
            self.handoff.try_recv(),
            delivered,
            "one native CredSSP handoff"
        );
        assert_eq!(
            soon(self.server).await.unwrap(),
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
            Ok(())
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
                mut remote,
                acceptor,
                client,
                ..
            },
        ) = fixture();
        let (attempt, proof) = admit(&proxies, raw, name);
        let server = tokio::spawn(async move {
            assert!(negotiate(&mut remote, &HYBRID).await);
            assert!(
                acceptor.accept(remote).await.is_err(),
                "server TLS must fail verification"
            );
        });
        let client = if use_fixture_roots {
            client
        } else {
            DesktopTls::platform().unwrap()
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
        soon(server).await.unwrap();
    }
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
    let mut route = direct_route(NAME);
    route.upstream = Upstream::Gateway {
        via: Box::new(route.upstream),
        gateway: gateway::Address {
            host: NAME.into(),
            port: 443,
        },
        account: gateway::Account {
            username: String::new(),
            domain: None,
            password: String::new(),
        },
        target: gateway::Address {
            host: "desktop.test".into(),
            port: 3389,
        },
        client_name: "fixture".into(),
    };
    route.gateway_owner = Arc::new(RefuseGateway(Mutex::new(Some(consent))));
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
