# FreeRDP browser-worker build

The FreeRDP and WinPR 3.34.1 assets in Tabby RDP v0.7.0 initialize in a dedicated
browser worker in an isolated origin. Their launcher includes a browser-worker path.
Tabby's separate IPC and socket adapter depends on Node and Electron.

## Packaged assets

`rdp-plugin/vendor/freerdp/` holds the unmodified release launcher, Wasm,
`BUILD.json`, six notices in `licenses/`, and the release's top-level MIT
`LICENSE`. `node scripts/check-rdp-assets.mjs` verifies each required path and
its pinned SHA-256 alongside the IronRDP check.

Paddy's RDP build stages the directory at `<work>/tabby-rdp/vendor/freerdp/`.
The page build copies it to `<page>/plugins/tabby-rdp/vendor/freerdp/` as part of
the existing vendor copy. This uses the committed bytes with no download or
FreeRDP toolchain. `--without-rdp` skips the RDP asset check and copy.

## Released assets

Fetch the release into a private scratch directory outside the component checkout.

```sh
scratch=$(mktemp -d)
git init -q "$scratch/tabby-rdp"
git -C "$scratch/tabby-rdp" fetch --depth=1 https://github.com/meanaverage/tabby-rdp.git refs/tags/v0.7.0
git -C "$scratch/tabby-rdp" checkout --detach 908ebc6edafb24584d40e267a0eb11b0cb0eaa94
```

Use the files in `$scratch/tabby-rdp/wasm/freerdp` and retain the `BUILD.json` manifest
and all six notices under `licenses/`. Retain the release's top-level MIT license
with the client assets.

| Released file | SHA-256 |
| --- | --- |
| `tabby-freerdp.js` | `e97a65023f8d8cf98181c14d680b20f1ccc950c039a3031e2f6e33727015b197` |
| `tabby-freerdp.wasm` | `5dfde6944404d9ea2773f82c96a5fea1b47851d3dfd977f4fed6c46e09f7d33d` |
| `BUILD.json` | `15775f6b133f42193ce26dc8c59809c44e579c3b3ee5fa295c0f8c49caee7e71` |

## Browser-only rebuild

The fallback build uses the pinned Tabby RDP sources and recipe with the
Emscripten JavaScript target set to `worker`. It retains the release's
FreeRDP patch, compile options, pinned libraries and IPC ABI.

Use Git, Node 24 or newer, Python 3, CMake and Ninja. Set up the pinned emsdk
in the same scratch directory.

```sh
git init -q "$scratch/emsdk"
git -C "$scratch/emsdk" fetch --depth=1 https://github.com/emscripten-core/emsdk.git 35ff8a6d150541276abbc6bae512ca90bcfbe220
git -C "$scratch/emsdk" checkout --detach FETCH_HEAD
EM_CONFIG="$scratch/emsdk/.emscripten" "$scratch/emsdk/emsdk" install 6.0.12
EM_CONFIG="$scratch/emsdk/.emscripten" "$scratch/emsdk/emsdk" activate 6.0.12
```

Download the three archives. The build verifies each against the release pins.

```sh
mkdir "$scratch/archives"
curl -fL https://codeload.github.com/FreeRDP/FreeRDP/tar.gz/refs/tags/3.34.1 \
    -o "$scratch/archives/freerdp-3.34.1.tar.gz"
curl -fL https://ftp.openbsd.org/pub/OpenBSD/LibreSSL/libressl-4.3.3.tar.gz \
    -o "$scratch/archives/libressl-4.3.3.tar.gz"
curl -fL https://codeload.github.com/madler/zlib/tar.gz/refs/tags/v1.3.2 \
    -o "$scratch/archives/zlib-1.3.2.tar.gz"
node freerdp-wasm/build.mjs "$scratch/tabby-rdp" "$scratch/emsdk" "$scratch/archives" "$scratch/build"
```

