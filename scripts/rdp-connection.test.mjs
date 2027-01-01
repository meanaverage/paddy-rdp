import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const { build } = require(process.env.PADDY_RDP_ESBUILD ?? 'esbuild')
const source = fileURLToPath(new URL('../rdp-plugin/src/desktop.service.ts', import.meta.url))
const clipboardSource = fileURLToPath(new URL('../rdp-plugin/src/clipboard.ts', import.meta.url))

const fake = {
    '@angular/core': 'export const Injectable = () => type => type, Component = Injectable, NgZone = class {}, ChangeDetectionStrategy = {}, ViewEncapsulation = {}',
    '@tauri-apps/api/core': 'export const invoke = () => { throw Error("Unexpected native call") }, Channel = class {}',
    'tabby-core': 'export const AppService = class {}, SplitTabComponent = class {}, NotificationsService = class {}, PlatformService = class {}, ConfigService = class {}, ProfilesService = class {}, SelectorService = class {}',
    'tabby-settings': 'export const SettingsTabProvider = class {}, SettingsTabComponent = class {}',
    'tabby-terminal': 'export const TerminalDecorator = class {}, BaseTerminalTabComponent = class {}',
    'tabby-tauri/remote/probe': 'export const osOf = () => {}, probeHost = () => {}, probe = () => {}, probeCache = {}',
    'tabby-tauri/remote/ssh': 'export const isSSHTab = () => false, systemSSH = () => {}, netSSH = () => {}',
    'tabby-tauri/remote/sshChannelStream': 'export const sshChannelStream = () => {}, SshChannelStream = class {}',
    'tabby-tauri/remote/targets': 'export const RemoteTargets = class {}, desktopPaneOf = () => {}, isRDPTab = () => false, RDP_PROFILE_TYPE = "rdp"',
    rxjs: 'export const Subject = class {}, Subscription = class {}',
    semver: 'export const valid = () => {}, gt = () => {}, prerelease = () => {}, compare = () => {}, rcompare = () => {}',
}

const result = await build({
    stdin: {
        resolveDir: fileURLToPath(new URL('..', import.meta.url)),
        contents: `export { RemoteDesktopService } from ${JSON.stringify(source)}
                   export { setUpClipboard } from ${JSON.stringify(clipboardSource)}`,
    },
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
const { RemoteDesktopService, setUpClipboard } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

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

test('the first Windows Retina connection includes its scale and still sends the physical layout', async () => {
    globalThis.customElements = { define() {} }
    globalThis.HTMLElement = class {}
    try {
        const { ConfigBuilder } = await import('../rdp-plugin/vendor/iron-remote-desktop.js')
        const connect = async (kind, sharpness = 'retina', hyperv, scaleExtension = true) => {
            const service = Object.create(RemoteDesktopService.prototype)
            service.screenScale = () => 1
            service.settingsFor = () => ({ sharpness, clipboard: 'both' })
            service.foldersFor = () => []
            service.applyKeyboardMode = service.desktopConnected = () => {}
            let config
            const layouts = []
            const ui = {
                configBuilder: () => new ConfigBuilder(),
                async connect(built) { config = built; return { run: async () => ({ reason: () => 'ended' }) } },
                enableFileTransfer(provider) {
                    provider.onUploadStarted = provider.onUploadFinished = () => {}
                },
                setEnableClipboard() {}, setVisibility() {},
                resize(...args) { layouts.push(args) },
            }
            const pane = {}
            const spec = { id: 'desk', kind, hyperv: hyperv && 'guest' }
            const session = {
                spec, log: [], status() {}, disposed: new Promise(() => {}),
                proxy: { url: 'ws://localhost', token: 'test' },
                overlay: Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ width: 1280, height: 720 }) }),
                host: { replaceChildren(element) {
                    element.dispatchEvent(new CustomEvent('ready', { detail: { irgUserInteraction: ui } }))
                } },
            }
            service.sessions = new Map([[pane, session]])
            const rdp = {
                RdpFileTransferProvider: class { handleFileContentsRequest() {} on() {} },
                displayControl: () => 'display', vmConnect: () => 'vm',
                desktopScaleFactor: scaleExtension ? scale => ['scale', scale] : undefined,
            }
            const endpoint = { credentials: { username: 'user' }, host: 'desk', port: 3389, hyperv }
            const outcome = await service.runConnection(pane, {}, spec, session, rdp, endpoint, new AbortController().signal, () => {})
            assert.deepEqual(outcome, { connected: true, reason: 'ended' })
            return { size: config.desktopSize, scales: config.extensions.filter(Array.isArray), layouts }
        }
        globalThis.window = { devicePixelRatio: 1.5 }
        globalThis.document = { createElement: () => Object.assign(new EventTarget(), { setAttribute() {} }) }
        const retina = await connect('windows')
        assert.deepEqual(retina, {
            size: { width: 1920, height: 1080 }, scales: [['scale', 150]],
            layouts: [[1920, 1080, 150, 339, 191]],
        })
        assert.deepEqual(await connect('windows', 'retina', undefined, false), { ...retina, scales: [] })
        assert.deepEqual((await connect('windows', 'retina', 'enhanced')).scales, retina.scales)
        for (const args of [['windows', 'standard'], ['gnome'], ['xrdp'], ['windows', 'retina', 'basic']]) {
            assert.deepEqual((await connect(...args)).scales, [], args.join(' '))
        }
    } finally {
        delete globalThis.window
        delete globalThis.document
        delete globalThis.customElements
        delete globalThis.HTMLElement
    }
})
