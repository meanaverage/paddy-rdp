use std::cell::Cell;
use std::collections::HashSet;
use std::future::{pending, ready};
use std::pin::Pin;
use std::sync::Mutex;
use std::time::Duration;

use tokio::io::{duplex, AsyncReadExt, AsyncWriteExt, DuplexStream};
use tokio::sync::oneshot;

use super::*;
use crate::transport::{open_direct, ownership_tests::poll_once, SshFuture, SshHost, SshRequest};

const PANE: Uuid = Uuid::from_u128(71);
const ORIGIN: &str = "https://engine.test";

struct Host(Mutex<Arc<dyn SshPage>>);

impl SshHost for Host {
    fn capture(&self, owner: &str) -> Arc<dyn SshPage> {
        assert!(
            matches!(owner, "main" | "main-2"),
            "unexpected workspace owner"
        );
        self.0.lock().unwrap().clone()
    }
}

struct NoSsh;

impl SshPage for NoSsh {
    fn connect(&self, _: u32, _: SshRequest) -> SshFuture {
        panic!("a different SSH page was used")
    }
}

struct SyntheticSsh(Mutex<Option<DuplexStream>>);

impl SshPage for SyntheticSsh {
    fn connect(&self, client: u32, request: SshRequest) -> SshFuture {
        assert_eq!(client, 42, "captured SSH handle");
        let SshRequest::Tcp { host, port } = request else {
            panic!("expected direct-tcpip");
        };
        assert_eq!(
            (host.as_str(), port),
            ("desktop.test", 3391),
            "captured SSH destination"
        );
        let stream = self.0.lock().unwrap().take().expect("only one SSH stream");
        Box::pin(async move { Ok(Box::new(stream) as _) })
    }
}

struct RefuseGateway;

impl gateway::Hooks for RefuseGateway {
    fn log(&self, _: String) {}

    fn check_certificate(
        &self,
        _: String,
        _: bool,
    ) -> Pin<Box<dyn Future<Output = Result<(), String>> + Send + '_>> {
        Box::pin(ready(Err("fixture gateway refusal".into())))
    }
}

fn page(proxies: &Proxies, owner: &str) -> PageReceipt {
    proxies.capture_page(owner.into(), &Host(Mutex::new(Arc::new(NoSsh))))
}

fn authorized_route() -> AuthorizedRoute {
    AuthorizedRoute {
        upstream: Upstream::SshTcp {
            client: 42,
            host: "desktop.test".into(),
            port: 3391,
        },
        server_name: ServerName::try_from("rdp-cert.test").unwrap(),
        gateway_owner: Arc::new(RefuseGateway),
    }
}

fn begin(proxies: &Proxies, page: PageReceipt, pane: Uuid) -> Attempt {
    Attempt::begin(
        proxies,
        page,
        pane,
        authorized_route(),
        &"https://engine.test:443/engine.html".parse().unwrap(),
    )
    .expect("expected registered attempt")
}

// This fixture supplies the native observation. Production has no issuer for this receipt.
fn peer(attempt: &Attempt) -> VerifiedPeer {
    VerifiedPeer {
        origin: ORIGIN.into(),
        generation: attempt.registration.0.generation.clone(),
    }
}

async fn finish(attempt: Attempt) -> Result<(), Error> {
    let proof = peer(&attempt);
    attempt.run(proof, |_| ready(Ok(()))).await
}

#[tokio::test]
async fn admitted_route_uses_captured_ssh_page_and_tls_name() {
    let proxies = Proxies::default();
    let (local, mut remote) = duplex(16);
    let host = Host(Mutex::new(Arc::new(SyntheticSsh(Mutex::new(Some(local))))));
    let receipt = proxies.capture_page("main".into(), &host);
    let attempt = begin(&proxies, receipt, PANE);
    let proof = peer(&attempt);
    *host.0.lock().unwrap() = Arc::new(NoSsh);
    remote.write_all(b"server").await.unwrap();
    let result = attempt
        .run(proof, |route| async move {
            assert_eq!(
                route.authorized.server_name,
                ServerName::try_from("rdp-cert.test").unwrap(),
                "captured certificate name"
            );
            let mut stream = open_direct(&route.authorized.upstream, Some(route.ssh.as_ref()))
                .await
                .unwrap();
            let mut server = [0; 6];
            stream.read_exact(&mut server).await.unwrap();
            assert_eq!(&server, b"server");
            stream.write_all(b"client").await.unwrap();
            Ok(())
        })
        .await;
    assert_eq!(result, Ok(()));
    let mut client = [0; 6];
    remote.read_exact(&mut client).await.unwrap();
    assert_eq!(&client, b"client");
}

