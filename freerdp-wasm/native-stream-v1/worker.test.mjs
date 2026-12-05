import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { test } from 'node:test'
import { startWorker } from './node.mjs'
import { CAPACITY, StreamRing } from './rings.mjs'

const artifacts = process.env.PADDY_STREAM_ARTIFACTS
const binding = Buffer.from([1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
const confirm = Buffer.from([3, 0, 0, 19, 14, 0xd0, 0, 0, 0, 0, 0, 2, 0, 8, 0, 2, 0, 0, 0])
const name = Buffer.from('rdp-cert.test')
const key = Buffer.from([0x04, 0x55, 0x66])
const release = Buffer.concat([Buffer.from('p'), binding])

function accept ({ selected = confirm, peer = binding, host = name, certKey = key } = {}) {
    const length = Buffer.alloc(3)
    length[0] = host.length
    length.writeUInt16BE(certKey.length, 1)
    return Buffer.concat([Buffer.from('a'), peer, selected, length, host, certKey])
}

async function waitFor (fn) {
    const deadline = performance.now() + 5000
    while (!fn()) {
        assert.ok(performance.now() < deadline, 'FreeRDP worker did not reach the expected state')
        await setImmediate()
    }
}

async function withWorker (act) {
    const session = await startWorker(artifacts)
    try {
        session.worker.postMessage({ type: 'start' })
        const deadline = AbortSignal.timeout(5000)
        await Promise.race([
            act(session),
            new Promise((_, reject) => deadline.addEventListener('abort',
                () => reject(Error('worker did not settle after the ring transition')), { once: true })),
        ])
    } finally {
        session.input.close()
        session.output.close()
        await session.worker.terminate()
    }
}

test('ring preserves wrap order and returns exactly one slab of credit', async () => {
    const ring = new StreamRing(new SharedArrayBuffer(CAPACITY + 16), 0)
    const cursor = 0xfffffffe
    Atomics.store(ring.cursors, 0, cursor)
    Atomics.store(ring.cursors, 1, cursor)
    assert.equal(await ring.write(Uint8Array.of(17, 18, 19, 20)), true)
    const forwarded = []
    const drain = ring.drain(async bytes => {
        forwarded.push(...bytes)
        if (forwarded.length === 4) ring.close()
    })
    await drain
    assert.deepEqual(forwarded, [17, 18, 19, 20])
    assert.equal(Atomics.load(ring.cursors, 0) >>> 0, 0)
    assert.equal(await ring.write(Uint8Array.of(80)), false)
})

test('ring closure wakes an empty reader and a full writer', async () => {
    const reader = new StreamRing(new SharedArrayBuffer(CAPACITY + 16), 0)
    const writer = new StreamRing(new SharedArrayBuffer(CAPACITY + 16), 0)
    const read = reader.drain(() => assert.fail('empty reader emitted bytes'))
    assert.equal(await writer.write(new Uint8Array(CAPACITY)), true)
    const write = writer.write(Uint8Array.of(1))
    assert.equal(Atomics.load(writer.cursors, 1), 65536)
    reader.close()
    writer.close()
    await Promise.race([
        Promise.all([read, write]).then(([, written]) => assert.equal(written, false)),
        new Promise((_, reject) => setTimeout(() => reject(Error('ring closure did not wake both peers')), 1000).unref()),
    ])
})

test('ring rejects ambiguous cursor distances before copying', async () => {
    const ring = new StreamRing(new SharedArrayBuffer(CAPACITY + 16), 0)
    Atomics.store(ring.cursors, 1, 65537)
    await assert.rejects(ring.drain(() => assert.fail('ambiguous cursor copied bytes')), /ring cursor exceeds capacity/)
    assert.equal(Atomics.load(ring.cursors, 1), 65537)
})

test('worker rejects version, replay, wrong binding, non-NLA and out-of-bound metadata before installing', { skip: !artifacts, timeout: 30_000 }, async () => {
    const other = Buffer.from(binding)
    other[16] = 29
    const old = Buffer.from(binding)
    old[0] = 0
    const nonNla = Buffer.from(confirm)
    nonNla[15] = 1
    const failure = Buffer.from(confirm)
    failure[11] = 3
    for (const [label, start, approved, grant, code, settled] of [
        ['wrong version', old, accept(), release, 2, 0],
        ['wrong acceptance binding', binding, accept({ peer: other }), release, 2, 1],
        ['wrong release binding', binding, accept(), Buffer.concat([Buffer.from('p'), other]), 1, 2],
        ['replayed acceptance as release', binding, accept(), accept(), 1, 2],
        ['release used as acceptance', binding, release, release, 2, 1],
        ['non-NLA confirmation', binding, accept({ selected: nonNla }), release, 1, 2],
        ['failure confirmation', binding, accept({ selected: failure }), release, 1, 2],
        ['empty hostname', binding, accept({ host: Buffer.alloc(0) }), release, 2, 1],
        ['oversized hostname', binding, accept({ host: Buffer.alloc(254, 0x61) }), release, 2, 1],
        ['embedded NUL', binding, accept({ host: Buffer.from('cert\0.test') }), release, 2, 1],
        ['empty key', binding, accept({ certKey: Buffer.alloc(0) }), release, 2, 1],
        ['oversized key', binding, accept({ certKey: Buffer.alloc(1025, 0x43) }), release, 2, 1],
    ]) {
        try {
            await withWorker(async ({ input, output, state, exited }) => {
                await input.write(Buffer.concat([start, approved, grant]))
                assert.equal((await exited).code, code, label)
                assert.deepEqual([...state.slice(0, 3)], [settled, 0, 0], label)
                assert.equal(Atomics.load(output.cursors, 1), 0, label)
            })
        } catch (error) {
            assert.fail(`${label}: ${error.message}`)
        }
    }
})

test('closed acceptance cannot release a blocked credential request', { skip: !artifacts, timeout: 10000 }, async () => {
    await withWorker(async ({ input, output, state, exited }) => {
        await input.write(Buffer.concat([binding, accept()]))
        await waitFor(() => Atomics.load(state, 0) === 2)
        assert.equal(Atomics.load(state, 1), 0)
        assert.equal(Atomics.load(output.cursors, 1), 0)
        input.close()
        assert.equal(await input.write(release), false)
        assert.equal((await exited).code, 1)
        assert.deepEqual([...state.slice(0, 3)], [2, 0, 0])
    })
})

test('actual NLA write blocks on its own ring and revocation wakes it', { skip: !artifacts, timeout: 10000 }, async () => {
    await withWorker(async ({ input, output, state, exited }) => {
        // Fill only the accounting window. The synthetic bytes have no peer.
        Atomics.store(output.cursors, 1, 65536)
        await input.write(Buffer.concat([binding, accept(), release]))
        await waitFor(() => Atomics.load(state, 5) > 0)
        assert.equal(Atomics.load(state, 1), 1)
        assert.equal(Atomics.load(output.cursors, 1), 65536)
        output.close()
        input.close()
        assert.equal((await exited).code, 1)
        assert.equal(Atomics.load(output.cursors, 1), 65536)
        assert.equal(Atomics.load(state, 7), 0)
    })
})

test('actual activation wait wakes on peer input and stops before proof', { skip: !artifacts, timeout: 10000 }, async () => {
    for (const [version, error] of [[4, 0x0002000c], [5, 0x0002000b]]) {
        await withWorker(async ({ input, output, state, exited }) => {
            const offered = []
            const draining = output.drain(async bytes => offered.push(...bytes))
            await input.write(Buffer.concat([binding, accept(), release]))
            await waitFor(() => Atomics.load(state, 4) > 0)
            await waitFor(() => offered.length > 0)
            assert.equal(offered[0], 0x30)
            const before = offered.length
            await input.write(Uint8Array.of(0x30, 5, 0xa0, 3, 2, 1, version))
            input.finishInput()
            assert.equal((await exited).code, 1)
            assert.equal(Atomics.load(state, 6), error, `CredSSP version ${version}`)
            assert.equal(offered.length, before)
            output.close()
            await draining
        })
    }
})

test('native stream build mode enforces the exact Tabby pin', async () => {
    const { spawnSync } = await import('node:child_process')
    const { fileURLToPath } = await import('node:url')
    const root = fileURLToPath(new URL('../..', import.meta.url))
    const build = fileURLToPath(new URL('../build.mjs', import.meta.url))
    const run = spawnSync(process.execPath, [
        build, root, root, root, root, '--native-stream-v1',
    ], { encoding: 'utf8' })
    assert.equal(run.status, 1)
    assert.match(run.stderr, /Use the exact Tabby RDP fixture release 908ebc6/)
})
