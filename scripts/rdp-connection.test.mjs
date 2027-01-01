import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const { build } = require(process.env.PADDY_RDP_ESBUILD ?? 'esbuild')
const source = fileURLToPath(new URL('../rdp-plugin/src/desktop.service.ts', import.meta.url))
const clipboardSource = fileURLToPath(new URL('../rdp-plugin/src/clipboard.ts', import.meta.url))

const fake = {
    '@tauri-apps/api/webview': 'export const getCurrentWebview = () => globalThis.testView',
    '@angular/core': 'export const Injectable = () => type => type, Component = Injectable, NgZone = class {}, ChangeDetectionStrategy = {}, ViewEncapsulation = {}',
    '@tauri-apps/api/core': 'export const invoke = () => { throw Error("Unexpected native call") }, Channel = class {}',
    'tabby-core': 'export const AppService = class {}, SplitTabComponent = class {}, NotificationsService = class {}, PlatformService = class {}, ConfigService = class {}, ProfilesService = class {}, SelectorService = class {}',
    'tabby-settings': 'export const SettingsTabProvider = class {}, SettingsTabComponent = class {}',
    'tabby-terminal': 'export const TerminalDecorator = class {}, BaseTerminalTabComponent = class {}',
    'tabby-tauri/remote/probe': 'export const osOf = () => {}, probeHost = () => {}, probe = () => {}, probeCache = {}',
    'tabby-tauri/remote/ssh': 'export const isSSHTab = () => false, systemSSH = () => {}, netSSH = () => {}',
    'tabby-tauri/remote/sshChannelStream': 'export const sshChannelStream = () => {}, SshChannelStream = class {}',
    'tabby-tauri/remote/targets': 'export const RemoteTargets = class {}, desktopPaneOf = tab => tab, isRDPTab = () => false, RDP_PROFILE_TYPE = "rdp"',
    rxjs: 'export const Subject = class {}, Subscription = class {}',
    semver: 'export const valid = () => {}, gt = () => {}, prerelease = () => {}, compare = () => {}, rcompare = () => {}',
}

const result = await build({
    stdin: {
        resolveDir: fileURLToPath(new URL('..', import.meta.url)),
        contents: `export { DesktopKeyboard } from './rdp-plugin/src/keyboard'
                   export { FileTransfer } from './rdp-plugin/src/fileTransfer'
                   export { RemoteDesktopService } from ${JSON.stringify(source)}
                   export { setUpClipboard } from ${JSON.stringify(clipboardSource)}`,
    },
    define: { 'process.platform': '"darwin"' },
    bundle: true, platform: 'node', format: 'esm', write: false,
    external: ['electron', '@electron/remote', 'tabby-terminal/package.json'], loader: { '.py': 'text' },
    logLevel: 'silent', tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
    plugins: [{ name: 'host-edges', setup(build) {
        build.onResolve({ filter: /^(?:@angular|@tauri-apps|tabby-|rxjs$|semver$)/ }, args =>
            Object.hasOwn(fake, args.path) ? { path: args.path, namespace: 'host-edge' } : undefined)
        build.onLoad({ filter: /.*/, namespace: 'host-edge' }, args => ({ contents: fake[args.path] }))
        build.onResolve({ filter: /^\.\/desktopPolicy$/ }, args =>
            args.importer === clipboardSource ? { path: args.path, namespace: 'clipboard-policy-fixture' } : undefined)
        build.onLoad({ filter: /.*/, namespace: 'clipboard-policy-fixture' }, () => ({
            contents: `export const scalarObservation = value => value
                       export const desktopPolicy = (op, mode, hooked) => {
                           if (op !== 'clipboard_setup' || mode !== 'both' || !hooked) throw Error('Unexpected clipboard policy input')
                           return { mode: 'both', stop: false, disable: false }
                       }`,
        }))
    } }],
})
const { DesktopKeyboard, FileTransfer, RemoteDesktopService, setUpClipboard } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