#[tokio::test]
async fn gateway_route_retains_native_consent_owner_and_fixed_destination() {
    let proxies = Proxies::default();
    let mut route = authorized_route();
    let gateway_owner = route.gateway_owner.clone();
    route.upstream = Upstream::Gateway {
        via: Box::new(route.upstream),
        gateway: gateway::Address {
            host: "gateway.test".into(),
            port: 444,
        },
        account: gateway::Account {
            username: "fixture".into(),
            domain: None,
            password: String::new(),
        },
        target: gateway::Address {
            host: "desktop.test".into(),
            port: 3391,
        },
        client_name: "fixture".into(),
    };
    let attempt = Attempt::begin(
        &proxies,
        page(&proxies, "main"),
        PANE,
        route,
        &ORIGIN.parse().unwrap(),
    )
    .expect("expected registered gateway attempt");
    let proof = peer(&attempt);
    assert_eq!(
        attempt
            .run(proof, |route| async move {
                let route = route.authorized;
                assert!(
                    Arc::ptr_eq(&route.gateway_owner, &gateway_owner),
                    "gateway consent owner"
                );
                let Upstream::Gateway {
                    via,
                    gateway,
                    target,
                    ..
                } = route.upstream
                else {
                    panic!("expected captured gateway route");
                };
                assert!(matches!(*via, Upstream::SshTcp { client: 42, .. }));
                assert_eq!((gateway.host.as_str(), gateway.port), ("gateway.test", 444));
                assert_eq!((target.host.as_str(), target.port), ("desktop.test", 3391));
                Ok(())
            })
            .await,
        Ok(())
    );
}

#[tokio::test]
async fn different_origin_cannot_start_an_attempt() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let mut proof = peer(&attempt);
    proof.origin = "https://engine.test:444".into();
    assert_eq!(
        attempt.run(proof, |_| ready(Ok(()))).await,
        Err(Error::WrongPeer),
        "wrong isolated origin"
    );
}

#[tokio::test]
async fn reused_owner_and_pane_reject_a_stale_peer_receipt() {
    let proxies = Proxies::default();
    let old = begin(&proxies, page(&proxies, "main"), PANE);
    let old_peer = peer(&old);
    proxies.reset("main");
    let current = begin(&proxies, page(&proxies, "main"), PANE);
    assert_eq!(
        finish(old).await,
        Err(Error::Revoked(Revocation::PageRetired)),
        "owner retired before the first driver poll"
    );
    assert_eq!(
        current.run(old_peer, |_| ready(Ok(()))).await,
        Err(Error::WrongPeer),
        "stale isolated generation"
    );
}

#[tokio::test]
async fn mismatched_peer_is_rejected_without_disturbing_a_live_sibling() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let sibling = begin(&proxies, page(&proxies, "main"), Uuid::from_u128(72));
    let sibling_peer = peer(&sibling);
    let mismatched_peer = peer(&sibling);
    let (complete, completion) = oneshot::channel::<()>();
    let mut sibling_driver = Box::pin(sibling.run(sibling_peer, |_| async move {
        completion.await.unwrap();
        Ok(())
    }));
    assert!(
        poll_once(sibling_driver.as_mut()).await.is_pending(),
        "the sibling driver must be active when the other receipt is checked"
    );

    let entered = Cell::new(false);
    let rejected = attempt
        .run(mismatched_peer, |_| {
            entered.set(true);
            ready(Ok(()))
        })
        .await;
    assert!(!entered.get(), "mismatched receipt entered the driver");
    assert_eq!(rejected, Err(Error::WrongPeer));
    assert!(
        poll_once(sibling_driver.as_mut()).await.is_pending(),
        "rejecting the other receipt must leave the sibling running"
    );
    complete
        .send(())
        .expect("sibling driver still owns its gate");
    assert_eq!(
        tokio::time::timeout(Duration::from_secs(1), sibling_driver)
            .await
            .expect("sibling driver must finish after its gate opens"),
        Ok(())
    );

    let retry = begin(&proxies, page(&proxies, "main"), PANE);
    assert_eq!(finish(retry).await, Ok(()), "original pane can retry");
}

#[tokio::test]
async fn opaque_origin_does_not_replace_the_registered_attempt() {
    let proxies = Proxies::default();
    let active = begin(&proxies, page(&proxies, "main"), PANE);
    let candidate = Attempt::begin(
        &proxies,
        page(&proxies, "main"),
        PANE,
        authorized_route(),
        &"data:text/plain,engine".parse().unwrap(),
    );
    assert_eq!(
        candidate.err(),
        Some(FreeRdpViewRefusal::OpaqueOrigin),
        "opaque isolated origin"
    );
    assert_eq!(finish(active).await, Ok(()));
}

