import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Worker } from 'node:worker_threads'
import { readFixtureArtifacts } from './artifacts.mjs'
import { cases } from './qualification.mjs'

const artifacts = process.env.PADDY_DEFERRED_ARTIFACTS
assert.ok(artifacts, 'Set PADDY_DEFERRED_ARTIFACTS to the rebuilt credential fixture assets')
const assets = await readFixtureArtifacts(artifacts)

function openWorker (script = 'worker.js?credential-deferred-v1') {
    const thread = new Worker(new URL('node-worker.mjs', import.meta.url), {
        workerData: {
            launcherSource: assets.get('tabby-freerdp.js').toString('utf8'),
            wasmBytes: assets.get('tabby-freerdp.wasm'),
            script,
            name: '',
        },
    })
    const worker = {
        postMessage: data => thread.postMessage(data),
        terminate: () => thread.terminate(),
    }
    thread.on('message', data => worker.onmessage({ data }))
    thread.on('error', error => worker.onerror(error))
    return worker
}

for (const [name, scenario] of cases) {
    test(name, () => scenario(() => openWorker()))
}

test('the old controlled Worker mode refuses fixture artifacts', async () => {
    const worker = openWorker('worker.js?bounded')
    try {
        const event = await new Promise((resolve, reject) => {
            worker.onerror = reject
            worker.onmessage = ({ data }) => resolve(data)
        })
        assert.deepEqual([event.type, event.message], [
            'error',
            'Error: FreeRDP Worker artifact does not match the fixture mode',
        ], 'fixture assets cannot run in the old Worker mode')
    } finally {
        await worker.terminate()
    }
})
