// Test bridge. stdin/stdout carry only the owner's controls and plaintext relay.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'

import { StreamRing } from './rings.mjs'

const checksum = bytes => createHash('sha256').update(bytes).digest('hex')

export async function startWorker (directory) {
    const manifest = JSON.parse(await readFile(join(directory, 'BUILD.json'), 'utf8'))
    assert.equal(manifest.fixture?.id, 'native-stream-v1')
    assert.equal(manifest.freerdp.version, '3.34.1')
    assert.equal(manifest.environment, 'worker')
    assert.equal(manifest.upstream?.commit, '908ebc6edafb24584d40e267a0eb11b0cb0eaa94')
    for (const [path, digest] of [
        ['../build.mjs', manifest.wrapperSHA256],
        ['upstream.patch', manifest.fixture.patchSHA256],
        ['startup.c', manifest.buildSources['native/paddy-native-stream-v1.c']],
    ]) {
        assert.equal(checksum(await readFile(new URL(path, import.meta.url))), digest, path)
    }
    async function artifact (file) {
        const bytes = await readFile(join(directory, file))
        assert.equal(checksum(bytes), manifest.files.find(entry => entry.path === file)?.sha256, file)
        return bytes
    }
    const launcherSource = (await artifact('tabby-freerdp.js')).toString()
    const wasmBytes = await artifact('tabby-freerdp.wasm')
    const worker = new Worker(new URL('../credential-deferred-v1/node-worker.mjs', import.meta.url), {
        workerData: { launcherSource, wasmBytes, script: '/worker.js?native-stream-v1', name: 'rdp' },
    })
    const signal = type => new Promise((resolve, reject) => {
        worker.on('message', message => {
            if (message.type === 'error') reject(new Error(message.message))
            if (message.type === type) resolve(message)
        })
        worker.once('error', reject)
        worker.once('exit', code => reject(new Error(`FreeRDP Worker exited without ${type} (${code})`)))
    })
    const exited = signal('exit')
    // The worker may fail while startup is still pending.
    exited.catch(() => {})
    try {
        const { memory, inputAddress, outputAddress, evidenceAddress } = await signal('ready')
        const input = new StreamRing(memory, inputAddress)
        const output = new StreamRing(memory, outputAddress)
        const state = new Int32Array(memory, evidenceAddress, 8)
        return {
            worker, input, output, state, exited,
            key: () => new Uint8Array(memory, evidenceAddress + 32, Atomics.load(state, 2)).slice(),
        }
    } catch (error) {
        await worker.terminate()
        throw error
    }
}

export async function relay (owner, start, deliver) {
    const chunks = owner[Symbol.asyncIterator]()
    const first = await chunks.next()
    if (first.done) return { cancelled: true }

    const { worker, input, output, state, exited, key } = await start()
    const receive = async () => {
        if (!await input.write(first.value)) return
        for await (const slab of chunks) {
            if (!await input.write(slab)) return
        }
        input.finish()
    }
    try {
        const incoming = receive()
        worker.postMessage({ type: 'start' })
        const outgoing = output.drain(deliver)
        const completed = exited.then(async report => {
            output.finish()
            await outgoing
            return report
        })
        const { code, active } = await Promise.race([
            completed,
            incoming.then(() => completed),
            outgoing.then(() => completed),
        ])
        return { code, active, state: [...state], key: Buffer.from(key()).toString('hex') }
    } finally {
        owner.destroy()
        input.close()
        output.close()
        await worker.terminate()
    }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    const deliver = bytes => new Promise((resolve, reject) => {
        process.stdout.write(bytes, error => error ? reject(error) : resolve())
    })
    const report = await relay(process.stdin, () => startWorker(process.argv[2]), deliver)
    console.error(JSON.stringify(report))
}
