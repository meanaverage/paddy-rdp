//! The native RDP connection stays here until its own certificate has been accepted.

use std::sync::Arc;
use std::time::Duration;

use rustls::{server::ParsedCertificate, ClientConfig};
use rustls_platform_verifier::BuilderVerifierExt;
use tokio::io::AsyncWriteExt;
use tokio::sync::oneshot;
use tokio_rustls::{client::TlsStream, TlsConnector};

use super::{gateway, while_live, Attempt, Error, Route, Upstream, VerifiedPeer};
use crate::transport::{
    fingerprint_of, open_direct, read_tlv, read_tpkt, DesktopCertificate, Duplex, HANDSHAKE_TIMEOUT,
};

// X.224 Connection Request with RDP_NEG_REQ for HYBRID and HYBRID_EX only.
const NLA_REQUEST: [u8; 19] = [
    3, 0, 0, 19, 14, 0xe0, 0, 0, 0, 0, 0, 1, 0, 8, 0, 10, 0, 0, 0,
];

pub(super) struct DesktopTls {
    connector: TlsConnector,
    handshake_timeout: Duration,
}

impl DesktopTls {
    pub(super) fn platform() -> Result<Self, Error> {
        let mut config =
            ClientConfig::builder_with_provider(rustls::crypto::ring::default_provider().into())
                .with_safe_default_protocol_versions()
                .and_then(|builder| builder.with_platform_verifier())
                .map_err(|error| Error::Tls(error.to_string()))?
                .with_no_client_auth();
        // RDP has historically connected without SNI. The verifier still checks the captured name.
        config.enable_sni = false;
        Ok(Self {
            connector: TlsConnector::from(Arc::new(config)),
            handshake_timeout: HANDSHAKE_TIMEOUT,
        })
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
            let (stream, x224_confirm) =
                tokio::time::timeout(tls.handshake_timeout, route.connect_tls(tls.connector))
                    .await
                    .map_err(|_| Error::HandshakeTimedOut)??;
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
            let (reply, decision) = oneshot::channel();
            request_policy(CertificateDecision { certificate, reply });
            decision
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
    async fn connect_tls(self, tls: TlsConnector) -> Result<(DesktopStream, Vec<u8>), Error> {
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

        let stream = tls
            .connect(authorized.server_name, raw)
            .await
            .map_err(|error| Error::Tls(error.to_string()))?;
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

#[cfg(test)]
mod tests;
