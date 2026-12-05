use std::path::Path;
use std::process::Stdio;
use std::task::{Context, Poll};

use futures_util::FutureExt;
use tokio::io::{join, AsyncRead, AsyncWrite};
use tokio::process::{ChildStdin, Command};

use super::super::native_worker::{CredentialScope, WorkerPolicy};
use super::*;

fn scope() -> CredentialScope {
    CredentialScope {
        profile: "ssh:workspace/desktop:fixture".into(),
        desktop_account: "fixture/user".into(),
        gateway_account: None,
    }
}

fn driver(
    attempt: Attempt,
    peer: VerifiedPeer,
    client: DesktopTls,
    worker: impl AsyncRead + AsyncWrite + Unpin + Send + 'static,
) -> (
    oneshot::Receiver<WorkerPolicy>,
    JoinHandle<Result<(), Error>>,
) {
    let (send, request) = oneshot::channel();
    let driver = tokio::spawn(attempt.run_native_worker(
        peer,
        client,
        scope(),
        move |policy| assert!(send.send(policy).is_ok()),
        worker,
    ));
    (request, driver)
}

#[tokio::test]
async fn worker_scope_mismatch_never_releases_control_bytes() {
    for (field, wrong) in [
        (
            "profile",
            CredentialScope {
                profile: "ssh:workspace/desktop:other".into(),
                ..scope()
            },
        ),
        (
            "desktop account",
            CredentialScope {
                desktop_account: "other/account".into(),
                ..scope()
            },
        ),
        (
            "gateway account",
            CredentialScope {
                gateway_account: Some("other/account".into()),
                ..scope()
            },
        ),
    ] {
        assert_scope_mismatch(field, wrong).await;
    }
}

async fn assert_scope_mismatch(field: &str, wrong: CredentialScope) {
    let proxies = Proxies::default();
    let (raw, fixture) = fixture();
    let (attempt, proof) = admit(&proxies, raw, NAME);
    let (worker, mut observe) = duplex(128);
    let Fixture {
        client,
        remote,
        acceptor,
        expected_fingerprint,
        ..
    } = fixture;
    let mut fixture = remote;
    let server = tokio::spawn(async move {
        assert!(negotiate(&mut fixture, &HYBRID).await);
        let mut stream = acceptor.accept(fixture).await.unwrap();
        let mut byte = [0];
        assert_eq!(
            stream.read(&mut byte).await.unwrap_err().kind(),
            std::io::ErrorKind::UnexpectedEof
        );
    });
    let (policy, task) = driver(attempt, proof, client, worker);
    let policy = soon(policy).await.unwrap();
    assert_eq!(policy.scope(), &scope());
    assert_eq!(policy.certificate().fingerprint, expected_fingerprint);
    let mut byte = [0];
    assert!(std::pin::pin!(observe.read(&mut byte))
        .as_mut()
        .now_or_never()
        .is_none());
    assert!(policy.reply(&wrong, Ok(())));
    assert_eq!(
        soon(observe.read(&mut byte)).await.unwrap(),
        0,
        "{field} mismatch must keep the worker credential-free"
    );
    assert_eq!(
        soon(task).await.unwrap(),
        Err(Error::CertificateRefused(
            "FreeRDP credential scope mismatch".into()
        )),
        "{field} mismatch must refuse the policy decision"
    );
    soon(server).await.unwrap();
}

#[tokio::test]
async fn worker_write_blocked_by_credit_closes_at_replacement() {
    let proxies = Proxies::default();
    let (raw, fixture) = fixture();
    let (attempt, proof) = admit(&proxies, raw, NAME);
    let (worker, mut observe) = duplex(1);
    let Fixture {
        client,
        mut remote,
        acceptor,
        ..
    } = fixture;
    let server = tokio::spawn(async move {
        assert!(negotiate(&mut remote, &HYBRID).await);
        let mut stream = acceptor.accept(remote).await.unwrap();
        let mut byte = [0];
        assert_eq!(
            stream.read(&mut byte).await.unwrap_err().kind(),
            std::io::ErrorKind::UnexpectedEof
        );
    });
    let (policy, task) = driver(attempt, proof, client, worker);
    assert!(soon(policy).await.unwrap().reply(&scope(), Ok(())));
    assert_eq!(soon(observe.read_u8()).await.unwrap(), 1);
    assert!(!task.is_finished(), "the undrained handoff must block");

    let (other, _) = super::fixture();
    let (successor, _) = admit(&proxies, other, NAME);
    assert_eq!(
        soon(task).await.unwrap(),
        Err(Error::Revoked(Revocation::Replaced))
    );
    let mut residual = Vec::new();
    observe.read_to_end(&mut residual).await.unwrap();
    assert!(
        residual.len() <= 1,
        "one byte of worker credit was outstanding"
    );
    assert_eq!(*successor.registration.0.generation.borrow(), None);
    soon(server).await.unwrap();
}

