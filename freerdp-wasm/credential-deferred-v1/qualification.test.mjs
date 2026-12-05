import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { Worker } from 'node:worker_threads'
import { readFixtureArtifacts } from './artifacts.mjs'
import { cases } from './qualification.mjs'

const artifacts = process.env.PADDY_DEFERRED_ARTIFACTS
assert.ok(artifacts, 'Set PADDY_DEFERRED_ARTIFACTS to the rebuilt credential fixture assets')
const assets = await readFixtureArtifacts(artifacts)

function openThread (script) {
    return new Worker(new URL('node-worker.mjs', import.meta.url), {
        workerData: {
            launcherSource: assets.get('tabby-freerdp.js').toString('utf8'),
            wasmBytes: assets.get('tabby-freerdp.wasm'),
            script,
            name: '',
        },
    })
}

function openWorker () {
    const thread = openThread('worker.js?credential-deferred-v1')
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

const partialInput = cases.get('partial input at EOF cannot approve the waiting attempt')
for (const [name, interrupt, message, waitingForEvent] of [
    ['deadline', (_, deadline) => deadline.abort(), 'Credential fixture worker timed out'],
    ['transport error', worker => worker.onerror(new Error('broken transport')), 'broken transport'],
    ['premature exit', worker => worker.onmessage({ data: { type: 'exit', code: 7 } }),
        'Worker exited 7 before fixture input drained'],
    ['premature exit without an event', worker => worker.onmessage({ data: { type: 'exit', code: 7 } }),
        'Worker exited 7 before fixture event', true],
]) {
    test(`${name} detaches a stalled reader and terminates exactly once`, { timeout: 2_000 }, async ({ mock }) => {
        const deadline = new AbortController()
        mock.method(AbortSignal, 'timeout', () => deadline.signal)
        const memory = new SharedArrayBuffer(134_217_728)
        const outputAddress = 2 * 1024 * 1024
        const evidenceAddress = outputAddress * 2
        const input = new Int32Array(memory, 0, 3)
        const output = new Int32Array(memory, outputAddress, 3)
        const shutdown = []
        const worker = {
            postMessage () {},
            terminate () { shutdown.push([Array.from(input), Array.from(output)]) },
        }
        let result = 'still pending'
        const settled = partialInput(() => {
            queueMicrotask(() => worker.onmessage({ data: {
                type: 'ready', memory, inputAddress: 0, outputAddress,
                evidenceAddress, created: 16, active: 16,
            } }))
            return worker
        }).then(() => { result = 'resolved' }, error => { result = error.message })

        await Atomics.waitAsync(input, 1, 0).value
        assert.equal(Atomics.load(input, 1), 11, 'startup frame was published')
        if (!waitingForEvent) {
            const partial = Atomics.waitAsync(input, 1, 11).value
            Atomics.store(input, 0, 11)
            // Waiting sample for the three absent credentials, before publishing 'w'.
            new Uint32Array(memory, evidenceAddress + 7 * 4, 3).set([1, 1, 1])
            new Uint8Array(memory, outputAddress + 12, 11).set([0x77, 0, 0, 0, 6, 1, 0, 0, 0, 1, 0])
            Atomics.store(output, 1, 11)
            Atomics.notify(output, 1)
            await partial
            assert.deepEqual(Array.from(input), [11, 21, 0], 'partial approval was published with no further reads')
        }
        const closedRings = waitingForEvent ? [[0, 11, 1], [0, 0, 1]] : [[11, 21, 1], [11, 11, 1]]

        try {
            interrupt(worker, deadline)
            await setImmediate()
            assert.equal(result, message, 'attempt settled without another read')
            assert.deepEqual(shutdown, [closedRings], 'both rings were stable and closed at shutdown')
        } finally {
            if (result === 'still pending') {
                Atomics.store(input, 0, 21)
                Atomics.notify(input, 0)
                worker.onmessage({ data: { type: 'exit', code: 2, created: 16, active: 0 } })
                deadline.abort()
            }
        }
        await settled
        assert.deepEqual([Array.from(input), Array.from(output)], shutdown[0], 'cursors stayed settled after shutdown')
    })
}

for (const [name, interrupt, message] of [
    ['deadline', (_, deadline) => deadline.abort(), 'Credential fixture worker timed out'],
    ['premature exit', worker => worker.onmessage({ data: { type: 'exit', code: 7 } }),
        'Worker exited 7 before fixture startup'],
]) {
    test(`${name} before readiness terminates without accepting late startup`, async ({ mock }) => {
        const deadline = new AbortController()
        mock.method(AbortSignal, 'timeout', () => deadline.signal)
        const calls = []
        let result = 'still pending'
        const worker = {
            postMessage () { calls.push('start') },
            terminate () { calls.push('terminate') },
        }
        const settled = partialInput(() => worker).then(() => { result = 'resolved' }, error => { result = error.message })
        try {
            interrupt(worker, deadline)
            await setImmediate()
            assert.equal(result, message)
            worker.onmessage({ data: {
                type: 'ready', memory: new SharedArrayBuffer(134_217_728), inputAddress: 0,
                outputAddress: 2 * 1024 * 1024, evidenceAddress: 4 * 1024 * 1024, created: 16, active: 16,
            } })
            await setImmediate()
            assert.deepEqual(calls, ['terminate'])
        } finally {
            deadline.abort()
            await settled
        }
    })
}

test('the old controlled Worker mode refuses fixture artifacts', async () => {
    const thread = openThread('worker.js?bounded')
    try {
        const [event] = await once(thread, 'message', { signal: AbortSignal.timeout(12_000) })
        assert.deepEqual([event.type, event.message], [
            'error',
            'Error: FreeRDP Worker artifact does not match the fixture mode',
        ], 'fixture assets cannot run in the old Worker mode')
    } finally {
        await thread.terminate()
    }
})
