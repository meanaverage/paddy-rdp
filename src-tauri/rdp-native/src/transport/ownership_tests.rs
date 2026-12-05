use super::*;
use futures_util::FutureExt;
use serde_json::{json, Value};
use std::thread;
use tauri::test::{
    get_ipc_response, mock_builder, mock_context, noop_assets, MockRuntime, INVOKE_KEY,
};
use tauri::{Manager, WebviewWindow, WebviewWindowBuilder};

fn request(command: &str, body: Value) -> tauri::webview::InvokeRequest {
    tauri::webview::InvokeRequest {
        cmd: command.into(),
        callback: tauri::ipc::CallbackFn(0),
        error: tauri::ipc::CallbackFn(1),
        url: if cfg!(any(windows, target_os = "android")) {
            "http://tauri.localhost"
        } else {
            "tauri://localhost"
        }
        .parse()
        .unwrap(),
        body: body.into(),
        headers: Default::default(),
        invoke_key: INVOKE_KEY.into(),
    }
}

fn invoke(view: &WebviewWindow<MockRuntime>, command: &str, body: Value) -> Result<Value, Value> {
    get_ipc_response(view, request(command, body)).map(|body| body.deserialize().unwrap())
}

pub(super) async fn poll_once<F: std::future::Future>(mut future: Pin<&mut F>) -> Poll<F::Output> {
    std::future::poll_fn(|cx| Poll::Ready(future.as_mut().poll(cx))).await
}

// Only the listener is replaced. The real dispatcher decodes the page wire arguments,
// registers the proxy and settles its questions through the ordinary Tauri commands.
fn app() -> tauri::App<MockRuntime> {
    app_with_listener(true, |_| async {
        let listener = tokio::spawn(std::future::pending::<()>()).abort_handle();
        Ok((1234, listener))
    })
}

fn app_with_listener<F, Fut>(manage_proxies: bool, listen: F) -> tauri::App<MockRuntime>
where
    F: Fn(Arc<Proxy>) -> Fut + Send + Sync + 'static,
    Fut: std::future::Future<Output = Result<Listener, String>> + Send + 'static,
{
    let listen = Arc::new(listen);
    let mut builder = mock_builder();
    if manage_proxies {
        builder = builder.manage(Proxies::default());
    }
    builder
        .invoke_handler(move |invoke| {
            if invoke.message.command() == "rdp_proxy_start" {
                let listen = listen.clone();
                start_proxy_with(invoke, move |proxy| listen(proxy));
                return true;
            }
            let commands: fn(Invoke<MockRuntime>) -> bool =
                tauri::generate_handler![rdp_proxy_answer, rdp_proxy_stats, rdp_proxy_close];
            commands(invoke)
        })
        .build(mock_context(noop_assets()))
        .unwrap()
}

struct FixtureHost<F>(F);

impl<F: Fn(&str) -> Arc<dyn SshPage> + Send + Sync> SshHost for FixtureHost<F> {
    fn capture(&self, owner: &str) -> Arc<dyn SshPage> {
        (self.0)(owner)
    }
}

#[derive(Default)]
struct FixturePage {
    calls: Mutex<Vec<(u32, String)>>,
    retired: AtomicBool,
}

impl SshPage for FixturePage {
    fn connect(&self, client: u32, request: SshRequest) -> SshFuture {
        let request = match request {
            SshRequest::Tcp { host, port } => format!("tcp:{host}:{port}"),
            SshRequest::Exec { command } => format!("exec:{command}"),
        };
        self.calls.lock().unwrap().push((client, request));
        let retired = self.retired.load(Ordering::Relaxed);
        Box::pin(async move {
            if retired {
                Err("fixture page retired".into())
            } else {
                Ok(Box::new(tokio::io::empty()) as Box<dyn Duplex>)
            }
        })
    }
}

fn start_from(view: &WebviewWindow<MockRuntime>) -> Result<Value, Value> {
    invoke(
        view,
        "rdp_proxy_start",
        json!({"autologon": true, "serverName": "fixture.invalid", "events": "__CHANNEL__:1"}),
    )
}

