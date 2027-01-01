import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

import { createBackend } from '../rdp-plugin/vendor/ironrdp-factory.js'

// The factory's logging bridge uses the browser global. No DOM or remote connection is needed.
globalThis.window = globalThis

test('the bundled IronRDP engine initializes independent connection backends', async () => {
    const bytes = await readFile(new URL('../rdp-plugin/vendor/ironrdp_web_bg.wasm', import.meta.url))
    const module = await WebAssembly.compile(bytes)
    const logs = []
    const [left, right] = await Promise.all([
        createBackend(module, 'DEBUG', line => logs.push(line)),
        createBackend(module, 'ERROR'),
    ])
    try {
        assert.notEqual(left.Backend.ClipboardData, right.Backend.ClipboardData)
        assert.notEqual(left.runtime.memory, right.runtime.memory)
        assert.ok(WebAssembly.Module.exports(module).some(({ name, kind }) => name === 'session_offerClipboard' && kind === 'function'))
        const rightSize = right.runtime.memory.buffer.byteLength
        left.runtime.memory.grow(1)
        assert.equal(right.runtime.memory.buffer.byteLength, rightSize)
        assert.ok(logs.some(line => /^DEBUG\b.*IronRDP is ready$/.test(line)))

        const local = new left.Backend.ClipboardData()
        const other = new right.Backend.ClipboardData()
        try {
            local.addText('text/plain', 'Paddy clipboard')
            local.addText('text/html', '<b>Paddy clipboard</b>')
            local.addBinary('image/png', new Uint8Array([0x89, 0x50, 0x4e, 0x47]))
            assert.deepEqual(local.items().map(item => [item.mimeType(), item.value()]), [
                ['text/plain', 'Paddy clipboard'],
                ['text/html', '<b>Paddy clipboard</b>'],
                ['image/png', new Uint8Array([0x89, 0x50, 0x4e, 0x47])],
            ])
            assert.deepEqual(other.items(), [])
        } finally {
            local.free()
            other.free()
        }

        // The 0.12 element calls this even with the native proxy's default empty list.
        const builder = new right.Backend.SessionBuilder()
        try {
            assert.equal(typeof builder.webSocketProtocols, 'function')
            const configured = builder.webSocketProtocols([])
            assert.ok(configured instanceof right.Backend.SessionBuilder)
            configured.free()
        } finally {
            builder.free()
        }
    } finally {
        left.runtime.dispose()
        right.runtime.dispose()
    }
})

test('the bundled provider ignores stale watchdogs and reader callbacks on a reused stream', async t => {
    const bytes = await readFile(new URL('../rdp-plugin/vendor/ironrdp_web_bg.wasm', import.meta.url))
    const { Backend, runtime, RdpFileTransferProvider } = await createBackend(await WebAssembly.compile(bytes), 'ERROR')
    const provider = new RdpFileTransferProvider()
    const builder = new Backend.SessionBuilder()
    for (const extension of provider.getBuilderExtensions()) builder.extension(extension).free()
    builder.free()
    const readers = [], replies = []
    const previous = globalThis.FileReader
    globalThis.FileReader = class {
        readAsArrayBuffer(blob) { this.blob = blob; readers.push(this) }
        abort() {}
        async finish() { this.result = await this.blob.arrayBuffer(); this.onload() }
    }
    t.after(() => {
        provider.dispose()
        runtime.dispose()
        if (previous) globalThis.FileReader = previous
        else delete globalThis.FileReader
    })
    t.mock.method(globalThis, 'setTimeout', callback => ({ fire: callback }))
    t.mock.method(globalThis, 'clearTimeout', () => {})
    provider.setSession({ invokeExtension: extension => extension.free() })
    provider.sendSubmitFileContents = (stream, error, data) => replies.push([stream, error, Buffer.from(data).toString()])
    const offer = text => provider.uploadFiles([new File([text], 'report')]).completion
    const pull = () => provider.handleFileContentsRequest({ streamId: 4, index: 0, flags: 2, position: 0, size: 3 })
    const first = offer('old')
    const ack = provider.pasteAckTimeout
    pull()
    const idle = provider.uploadInactivityTimeout, read = provider.uploadState.readerTimeouts.get(4)
    ack.fire()
    assert.equal(provider.isUploadInProgress(), true, 'first request disarmed the paste watchdog')
    const next = offer('new')
    void next.catch(() => {})
    await first
    const current = provider.uploadState
    ack.fire()
    assert.ok(provider.uploadState === current, 'old paste watchdog')
    pull()
    idle.fire()
    assert.ok(provider.uploadState === current, 'old inactivity watchdog')
    const reset = provider.uploadInactivityTimeout
    provider.acknowledgePaste()
    reset.fire()
    assert.ok(provider.uploadState === current, 'reset inactivity watchdog')
    await readers[0].finish()
    readers[0].onerror()
    read.fire()
    assert.deepEqual(replies, [], 'old readers must not answer the reused stream')
    assert.equal(provider.uploadState, current)
    await readers[1].finish()
    await next
    assert.deepEqual(replies, [[4, false, 'new']])

    // Progress listeners can replace the batch before the final completion callback.
    const completions = []
    let replacement
    const replace = () => { replacement = offer('end') }
    provider.on('upload-complete', file => completions.push(file.name))
    provider.on('upload-progress', replace)
    pull()
    await readers[2].finish()
    assert.deepEqual(completions, [], 'retired progress cannot complete the replacement')
    provider.off('upload-progress', replace)
    pull()
    await readers[3].finish()
    await replacement
    assert.deepEqual(completions, ['report'])
    assert.deepEqual(replies.at(-1), [4, false, 'end'])
})
