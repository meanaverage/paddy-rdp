# Paddy RDP

Paddy's trusted core component for remote desktops: IronRDP in the webview, native TCP/TLS and RD Gateway transport, shared drives, and portable Rust policy cores. This repository is separate from the classic Tabby extension at [meanaverage/tabby-rdp](https://github.com/meanaverage/tabby-rdp). The internal package name remains `tabby-rdp` for compatibility with stored configuration and the host module registry.

Paddy pins this repository as a submodule at `components/paddy-rdp` and includes it by default. This is a source/build boundary; it is not yet a downloadable sandboxed plugin. Installation and updates still come from Paddy. The native transport accepts an explicit `SshHost` interface, so this repository cannot look up Paddy's SSH sessions itself. The host dispatches `rdp_proxy_start` directly after its trusted-webview check. At receipt, `SshHost::capture(owner)` supplies the SSH page for that webview. Its `SshPage::connect` resolves managed streams against that lifetime. The host calls `Proxies::reset(owner)` when the page retires. Reset drops its pending replies and invalidates queued starts, including when another page reuses the label.

The trusted host can capture a workspace page with `Proxies::capture_free_rdp_page` and register a FreeRDP view lease before creating the isolated child. The lease accepts readiness once, using the original child binding, a live native child observation and the exact tuple origin. The host owns the child and its asset listener. Stopping or dropping the lease, replacing the pane or resetting the workspace retires that registration.

The private FreeRDP transport owner captures the route, certificate name, SSH page and gateway consent owner. Its driver requires a verified peer for the registered origin and attempt. It negotiates NLA and verifies the desktop's handshake signature on the native TLS stream. The system verifier then checks that stream's certificate chain, captured name and stapled OCSP response on a bounded blocking pool. One handshake deadline covers connection setup, TLS negotiation, and the wait for system verification, including admission to the pool. Timeout or retirement closes the attempt's stream even while a system trust call is still running. After system verification, the driver waits for the desktop policy's one-time decision on that stream's leaf fingerprint. The native continuation borrows the accepted stream and its CredSSP public key within the attempt's lifetime. The opt-in native stream worker exercises that continuation through FreeRDP’s initial CredSSP exchange with a synthetic peer. Production dispatches IronRDP. The trusted host still needs to bind the worker, native attempt and certificate callback to one pane registration.

A host that opens a saved profile for an agent uses `RemoteDesktopService.resolveLaunch(id)`, `launchTab(specification)` and the tab's `startLaunch()` (`rdp-plugin/src/launch.ts`). The first resolves a directly connected profile to one plain specification, or says why it cannot be launched; the tab made from it connects to nothing before its start, and then to exactly that specification, which also bounds what the desktop shares while the tab is open.

## Contents

- `rdp-plugin/`: frontend, IronRDP assets, packaged FreeRDP worker assets and licenses.
- `src-tauri/rdp-native/`: native proxy, gateway and shared-drive commands.
- `src-tauri/rdp-*-core/`: portable audio, desktop, identity, transfer, command and file policy.
- `sdk-provenance.json`: the exact shared Rust ABI, JavaScript loader and host interface snapshots used for independent checks. These snapshots preserve Paddy's bounded ABI, UTF-16 and tagged-value contracts. The host's canonical loader is used when bundling Paddy.
- `fixtures/reference/`: narrowly exported pre-migration source oracles, with original commits, Git blob IDs and SHA-256 hashes. Tests do not require access to private Git history.

## Checks

Use the pinned Rust toolchain and Node 24 or newer. Run `node scripts/check-rdp-assets.mjs`, `node --test scripts/check-rdp-assets.test.mjs`, `cargo test --locked --manifest-path src-tauri/rdp-native/Cargo.toml`, and `cargo test --locked --manifest-path src-tauri/rdp-identity-core/Cargo.toml` (likewise the other five cores). Build page modules with `node scripts/rust-page.mjs .build/page-cores`. The CI workflows run native platform checks, WebAssembly parity and bounded sanitizer/fuzz campaigns on standard GitHub-hosted runners.

Paddy integration and packaged WebKit checks live in the host repository. They cover window ownership, SSH adapters, module registration, RDP input routing and RDP-omitted builds. A standalone frontend package is not advertised until the host API and installer are versioned independently.

## Licensing

MIT for the component and exported SDK sources. Retain the third-party notices under `rdp-plugin/vendor` and the component's license files. Asset updates must pass `scripts/check-rdp-assets.mjs`. See the [FreeRDP packaging and provenance notes](freerdp-wasm/README.md#packaged-assets).