#[tokio::test]
async fn only_the_issuing_page_settles_its_pending_decision() {
    let app = app();
    app.manage(Host(Arc::new(FixtureHost(|_: &str| -> Arc<dyn SshPage> {
        Arc::new(FixturePage::default())
    }))));
    let owner = WebviewWindowBuilder::new(&app, "first", Default::default())
        .build()
        .unwrap();
    let other = WebviewWindowBuilder::new(&app, "second", Default::default())
        .build()
        .unwrap();
    let proxies = app.state::<Proxies>();
    let started = start_from(&owner).unwrap();
    let token = started["token"].as_str().unwrap();
    assert_eq!(token.len(), 48);
    assert!(token.bytes().all(|byte| byte.is_ascii_hexdigit()));
    assert_eq!(
        started,
        json!({"id": 1, "url": format!("ws://127.0.0.1:1234/{token}"), "token": token})
    );
    let id = 1;
    let proxy = proxies
        .table
        .lock()
        .unwrap()
        .owned("first", id)
        .unwrap()
        .proxy
        .clone();
    assert!(proxy.autologon);
    assert_eq!(proxy.server_name.as_deref(), Some("fixture.invalid"));
    proxy.bytes_in.store(11, Ordering::Relaxed);
    proxy.bytes_out.store(17, Ordering::Relaxed);
    let mut pending =
        std::pin::pin!(proxy.check_certificate("fixture".into(), false, String::new(), false));
    assert!(poll_once(pending.as_mut()).await.is_pending());
    let missing = json!(format!("no RDP proxy {id}"));
    let decision = json!({"id": id, "request": 1, "value": null, "error": "fixture declined"});
    assert_eq!(
        invoke(&other, "rdp_proxy_answer", decision.clone()),
        Err(missing.clone()),
        "foreign reply must leave the decision pending"
    );
    assert!(
        poll_once(pending.as_mut()).await.is_pending(),
        "foreign reply must not consume the pending decision"
    );
    assert_eq!(
        invoke(&other, "rdp_proxy_stats", json!({"id": id})),
        Err(missing.clone()),
        "stats belong to the issuing page"
    );
    assert_eq!(
        invoke(&other, "rdp_proxy_close", json!({"id": id})),
        Ok(Value::Null)
    );
    assert_eq!(
        invoke(&owner, "rdp_proxy_stats", json!({"id": id})),
        Ok(json!({"bytesIn":11,"bytesOut":17})),
        "foreign close must preserve the proxy"
    );
    let mut second = std::pin::pin!(proxy.check_certificate(
        "second fixture".into(),
        true,
        String::new(),
        false
    ));
    assert!(poll_once(second.as_mut()).await.is_pending());
    assert_eq!(
        invoke(
            &owner,
            "rdp_proxy_answer",
            json!({"id": id, "request": 2, "value": null})
        ),
        Ok(Value::Null)
    );
    assert!(
        poll_once(pending.as_mut()).await.is_pending(),
        "answering request 2 must leave request 1 pending"
    );
    assert_eq!(
        second.now_or_never(),
        Some(Ok(())),
        "request 2 must receive its approval"
    );
    assert_eq!(
        invoke(&owner, "rdp_proxy_answer", decision.clone()),
        Ok(Value::Null),
        "owner reply must succeed"
    );
    assert_eq!(pending.now_or_never(), Some(Err("fixture declined".into())));
    assert_eq!(
        invoke(&owner, "rdp_proxy_answer", decision),
        Err(json!("no pending RDP request 1")),
        "a decision can settle only once"
    );
    {
        let mut cancelled = std::pin::pin!(proxy.upstream());
        assert!(poll_once(cancelled.as_mut()).await.is_pending());
    }
    assert_eq!(
        invoke(&owner, "rdp_proxy_answer", json!({"id":id,"request":3})),
        Err(json!("no pending RDP request 3")),
        "a cancelled waiter cannot accept an answer"
    );
    assert_eq!(
        invoke(&owner, "rdp_proxy_close", json!({"id": id})),
        Ok(Value::Null)
    );
    assert_eq!(
        invoke(&owner, "rdp_proxy_stats", json!({"id": id})),
        Err(missing),
        "owner close must retire the proxy"
    );
}