async fn approved_relay(
    proxies: &Proxies,
) -> (
    DuplexStream,
    tokio_rustls::server::TlsStream<DuplexStream>,
    JoinHandle<Result<(), Error>>,
) {
    let (raw, fixture) = fixture();
    let (attempt, proof) = admit(proxies, raw, NAME);
    let (worker, mut observe) = duplex(128);
    let Fixture {
        client,
        mut remote,
        acceptor,
        expected_key,
        ..
    } = fixture;
    let server = tokio::spawn(async move {
        assert!(negotiate(&mut remote, &HYBRID).await);
        acceptor.accept(remote).await.unwrap()
    });
    let (policy, task) = driver(attempt, proof, client, worker);
    assert!(soon(policy).await.unwrap().reply(&scope(), Ok(())));
    let peer = soon(server).await.unwrap();
    // V1 has a 17-byte start, 18-byte acceptance prefix, 19-byte confirm,
    // three length bytes and an 18-byte grant besides the name and key.
    let mut controls = vec![0; 75 + NAME.len() + expected_key.len()];
    soon(observe.read_exact(&mut controls)).await.unwrap();
    (observe, peer, task)
}

#[tokio::test]
async fn worker_eof_forwards_final_bytes_and_retires_with_peer_still_open() {
    let proxies = Proxies::default();
    let (mut worker, mut peer, task) = approved_relay(&proxies).await;
    worker.write_all(b"final worker bytes").await.unwrap();
    worker.shutdown().await.unwrap();

    let mut received = Vec::new();
    soon(peer.read_to_end(&mut received)).await.unwrap();
    assert_eq!(received, b"final worker bytes");
    let outcome = timeout(Duration::from_secs(2), task)
        .await
        .expect("worker EOF must end the relay while the peer's write side stays open");
    assert_eq!(outcome.unwrap(), Ok(()));
    drop(peer);
}

#[tokio::test]
async fn peer_eof_closes_worker_input_and_drains_final_worker_output() {
    let proxies = Proxies::default();
    let (mut worker, mut peer, task) = approved_relay(&proxies).await;
    peer.write_all(b"final peer bytes").await.unwrap();
    peer.shutdown().await.unwrap();

    let mut received = Vec::new();
    soon(worker.read_to_end(&mut received)).await.unwrap();
    assert_eq!(received, b"final peer bytes");
    assert!(
        !task.is_finished(),
        "peer EOF must leave worker output open"
    );
    worker.write_all(b"worker after peer EOF").await.unwrap();
    worker.shutdown().await.unwrap();

    received.clear();
    soon(peer.read_to_end(&mut received)).await.unwrap();
    assert_eq!(received, b"worker after peer EOF");
    assert_eq!(soon(task).await.unwrap(), Ok(()));
}

#[tokio::test]
async fn abrupt_peer_eof_keeps_the_relay_transport_error() {
    let proxies = Proxies::default();
    let (_worker, peer, task) = approved_relay(&proxies).await;
    drop(peer);
    assert_eq!(soon(task).await.unwrap(), Err(Error::Transport));
}

#[tokio::test]
async fn retiring_an_active_relay_closes_both_directions() {
    let proxies = Proxies::default();
    let (mut worker, mut peer, task) = approved_relay(&proxies).await;
    assert!(!task.is_finished());
    proxies.reset("workspace");
    assert_eq!(
        soon(task).await.unwrap(),
        Err(Error::Revoked(Revocation::PageRetired))
    );
    let mut byte = [0];
    assert_eq!(soon(worker.read(&mut byte)).await.unwrap(), 0);
    assert_eq!(
        soon(peer.read(&mut byte)).await.unwrap_err().kind(),
        std::io::ErrorKind::UnexpectedEof
    );
}