test('the Paddy connection mounts the element with native clipboard support', async () => {
    const service = Object.create(RemoteDesktopService.prototype)
    service.screenScale = () => 1
    const remote = { Backend: Object.freeze({ sentinel: true }) }
    const controller = new AbortController()
    const mounted = []
    const pane = {}
    const session = {
        disposed: new Promise(() => {}),
        host: { replaceChildren(element) {
            mounted.push([element.module === remote.Backend, element.nativeClipboard])
            queueMicrotask(() => controller.abort())
        } },
    }
    service.sessions = new Map([[pane, session]])
    globalThis.document = {
        createElement(tag) {
            assert.equal(tag, 'iron-remote-desktop')
            const element = new EventTarget()
            element.setAttribute = () => {}
            return element
        },
    }
    try {
        const outcome = await service.runConnection(pane, {}, {}, session, remote, { credentials: {} }, controller.signal, () => {})
        assert.deepEqual(outcome, { connected: false })
        assert.deepEqual(mounted, [[true, true]], 'native clipboard support must be assigned before insertion')
    } finally {
        delete globalThis.document
    }
})

test('manual clipboard recovery stays bound to the offer shown in Paddy', async () => {
    const held = Promise.withResolvers()
    const writes = []
    const notices = []
    let update
    let data
    let copied = 0
    const setCopy = value => {
        data = value
        update()
    }
    const provider = {}
    const { pendingCopy } = setUpClipboard({
        enableFileTransfer(provider) {
            provider.onUploadStarted = () => {}
            provider.onUploadFinished = () => {}
        },
        setEnableClipboard() {},
        onClipboardRemoteUpdateCallback(callback) { update = callback },
        hasRemoteClipboardData: () => data !== undefined,
        async saveRemoteClipboardData(current) {
            const payload = data
            if (payload === 'old copy') await held.promise
            if (!current()) throw Error('retired copy')
            writes.push(payload)
            setCopy(undefined)
        },
    }, provider, 'both', () => true, {
        receiving: () => true,
        offer(message, copy) { notices.push([message, copy]) },
        clear() {},
        copied() { copied++ },
    })

    setCopy('old copy')
    const oldAction = pendingCopy()
    assert.equal(notices[0][1], oldAction)
    const saving = oldAction()
    assert.deepEqual(writes, [])
    setCopy(undefined)
    assert.equal(pendingCopy(), undefined)
    setCopy('fresh copy')
    const freshAction = pendingCopy()
    assert.notEqual(freshAction, oldAction, 'the newer offer needs its own action')

    await oldAction()
    held.resolve()
    await saving
    assert.deepEqual(writes, [], 'the retired action cannot write the old or fresh payload')
    assert.deepEqual(notices.map(([message]) => message), Array(2).fill('A copy from the remote desktop is ready.'))
    await freshAction()
    assert.deepEqual(writes, ['fresh copy'])
    assert.equal(copied, 1)
    assert.equal(pendingCopy(), undefined)
})

test('a menu shortcut cancels the Command tap even when only the modifier reaches the view', () => {
    const events = [], host = new Map()
    const pane = { element: { nativeElement: { contains: () => true } } }
    globalThis.testView = { listen: async (name, listener) => { host.set(name, listener) } }
    globalThis.document = { activeElement: { tagName: 'IRON-REMOTE-DESKTOP' } }
    globalThis.window = new EventTarget()
    globalThis.KeyboardEvent = class extends Event {
        constructor(type, init) { super(type, init); this.code = init.code; this.metaKey = init.metaKey }
    }
    try {
        const keyboard = new DesktopKeyboard({ activeTab: pane }, {}, {
            isVisible: () => true, isViewOnly: () => false, settings: () => ({ macShortcuts: true }),
            broadcastKey: (_pane, type, init) => events.push([type, init.code]),
        }, { runOutsideAngular: fn => fn() })
        keyboard.install()
        const meta = down => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'MetaLeft', metaKey: down }))
        meta(true)
        host.get('host:command-chord')?.()
        meta(false)
        const control = [['keydown', 'ControlLeft'], ['keyup', 'ControlLeft']]
        assert.deepEqual(events, control)
        events.length = 0
        meta(true)
        meta(false)
        assert.deepEqual(events, [...control, ['keydown', 'MetaLeft'], ['keyup', 'MetaLeft']])
    } finally {
        delete globalThis.window
        delete globalThis.document
        delete globalThis.KeyboardEvent
        delete globalThis.testView
    }
})

