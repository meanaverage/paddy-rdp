import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const { build } = require(process.env.PADDY_RDP_ESBUILD ?? 'esbuild')
const source = fileURLToPath(new URL('../rdp-plugin/src/desktop.service.ts', import.meta.url))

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
    entryPoints: [source], bundle: true, platform: 'node', format: 'esm', write: false,
    external: ['electron', '@electron/remote', 'tabby-terminal/package.json'], loader: { '.py': 'text' },
    logLevel: 'silent', tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
    plugins: [{ name: 'host-edges', setup(build) {
        build.onResolve({ filter: /^(?:@angular|@tauri-apps|tabby-|rxjs$|semver$)/ }, args =>
            Object.hasOwn(fake, args.path) ? { path: args.path, namespace: 'host-edge' } : undefined)
        build.onLoad({ filter: /.*/, namespace: 'host-edge' }, args => ({ contents: fake[args.path] }))
    } }],
})
const { RemoteDesktopService } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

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
