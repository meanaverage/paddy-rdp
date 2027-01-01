# Bundled Remote Desktop

This is the Tauri adaptation of [tabby-rdp](https://github.com/meanaverage/tabby-rdp). Paddy's plugin and profile integration are based on Tabby RDP **0.6.0** (commit `9e9d56a`).

The connection, shared-drive, process, and clipboard bridges started from the Tauri implementation in `meanaverage/tabbz` at `fa3ae85`. They have been adapted to this host and the current plugin's APIs. Native transport lives in `src-tauri/rdp-native/`; the page runs IronRDP and the plugin interface. No Node or Electron installation is required at runtime.

Create a **Remote desktop (RDP)** profile in Settings → Profiles & connections. It can connect directly, through an SSH profile, or through an RD Gateway. Settings → Remote Desktop contains the plugin's preferences, accounts, shared folders, and help. An SSH terminal also gains the desktop controls.

## IronRDP assets

The pinned source release is [Tabby RDP v0.7.0](https://github.com/meanaverage/tabby-rdp/tree/908ebc6edafb24584d40e267a0eb11b0cb0eaa94). It bundles the IronRDP web component 0.12.0 and RDP backend 0.8.0, built from [IronRDP commit `475e5d53`](https://github.com/Devolutions/IronRDP/commit/475e5d534f0afa080e51b940caf3d7c1f9d6ec6c) with the [release patch series](https://github.com/meanaverage/tabby-rdp/tree/908ebc6edafb24584d40e267a0eb11b0cb0eaa94/ironrdp).

Paddy builds the web component, RDP backend, factory and Wasm with the local patches listed in [the checksum manifest](vendor/SHA256SUMS). The manifest also records the release asset digests and the exact toolchain. The IronRDP MIT notice is the release asset.

The Web backend's synchronous `Session.offerClipboard(data, isCurrent)` binds local text, HTML and PNG to their session's send authority. Revocation withdraws those formats, and a queued reply that loses authority before WebSocket dispatch becomes an empty CLIPRDR failure response. A new grant requires a fresh eligible read. In trusted Paddy WebKit, the native clipboard can supply rich formats when the permission query is unsupported. Reported denial or a prompt does not authorize a native read.

Incoming clipboard data is independent of local read permission. A remote format announcement retires the prior copy before the new text or image data arrives. Replies and manual recovery actions belong to their original offer. An automatic native copy binds to pane and window focus when queued, or when it first gains focus while waiting. It keeps that authorization through any clipboard freshness check and up to host dispatch. Blur of the admitted pane or its window expires that authorization and leaves the current permitted offer available through **Copy from remote desktop** in the pane menu or clipboard notice. A trusted native write requires Paddy's private `navigator.clipboard.writeIfCurrent(content, isCurrent)` preloader method, which checks the attempt after queueing and serialization, immediately before host dispatch.

The graphics patch takes the empty-view fix from [Tabby RDP #176](https://github.com/meanaverage/tabby-rdp/pull/176). This base already reports unavailable queue depth. Windows Retina connections request scale at sign-in ([#188](https://github.com/meanaverage/tabby-rdp/pull/188)). Both resize wrappers pass physical dimensions, and the active connection retains its latest layout until display control opens. For [#189](https://github.com/meanaverage/tabby-rdp/pull/189), the cursor callback supplies the actual reduction of the cropped pointer. CSS uses that ratio and the remote scale to size the image and hotspot across displays.

### Rebuild the IronRDP assets

From the component root, use Node.js 26.8.2 on x86-64 Linux and the [pinned release build](https://github.com/meanaverage/tabby-rdp/blob/908ebc6edafb24584d40e267a0eb11b0cb0eaa94/scripts/build-ironrdp.sh). The script pins Rust 1.94.1, wasm-pack 0.15.0, wasm-bindgen 0.2.129 and Binaryen version 117. The original release targets Apple Silicon. The builds differ by platform. For this Linux build the matching Linux release executables were used for wasm-pack, wasm-bindgen and wasm-opt, with the same locked dependencies, path remapping and optimization settings. Use a scratch checkout because the script resets its IronRDP source directory before applying the release and Paddy patches.

```sh
paddy_rdp="$(pwd)"
rdp_build=$(mktemp -d)
git clone https://github.com/meanaverage/tabby-rdp.git "$rdp_build/tabby-rdp"
cd "$rdp_build/tabby-rdp"
git checkout --detach 908ebc6edafb24584d40e267a0eb11b0cb0eaa94
cp "$paddy_rdp/rdp-plugin/ironrdp/native-clipboard.patch" ironrdp/patches/0100-paddy-native-clipboard.patch
cp "$paddy_rdp/rdp-plugin/ironrdp/permission-and-recovery.patch" ironrdp/patches/0101-paddy-permission-and-recovery.patch
cp "$paddy_rdp/rdp-plugin/ironrdp/guarded-clipboard.patch" ironrdp/patches/0102-paddy-guarded-clipboard.patch
cp "$paddy_rdp/rdp-plugin/ironrdp/empty-avc.patch" ironrdp/patches/0103-paddy-empty-avc.patch
cp "$paddy_rdp/rdp-plugin/ironrdp/display.patch" ironrdp/patches/0104-paddy-display.patch
sh scripts/build-ironrdp.sh
for file in iron-remote-desktop.js iron-remote-desktop-rdp.js ironrdp-factory.js ironrdp_web_bg.wasm; do
    cmp "vendor/$file" "$paddy_rdp/rdp-plugin/vendor/$file" || exit
done
```

Run `node scripts/check-rdp-assets.mjs` and `node --test scripts/ironrdp.test.mjs` from the component root. The patched web component's `npm test` covers permission changes and clipboard lifecycle. The patched `ironrdp-web` crate's Wasm tests exercise format requests and the writer boundary.

## Host-specific changes

- Built and loaded as a built-in plugin, with its scripts and WASM served from the app's own assets.
- Target identities, nested-host keys, sign-in names and credential/trust scopes use the synchronous [Rust identity page core](../src-tauri/rdp-identity-core/README.md). The page retains profiles, keychain access and UI.
- Desktop configuration, duplicate restrictions, xrdp consent, wake parsing and clipboard decisions use the [Rust desktop policy core](../src-tauri/rdp-desktop-core/README.md). The page retains vendor hook composition, original paste targets and platform effects.
- Clipboard file-request admission, queues, reservations, expiry and response identities use the [Rust transfer core](../src-tauri/rdp-transfer-core/README.md). The page retains file objects, disk promises, permissions, vendor callbacks and connection flow effects.
- Audio resampling, PCM conversion, playback timing and counters use the [Rust audio core](../src-tauri/rdp-audio-core/README.md) through binary buffers. Web Audio owns devices, capture nodes and playback; microphone permission is still requested only by the existing capture path.
- System SSH discovery, companion-option filtering, `ssh -G` capture and nested report parsing use Paddy’s host-owned SSH target core. The page retains its terminal identity, probe observations, profile/key mapping and UI.
- RDP setup/probe commands collect stdout, enforce deadlines and clean up owned children/channels natively through the [remote command core](../src-tauri/rdp-command-core/README.md). The page retains transport discovery, argv construction and failure presentation.
- `.rdp` import parsing runs in the native blocking pool through the portable [RDP file core](../src-tauri/rdp-file-core/README.md). The page keeps file selection, destination confirmation and profile creation; the diagnostic `parseRdpFile` hook now returns a promise.
- Native loopback WebSocket/TLS proxy, authenticated both at the HTTP upgrade and in the RDCleanPath request. Direct and gateway certificate trust uses the system certificate store; unverified certificates require confirmation. Non-NLA approval remains bound to the accepted certificate.
- SSH desktop channels stay native, independently of terminal output. Closing/reloading a page releases owned proxies, files, temporary downloads, and subprocesses.
- Current release's sign-in/account revisions, clipboard direction controls, bounded streaming download/upload logic, and separate WASM instances are retained. Shared drives use the native confined filesystem implementation.
- Browser clipboard methods use the native clipboard bridge. Test copies use a private clipboard and test password store.
- Plugin updates are delivered with app builds. The npm installer is not offered here because that package requires Electron.
- Certificate prompts retain the fingerprint and native validation verdict; the Node-specific detailed X.509 subject/issuer display is not supplied by the native bridge.
- The header auto-hide of tabby-rdp 0.6.0 is Paddy's own here, with the sidebar's beside it (itabby-plugin's `autoHide.ts`: Settings → Paddy, View → Hide Header and Hide Sidebar, with the window buttons hidden natively). This plugin supplies only their Automatic condition, `RemoteDesktopService.singleDesktopVisible()`, as 0.6.0 has it, and keeps a resize reconnect at the size it asked for while the header comes back during the reconnect (`initialSize`). Left out: `headerVisibility.ts`, the Auto-hide header and Minimum window size rows, their `headerAutoHide`/`headerMinWidth`/`headerMinHeight` settings, `header.ts`' wait for a hidden header, and the `@electron/remote` View menu item.
- 0.6.0's Go network helper (`proxyHelper.ts`) and the rewrite of `rdcleanpath.ts` around it are not taken: the native transport above does what the helper does there, TLS included. It uses rustls, which offers only ECDHE key exchange and doesn't enforce key usage, so Windows' default self-signed certificate (#102) connects as it is. The helper-only additions to `authorities.ts` (`peerCertificate`, `validity`, `authoritiesPem`, which need Node's `tls` and `X509Certificate`) are left out too.
- The [FreeRDP worker assets](../freerdp-wasm/README.md#packaged-assets) are included for the future isolated engine view. The FreeRDP connection path, client choice, compatibility settings and PDU trace tooling are pending.
- The diagnostic log file (Settings → Remote Desktop → Settings → Diagnostics) is written through the native file bridge, a write for each batch of lines rather than each line, in `~/.tabby-rdp-logs` (Paddy's platform service names no config path), its mode set after making it (the bridge makes folders without one); the log folder link opens it with macOS's `open`, and the log's first line names Paddy's version in place of Electron's and Node's.
- 0.6.0's macOS file paste fix for Electron without native path resolution (`fileTransfer.ts`' `realpath`) is taken as it is; the fs bridge has `realpathSync.native`, so it changes nothing here, and copied files' paths still come from the native clipboard bridge.

## Updating

Update this source from a specific tabby-rdp release, preserve these host adaptations, and update this provenance note. A three-way merge (`git merge-file`: this copy, the release it is based on, the new one) shows what Paddy changed; settings and markup strings are written in parts joined with `+` as upstream writes them, which `scripts/settings-guide.mjs` reads. Do not replace the directory with the npm bundle. Run `node scripts/check-rdp-assets.mjs` to verify the IronRDP and FreeRDP digests, build both hosts, run the native tests and shared `scripts/rdp-checks.mjs` checks, and test an actual desktop before a release intended for broad distribution.

Paddy consumes a pinned commit of this component, not the classic Tabby extension’s working tree. Shared fixes for the classic extension must be brought into that repository explicitly.
