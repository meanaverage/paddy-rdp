# Bundled Remote Desktop

This is the Tauri adaptation of [tabby-rdp](https://github.com/meanaverage/tabby-rdp). Paddy's plugin and profile integration are based on Tabby RDP **0.6.0** (commit `9e9d56a`).

The connection, shared-drive, process, and clipboard bridges started from the Tauri implementation in `meanaverage/tabbz` at `fa3ae85`. They have been adapted to this host and the current plugin's APIs. Native transport lives in `src-tauri/rdp-native/`; the page runs IronRDP and the plugin interface. No Node or Electron installation is required at runtime.

Create a **Remote desktop (RDP)** profile in Settings → Profiles & connections. It can connect directly, through an SSH profile, or through an RD Gateway. Settings → Remote Desktop contains the plugin's preferences, accounts, shared folders, and help. An SSH terminal also gains the desktop controls.

## IronRDP assets

The pinned source release is [Tabby RDP v0.7.0](https://github.com/meanaverage/tabby-rdp/tree/908ebc6edafb24584d40e267a0eb11b0cb0eaa94). It bundles the IronRDP web component 0.12.0 and RDP backend 0.8.0, built from [IronRDP commit `475e5d53`](https://github.com/Devolutions/IronRDP/commit/475e5d534f0afa080e51b940caf3d7c1f9d6ec6c) with the [release patch series](https://github.com/meanaverage/tabby-rdp/tree/908ebc6edafb24584d40e267a0eb11b0cb0eaa94/ironrdp).

The RDP backend, factory, Wasm and IronRDP MIT notice are the exact release assets. Paddy rebuilds the 0.12.0 web component with [the native clipboard patch](ironrdp/native-clipboard.patch). The element can use text, HTML and PNG with Paddy's clipboard bridge when WebKit lacks the browser's clipboard permission query. The bridge decides whether each read or write succeeds. The [permission and recovery patch](ironrdp/permission-and-recovery.patch) checks reported read denial before reading and again before sending. When a remote copy is waiting for a manual write, choose **Copy from remote desktop** in the pane menu or the clipboard notice.

`vendor/SHA256SUMS` records both the release web component digest and the shipped digest. The IronRDP source patch entries identify the external build inputs. Run `node scripts/check-rdp-assets.mjs` and `node --test scripts/ironrdp.test.mjs` from the component repository root to verify the packaged assets and the backend ABI.

This update is scoped to IronRDP. FreeRDP Wasm, Electron's Go proxy, remote agents, client-selection settings and diagnostics that depend on Electron's transport are outside this update.

### Rebuild the web component

From the component repository root, use Node.js 22.23.5 and a scratch directory with fresh checkouts of the two pinned repositories.

```sh
paddy_rdp="$(pwd)"
rdp_build=$(mktemp -d)
cd "$rdp_build"
git clone https://github.com/meanaverage/tabby-rdp.git
git -C tabby-rdp checkout --detach 908ebc6edafb24584d40e267a0eb11b0cb0eaa94
git clone https://github.com/Devolutions/IronRDP.git
git -C IronRDP checkout --detach 475e5d534f0afa080e51b940caf3d7c1f9d6ec6c
for patch in "$rdp_build"/tabby-rdp/ironrdp/patches/*.patch; do
    git -C IronRDP apply --whitespace=nowarn "$patch" || exit
done
git -C IronRDP apply "$paddy_rdp/rdp-plugin/ironrdp/native-clipboard.patch"
git -C IronRDP apply "$paddy_rdp/rdp-plugin/ironrdp/permission-and-recovery.patch"
cd IronRDP/web-client/iron-remote-desktop
npm ci --no-audit --no-fund
npm run check
npm test
npm run build -- --mode tabby
cmp dist/iron-remote-desktop.js "$paddy_rdp/rdp-plugin/vendor/iron-remote-desktop.js"
```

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
- Left for later: the FreeRDP client (`freerdp.ts`, `freerdpView.ts`, `rdpClient.ts`, the client choice in Settings, profiles, desktops and the RDP client tab menu, the FreeRDP compatibility settings for glyph caching and relaxed drawing-order checks, their profile and desktop fields, and its helper packages), and the PDU traces (`pduTrace.ts`, `zgfx.ts`, `tools/pdu-trace`). Nothing of either is in this copy: no imports, settings rows, config defaults or profile fields.
- The diagnostic log file (Settings → Remote Desktop → Settings → Diagnostics) is written through the native file bridge, a write for each batch of lines rather than each line, in `~/.tabby-rdp-logs` (Paddy's platform service names no config path), its mode set after making it (the bridge makes folders without one); the log folder link opens it with macOS's `open`, and the log's first line names Paddy's version in place of Electron's and Node's.
- 0.6.0's macOS file paste fix for Electron without native path resolution (`fileTransfer.ts`' `realpath`) is taken as it is; the fs bridge has `realpathSync.native`, so it changes nothing here, and copied files' paths still come from the native clipboard bridge.

## Updating

Update this source from a specific tabby-rdp release, preserve these host adaptations, and update this provenance note. A three-way merge (`git merge-file`: this copy, the release it is based on, the new one) shows what Paddy changed; settings and markup strings are written in parts joined with `+` as upstream writes them, which `scripts/settings-guide.mjs` reads. Do not replace the directory with the npm bundle. Run `node scripts/check-rdp-assets.mjs` to verify the vendor files against `vendor/SHA256SUMS`, build both hosts, run the native tests and shared `scripts/rdp-checks.mjs` checks, and test an actual desktop before a release intended for broad distribution.

Paddy consumes a pinned commit of this component, not the classic Tabby extension’s working tree. Shared fixes for the classic extension must be brought into that repository explicitly.