#[test]
fn reset_between_receipt_and_registration_refuses_the_start() {
    let listen_calls = Arc::new(AtomicUsize::new(0));
    let counted = listen_calls.clone();
    let app = app_with_listener(true, move |_| {
        let counted = counted.clone();
        async move {
            counted.fetch_add(1, Ordering::Relaxed);
            let listener = tokio::spawn(std::future::pending::<()>()).abort_handle();
            Ok((1234, listener))
        }
    });
    let window = WebviewWindowBuilder::new(&app, "first", Default::default())
        .build()
        .unwrap();
    let captures = Arc::new(Mutex::new(Vec::new()));
    let observed = captures.clone();
    let handle = app.handle().clone();
    // Reset after the proxy receipt and before its worker can run, on the first start only.
    app.manage(Host(Arc::new(FixtureHost(
        move |label: &str| -> Arc<dyn SshPage> {
            let mut captures = observed.lock().unwrap();
            captures.push((label.to_owned(), thread::current().id()));
            if captures.len() == 1 {
                handle.state::<Proxies>().reset(label);
            }
            Arc::new(FixturePage::default())
        },
    ))));
    let stale = start_from(&window);
    assert_eq!(
        *captures.lock().unwrap(),
        vec![("first".into(), thread::current().id())],
        "capture must run at receipt on the dispatching thread"
    );
    assert_eq!(
        stale,
        Err(json!("RDP proxy's page has gone")),
        "a start from the retired generation must be refused"
    );
    assert_eq!(
        listen_calls.load(Ordering::Relaxed),
        0,
        "a start already retired before listen must not bind a listener"
    );
    assert_eq!(start_from(&window).unwrap()["id"], 1);
    assert_eq!(listen_calls.load(Ordering::Relaxed), 1);
}

#[tokio::test]
async fn reset_during_listen_refuses_registration_and_aborts_listener() {
    let listen_calls = Arc::new(AtomicUsize::new(0));
    let counted = listen_calls.clone();
    let (aborted_tx, aborted_rx) = oneshot::channel::<()>();
    let aborted_tx = Arc::new(Mutex::new(Some(aborted_tx)));
    let handle_slot: Arc<Mutex<Option<tauri::AppHandle<MockRuntime>>>> = Arc::new(Mutex::new(None));
    let handle_in_listen = handle_slot.clone();
    let app = app_with_listener(true, move |_| {
        let counted = counted.clone();
        let aborted_tx = aborted_tx.clone();
        let handle_in_listen = handle_in_listen.clone();
        async move {
            counted.fetch_add(1, Ordering::Relaxed);
            handle_in_listen
                .lock()
                .unwrap()
                .as_ref()
                .unwrap()
                .state::<Proxies>()
                .reset("first");
            let guard = aborted_tx.lock().unwrap().take();
            let listener = tokio::spawn(async move {
                let _guard = guard;
                std::future::pending::<()>().await;
            })
            .abort_handle();
            Ok((1234, listener))
        }
    });
    *handle_slot.lock().unwrap() = Some(app.handle().clone());
    app.manage(Host(Arc::new(FixtureHost(|_: &str| -> Arc<dyn SshPage> {
        Arc::new(FixturePage::default())
    }))));
    let window = WebviewWindowBuilder::new(&app, "first", Default::default())
        .build()
        .unwrap();
    assert_eq!(
        start_from(&window),
        Err(json!("RDP proxy's page has gone")),
        "a reset racing with listen must still refuse registration"
    );
    assert_eq!(listen_calls.load(Ordering::Relaxed), 1);
    assert!(app
        .state::<Proxies>()
        .table
        .lock()
        .unwrap()
        .running
        .is_empty());
    assert!(
        tokio::time::timeout(Duration::from_secs(2), aborted_rx)
            .await
            .expect("aborted listener must drop promptly")
            .is_err(),
        "refused registration must abort the listener task"
    );
}

