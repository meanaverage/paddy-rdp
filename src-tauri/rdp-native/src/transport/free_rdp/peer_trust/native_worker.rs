//! Opt-in v1 transport for one worker attached to an accepted native attempt.

use std::io;

use tokio::io::{copy, split, AsyncRead, AsyncWrite, AsyncWriteExt};
use uuid::Uuid;

use super::{
    Attempt, CertificateDecision, DesktopCertificate, DesktopStream, DesktopTls, Error,
    VerifiedPeer,
};

const VERSION: u8 = 1;
const MAX_KEY: usize = 1024;
const MAX_NAME: usize = 253;

/// Captured by the trusted desktop owner with its profile and route.
#[derive(Debug, PartialEq, Eq)]
pub(super) struct CredentialScope {
    pub(super) profile: String,
    pub(super) desktop_account: String,
    pub(super) gateway_account: Option<String>,
}

/// The callback receives the captured scope with the native certificate. Its
/// response can settle only this request, and must refer to that same scope.
pub(super) struct WorkerPolicy {
    scope: CredentialScope,
    decision: CertificateDecision,
}

impl WorkerPolicy {
    pub(super) fn scope(&self) -> &CredentialScope {
        &self.scope
    }

    pub(super) fn certificate(&self) -> &DesktopCertificate {
        &self.decision.certificate
    }

    pub(super) fn reply(self, scope: &CredentialScope, decision: Result<(), String>) -> bool {
        let decision = if scope == &self.scope {
            decision
        } else {
            Err("FreeRDP credential scope mismatch".into())
        };
        self.decision.reply.send(decision).is_ok()
    }
}

impl Attempt {
    pub(super) async fn run_native_worker(
        self,
        peer: VerifiedPeer,
        tls: DesktopTls,
        scope: CredentialScope,
        request_policy: impl FnOnce(WorkerPolicy),
        mut worker: impl AsyncRead + AsyncWrite + Unpin,
    ) -> Result<(), Error> {
        let mut binding = [VERSION; 17];
        binding[1..].copy_from_slice(Uuid::new_v4().as_bytes());
        let name = self.route.authorized.server_name.to_str().into_owned();
        self.run_tls(
            peer,
            tls,
            |decision| request_policy(WorkerPolicy { scope, decision }),
            async move |accepted| {
                start(
                    &mut worker,
                    &binding,
                    &name,
                    &accepted.x224_confirm,
                    &accepted.public_key,
                )
                .await?;
                relay(worker, &mut accepted.stream)
                    .await
                    .map_err(|_| Error::Transport)
            },
        )
        .await
    }
}

async fn relay(
    worker: impl AsyncRead + AsyncWrite + Unpin,
    peer: &mut DesktopStream,
) -> io::Result<()> {
    let (worker_read, worker_write) = split(worker);
    let (peer_read, peer_write) = split(peer);
    let worker_output = copy_and_shutdown(worker_read, peer_write);
    tokio::pin!(worker_output);
    tokio::select! {
        biased;
        // Worker EOF ends the relay once its final bytes reach the peer.
        result = &mut worker_output => result,
        result = copy_and_shutdown(peer_read, worker_write) => {
            result?;
            // Peer EOF closes worker input. The worker can still finish writing.
            worker_output.await
        }
    }
}

async fn copy_and_shutdown(
    mut source: impl AsyncRead + Unpin,
    mut destination: impl AsyncWrite + Unpin,
) -> io::Result<()> {
    copy(&mut source, &mut destination).await?;
    destination.shutdown().await
}

async fn start(
    worker: &mut (impl AsyncWrite + Unpin),
    binding: &[u8; 17],
    name: &str,
    confirm: &[u8],
    key: &[u8],
) -> Result<(), Error> {
    if name.is_empty() || name.len() > MAX_NAME || key.is_empty() || key.len() > MAX_KEY {
        return Err(Error::Transport);
    }
    let [high, low] = (key.len() as u16).to_be_bytes();
    let mut control = Vec::with_capacity(17 + 18 + 19 + 3 + name.len() + key.len() + 18);
    control.extend_from_slice(binding);
    control.push(b'a');
    control.extend_from_slice(binding);
    control.extend_from_slice(confirm);
    control.extend_from_slice(&[name.len() as u8, high, low]);
    control.extend_from_slice(name.as_bytes());
    control.extend_from_slice(key);
    control.push(b'p');
    control.extend_from_slice(binding);
    worker
        .write_all(&control)
        .await
        .map_err(|_| Error::Transport)?;
    worker.flush().await.map_err(|_| Error::Transport)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn acceptance_and_release_use_the_same_wire_binding_and_peer() {
        let id = *b"\x01fixture-attempt!";
        let mut controls = tokio::io::BufWriter::new(Vec::new());
        let confirm = [3, 0, 0, 19, 14, 0xd0, 0, 0, 0, 0, 0, 2, 3, 8, 0, 8, 0, 0, 0];
        start(&mut controls, &id, "cert.test", &confirm, &[4, 11, 12])
            .await
            .unwrap();
        assert_eq!(
            controls.get_ref(),
            b"\x01fixture-attempt!a\x01fixture-attempt!\x03\0\0\x13\x0e\xd0\0\0\0\0\0\x02\x03\x08\0\x08\0\0\0\x09\0\x03cert.test\x04\x0b\x0cp\x01fixture-attempt!",
            "native worker startup wire bytes"
        );
    }

    #[tokio::test]
    async fn native_worker_bounds_preserve_exact_edges_and_emit_nothing_on_rejection() {
        let name = "x".repeat(254);
        let key = vec![4; 1025];
        let mut sink = Vec::new();
        let id = [1; 17];
        for (name, key, label) in [
            ("", &key[..1], "empty name"),
            (&name[..], &key[..1], "large name"),
            (&name[..1], &key[..0], "empty key"),
            (&name[..1], &key[..], "large key"),
        ] {
            assert_eq!(
                start(&mut sink, &id, name, &[0; 19], key).await,
                Err(Error::Transport),
                "metadata boundary: {label}"
            );
            assert_eq!(sink, b"", "rejected metadata cannot publish any bytes");
        }
        start(&mut sink, &id, &name[..253], &[0; 19], &key[..1024])
            .await
            .expect("maximum metadata must fit");
        assert_eq!(sink.len(), 1352);
    }
}
