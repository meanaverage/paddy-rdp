// This program runs in the guarded copy. The pane, component, WASM and private clipboard are real.
async function checkClipboard() {
    const equal = (actual, expected, message) => {
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
            throw new Error(message + ' expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual))
        }
    }
    const requireValue = (value, message) => { if (!value) throw new Error(message); return value }
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
    async function until(read, name) {
        for (let i = 0; i < 150; ++i) {
            const value = await read()
            if (value) return value
            await delay(20)
        }
        throw new Error('Timed out waiting for ' + name)
    }

    const { desktop } = await until(() => window.__remoteDesktop, 'the RDP plugin')
    const core = window.require('tabby-core')
    const app = window.tabby.get(core.AppService)
    const zone = window.tabby.get(window.require('@angular/core').NgZone)
    const profiles = window.tabby.get(core.ProfilesService)
    const originalConnect = desktop.connect
    const realDocumentFocus = Object.getOwnPropertyDescriptor(document, 'hasFocus')
    const writeDescriptor = requireValue(Object.getOwnPropertyDescriptor(navigator.clipboard, 'writeIfCurrent'),
        'the trusted clipboard bridge is missing writeIfCurrent')
    const guardWrite = writeDescriptor.value.bind(navigator.clipboard)
    const setGuardedWrite = value => Object.defineProperty(navigator.clipboard, 'writeIfCurrent', { ...writeDescriptor, value })
    const restoreGuardedWrite = () => Object.defineProperty(navigator.clipboard, 'writeIfCurrent', writeDescriptor)
    const refuseWrite = () => setGuardedWrite(async () => { throw new DOMException('fixture write refused', 'NotAllowedError') })
    let pageFocused = false
    const formats = ['image/png', 'text/html', 'text/plain']
    const pngCanvas = document.createElement('canvas')
    pngCanvas.width = pngCanvas.height = 2
    pngCanvas.getContext('2d').fillRect(0, 0, 2, 2)
    const png = await new Promise(resolve => pngCanvas.toBlob(resolve, 'image/png'))
    const pngBytes = [...new Uint8Array(await png.arrayBuffer())]
    const local = 'Local rich copy'
    const notice = entry => entry.session.overlay.querySelector('.trd-clipboard-notice')
    const entries = []
    const endReason = { reason: () => 'fixture complete' }

    async function writeLocal() {
        await navigator.clipboard.write([new ClipboardItem({
            'text/plain': new Blob([local], { type: 'text/plain' }),
            'text/html': new Blob(['<b>' + local + '</b>'], { type: 'text/html' }),
            'image/png': png,
        })])
    }

    async function checkLocal(text) {
        const [item] = await navigator.clipboard.read()
        equal([...item.types].sort(), formats, 'native clipboard formats')
        equal(await (await item.getType('text/plain')).text(), text, 'native clipboard text')
        equal(await (await item.getType('text/html')).text(), '<b>' + text + '</b>', 'native clipboard HTML')
        equal([...new Uint8Array(await (await item.getType('image/png')).arrayBuffer())], pngBytes, 'native clipboard PNG')
    }

    async function openPane(mode) {
        pageFocused = false
        const entry = { sent: [] }
        entries.push(entry)
        desktop.connect = async () => {}
        try {
            const opened = await zone.run(() => profiles.openNewTabForProfile({
                type: 'rdp', name: 'Clipboard fixture ' + mode,
                options: { host: '127.0.0.1', port: 3389, kind: 'xrdp', clipboard: mode,
                    username: '', domain: '', account: null, via: '', gateway: '', gatewayAccount: null },
            }))
            entry.pane = opened.getFocusedTab?.() ?? opened
            entry.tab = app.tabs.find(tab => tab === entry.pane || tab.getAllTabs?.().includes(entry.pane)) ?? opened
            entry.session = await until(() => desktop.sessions.get(entry.pane), 'the real desktop session')
        } finally {
            desktop.connect = originalConnect
        }

        const backend = entry.backend = await desktop.ironrdp.create('ERROR')
        const Builder = backend.Backend.SessionBuilder
        const remoteRun = new Promise(resolve => { entry.finish = () => resolve(endReason) })
        // Keep all builder setters. Replace the finish of connect with an in-memory peer.
        backend.Backend = { ...backend.Backend, SessionBuilder: class extends Builder {
            remoteClipboardChangedCallback(callback) {
                entry.deliver = callback
                return super.remoteClipboardChangedCallback(callback)
            }
            async connect() {
                return {
                    desktopSize: () => ({ width: 640, height: 480 }),
                    offerClipboard: (data, isCurrent) => {
                        if (!isCurrent()) throw new Error('the synthetic peer received an inactive clipboard offer')
                        const items = data.items()
                        try {
                            entry.sent.push(items.map(item => {
                                const value = item.value()
                                return [item.mimeType(), value instanceof Uint8Array ? [...value] : value]
                            }))
                        } finally { for (const item of items) item.free() }
                    },
                    resize() {},
                    releaseAllInputs() {},
                    synchronizeLockKeys() {},
                    applyInputs() {},
                    shutdown: entry.finish,
                    run: () => { entry.active = true; return remoteRun },
                }
            }
        } }

        const { session, pane } = entry
        session.initialSize = { width: 640, height: 480, scale: 100 }
        session.proxy = { url: 'ws://127.0.0.1:1/private-fixture', token: 'fixture', failure: null, close() {} }
        const target = { label: 'Synthetic desktop', hostname: '127.0.0.1', direct: true }
        entry.running = desktop.run(pane, target, session.spec, session, backend, {
            host: '127.0.0.1', port: 3389, domain: '', credentials: { username: 'synthetic', password: '' },
        })
        void entry.running.then(result => { entry.outcome = result })
        await until(() => entry.active || entry.outcome, 'synthetic wire connection')
        requireValue(entry.active, 'RDP failed to connect: ' + JSON.stringify(entry.outcome))
        equal(session.clipboard, mode, 'effective clipboard mode')
        entry.element = session.host.querySelector('iron-remote-desktop')
        equal(entry.element.nativeClipboard, true, 'Paddy native clipboard option')
        return entry
    }

    async function closePane(entry) {
        if (entry.pane && desktop.sessions.has(entry.pane)) desktop.disconnect(entry.pane)
        entry.finish?.()
        if (entry.running) await Promise.race([entry.running, delay(2000)])
        if (entry.tab && app.tabs.includes(entry.tab)) await zone.run(() => app.closeTab(entry.tab, false))
        entry.backend?.runtime?.dispose()
    }

    function focus(entry) {
        entry.element.shadowRoot.querySelector('canvas').focus({ preventScroll: true })
        equal(document.activeElement === entry.element, true, 'desktop canvas focus')
        pageFocused = true
        window.dispatchEvent(new FocusEvent('focusin'))
    }

    function offer(entry, text) {
        const data = new entry.backend.Backend.ClipboardData()
        data.addText('text/plain', text)
        data.addText('text/html', '<b>' + text + '</b>')
        data.addBinary('image/png', new Uint8Array(pngBytes))
        entry.deliver(data)
    }

    function pending(entry) {
        return desktop.pendingClipboardCopy(entry.pane)
    }

    try {
        // Simulate content focus inside the hidden WKWebView. The process stays behind the guard.
        Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => pageFocused })
        await writeLocal()
        const both = await openPane('both')
        await both.session.ui.sendClipboardData()
        equal(both.sent, [[['text/plain', local], ['text/html', '<b>' + local + '</b>'], ['image/png', pngBytes]]], 'rich outgoing payload')

        offer(both, 'Remote rich copy')
        await delay(25)
        equal(pending(both), undefined, 'remote copy waits for first focus')
        await checkLocal(local)
        focus(both)
        const retry = await until(() => pending(both), 'recoverable first-focus clipboard offer')
        const button = requireValue(notice(both)?.querySelector('button.btn-primary'), 'the recovery notice button is missing')
        equal(button.textContent, 'Copy from remote desktop', 'recovery action')
        both.session.files.toast('Synthetic file offer', [{ label: 'Save to Downloads', run() {} }], 0)
        refuseWrite()
        try {
            button.click()
            await until(() => notice(both)?.textContent.includes('You can retry the copy'), 'retry feedback')
            equal(pending(both) === retry, true, 'failed write is still retryable')
        } finally {
            restoreGuardedWrite()
        }
        await checkLocal(local)
        await retry()
        await checkLocal('Remote rich copy')
        equal(pending(both), undefined, 'successful copy retires the action')
        equal(notice(both), null, 'successful copy clears its notice')
        requireValue(both.session.overlay.querySelector('.trd-toast')?.textContent.includes('Save to Downloads'), 'the file offer was lost')
        await closePane(both)

        const receive = await openPane('fromRemote')
        equal(await desktop.sendClipboard(receive.session), false, 'sending is blocked in receive-only mode')
        focus(receive)
        refuseWrite()
        let obsolete
        try {
            offer(receive, 'Receive-only offer')
            obsolete = await until(() => pending(receive), 'receive-only copy recovery')
        } finally {
            restoreGuardedWrite()
        }
        await obsolete()
        await checkLocal('Receive-only offer')

        refuseWrite()
        let revoked
        try {
            offer(receive, 'Revoked offer')
            revoked = await until(() => pending(receive), 'copy to revoke')
        } finally {
            restoreGuardedWrite()
        }
        let allowSerialization
        const serialization = new Promise(resolve => { allowSerialization = resolve })
        let serializing = false
        let dispatched
        setGuardedWrite(async ([item], current) => {
            dispatched = await guardWrite([{
                types: item.types,
                async getType(type) {
                    serializing = true
                    await serialization
                    return item.getType(type)
                },
            }], current)
            return dispatched
        })
        const queued = revoked()
        try {
            await until(() => serializing, 'native clipboard serialization')
            equal(dispatched, undefined, 'the write is held inside the native bridge')
            equal(desktop.applyClipboard(receive.session, 'off'), true, 'live permission narrowing')
            equal(pending(receive), undefined, 'revocation removes the action')
            equal(notice(receive), null, 'revocation dismisses the notice')
        } finally {
            allowSerialization()
            await queued
            restoreGuardedWrite()
        }
        equal(dispatched, false, 'the native bridge skipped the stale write')
        await checkLocal('Receive-only offer')
        equal(receive.sent.length, 0, 'receive-only sent nothing')
        await closePane(receive)

        const off = await openPane('off')
        equal(off.deliver, undefined, 'off does not register incoming callbacks')
        equal(pending(off), undefined, 'off does not provide a recovery action')
        await revoked()
        await checkLocal('Receive-only offer')
        await closePane(off)

        const permissions = requireValue(navigator.permissions, 'the WebKit Permissions API is missing')
        const queryDescriptor = Object.getOwnPropertyDescriptor(permissions, 'query')
        const realQuery = permissions.query.bind(permissions)
        const readDescriptor = Object.getOwnPropertyDescriptor(navigator.clipboard, 'read')
        for (const state of ['denied', 'prompt']) {
            const status = Object.assign(new EventTarget(), { state })
            let reads = 0
            Object.defineProperty(permissions, 'query', {
                configurable: true, value: name => name.name === 'clipboard-read' ? Promise.resolve(status) : realQuery(name),
            })
            Object.defineProperty(navigator.clipboard, 'read', {
                ...readDescriptor, value: async () => { reads++; return [] },
            })
            try {
                const blocked = await openPane('both')
                focus(blocked)
                const manualError = await blocked.session.ui.sendClipboardData().then(() => null, error => error.backtrace())
                equal(manualError, state === 'denied' ? 'Clipboard read permission is denied.' : 'Clipboard read permission is not granted.',
                    'manual sending is blocked by ' + state)
                await delay(125)
                equal(reads, 0, 'the trusted WebKit clipboard is never read under ' + state)
                equal(blocked.sent, [], 'nothing is sent under ' + state)
                await closePane(blocked)
            } finally {
                if (queryDescriptor) Object.defineProperty(permissions, 'query', queryDescriptor)
                else delete permissions.query
                Object.defineProperty(navigator.clipboard, 'read', readDescriptor)
            }
        }
        return true
    } finally {
        restoreGuardedWrite()
        if (realDocumentFocus) Object.defineProperty(document, 'hasFocus', realDocumentFocus)
        else delete document.hasFocus
        desktop.connect = originalConnect
        for (const entry of entries.reverse()) await closePane(entry)
        await navigator.clipboard.writeText('')
    }
}

export default ['RDP: native rich clipboard and remote copy recovery follow the connected pane', 'return await (' + checkClipboard.toString() + ')()']