#[test]
fn start_without_managed_state_rejects_without_panicking() {
    let no_proxies = app_with_listener(false, |_| async {
        let listener = tokio::spawn(std::future::pending::<()>()).abort_handle();
        Ok((1234, listener))
    });
    let window = WebviewWindowBuilder::new(&no_proxies, "first", Default::default())
        .build()
        .unwrap();
    assert_eq!(
        start_from(&window),
        Err(json!("RDP proxy state is not managed")),
        "missing Proxies state must reject without panicking"
    );

    let no_host = app();
    let window = WebviewWindowBuilder::new(&no_host, "first", Default::default())
        .build()
        .unwrap();
    assert_eq!(
        start_from(&window),
        Err(json!("RDP SSH host state is not managed")),
        "missing Host state must reject without panicking"
    );
}

#[test]
fn reset_and_close_drop_ssh_page_without_holding_proxy_table_lock() {
    struct LockCheckingPage {
        handle: tauri::AppHandle<MockRuntime>,
        unlocked_drops: Arc<AtomicUsize>,
        locked_drops: Arc<AtomicUsize>,
    }

    impl SshPage for LockCheckingPage {
        fn connect(&self, _client: u32, _request: SshRequest) -> SshFuture {
            Box::pin(async { Err("unused".into()) })
        }
    }

    impl Drop for LockCheckingPage {
        fn drop(&mut self) {
            if self.handle.state::<Proxies>().table.try_lock().is_ok() {
                self.unlocked_drops.fetch_add(1, Ordering::Relaxed);
            } else {
                self.locked_drops.fetch_add(1, Ordering::Relaxed);
            }
        }
    }

    let app = app();
    let unlocked_drops = Arc::new(AtomicUsize::new(0));
    let locked_drops = Arc::new(AtomicUsize::new(0));
    let handle = app.handle().clone();
    let unlocked = unlocked_drops.clone();
    let locked = locked_drops.clone();
    app.manage(Host(Arc::new(FixtureHost(
        move |_: &str| -> Arc<dyn SshPage> {
            Arc::new(LockCheckingPage {
                handle: handle.clone(),
                unlocked_drops: unlocked.clone(),
                locked_drops: locked.clone(),
            })
        },
    ))));
    let owner = WebviewWindowBuilder::new(&app, "first", Default::default())
        .build()
        .unwrap();

    assert_eq!(start_from(&owner).unwrap()["id"], 1);
    assert_eq!(
        invoke(&owner, "rdp_proxy_close", json!({"id": 1})),
        Ok(Value::Null)
    );
    assert_eq!(
        (
            unlocked_drops.load(Ordering::Relaxed),
            locked_drops.load(Ordering::Relaxed)
        ),
        (1, 0),
        "rdp_proxy_close must release proxy table lock before dropping Running"
    );

    assert_eq!(start_from(&owner).unwrap()["id"], 2);
    app.state::<Proxies>().reset("first");
    assert_eq!(
        (
            unlocked_drops.load(Ordering::Relaxed),
            locked_drops.load(Ordering::Relaxed)
        ),
        (2, 0),
        "Proxies::reset must release proxy table lock before dropping Running"
    );
}

