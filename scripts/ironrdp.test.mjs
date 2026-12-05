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
