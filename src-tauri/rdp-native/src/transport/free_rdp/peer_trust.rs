//! The native RDP connection stays here until its own certificate has been accepted.

use std::sync::{Arc, Mutex};
use std::time::Duration;

use rustls::client::danger::{HandshakeSignatureValid, ServerCertVerified, ServerCertVerifier};
use rustls::pki_types::{CertificateDer, ServerName, UnixTime};
use rustls::{server::ParsedCertificate, ClientConfig, DigitallySignedStruct, SignatureScheme};
use tokio::io::AsyncWriteExt;
use tokio::sync::{oneshot, Semaphore};
use tokio_rustls::{client::TlsStream, TlsConnector};

use super::{gateway, while_live, Attempt, Error, Generation, Route, Upstream, VerifiedPeer};
use crate::transport::{
    fingerprint_of, open_direct, read_tlv, read_tpkt, AnyCertificate, DesktopCertificate, Duplex,
    HANDSHAKE_TIMEOUT,
};

// X.224 Connection Request with RDP_NEG_REQ for HYBRID and HYBRID_EX only.
const NLA_REQUEST: [u8; 19] = [
    3, 0, 0, 19, 14, 0xe0, 0, 0, 0, 0, 0, 1, 0, 8, 0, 10, 0, 0, 0,
];

pub(super) struct DesktopTls {
    verify: Box<dyn FnOnce(PeerEvidence) -> Result<ServerCertVerified, rustls::Error> + Send>,
    verification_slots: &'static Semaphore,
    handshake_timeout: Duration,
    #[cfg(test)]
    handshake_race: Option<tests::HandshakeRace>,
}

// Bound concurrent platform calls across attempts, including work that outlives its stream.
static PLATFORM_VERIFICATION_SLOTS: Semaphore = Semaphore::const_new(4);

impl DesktopTls {
    pub(super) fn platform() -> Self {
        Self::with_platform_verifier(|| {
            rustls_platform_verifier::Verifier::new(rustls::crypto::ring::default_provider().into())
        })
    }

    fn with_platform_verifier(
        build: impl FnOnce() -> Result<rustls_platform_verifier::Verifier, rustls::Error>
            + Send
            + 'static,
    ) -> Self {
        Self {
            verify: Box::new(move |evidence| evidence.verify_with(&build()?)),
            verification_slots: &PLATFORM_VERIFICATION_SLOTS,
            handshake_timeout: HANDSHAKE_TIMEOUT,
            #[cfg(test)]
            handshake_race: None,
        }
    }

    async fn verify_peer(self, evidence: PeerEvidence) -> Result<(), Error> {
        let permit = self
            .verification_slots
            .acquire()
            .await
            .expect("desktop verification semaphore is never closed");
        let verify = self.verify;
        // Cancellation drops the join handle while the blocking call retains its permit.
        tokio::task::spawn_blocking(move || {
            let _permit = permit;
            verify(evidence)
        })
        .await
        .map_err(|error| Error::Tls(error.to_string()))?
        .map_err(|error| Error::Tls(error.to_string()))?;
        #[cfg(test)]
        if let Some(race) = self.handshake_race {
            race.wait_after_verification().await;
        }
        Ok(())
    }
}

struct PeerEvidence {
    leaf: CertificateDer<'static>,
    intermediates: Vec<CertificateDer<'static>>,
    name: ServerName<'static>,
    staple: Vec<u8>,
}

impl PeerEvidence {
    fn verify_with(
        &self,
        verifier: &dyn ServerCertVerifier,
    ) -> Result<ServerCertVerified, rustls::Error> {
        verifier.verify_server_cert(
            &self.leaf,
            &self.intermediates,
            &self.name,
            &self.staple,
            UnixTime::now(),
        )
    }
}

/// Retain the staple from this handshake. rustls exposes the chain on the stream
/// and still verifies the server's handshake signatures before returning it.
#[derive(Debug)]
struct DesktopHandshake {
    staple: Mutex<Vec<u8>>,
    signatures: AnyCertificate,
}

impl ServerCertVerifier for DesktopHandshake {
    fn verify_server_cert(
        &self,
        _leaf: &CertificateDer<'_>,
        _intermediates: &[CertificateDer<'_>],
        _name: &ServerName<'_>,
        staple: &[u8],
        _now: UnixTime,
    ) -> Result<ServerCertVerified, rustls::Error> {
        *self.staple.lock().unwrap() = staple.to_vec();
        Ok(ServerCertVerified::assertion())
    }

    fn verify_tls12_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        self.signatures.verify_tls12_signature(message, cert, dss)
    }

    fn verify_tls13_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        self.signatures.verify_tls13_signature(message, cert, dss)
    }

    fn supported_verify_schemes(&self) -> Vec<SignatureScheme> {
        self.signatures.supported_verify_schemes()
    }
}

type DesktopStream = TlsStream<Box<dyn Duplex>>;

/// The native adapter borrows this from the attempt's future for CredSSP and relay.
pub(super) struct AcceptedTransport {
    pub(super) stream: DesktopStream,
    pub(super) x224_confirm: Vec<u8>,
    pub(super) public_key: Vec<u8>,
}

/// A native desktop policy request. The reply can only resolve the receiver owned by
/// the future that holds this certificate's stream, even across pane or label reuse.
pub(super) struct CertificateDecision {
    pub(super) certificate: DesktopCertificate,
    pub(super) reply: oneshot::Sender<Result<(), String>>,
}