#[tokio::test]
async fn route_answers_keep_the_native_page_captured_at_start() {
    let app = app();
    let owner = WebviewWindowBuilder::new(&app, "first", Default::default())
        .build()
        .unwrap();
    let other = WebviewWindowBuilder::new(&app, "second", Default::default())
        .build()
        .unwrap();
    let first_page = Arc::new(FixturePage::default());
    let replacement = Arc::new(FixturePage::default());
    let current = Arc::new(Mutex::new(first_page.clone()));
    let selected = current.clone();
    let second_page = Arc::new(FixturePage::default());
    app.manage(Host(Arc::new(FixtureHost(
        move |label: &str| -> Arc<dyn SshPage> {
            if label == "first" {
                selected.lock().unwrap().clone()
            } else {
                second_page.clone()
            }
        },
    ))));
    let proxies = app.state::<Proxies>();
    start_from(&owner).unwrap();
    start_from(&other).unwrap();
    let proxy = proxies
        .table
        .lock()
        .unwrap()
        .owned("first", 1)
        .unwrap()
        .proxy
        .clone();
    *current.lock().unwrap() = replacement.clone();

    for (request, route) in [
        (
            1,
            json!({"kind":"sshTcp","client":17,"host":"server.invalid","port":3389}),
        ),
        (
            2,
            json!({"kind":"sshExec","client":23,"command":"fixture command"}),
        ),
        (3, json!({"kind":"tcp","host":"direct.invalid","port":42})),
        (
            4,
            json!({"kind":"process","program":"fixture","args":["argument"]}),
        ),
    ] {
        let mut pending = std::pin::pin!(proxy.upstream());
        assert!(poll_once(pending.as_mut()).await.is_pending());
        if request == 1 {
            assert_eq!(
                invoke(
                    &other,
                    "rdp_proxy_answer",
                    json!({"id":1,"request":1,"value":null})
                ),
                Err(json!("no RDP proxy 1"))
            );
            assert!(
                poll_once(pending.as_mut()).await.is_pending(),
                "foreign completion must preserve the upstream waiter"
            );
        }
        invoke(
            &owner,
            "rdp_proxy_answer",
            json!({"id":1,"request":request,"value":route}),
        )
        .unwrap();
        let (number, upstream) = pending.await.unwrap();
        assert_eq!(number, request);
        match upstream {
            Upstream::Tcp { host, port } => {
                assert_eq!((host.as_str(), port), ("direct.invalid", 42))
            }
            Upstream::Process { program, args } => assert_eq!(
                (program.as_str(), args),
                ("fixture", vec!["argument".to_owned()])
            ),
            _ => {
                assert_eq!(
                    open_direct(&upstream, None).await.err().as_deref(),
                    Some("no SSH here")
                );
                assert_eq!(
                    open_upstream(&proxy, number, &upstream).await.err(),
                    None,
                    "managed route must receive the captured page"
                );
            }
        }
    }
    assert_eq!(
        *first_page.calls.lock().unwrap(),
        vec![
            (17, "tcp:server.invalid:3389".into()),
            (23, "exec:fixture command".into())
        ]
    );

    let mut cert =
        std::pin::pin!(proxy.check_certificate("fixture".into(), true, String::new(), false));
    assert!(poll_once(cert.as_mut()).await.is_pending());
    invoke(
        &owner,
        "rdp_proxy_answer",
        json!({"id":1,"request":5,"value":null}),
    )
    .unwrap();
    assert_eq!(cert.await, Ok(()));

    // The route was answered before reset. Even a delayed managed callback holds the retired page.
    let mut accepted = std::pin::pin!(proxy.upstream());
    assert!(poll_once(accepted.as_mut()).await.is_pending());
    let gateway = json!({"kind":"gateway","via":{"kind":"sshTcp","client":31,"host":"gateway.invalid","port":443},
        "gateway":{"host":"gateway.invalid","port":443}, "target":{"host":"target.invalid","port":3389},
        "account":{"username":"fixture","password":"","domain":""}});
    invoke(
        &owner,
        "rdp_proxy_answer",
        json!({"id":1,"request":6,"value":gateway}),
    )
    .unwrap();
    let (number, route) = accepted.await.unwrap();
    let mut outstanding = std::pin::pin!(proxy.upstream());
    assert!(poll_once(outstanding.as_mut()).await.is_pending());
    first_page.retired.store(true, Ordering::Relaxed);
    proxies.reset("first");
    assert_eq!(
        outstanding.await.err().as_deref(),
        Some("the page did not answer"),
        "reset must retire pending replies"
    );
    assert_eq!(start_from(&owner).unwrap()["id"], 3);
    assert_eq!(
        invoke(&owner, "rdp_proxy_answer", json!({"id":1,"request":7})),
        Err(json!("no RDP proxy 1"))
    );
    assert_eq!(
        invoke(&other, "rdp_proxy_stats", json!({"id":2})),
        Ok(json!({"bytesIn":0,"bytesOut":0}))
    );
    assert_eq!(
        open_upstream(&proxy, number, &route).await.err().as_deref(),
        Some("fixture page retired"),
        "gateway must resolve through the captured page"
    );
    assert_eq!(
        first_page.calls.lock().unwrap().last(),
        Some(&(31, "tcp:gateway.invalid:443".into()))
    );
    assert!(replacement.calls.lock().unwrap().is_empty());
}