#[tokio::test]
async fn retired_page_receipt_cannot_register_over_a_reused_label() {
    let proxies = Proxies::default();
    let retired = page(&proxies, "main");
    proxies.reset("main");
    let current = begin(&proxies, page(&proxies, "main"), PANE);
    let candidate = Attempt::begin(
        &proxies,
        retired,
        PANE,
        authorized_route(),
        &ORIGIN.parse().unwrap(),
    );
    assert_eq!(
        candidate.err(),
        Some(FreeRdpViewRefusal::PageRetired),
        "stale workspace receipt"
    );
    assert_eq!(finish(current).await, Ok(()));
}

#[tokio::test]
async fn stopping_before_run_does_not_open_the_route() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let proof = peer(&attempt);
    attempt.stop_handle().stop();
    let opened = Cell::new(false);
    assert_eq!(
        attempt
            .run(proof, |_| {
                opened.set(true);
                ready(Ok(()))
            })
            .await,
        Err(Error::Revoked(Revocation::Stopped)),
        "stop before first driver poll"
    );
    assert!(!opened.get(), "revoked attempt must skip the driver");
}

#[tokio::test]
async fn stop_cancels_a_pending_attach() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let stop = attempt.stop_handle();
    let proof = peer(&attempt);
    let (attach, attached) = oneshot::channel::<()>();
    let mut drive = Box::pin(attempt.run(proof, |_| async move {
        attached.await.unwrap();
        Ok(())
    }));
    assert!(
        poll_once(drive.as_mut()).await.is_pending(),
        "attach gate must hold"
    );
    stop.stop();
    assert_eq!(
        tokio::time::timeout(Duration::from_secs(1), drive)
            .await
            .ok(),
        Some(Err(Error::Revoked(Revocation::Stopped))),
        "pending attach revoked"
    );
    assert!(attach.is_closed(), "pending attach was dropped");
}

#[tokio::test]
async fn page_retirement_drops_an_attached_stream_but_preserves_other_owners() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let other = begin(&proxies, page(&proxies, "main-2"), PANE);
    let proof = peer(&attempt);
    let (mut stream, mut remote) = duplex(16);
    let mut drive = Box::pin(attempt.run(proof, |_| async move {
        stream.write_all(b"attached").await.unwrap();
        pending::<()>().await;
        drop(stream);
        Ok(())
    }));
    assert!(
        poll_once(drive.as_mut()).await.is_pending(),
        "active relay must hold"
    );
    let mut attached = [0; 8];
    remote.read_exact(&mut attached).await.unwrap();
    assert_eq!(&attached, b"attached");
    proxies.reset("main");
    assert_eq!(
        tokio::time::timeout(Duration::from_secs(1), drive)
            .await
            .ok(),
        Some(Err(Error::Revoked(Revocation::PageRetired))),
        "page retired with attached transport"
    );
    assert_eq!(
        tokio::time::timeout(Duration::from_secs(1), remote.read(&mut attached))
            .await
            .expect("retired stream must reach EOF")
            .unwrap(),
        0,
        "route was closed"
    );
    assert_eq!(
        finish(other).await,
        Ok(()),
        "other owner survives retirement"
    );
}

#[tokio::test]
async fn replacement_revokes_pending_attach_and_stale_cleanup_cannot_stop_successor() {
    let proxies = Proxies::default();
    let old = begin(&proxies, page(&proxies, "main"), PANE);
    let sibling = begin(&proxies, page(&proxies, "main"), Uuid::from_u128(72));
    let stop_old = old.stop_handle();
    let proof = peer(&old);
    let mut drive = Box::pin(old.run(proof, |_| pending::<Result<(), Error>>()));
    assert!(
        poll_once(drive.as_mut()).await.is_pending(),
        "prior attach must hold"
    );
    let next = begin(&proxies, page(&proxies, "main"), PANE);
    stop_old.stop();
    assert_eq!(
        tokio::time::timeout(Duration::from_secs(1), drive)
            .await
            .ok(),
        Some(Err(Error::Revoked(Revocation::Replaced))),
        "old attach replaced"
    );
    assert_eq!(
        finish(next).await,
        Ok(()),
        "stale cleanup must keep successor"
    );
    assert_eq!(
        finish(sibling).await,
        Ok(()),
        "replacement must keep sibling pane"
    );
}

#[tokio::test]
async fn retirement_during_attach_completion_discards_the_result() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let proof = peer(&attempt);
    assert_eq!(
        attempt
            .run(proof, |_| {
                proxies.reset("main");
                ready(Ok(()))
            })
            .await,
        Err(Error::Revoked(Revocation::PageRetired)),
        "retirement wins over a ready result"
    );
}