The fresh build directory receives `wasm/freerdp/` with the Worker JavaScript, Wasm, notices
and `BUILD.json`. The manifest records the release, library pins, effective build sources,
and artifact hashes. Build output stays outside the component's packaged assets.

## Isolated worker check

Run the fixture with a built Paddy bundle through the host checkout's guarded
private-copy launcher. Set `bundle`, `component`, and `scratch` to absolute paths.
Run the command from the host checkout. To check the browser-only rebuild, use
`$scratch/build/wasm/freerdp` as the artifact directory.

```sh
node scripts/check-copy.mjs run "$bundle" -- \
    node "$component/freerdp-wasm/fixture/check.mjs" \
    "$scratch/tabby-rdp/wasm/freerdp" "$PWD/scripts/check-copy.mjs"
```

The fixture serves only its own files on loopback and opens an isolated Browser
pane. It loads the worker, submits the eight-byte non-start frame directly to
the IPC input ring and verifies that native code consumes the entire frame,
returns exit status 2 and leaves the output ring empty. It observes termination
requests for all pool workers before terminating the outer worker and closing the
fixture server. The check needs no credentials or RDP session.

The build creates 16 pool workers at startup inside one dedicated engine worker,
with 128 MiB of initial shared Wasm memory, a 1 GiB configured maximum and two
1 MiB IPC rings. The local check covers initialization, input acknowledgement
and cleanup in macOS WKWebView. RDP connections and other platforms require
separate checks.

### Bounded session check

Use the same guarded command with `--bounded` after the launcher path. This mode
holds the release reader until the input ring is full, sends the last five
bytes as the reader returns capacity, and closes both rings while the reader
waits for another command. It never submits a start command, credentials or a
destination. Success means the release consumes all 1,048,581 bytes, emits no
output, cooperatively exits and requests termination of the 16 pool workers.
The fixture parks a control on the drained input write cursor and requires the
detach notification to wake it. The release reader's exit is checked separately
because its futex wait retries. Both rings must retain their detached cursors
and close flags through exit. The fixture then terminates its outer worker.

A synthetic producer exercises output credit separately. It fills the real
output ring across cursor wrap, stalls until its first 64 KiB slab is accepted
and keeps a second slab outstanding across detach. The successor gets its own
bytes and rejects the retired credit. No native server output is involved in
this part of the check.

`fixture/session.mjs` uses one authoritative generation and at most one
64 KiB slab in flight per direction in addition to the two 1 MiB rings.
`Atomics.waitAsync` arms waits on the peer's cursors. Publishing a cursor or
closing the rings wakes the corresponding waiters without polling. Run the
portable cursor, generation and credit checks with
`node --test freerdp-wasm/fixture/session.test.mjs`.

The check covers IPC backpressure and cooperative teardown in the isolated
macOS WebKit fixture. Live RDP negotiation, native ownership, certificate
decisions, transport backpressure and memory growth require separate checks.

## Credential-deferred worker fixture v1

The standalone fixture links a separate C entry point against FreeRDP and WinPR
3.34.1. The build exports the exact Tabby RDP v0.7.0 commit, applies the local
`credential-deferred-v1/upstream.patch` in the fresh build directory, and
compiles `credential-deferred-v1/startup.c` with the release's bounded Wasm
rings. The normal build still uses the release entry point and its IPC 8
`S` frame. The fixture artifact rejects `S` and requires its own build manifest.

### Offline rebuild and portable check

The following uses the retained checkout, installed emsdk and verified archives.
Run it from the component checkout with a fresh scratch directory.