impl CertificateDecision {
    fn request(
        generation: &Generation,
        certificate: DesktopCertificate,
        send: impl FnOnce(Self),
    ) -> Result<oneshot::Receiver<Result<(), String>>, Error> {
        // Reserve the one-shot while live. The host callback can itself retire the attempt.
        let (reply, decision) = while_live(generation, oneshot::channel).map_err(Error::Revoked)?;
        send(Self { certificate, reply });
        Ok(decision)
    }
}

impl Attempt {
    /// Construct the native continuation at the live handoff and poll it inside the attempt.
    /// The adapter supplies an async function so it does no work while the watch guard is held.
    pub(super) async fn run_tls(
        self,
        peer: VerifiedPeer,
        tls: DesktopTls,
        request_policy: impl FnOnce(CertificateDecision),
        drive: impl AsyncFnOnce(&mut AcceptedTransport) -> Result<(), Error>,
    ) -> Result<(), Error> {
        let generation = self.registration.0.generation.clone();
        self.run(peer, |route| async move {
            let deadline = tokio::time::sleep(tls.handshake_timeout);
            #[cfg(test)]
            let deadline = tests::handshake_deadline(
                deadline,
                tls.handshake_race
                    .as_ref()
                    .map(|race| race.deadline.clone()),
            );
            let (stream, x224_confirm) = tokio::select! {
                biased;
                _ = deadline => return Err(Error::HandshakeTimedOut),
                result = route.connect_tls(tls) => result?,
            };
            let leaf = stream
                .get_ref()
                .1
                .peer_certificates()
                .and_then(|chain| chain.first())
                .ok_or(Error::MissingPeerKey)?;
            let public_key = credssp_public_key(leaf).ok_or(Error::MissingPeerKey)?;
            let certificate = DesktopCertificate {
                fingerprint: fingerprint_of(leaf.as_ref()),
                valid: true,
                reason: String::new(),
                without_nla: false,
            };
            CertificateDecision::request(&generation, certificate, request_policy)?
                .await
                .map_err(|_| Error::PolicyClosed)?
                .map_err(Error::CertificateRefused)?;

            let mut accepted = AcceptedTransport {
                stream,
                x224_confirm,
                public_key,
            };
            // The policy callback may complete in the same poll that retires the attempt.
            let continuation =
                while_live(&generation, || drive(&mut accepted)).map_err(Error::Revoked)?;
            continuation.await
        })
        .await
    }
}

impl Route {
    async fn connect_tls(self, tls: DesktopTls) -> Result<(DesktopStream, Vec<u8>), Error> {
        let authorized = self.authorized;
        let ssh = Some(self.ssh.as_ref());
        let mut raw = match &authorized.upstream {
            Upstream::Gateway {
                via,
                gateway,
                account,
                target,
                client_name,
            } => {
                let raw = open_direct(via, ssh).await.map_err(|_| Error::Transport)?;
                gateway::connect(
                    raw,
                    gateway,
                    account,
                    target,
                    client_name,
                    authorized.gateway_owner.as_ref(),
                )
                .await
                .map_err(|_| Error::Transport)?
            }
            upstream => open_direct(upstream, ssh)
                .await
                .map_err(|_| Error::Transport)?,
        };
        raw.write_all(&NLA_REQUEST)
            .await
            .map_err(|_| Error::Transport)?;
        raw.flush().await.map_err(|_| Error::Transport)?;
        let confirm = read_tpkt(&mut raw).await.map_err(|_| Error::Transport)?;
        // The selectedProtocol is a single value. Failure responses and mixed bits refuse TLS.
        let [3, 0, 0, 19, 14, 0xd0, _, _, _, _, 0, 2, _, 8, 0, 2 | 8, 0, 0, 0] = confirm.as_slice()
        else {
            return Err(Error::WithoutNla);
        };

        let provider = Arc::new(rustls::crypto::ring::default_provider());
        let handshake = Arc::new(DesktopHandshake {
            staple: Mutex::default(),
            signatures: AnyCertificate(provider.clone()),
        });
        // Use a fresh verifier and client config for this connection. RDP connects without SNI.
        let mut config = ClientConfig::builder_with_provider(provider)
            .with_safe_default_protocol_versions()
            .map_err(|error| Error::Tls(error.to_string()))?
            .dangerous()
            .with_custom_certificate_verifier(handshake.clone())
            .with_no_client_auth();
        config.enable_sni = false;
        let name = authorized.server_name;
        let stream = TlsConnector::from(Arc::new(config))
            .connect(name.clone(), raw)
            .await
            .map_err(|error| Error::Tls(error.to_string()))?;
        let (leaf, intermediates) = stream
            .get_ref()
            .1
            .peer_certificates()
            .and_then(|chain| chain.split_first())
            .ok_or(Error::MissingPeerKey)?;
        let staple = std::mem::take(&mut *handshake.staple.lock().unwrap());
        tls.verify_peer(PeerEvidence {
            leaf: leaf.clone(),
            intermediates: intermediates.to_vec(),
            name,
            staple,
        })
        .await?;
        Ok((stream, confirm))
    }
}

/// FreeRDP's GetPublicKey supplies the contents of the SubjectPublicKeyInfo BIT STRING.
fn credssp_public_key(leaf: &rustls::pki_types::CertificateDer<'_>) -> Option<Vec<u8>> {
    let spki = ParsedCertificate::try_from(leaf)
        .ok()?
        .subject_public_key_info();
    let der = spki.as_ref();
    let sequence = read_tlv(der, 0)?;
    let algorithm = read_tlv(der, sequence.start)?;
    let key = read_tlv(der, algorithm.end)?;
    let [0, bytes @ ..] = der.get(key.start..key.end)? else {
        return None;
    };
    Some(bytes.to_vec())
}

mod native_worker;

#[cfg(test)]
mod tests;
