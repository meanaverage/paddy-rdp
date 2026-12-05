use paddy_rdp_native::{
    FreeRdpChildBinding, FreeRdpNativeChild, FreeRdpViewLease, FreeRdpViewRefusal as Refusal,
    Proxies,
};
use tauri::Url;
use uuid::Uuid;

const PANE: Uuid = Uuid::from_u128(7);
const ENGINE: &str = "http://127.0.0.1:39201/engine.html";

fn url(value: &str) -> Url {
    value.parse().unwrap()
}

fn register(proxies: &Proxies, owner: &str, pane: Uuid) -> FreeRdpViewLease {
    proxies
        .capture_free_rdp_page(owner)
        .register(pane, &url(ENGINE))
        .unwrap()
}

fn bind(lease: &mut FreeRdpViewLease) -> (FreeRdpChildBinding, FreeRdpNativeChild) {
    let sender = FreeRdpNativeChild::mint();
    let binding = lease
        .bind_child(sender.clone())
        .expect("a newly registered lease accepts its first native child");
    (binding, sender)
}

#[test]
fn only_the_bound_child_can_report_readiness_once() {
    let proxies = Proxies::default();
    let mut lease = register(&proxies, "main", PANE);
    let mut sibling = register(&proxies, "main", Uuid::from_u128(8));
    let (binding, sender) = bind(&mut lease);
    let (sibling_binding, sibling_sender) = bind(&mut sibling);
    let observed = url(ENGINE);

    assert_eq!(
        lease.bind_child(sibling_sender.clone()).err(),
        Some(Refusal::AlreadyBound),
        "a second child cannot bind to the same lease"
    );
    assert_eq!(
        lease.ready(&binding, &sibling_sender, &observed),
        Err(Refusal::WrongChild),
        "a sibling native instance at the same URL cannot qualify this pane"
    );
    assert_eq!(
        lease.ready(&binding, &sender, &observed),
        Ok(()),
        "the original child can qualify after a refusal"
    );
    assert_eq!(
        lease.ready(&binding, &sender, &observed),
        Err(Refusal::AlreadyReady),
        "duplicate native completion cannot qualify twice"
    );
    assert_eq!(
        lease.bind_child(sender.clone()).err(),
        Some(Refusal::AlreadyBound),
        "a ready pane cannot bind again"
    );
    assert_eq!(
        sibling.ready(&sibling_binding, &sibling_sender, &observed),
        Ok(()),
        "the sibling retains its own registration"
    );
}

#[test]
fn readiness_requires_the_exact_tuple_origin() {
    let proxies = Proxies::default();
    let mut lease = register(&proxies, "main", PANE);
    let (binding, sender) = bind(&mut lease);

    for wrong in [
        "http://127.0.0.1:39202/engine.html",
        "https://127.0.0.1:39201/engine.html",
        "http://localhost:39201/engine.html",
        "data:text/plain,engine",
    ] {
        assert_eq!(
            lease.ready(&binding, &sender, &url(wrong)),
            Err(Refusal::WrongOrigin),
            "mismatched observed origin {wrong}"
        );
    }
    assert_eq!(
        lease.ready(
            &binding,
            &sender,
            &url("http://127.0.0.1:39201/reloaded.html?mode=isolated#ready"),
        ),
        Ok(()),
        "path and query changes at the same tuple origin qualify"
    );
}

#[test]
fn invalid_registration_preserves_the_current_pane() {
    let proxies = Proxies::default();
    let stale_page = proxies.capture_free_rdp_page("main");
    proxies.reset("main");
    let mut current = register(&proxies, "main", PANE);

    assert_eq!(
        stale_page.register(PANE, &url(ENGINE)).err(),
        Some(Refusal::PageRetired),
        "a captured page cannot register after owner reuse"
    );
    assert_eq!(
        proxies
            .capture_free_rdp_page("main")
            .register(PANE, &url("itabby-view://engine/"))
            .err(),
        Some(Refusal::OpaqueOrigin),
        "an opaque origin cannot replace the current attempt"
    );
    let (binding, sender) = bind(&mut current);
    assert_eq!(current.ready(&binding, &sender, &url(ENGINE)), Ok(()));
}