```sh
scratch=$(mktemp -d "${TMPDIR:-/tmp}/paddy-freerdp-deferred.XXXXXX")
retained=/Users/ah/paddy-evidence/paddy-rdp-0.7.0
export PADDY_TS_CACHE=/Users/ah/itabby/.git/modules/components/paddy-rdp/.build/tabby
export PADDY_TABBY_ROOT="$PADDY_TS_CACHE"
export PADDY_DEFERRED_SOURCE="$retained/tabby-rdp-v0.7.0"
export PADDY_DEFERRED_EMSDK="$retained/freerdp/toolchain/emsdk"
export PADDY_DEFERRED_ARCHIVES="$retained/freerdp/archives"
export PADDY_DEFERRED_ARTIFACTS="$scratch/build/wasm/freerdp"
node freerdp-wasm/build.mjs "$PADDY_DEFERRED_SOURCE" \
    "$PADDY_DEFERRED_EMSDK" "$PADDY_DEFERRED_ARCHIVES" \
    "$scratch/build" --credential-deferred-v1
node --test freerdp-wasm/credential-deferred-v1/*.test.mjs
```

The pinned recipe checks the Emscripten version and the three archive hashes
and verifies the configured FreeRDP and WinPR versions. `BUILD.json` includes
the release identity, wrapper digest, patch digest, digests of the fixture entry
point, effective FreeRDP settings source and recipe, and the JavaScript and Wasm SHA-256 hashes. The test launchers
match the manifest to the local wrapper and fixture sources and verify both
artifacts before loading them together. The wrapper resolves filesystem aliases
before protecting the component and its build inputs. The fixture patch edits the
copied recipe, which patches the settings source after unpacking the verified
FreeRDP archive. The patches run independently of any enclosing Git checkout.

### Native and worker boundaries

Frames use a one-byte kind, a big-endian u32 payload length and a payload of at
most 20 bytes. The first frame is `d` with the six-byte binding
`[version=1, generation:u32be, synthetic-peer:u8]`. The generation is nonzero
and the peer is 0 or 1. Start carries neither a destination nor credential
bytes. The binding fixes the peer for the lifetime of one FreeRDP
`rdpContext` and its transport.

The native worker replies with `w` and the binding when it is waiting. It
accepts `a` plus the exact binding once and acknowledges with `a` before
collecting `p`. The credential frame carries the same binding followed by the
14 ASCII bytes of `paddy-v1-dummy`. Refusal uses `r` and the exact binding.
After installing the password, `k` returns the binding plus the key bytes
from FreeRDP's `transport_get_public_key` dispatch. The independent expected
key for peer 0 is `30 04 02 02 00 a7`. For peer 1 it is `30 04 02 02 00 b9`.
For example, generation 1 and peer 0 return
`6b 00 00 00 0c 01 00 00 00 01 00 30 04 02 02 00 a7`.

The launcher runs cases over the real shared rings with the existing slab,
credit and detach controls. It checks exact ring bytes and the sequence of input
and output frames. The observer is bound to the attempt's settings object. It
reads Username, Password and Domain while waiting, after approval, before and
after installation, and immediately before freeing the context. Shared evidence
distinguishes absent, empty, exact marker and other values.

The fixture instruments the credential cases in both FreeRDP string dispatches.
The ordinary and length-aware setters and copy/reset callers reach the copy
dispatch. The UTF-16 conversion path can reach the owned-string dispatch. The
observer counts every attempt and retains a sticky unexpected-write flag and
the first eight records with field, length, requested category, authorization,
setter result and stored category. A fully validated credential frame opens one
slot for installing the fixed dummy password. Key dispatch, transport writes
and socket attempts have separate counters.
A refusal or bad frame terminates the attempt. EOF before delivery leaves the
settings untouched. A deadline or Worker error detaches both rings and terminates
the Worker even if a ring wait is pending. A replacement receives a fresh native
context and transport. The worker checks for a second command after delivery
and permits only EOF.

The fixture executable contains only the synthetic entry point. Its transport
write callback rejects writes and the socket wrapper rejects socket creation.
The Node launcher reads its verified assets into memory and only adapts the
browser worker APIs. The guarded launcher serves the same fixture over
loopback with same-origin isolation. Neither entry point calls
`freerdp_connect`. The exact internal dispatch used by `nla_client_init` is
linked and exercised directly. The fixture stops before NLA identity setup,
CredSSP, real certificate verification or authentication on an approved TLS
stream. Those are separate qualification steps for the production engine.

