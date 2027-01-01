import assert from 'node:assert/strict'
import { RdpFileTransferProvider } from '../rdp-plugin/vendor/iron-remote-desktop-rdp.js'
import { runInNewContext } from 'node:vm'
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
    electron: 'export const clipboard = { filePaths: () => globalThis.copiedPaths }',
    './transferPolicy': `export class TransferPolicy {
        run(op, fields) {
            if (['expire', 'drop_reading', 'drain_waiting'].includes(op)) return []
            if (op === 'admit') return 'read'
            if (op === 'serve') return fields.request.streamId
            if (op === 'answered') return { streamId: fields.number }
            return null
        }
        dispose() { return [] }
    }`,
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
    external: ['@electron/remote', 'tabby-terminal/package.json'], loader: { '.py': 'text' },
    logLevel: 'silent', tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
    plugins: [{ name: 'host-edges', setup(build) {
        build.onResolve({ filter: /^(?:electron$|\.\/transferPolicy$|@angular|@tauri-apps|tabby-|rxjs$|semver$)/ }, args =>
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
        isPulling() { return false },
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

test('both paste chords wait for copied files on macOS and leave Control-Command to Super', async t => {
    const f = connected(t)
    f.paste(local)
    f.paste(local, false, true)
    f.paste(local, true, true)
    assert.deepEqual(f.sent, [])
    f.answer(true)
    await turn()
    assert.deepEqual(f.sent, ['A', 'A'])
})

const turn = () => new Promise(resolve => setImmediate(resolve))
const local = fileURLToPath(import.meta.url)
const other = clipboardSource

function connected(t) {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const sent = [], notices = [], announcements = [], chunks = []
    const pane = {}, element = { tagName: 'IRON-REMOTE-DESKTOP' }
    const overlay = Object.assign(new EventTarget(), { contains: el => el === element, classList: { remove() {} } })
    const session = {
        state: 'connected', visible: true, overlay, ui: { ctrlV: () => sent.push('A') },
        focusDesktop() {}, log: [], allowed: true,
    }
    const queued = [], written = []
    function queue(files, current = () => true) {
        const id = {}
        provider.handleClipboardOffer(id, files)
        queued.push({ id, current })
    }
    function write() {
        for (const { id, current } of queued.splice(0)) {
            if (current()) written.push(id)
        }
    }
    class Provider extends RdpFileTransferProvider {
        sendInitiateFileCopy(entries) { announcements.push(entries[0].name); queue(true) }
    }
    const files = session.files = new FileTransfer({ RdpFileTransferProvider: Provider }, overlay, () => {}, () => ({ toRemote: session.allowed }))
    files.toast = message => notices.push(message)
    const provider = files.provider
    const transport = {
        offerClipboard(_, current) { queue(false, current) },
        onClipboardPaste() { queue(false) },
        invokeExtension() {},
    }
    provider.setSession(transport)
    files.submit = (_, error, data) => { assert.equal(error, false); chunks.push(Buffer.from(data)) }
    let observe, current = true
    files.watchClipboard({ watchFiles: (_, callback) => { observe = callback } }, element, () => current)
    const service = Object.assign(Object.create(RemoteDesktopService.prototype), {
        app: { activeTab: pane }, sessions: new Map([[pane, session]]),
        isViewOnly: () => false, isBroadcast: () => false, settings: () => ({ macShortcuts: true }),
        clipboardWaysOf: target => ({ toRemote: target.allowed }), behindMaximized: () => false,
        broadcastKey: () => {}, logOf: () => [],
    })
    const keyboard = new DesktopKeyboard(service.app, {}, service, {})
    keyboard.forward = () => {}
    globalThis.document = { activeElement: element, hasFocus: () => true }
    globalThis.window = new EventTarget()
    globalThis.KeyboardEvent = class extends Event {
        constructor(type, init) { super(type); this.code = init.code }
    }
    window.addEventListener('keydown', event => {
        if (event.code === 'KeyV') sent.push(service.sessions.get(pane) === session ? 'A' : 'B')
    })
    globalThis.FileReader = class {
        async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onload() }
        abort() {}
    }
    t.after(() => {
        files.dispose()
        for (const key of ['document', 'window', 'KeyboardEvent', 'FileReader', 'copiedPaths']) delete globalThis[key]
    })
    return {
        files, session, service, provider, transport, announcements, notices, sent, chunks,
        replace: () => service.sessions.set(pane, { ...session, ui: { ctrlV: () => sent.push('B') } }),
        leave: () => { current = false },
        copy: (revision, file) => observe(revision, [file]),
        write, written,
        answer(ok) { write(); provider.handleFormatListResponse(ok, written.shift()) },
        pull: (position, size) => provider.handleFileContentsRequest({ streamId: 7, index: 0, flags: 2, position, size }),
        paste(file, ctrlKey = true, metaKey = false) {
            globalThis.copiedPaths = [file]
            keyboard.routeFor(pane, { code: 'KeyV', type: 'keydown', ctrlKey, metaKey, preventDefault() {}, stopImmediatePropagation() {} })
        },
    }
}

test('a partial pull finishes before only the latest eligible copy is advertised', async t => {
    const f = connected(t)
    f.paste(local)
    f.answer(true)
    f.pull(0, 4)
    await turn()
    const bytes = readFileSync(local)
    assert.deepEqual(f.chunks, [bytes.subarray(0, 4)])
    f.copy('2', source)
    f.copy('3', other)
    f.session.allowed = false
    f.copy('4', source)
    f.session.allowed = true
    await turn()
    assert.deepEqual(f.announcements, ['rdp-connection.test.mjs'])
    assert.equal(f.notices.some(text => text.startsWith('Copied')), false)
    f.pull(4, bytes.length - 4)
    await turn()
    assert.deepEqual(Buffer.concat(f.chunks), bytes)
    assert.deepEqual(f.announcements, ['rdp-connection.test.mjs'], 'settlement cannot publish a captured path')
    f.copy('3', other)
    assert.deepEqual(f.announcements, ['rdp-connection.test.mjs', 'clipboard.ts'])
    assert.equal(f.notices.filter(text => text.startsWith('Copied')).length, 1)
})

test('explicit replacement never reports a cancelled upload as copied', async t => {
    const f = connected(t)
    f.paste(local)
    f.pull(0, 4)
    await turn()
    f.paste(other)
    await turn()
    assert.equal(f.announcements.length, 2)
    assert.equal(f.notices.some(text => text.startsWith('Copied')), false)
})

for (const reason of ['connection', 'permission']) {
    test('file advertising after a pull rechecks ' + reason, async t => {
        const f = connected(t)
        f.copy('1', local)
        f.answer(true)
        await turn()
        f.pull(0, 4)
        f.copy('2', other)
        if (reason === 'connection') f.leave()
        else f.session.allowed = false
        if (reason === 'permission') f.files.revoke()
        else f.provider.failPendingUpload('interrupted')
        await turn()
        f.copy('2', other)
        assert.deepEqual(f.announcements, ['rdp-connection.test.mjs'])
    })
}

test('delayed file and rich replies cannot accept or reject the next file offer', async t => {
    const f = connected(t)
    f.copy('1', local)
    const old = []
    f.files.offerAnswered().then(ok => old.push(ok))
    f.transport.offerClipboard({}, () => true)
    f.transport.onClipboardPaste({})
    f.copy('2', other)
    f.paste(other)
    for (const reply of [true, false, true]) {
        f.answer(reply)
        await turn()
        assert.deepEqual(f.sent, [])
        assert.equal(f.provider.isUploadInProgress(), true)
        assert.notEqual(f.provider.pasteAckTimeout, undefined)
    }
    assert.deepEqual(old, [false])
    f.answer(false)
    await turn()
    assert.deepEqual(f.sent, [])
    assert.equal(f.provider.isUploadInProgress(), false)
})

for (const change of ['none', 'accepted', 'replacement', 'UI', 'offer', 'revocation', 'permission', 'focus', 'window', 'view only', 'disconnect', 'dispose', 'hidden', 'pane', 'files', 'overlay', 'element', 'failed']) {
    test('queued file paste checks ' + change + ' before dispatch', async t => {
        const f = connected(t)
        f.paste(local)
        assert.deepEqual(f.sent, [])
        switch (change) {
            case 'accepted': f.answer(true); break
            case 'replacement': f.replace(); break
            case 'UI': f.session.ui = { ctrlV: () => f.sent.push('B') }; break
            case 'offer': f.copy('2', other); break
            case 'revocation':
                f.answer(true)
                f.files.revoke()
                break
            case 'permission': f.session.allowed = false; break
            case 'focus': document.activeElement = { tagName: 'IRON-REMOTE-DESKTOP' }; break
            case 'window': document.hasFocus = () => false; break
            case 'view only': f.session.viewOnly = true; break
            case 'disconnect': f.session.state = 'closed'; break
            case 'dispose': f.files.dispose(); break
            case 'hidden': f.session.visible = false; break
            case 'pane': f.service.app.activeTab = {}; break
            case 'files': f.session.files = {}; break
            case 'overlay': f.session.overlay.contains = () => false; break
            case 'element': document.activeElement.tagName = 'INPUT'; break
            case 'failed': f.provider.failPendingUpload('cancelled'); break
        }
        await turn()
        assert.deepEqual(f.sent, change === 'accepted' ? ['A'] : [])
        t.mock.timers.tick(3000)
        await turn()
        assert.deepEqual(f.sent, ['none', 'accepted'].includes(change) ? ['A'] : [])
    })
}

for (const transmit of [false, true]) {
    test('file rejection survives a ' + (transmit ? 'transmitted' : 'canceled') + ' text offer and withdrawal', async t => {
        const f = connected(t)
        const source = readFileSync(new URL('../rdp-plugin/vendor/iron-remote-desktop.js', import.meta.url), 'utf8')
        const [Desktop, Clipboard] = runInNewContext(source.slice(source.indexOf('class Ms {'), source.indexOf('function nr(t = window)')) + '\n[Ms, Is]', {
            document, AbortController, console, __publicField: (target, key, value) => { target[key] = value },
        })
        const desktop = Object.assign(Object.create(Desktop.prototype), {
            session: f.transport, module: { ClipboardData: class {} },
        })
        const clipboard = new Clipboard(desktop, {})
        const permission = Object.assign(new EventTarget(), { state: 'granted' })
        clipboard.observeReadPermission(permission)
        await clipboard.sendLocalClipboardData({ isEmpty: () => false }, clipboard.localOfferAuthority())
        if (transmit) f.write()
        permission.state = 'denied'
        permission.dispatchEvent(new Event('change'))
        permission.state = 'granted'
        permission.dispatchEvent(new Event('change'))
        f.write()
        assert.equal(f.written.length, transmit ? 2 : 1, 'withdrawal always goes out')
        f.paste(local)
        if (transmit) f.answer(true)
        f.answer(true)
        await turn()
        assert.deepEqual(f.sent, [])
        f.answer(false)
        await turn()
        t.mock.timers.tick(3000)
        await turn()
        assert.deepEqual(f.sent, [], 'rejection must retire the timeout')
        assert.equal(f.provider.isUploadInProgress(), false)
    })
}

for (const outcome of ['completed', 'failed', 'expired']) {
    test(outcome + ' repeat pull releases only its own batch', async t => {
        const f = connected(t)
        f.copy('1', local)
        f.answer(true)
        const bytes = readFileSync(local)
        f.pull(0, bytes.length)
        await turn()
        f.pull(0, 4)
        await turn()
        const repeat = f.provider.uploadState
        f.copy('2', other)
        assert.deepEqual(f.announcements, ['rdp-connection.test.mjs'])
        assert.deepEqual(f.chunks, [bytes, bytes.subarray(0, 4)])
        if (outcome === 'completed') f.pull(4, bytes.length - 4)
        if (outcome === 'failed') f.provider.failPendingUpload('interrupted')
        if (outcome === 'expired') {
            t.mock.timers.tick(59999)
            assert.equal(f.provider.isUploadInProgress(), true)
            t.mock.timers.tick(5001)
        }
        await turn()
        if (outcome === 'completed') assert.deepEqual(Buffer.concat(f.chunks.slice(1)), bytes)
        assert.equal(f.provider.isUploadInProgress(), false)
        assert.deepEqual(f.notices, [], 'a repeat pull has no pending local paste')
        assert.deepEqual(f.announcements, ['rdp-connection.test.mjs'])
        f.copy('2', other)
        assert.deepEqual(f.announcements, ['rdp-connection.test.mjs', 'clipboard.ts'])
        f.copy('3', source)
        assert.deepEqual(f.announcements, ['rdp-connection.test.mjs', 'clipboard.ts', 'desktop.service.ts'])
        f.answer(true)
        f.answer(true)
        f.pull(0, 4)
        await turn()
        const current = f.provider.uploadState
        f.provider.finishUploadBatch(repeat)
        assert.ok(f.provider.uploadState === current, 'late completion')
        f.provider.failPendingUpload('late failure', repeat)
        assert.ok(f.provider.uploadState === current, 'late failure')
        f.copy('4', local)
        assert.deepEqual(f.announcements, ['rdp-connection.test.mjs', 'clipboard.ts', 'desktop.service.ts'])
        f.pull(4, 124)
        await turn()
        assert.deepEqual(Buffer.concat(f.chunks.slice(-2)), readFileSync(source).subarray(0, 128))
    })
}

test('only the second acceptance releases the second paste', async t => {
    const f = connected(t)
    f.answer(true)
    f.paste(local)
    f.copy('2', other)
    f.paste(other)
    f.answer(true)
    await turn()
    assert.deepEqual(f.sent, [])
    f.answer(true)
    await turn()
    assert.deepEqual(f.sent, ['A'])
    assert.equal(f.provider.pasteAckTimeout, undefined)
})

test('a rich announcement cancels a queued paste and gets its own reply', async t => {
    const f = connected(t)
    f.paste(local)
    const replies = []
    f.files.clipboardAnswered().then(ok => replies.push(ok))
    f.transport.offerClipboard({}, () => true)
    f.answer(true)
    await turn()
    assert.deepEqual(replies, [])
    f.answer(false)
    await turn()
    assert.deepEqual(replies, [false])
    t.mock.timers.tick(3000)
    await turn()
    assert.deepEqual(f.sent, [])
})

test('replacement after acceptance but before dispatch retires the paste', async t => {
    const f = connected(t)
    f.paste(local)
    f.answer(true)
    await Promise.resolve()
    f.copy('2', other)
    await turn()
    assert.deepEqual(f.sent, [])
})

test('a newer clipboard announcement retires the preceding rich waiter', async t => {
    const f = connected(t)
    const replies = []
    f.files.clipboardAnswered().then(ok => replies.push(['first', ok]))
    f.transport.offerClipboard({}, () => true)
    f.files.clipboardAnswered().then(ok => replies.push(['second', ok]))
    f.transport.offerClipboard({}, () => true)
    f.answer(false)
    await turn()
    assert.deepEqual(replies, [['first', false]])
    f.answer(true)
    await turn()
    assert.deepEqual(replies, [['first', false], ['second', true]])
})

test('an accepted offer cannot survive replacement in the same turn', async t => {
    const f = connected(t)
    f.copy('1', local)
    const replies = []
    f.files.offerAnswered().then(ok => replies.push(ok))
    f.answer(true)
    f.copy('2', other)
    await turn()
    assert.deepEqual(replies, [false])
})

test('an outstanding reader is retained during a passive copy', async t => {
    const f = connected(t)
    const gate = Promise.withResolvers()
    let aborted = false
    globalThis.FileReader = class {
        async readAsArrayBuffer(blob) {
            await gate.promise
            this.result = await blob.arrayBuffer()
            this.onload()
        }
        abort() { aborted = true }
    }
    f.paste(local)
    f.pull(0, 4)
    f.copy('2', other)
    assert.equal(aborted, false)
    assert.deepEqual(f.chunks, [])
    gate.resolve()
    await turn()
    assert.deepEqual(f.chunks, [readFileSync(local).subarray(0, 4)])
})

test('unannounced clipboard waits expire on replacement, revocation and disposal', async t => {
    const f = connected(t)
    const answers = []
    const wait = () => f.files.clipboardAnswered().then(ok => answers.push(ok))
    wait()
    wait()
    f.files.revoke()
    await turn()
    assert.deepEqual(answers, [false, false])
    wait()
    f.files.dispose()
    t.mock.timers.tick(3000)
    await turn()
    assert.deepEqual(answers, [false, false, false])
})

test('the timeout checks the identity before reporting acceptance', async t => {
    const f = connected(t)
    assert.equal(await f.files.offerAnswered(), false)
    f.copy('1', local)
    const answer = f.files.offerAnswered()
    f.copy('2', other)
    t.mock.timers.tick(3000)
    assert.equal(await answer, false)
})

test('a queued copy is dropped if a newer text offer arrives during the pull', async t => {
    const f = connected(t)
    f.paste(local)
    f.pull(0, 4)
    f.copy('2', other)
    f.transport.offerClipboard({}, () => true)
    f.pull(4, readFileSync(local).length - 4)
    await turn()
    assert.deepEqual(f.announcements, ['rdp-connection.test.mjs'])
})

test('a paste error stays with its original desktop', async t => {
    const f = connected(t)
    f.session.ui.ctrlV = () => { throw Error('closed') }
    f.paste(local)
    f.answer(true)
    await turn()
    assert.deepEqual(f.session.log, ['keys: file paste failed: closed'])
})