#[tokio::test]
async fn stop_during_attach_completion_preserves_the_stop_reason() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let stop = attempt.stop_handle();
    let proof = peer(&attempt);
    assert_eq!(
        attempt
            .run(proof, |_| {
                stop.stop();
                ready(Ok(()))
            })
            .await,
        Err(Error::Revoked(Revocation::Stopped)),
        "a recorded stop takes precedence over channel closure"
    );
}

#[tokio::test]
async fn dropping_managed_state_during_driver_completion_discards_the_outcome() {
    for outcome in [Ok(()), Err(Error::Transport)] {
        let proxies = Proxies::default();
        let attempt = begin(&proxies, page(&proxies, "main"), PANE);
        let proof = peer(&attempt);
        let (complete, completion) = oneshot::channel::<()>();
        let completed = Cell::new(false);
        let mut driver = Box::pin(attempt.run(proof, |_| async {
            completion.await.unwrap();
            drop(proxies);
            completed.set(true);
            outcome
        }));
        assert!(
            poll_once(driver.as_mut()).await.is_pending(),
            "driver must wait for its completion gate"
        );
        complete.send(()).expect("completion gate is open");
        let result = tokio::time::timeout(Duration::from_secs(1), driver)
            .await
            .expect("driver completion must settle the attempt");
        assert!(completed.get(), "driver must reach its terminal outcome");
        assert_eq!(
            result,
            Err(Error::Revoked(Revocation::PageRetired)),
            "managed state shutdown must discard the driver's terminal outcome"
        );
    }
}

#[tokio::test]
async fn dropping_managed_state_before_run_skips_the_driver() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let proof = peer(&attempt);
    drop(proxies);

    let entered = Cell::new(false);
    let result = attempt
        .run(proof, |_| {
            entered.set(true);
            ready(Ok(()))
        })
        .await;
    assert!(!entered.get(), "retired attempt must skip the driver");
    assert_eq!(result, Err(Error::Revoked(Revocation::PageRetired)));
}

#[tokio::test]
async fn dropping_managed_state_retires_the_driver_without_retaining_the_proxy_table() {
    let proxies = Proxies::default();
    let table = Arc::downgrade(&proxies.table);
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let stop = attempt.stop_handle();
    let proof = peer(&attempt);
    let (attach_entered, entered) = oneshot::channel();
    let (attach, attached) = oneshot::channel::<()>();
    let driver = tokio::spawn(attempt.run(proof, |_| async move {
        attach_entered.send(()).unwrap();
        attached.await.unwrap();
        Ok(())
    }));
    tokio::time::timeout(Duration::from_secs(1), entered)
        .await
        .expect("driver must enter attach")
        .expect("driver must signal attach entry");
    assert!(!attach.is_closed(), "driver must still own the attach gate");

    drop(proxies);
    assert!(table.upgrade().is_none(), "proxy table must be released");
    let result = tokio::time::timeout(Duration::from_secs(1), driver)
        .await
        .expect("managed state shutdown must wake and settle the driver")
        .expect("driver task must join");
    assert_eq!(
        result,
        Err(Error::Revoked(Revocation::PageRetired)),
        "managed state shutdown must retire the driver"
    );
    assert!(
        attach.is_closed(),
        "cancelled driver released the attach gate"
    );
    stop.stop();
}

#[tokio::test]
async fn terminal_paths_release_the_registration() {
    let proxies = Proxies::default();
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let proof = peer(&attempt);
    assert_eq!(
        attempt.run(proof, |_| ready(Err(Error::Transport))).await,
        Err(Error::Transport),
        "native transport outcome"
    );
    assert!(
        proxies.table.lock().unwrap().free_rdp.0.is_empty(),
        "failed driver released the slot"
    );
    let attempt = begin(&proxies, page(&proxies, "main"), PANE);
    let proof = peer(&attempt);
    let mut drive = Box::pin(attempt.run(proof, |_| pending::<Result<(), Error>>()));
    assert!(poll_once(drive.as_mut()).await.is_pending());
    drop(drive);
    assert!(
        proxies.table.lock().unwrap().free_rdp.0.is_empty(),
        "dropped future released the slot"
    );
}