#[test]
fn close_and_cancellation_refuse_late_delivery() {
    let proxies = Proxies::default();
    let mut cancelled = register(&proxies, "main", PANE);
    cancelled.stop();
    assert_eq!(
        cancelled.bind_child(FreeRdpNativeChild::mint()).err(),
        Some(Refusal::Stopped),
        "a native child returned after cancellation cannot bind"
    );

    let mut closed = register(&proxies, "main", PANE);
    let (binding, sender) = bind(&mut closed);
    assert_eq!(closed.ready(&binding, &sender, &url(ENGINE)), Ok(()));
    closed.stop();
    assert_eq!(
        closed.ready(&binding, &sender, &url(ENGINE)),
        Err(Refusal::Stopped),
        "a queued readiness delivered after close cannot qualify"
    );
    let mut next = register(&proxies, "main", PANE);
    drop(closed);
    drop(cancelled);
    let (next_binding, next_sender) = bind(&mut next);
    assert_eq!(
        next.ready(&next_binding, &next_sender, &url(ENGINE)),
        Ok(())
    );
}

#[test]
fn stop_after_binding_refuses_first_readiness() {
    let proxies = Proxies::default();
    let mut lease = register(&proxies, "main", PANE);
    let (binding, sender) = bind(&mut lease);

    lease.stop();

    assert_eq!(
        lease.ready(&binding, &sender, &url(ENGINE)),
        Err(Refusal::Stopped),
        "stopping a bound lease refuses its first readiness callback"
    );
}

#[test]
fn replacement_refuses_the_old_binding_and_leaves_the_successor_live() {
    let proxies = Proxies::default();
    let mut old = register(&proxies, "main", PANE);
    let (old_binding, old_sender) = bind(&mut old);
    let mut next = register(&proxies, "main", PANE);
    let (next_binding, next_sender) = bind(&mut next);
    let observed = url(ENGINE);

    assert_eq!(
        old.ready(&old_binding, &old_sender, &observed),
        Err(Refusal::Replaced),
        "replacement revokes the old attempt"
    );
    assert_eq!(
        next.ready(&old_binding, &old_sender, &observed),
        Err(Refusal::StaleAttempt),
        "delivery of the original binding to a reused pane cannot admit it"
    );
    old.stop();
    drop(old);
    assert_eq!(
        next.ready(&next_binding, &next_sender, &observed),
        Ok(()),
        "successor can still qualify after stale cleanup"
    );
}

#[test]
fn reset_retires_only_its_owner_and_late_delivery_keeps_its_refusal() {
    let proxies = Proxies::default();
    let mut old = register(&proxies, "main", PANE);
    let mut second = register(&proxies, "main", Uuid::from_u128(8));
    let mut other = register(&proxies, "main-2", PANE);
    let (old_binding, old_sender) = bind(&mut old);
    let (second_binding, second_sender) = bind(&mut second);
    let (other_binding, other_sender) = bind(&mut other);
    proxies.reset("main");
    let observed = url(ENGINE);

    assert_eq!(
        old.ready(&old_binding, &old_sender, &observed),
        Err(Refusal::PageRetired),
        "reset retires the original owner's lease"
    );
    assert_eq!(
        second.ready(&second_binding, &second_sender, &observed),
        Err(Refusal::PageRetired),
        "reset retires the owner's second lease too"
    );
    let mut next = register(&proxies, "main", PANE);
    let (next_binding, next_sender) = bind(&mut next);
    drop(old);
    assert_eq!(
        next.ready(&old_binding, &old_sender, &observed),
        Err(Refusal::StaleAttempt),
        "a callback delivered after the old lease drops cannot qualify the reused pane"
    );
    assert_eq!(next.ready(&next_binding, &next_sender, &observed), Ok(()));
    assert_eq!(
        other.ready(&other_binding, &other_sender, &observed),
        Ok(()),
        "reset leaves another owner's identical pane key live"
    );
}

#[test]
fn dropping_managed_state_refuses_readiness_even_without_an_explicit_reset() {
    let proxies = Proxies::default();
    let mut lease = register(&proxies, "main", PANE);
    let (binding, sender) = bind(&mut lease);
    drop(proxies);

    assert_eq!(
        lease.ready(&binding, &sender, &url(ENGINE)),
        Err(Refusal::PageRetired),
        "shutdown closes the attempt channel before delivery"
    );
}