### Guarded WebKit check

Run from the host checkout under the same private-copy launcher as the
existing startup and bounded checks. Use the fixture build only for the new
mode.

```sh
node scripts/check-copy.mjs run "$bundle" -- \
    node "$component/freerdp-wasm/fixture/check.mjs" \
    "$PADDY_DEFERRED_ARTIFACTS" "$PWD/scripts/check-copy.mjs" --credential-deferred-v1
```

## Native stream worker v1

Build with `--native-stream-v1` for the synthetic native continuation. The
build has its own entry point and manifest. Paddy's normal engine selection
continues to choose IronRDP.

The native attempt performs X.224, verifies the desktop TLS signature and
strict CA/name, and requests the trusted owner's one-shot policy decision for
the captured profile and credential scope. After approval it writes the v1
start, acceptance and credential grant to the worker endpoint. They share one
binding consisting of a version byte and a 16-byte attempt ID. Acceptance
carries the original 19-byte confirmation, a certificate-name length (one
byte), a public-key length (big-endian u16), and those two values. A grant has
only the binding. FreeRDP's NLA authentication callback consumes it once and
uses fixed synthetic values. The worker receives a certificate name for
CredSSP and has no socket authority.

FreeRDP 3.34.1's transport callbacks can supply a byte layer, but
`nego_connect` normally runs X.224 and `transport_connect_nla` invokes the
TLS callback. V1 attaches a plaintext BIO for the native TLS stream and
passes the original confirmation through FreeRDP's negotiation parser.
The activation wait takes readiness from the adopted layer, including EOF.
That direct BIO has no pending write buffer. Reporting its unsupported
`BIO_C_WRITE_BLOCKED` control as a nonzero result makes the upstream write
loop recheck a buffer that does not exist. V1 implements the no-buffer result
and prevents reconnect after the adopted transport closes.

The qualification worker permits the initial NLA write after the real
`nla_client_init` key request. The first peer message is subject to the
existing minimum CredSSP version of 5. The worker stops before handing a
challenge to SSPI. Its rings each hold 64 KiB, with a wake sequence for data,
credit and closure. A hard close aborts the ring, including if graceful EOF
was signaled before or after the abort. Graceful TLS EOF closes the worker's
input and lets its final output drain. The worker endpoint's EOF drains those
bytes to the TLS peer and ends the relay. The Node bridge starts the worker
only when the owner has supplied input and reports cancellation on earlier
EOF. The startup record timeout still applies to partial input. The synthetic
launcher uses pipes and Rust duplex streams, so the test runs without a network
listener.

From the component checkout, with the same offline inputs as the preceding
fixture, use a fresh build directory:

```sh
node freerdp-wasm/build.mjs "$PADDY_DEFERRED_SOURCE" \
    "$PADDY_DEFERRED_EMSDK" "$PADDY_DEFERRED_ARCHIVES" \
    "$scratch/stream-build" --native-stream-v1
export PADDY_STREAM_ARTIFACTS="$scratch/stream-build/wasm/freerdp"
node --test freerdp-wasm/native-stream-v1/worker.test.mjs
cargo test --locked --manifest-path src-tauri/rdp-native/Cargo.toml real_worker -- --ignored
```

The Rust peer checks the first TSRequest on its TLS stream for version 6,
an NTLM negotiate token and a client nonce, and checks the key seen by the
actual NLA caller against each fixture certificate. The Node checks exercise
binding, protocol, credential deferral and ring backpressure. The desktop
integration still needs to construct the attempt from the trusted
profile-open receipt on the same registration that owns the child lease,
route the native policy request through the live Workspace session's
certificate callback, and bind worker closure and its one-shot grant to
that registration. Gateway consent remains with the native route owner.