test('a focused clipboard revision offers files once and leaves monitoring ready for the next copy', async () => {
    const element = {}, uploads = [], notices = [], completions = []
    let observe, sending = true, current = true, suppressed = false, disarmed = 0
    const provider = Object.assign(new EventEmitter(), {
        uploadFiles(entries) {
            suppressed = true
            uploads.push(entries)
            const completed = Promise.withResolvers()
            completions.push(completed)
            return { completion: completed.promise }
        },
        resumeUploadMonitoring() { suppressed = false },
        clearPasteAckWatchdog() { disarmed++ },
    })
    const files = Object.assign(Object.create(FileTransfer.prototype), {
        provider, log() {}, toast: message => notices.push(message), ways: () => ({ toRemote: sending }),
        policy: { run: op => op === 'drain_waiting' ? [] : null }, dropReading() {},
    })
    const clipboard = { watchFiles(owner, callback) { assert.equal(owner, element); observe = callback } }
    const file = fileURLToPath(import.meta.url)
    files.watchClipboard?.(clipboard, element, () => current)
    const read = (change, paths = [file]) => observe?.(change, paths)
    read('7')
    assert.equal(uploads.length, 1)
    assert.equal(suppressed, false)
    assert.equal(uploads[0][0].name, 'rdp-connection.test.mjs')
    assert.deepEqual(Buffer.from(await uploads[0][0].file.slice().arrayBuffer()), readFileSync(file))
    provider.emit('format-list-response', true)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(disarmed, 1, 'an accepted offer can wait for the remote Paste command')
    completions[0].resolve()
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(notices, [], 'copying does not announce a paste')
    read('7')
    assert.equal(uploads.length, 1)
    sending = false
    read('8')
    assert.equal(uploads.length, 1)
    sending = true
    current = false
    read('9')
    assert.equal(uploads.length, 1)
    current = true
    read('10')
    assert.equal(uploads.length, 2)
    read('11')
    assert.equal(uploads.length, 3, 'copying the same path again replaces a pending offer')
    completions[1].resolve()
    await new Promise(resolve => setImmediate(resolve))
    assert.ok(files.pendingPaste, 'the previous completion cannot retire the new offer')
    provider.emit('format-list-response', false)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(disarmed, 1, 'a refusal does not retire the watchdog')
    read('12', [file + '.missing'])
    assert.equal(uploads.length, 3)
    assert.equal(files.nothingOffered, true)
    assert.equal(notices.at(-1), 'Nothing to send')
})

test('both paste chords wait for copied files on macOS and leave Control-Command to Super', async () => {
    const sent = [], pane = {}
    const ready = Promise.withResolvers()
    const keyboard = new DesktopKeyboard({}, {}, {
        isViewOnly: () => false, settings: () => ({ macShortcuts: true }),
        isBroadcast: () => false, pasteClipboardFiles: () => true, pasteReady: () => ready.promise,
    }, {})
    keyboard.send = (target, combo) => { assert.equal(target, pane); sent.push(combo.codes) }
    keyboard.forward = () => {}
    const press = (ctrlKey, metaKey) => keyboard.routeFor(pane, {
        code: 'KeyV', type: 'keydown', ctrlKey, metaKey, stopImmediatePropagation() {}, preventDefault() {},
    })
    press(true, false)
    press(false, true)
    press(true, true)
    assert.deepEqual(sent, [])
    ready.resolve(true)
    await ready.promise
    assert.deepEqual(sent, [['ControlLeft', 'KeyV'], ['ControlLeft', 'KeyV']])
})