#[test]
fn dropping_the_view_lease_releases_its_slot_with_a_callback_still_queued() {
    let proxies = Proxies::default();
    let mut lease = proxies
        .capture_free_rdp_page("main")
        .register(PANE, &ORIGIN.parse().unwrap())
        .unwrap();
    let callback = lease.bind_child(FreeRdpNativeChild::mint()).unwrap();

    drop(lease);
    assert_eq!(
        *callback.generation.borrow(),
        Some(Revocation::Stopped),
        "the callback observes disposal of its own attempt"
    );
    assert!(
        proxies.table.lock().unwrap().free_rdp.0.is_empty(),
        "dropping the lease releases its slot"
    );
}

#[test]
fn owner_reset_removes_exactly_its_view_slots() {
    let proxies = Proxies::default();
    let origin = ORIGIN.parse().unwrap();
    let first = proxies
        .capture_free_rdp_page("main")
        .register(PANE, &origin)
        .unwrap();
    let second = proxies
        .capture_free_rdp_page("main")
        .register(Uuid::from_u128(72), &origin)
        .unwrap();
    let sibling = proxies
        .capture_free_rdp_page("main-2")
        .register(PANE, &origin)
        .unwrap();

    proxies.reset("main");

    let slots: HashSet<_> = proxies
        .table
        .lock()
        .unwrap()
        .free_rdp
        .0
        .keys()
        .cloned()
        .collect();
    assert!(
        !slots.contains(&first.registration.0.pane),
        "reset removes the first pane slot"
    );
    assert!(
        !slots.contains(&second.registration.0.pane),
        "reset removes the second pane slot"
    );
    assert_eq!(slots.len(), 1, "only the sibling workspace slot remains");
    assert!(slots.contains(&sibling.registration.0.pane));
}

#[test]
fn shutdown_retires_views_while_a_stop_holds_the_table() {
    let proxies = Proxies::default();
    let origin = ORIGIN.parse().unwrap();
    let mut first = proxies
        .capture_free_rdp_page("main")
        .register(PANE, &origin)
        .unwrap();
    let mut second = proxies
        .capture_free_rdp_page("main-2")
        .register(PANE, &origin)
        .unwrap();
    let first_child = FreeRdpNativeChild::mint();
    let first_binding = first.bind_child(first_child.clone()).unwrap();
    let second_child = FreeRdpNativeChild::mint();
    let second_binding = second.bind_child(second_child.clone()).unwrap();
    // Hold the same strong reference that Stop::stop takes before locking the table.
    let table = first.registration.0.table.upgrade().unwrap();

    drop(proxies);

    assert_eq!(
        first.ready(&first_binding, &first_child, &origin),
        Err(FreeRdpViewRefusal::PageRetired),
        "shutdown retires the first lease even while the table stays alive"
    );
    assert_eq!(
        second.ready(&second_binding, &second_child, &origin),
        Err(FreeRdpViewRefusal::PageRetired),
        "shutdown retires the lease in the other workspace too"
    );
    assert!(
        table.lock().unwrap().free_rdp.0.is_empty(),
        "shutdown removes all view slots from the retained table"
    );
    for binding in [&first_binding, &second_binding] {
        assert_eq!(
            *binding.generation.borrow(),
            Some(Revocation::PageRetired),
            "shutdown publishes retirement before each sender drops"
        );
    }
}

#[test]
fn shutdown_retires_views_even_if_the_table_is_poisoned() {
    let proxies = Proxies::default();
    let origin = ORIGIN.parse().unwrap();
    let mut lease = proxies
        .capture_free_rdp_page("main")
        .register(PANE, &origin)
        .unwrap();
    let child = FreeRdpNativeChild::mint();
    let binding = lease.bind_child(child.clone()).unwrap();
    let table = lease.registration.0.table.upgrade().unwrap();
    let _ = std::panic::catch_unwind(|| {
        let _guard = table.lock().unwrap();
        panic!("fixture poisons the table lock");
    });

    drop(proxies);

    assert_eq!(
        lease.ready(&binding, &child, &origin),
        Err(FreeRdpViewRefusal::PageRetired),
        "shutdown still publishes retirement after a table lock is poisoned"
    );
}

#[test]
fn readiness_refuses_a_closed_channel_without_a_published_reason() {
    let proxies = Proxies::default();
    let origin = ORIGIN.parse().unwrap();
    let mut lease = proxies
        .capture_free_rdp_page("main")
        .register(PANE, &origin)
        .unwrap();
    let child = FreeRdpNativeChild::mint();
    let binding = lease.bind_child(child.clone()).unwrap();
    let sender = proxies
        .table
        .lock()
        .unwrap()
        .free_rdp
        .0
        .remove(&lease.registration.0.pane)
        .unwrap();
    drop(sender);

    assert_eq!(
        lease.ready(&binding, &child, &origin),
        Err(FreeRdpViewRefusal::PageRetired),
        "a bare channel close retires the lease"
    );
}