// Tokio's ChildStdin shutdown on Unix leaves the pipe open. Drop it when the
// relay sends a TLS half-close so the actual worker observes EOF.
struct WorkerPipe(Option<ChildStdin>);

impl AsyncWrite for WorkerPipe {
    fn poll_write(
        mut self: Pin<&mut Self>,
        cx: &mut Context<'_>,
        bytes: &[u8],
    ) -> Poll<std::io::Result<usize>> {
        match self.0.as_mut() {
            Some(stdin) => Pin::new(stdin).poll_write(cx, bytes),
            None => Poll::Ready(Err(std::io::ErrorKind::BrokenPipe.into())),
        }
    }

    fn poll_flush(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<std::io::Result<()>> {
        match self.0.as_mut() {
            Some(stdin) => Pin::new(stdin).poll_flush(cx),
            None => Poll::Ready(Ok(())),
        }
    }

    fn poll_shutdown(mut self: Pin<&mut Self>, _: &mut Context<'_>) -> Poll<std::io::Result<()>> {
        self.0.take();
        Poll::Ready(Ok(()))
    }
}

fn worker_process() -> tokio::process::Child {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let built = std::env::var_os("PADDY_STREAM_ARTIFACTS").expect("Set PADDY_STREAM_ARTIFACTS");
    Command::new("node")
        .arg(root.join("freerdp-wasm/native-stream-v1/node.mjs"))
        .arg(built)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .unwrap()
}

async fn first_ts_request(stream: &mut (impl AsyncRead + Unpin)) {
    let mut header = [0; 2];
    stream.read_exact(&mut header).await.unwrap();
    assert_eq!(header[0], 0x30, "CredSSP uses a DER sequence");
    let len = match header[1] {
        0x81 => stream.read_u8().await.unwrap().into(),
        0x82 => stream.read_u16().await.unwrap().into(),
        size => usize::from(size),
    };
    let mut request = vec![0; len];
    stream.read_exact(&mut request).await.unwrap();
    // TSRequest version 6 carries the initial negoToken and a 32-byte client nonce.
    // The fixture checks top-level tags so neither authInfo nor pubKeyAuth can be present.
    assert_eq!(&request[..5], &[0xa0, 3, 2, 1, 6]);
    assert_eq!(request[5], 0xa1);
    let nonce = 7 + usize::from(request[6]);
    assert_eq!(&request[nonce..nonce + 4], &[0xa5, 34, 4, 32]);
    assert_eq!(request.len(), nonce + 36);
    assert!(request[7..nonce]
        .windows(12)
        .any(|bytes| bytes == b"NTLMSSP\0\x01\0\0\0"));
}

#[tokio::test]
#[ignore = "requires the opt-in rebuilt Wasm"]
async fn real_worker_sends_initial_nla_on_the_accepted_native_stream() {
    let issuer = fixture_issuer();
    let mut previous_key = Vec::new();
    for confirm in [HYBRID, HYBRID_EX] {
        let proxies = Proxies::default();
        let (raw, fixture) = fixture_peer(&issuer);
        let (attempt, proof) = admit(&proxies, raw, NAME);
        let Fixture {
            mut remote,
            acceptor,
            client,
            expected_key,
            expected_fingerprint,
        } = fixture;
        assert_ne!(previous_key, expected_key, "independent peer keys");
        let server = tokio::spawn(async move {
            assert!(negotiate(&mut remote, &confirm).await);
            let mut tls = acceptor.accept(remote).await.unwrap();
            assert!(tls.get_ref().1.server_name().is_none());
            first_ts_request(&mut tls).await;
            tls.shutdown().await.unwrap();
            let mut extra = Vec::new();
            match tls.read_to_end(&mut extra).await {
                Ok(_) => {}
                Err(error) => assert_eq!(error.kind(), std::io::ErrorKind::UnexpectedEof),
            }
            assert_eq!(extra, b"", "no credential proof or desktop traffic");
        });

        let mut child = worker_process();
        let worker = join(child.stdout.take().unwrap(), WorkerPipe(child.stdin.take()));
        let report = tokio::spawn(child.wait_with_output());
        let (request, task) = driver(attempt, proof, client, worker);
        let request = soon(request).await.unwrap();
        assert_eq!(request.certificate().fingerprint, expected_fingerprint);
        assert_eq!(request.scope(), &scope());
        assert!(!server.is_finished(), "the peer waits for native approval");
        assert!(request.reply(&scope(), Ok(())));
        timeout(Duration::from_secs(40), async {
            let report = report.await.unwrap().unwrap();
            assert!(
                report.status.success(),
                "{}",
                String::from_utf8_lossy(&report.stderr)
            );
            let evidence: serde_json::Value = serde_json::from_slice(&report.stderr).unwrap();
            assert_eq!(evidence["active"], 0);
            assert_eq!(evidence["code"], 1, "EOF ends the real connection attempt");
            assert_eq!(
                evidence["state"][6], 0x0002000d,
                "original TLS EOF reaches the real FreeRDP PDU read before the activation deadline"
            );
            assert_eq!(evidence["state"][1], 1, "one synthetic credential install");
            assert_eq!(
                evidence["state"][3], confirm[15],
                "upstream selected protocol"
            );
            assert_eq!(evidence["state"][7], 0, "no worker socket attempt");
            let key = expected_key
                .iter()
                .map(|byte| format!("{byte:02x}"))
                .collect::<String>();
            assert_eq!(
                evidence["key"], key,
                "actual NLA caller's authenticated peer key"
            );
            server.await.unwrap();
            assert_eq!(task.await.unwrap(), Ok(()));
        })
        .await
        .expect("worker and original TLS peer must settle");
        previous_key = expected_key;
    }
}

#[tokio::test]
#[ignore = "requires the opt-in rebuilt Wasm"]
async fn real_worker_gets_no_auth_after_policy_refusal_non_nla_or_retirement() {
    for mode in ["refused", "non-nla", "retired"] {
        let proxies = Proxies::default();
        let (raw, fixture) = fixture();
        let (attempt, proof) = admit(&proxies, raw, NAME);
        let stop = attempt.stop_handle();
        let Fixture {
            client,
            remote,
            acceptor,
            expected_fingerprint,
            ..
        } = fixture;
        let mut confirm = HYBRID;
        if mode == "non-nla" {
            confirm[15] = 1;
        }
        // The peer uses only the server side of the fixture and cannot open another stream.
        let server = tokio::spawn(async move {
            let mut remote = remote;
            assert!(negotiate(&mut remote, &confirm).await);
            let mut bytes = Vec::new();
            if confirm[15] == 1 {
                remote.read_to_end(&mut bytes).await.unwrap();
            } else {
                let mut tls = acceptor.accept(remote).await.unwrap();
                match tls.read_to_end(&mut bytes).await {
                    Ok(_) => {}
                    Err(error) => assert_eq!(error.kind(), std::io::ErrorKind::UnexpectedEof),
                }
            }
            assert_eq!(bytes, b"");
        });
        let mut child = worker_process();
        let worker = join(child.stdout.take().unwrap(), WorkerPipe(child.stdin.take()));
        let (request, task) = driver(attempt, proof, client, worker);
        let result = match mode {
            "non-nla" => {
                assert!(soon(request).await.is_err());
                Err(Error::WithoutNla)
            }
            "refused" => {
                let request = soon(request).await.unwrap();
                assert_eq!(request.certificate().fingerprint, expected_fingerprint);
                assert!(request.reply(&scope(), Err("policy refused".into())));
                Err(Error::CertificateRefused("policy refused".into()))
            }
            _ => {
                let request = soon(request).await.unwrap();
                stop.stop();
                let _ = request.reply(&scope(), Ok(()));
                Err(Error::Revoked(Revocation::Stopped))
            }
        };
        assert_eq!(soon(task).await.unwrap(), result);
        soon(server).await.unwrap();
        let report = timeout(Duration::from_secs(40), child.wait_with_output())
            .await
            .unwrap()
            .unwrap();
        assert!(
            report.status.success(),
            "{}",
            String::from_utf8_lossy(&report.stderr)
        );
        let evidence: serde_json::Value = serde_json::from_slice(&report.stderr).unwrap();
        assert_eq!(evidence, serde_json::json!({ "cancelled": true }), "{mode}");
    }
}
