import assert from 'node:assert/strict'
import { test } from 'node:test'

import { FixtureSessions } from './session.mjs'

// Constants from the release IPC ABI, independent of the fixture adapter.
const CAPACITY = 1_048_576
const HEADER = 12
const OFFSET = CAPACITY + HEADER
const SLAB = 65_536

function memory () {
    const buffer = new SharedArrayBuffer(2 * OFFSET)
    return {
        buffer,
        input: new Int32Array(buffer, 0, 3),
        output: new Int32Array(buffer, OFFSET, 3),
        inputBytes: new Uint8Array(buffer, HEADER, CAPACITY),
        outputBytes: new Uint8Array(buffer, OFFSET + HEADER, CAPACITY),
    }
}

function fixture (t) {
    const owner = new FixtureSessions()
    const rings = memory()
    const generation = owner.attach(rings.buffer, 0, OFFSET)
    t.after(() => owner.detach(generation))
    return { owner, generation, ...rings }
}

function writeOutput (output, bytes, start, data) {
    Atomics.store(output, 0, start)
    for (let i = 0; i < data.length; ++i) {
        bytes[(start + i) % CAPACITY] = data[i]
    }
    Atomics.store(output, 1, start + data.length)
    Atomics.notify(output, 1)
}

test('admits only one owner and requires fresh disjoint shared rings', t => {
    const { owner, generation, buffer } = fixture(t)
    const fresh = memory()
    assert.throws(() => owner.attach(fresh.buffer, 0, OFFSET), /already attached/)
    assert.equal(owner.detach(generation), true)
    for (const bad of [
        [new ArrayBuffer(2 * OFFSET), 0, OFFSET],
        [fresh.buffer, 0, 4],
        [fresh.buffer, 0, OFFSET + 4],
        [fresh.buffer, 0, Number.NaN],
        [fresh.buffer, 1, OFFSET],
    ]) {
        assert.throws(() => owner.attach(...bad), /two disjoint shared rings/)
    }
    assert.throws(() => owner.attach(buffer, 0, OFFSET), /already been closed/)
    const next = owner.attach(fresh.buffer, 0, OFFSET)
    assert.notEqual(next, generation)
    assert.equal(owner.detach(generation), false)
    assert.deepEqual(Array.from(fresh.input), [0, 0, 0])
    assert.equal(owner.detach(next), true)
})

test('refuses oversized or empty input slabs before publishing bytes', async t => {
    const { owner, generation, input } = fixture(t)
    await assert.rejects(owner.input(generation, new Uint8Array(SLAB + 1)), /size bound/)
    await assert.rejects(owner.input(generation, new Uint8Array(0)), /size bound/)
    await assert.rejects(owner.input(generation, new ArrayBuffer(1)), /size bound/)
    assert.deepEqual(Array.from(input), [0, 0, 0])
    assert.equal(await owner.input(generation, Uint8Array.of(7)), 'stored', 'well-formed input works after rejection')
})

test('publishes input bytes and the write cursor before waking the reader', async t => {
    const { owner, generation, input, inputBytes } = fixture(t)
    const notifications = []
    const notify = Atomics.notify
    t.mock.method(Atomics, 'notify', (marks, index) => {
        notifications.push([marks.buffer === input.buffer, marks.byteOffset, index, Atomics.load(marks, index), inputBytes[0]])
        return notify(marks, index)
    })
    assert.equal(await owner.input(generation, Uint8Array.of(7)), 'stored')
    assert.deepEqual(notifications, [[true, 0, 1, 1, 7]], 'input notification sees the published write cursor and byte')
})

test('bounds a parked input producer and snapshots bytes before waiting for ring capacity', async t => {
    const { owner, generation, input, inputBytes } = fixture(t)
    input[1] = CAPACITY - 1
    const bytes = Uint8Array.of(73, 79, 82)
    const waiting = owner.input(generation, bytes)
    assert.deepEqual(Array.from(input), [0, CAPACITY, 0])
    let extra
    const overflow = owner.input(generation, Uint8Array.of(84)).then(result => { extra = result })
    await Promise.resolve()
    assert.equal(extra, 'busy')
    await overflow
    bytes.fill(0)
    Atomics.store(input, 0, 2)
    Atomics.notify(input, 0)
    assert.equal(await waiting, 'stored')
    assert.deepEqual(Array.from(input), [2, CAPACITY + 2, 0])
    assert.deepEqual([inputBytes[CAPACITY - 1], inputBytes[0], inputBytes[1]], [73, 79, 82])
})

test('waits until the released reader has consumed all stored bytes', async t => {
    const { owner, generation, input } = fixture(t)
    assert.equal(await owner.input(generation, Uint8Array.of(1, 2, 3)), 'stored')
    let drained = false
    const waiting = owner.inputDrained(generation).then(value => { drained = true; return value })
    await Promise.resolve()
    assert.equal(drained, false)
    Atomics.store(input, 0, 3)
    Atomics.notify(input, 0)
    assert.equal(await waiting, 'drained')
})

test('waits for a pending writer even when the currently published bytes have drained', async t => {
    const { owner, generation, input } = fixture(t)
    input[1] = CAPACITY
    const pending = owner.input(generation, Uint8Array.of(1))
    // Move the native read cursor without waking either waiter yet.
    Atomics.store(input, 0, CAPACITY)
    let drained = false
    const settled = owner.inputDrained(generation).then(result => { drained = true; return result })
    await Promise.resolve()
    assert.equal(drained, false)
    Atomics.notify(input, 0)
    assert.equal(await pending, 'stored')
    Atomics.store(input, 0, CAPACITY + 1)
    Atomics.notify(input, 0)
    assert.equal(await settled, 'drained')
})

test('rejects an impossible cursor distance in both directions', async t => {
    const { owner, generation, input, output, outputBytes } = fixture(t)
    input[1] = CAPACITY + 1
    output[1] = CAPACITY + 1
    await assert.rejects(owner.output(generation), /cursor distance exceeds capacity/)
    await assert.rejects(owner.input(generation, Uint8Array.of(1)), /cursor distance exceeds capacity/)
    Atomics.store(input, 1, 0)
    assert.equal(await owner.input(generation, Uint8Array.of(1)), 'stored', 'restored input cursor admits a slab')
    writeOutput(output, outputBytes, 0, Uint8Array.of(9))
    const credit = await owner.output(generation)
    assert.deepEqual(credit, { generation, sequence: 1, size: 1 }, 'restored output cursor admits a credit')
    assert.equal(owner.consumeOutput(credit, data => assert.deepEqual([...data], [9])), true)
})

test('holds one output slab and releases only its exact credit through uint32 wrap', async t => {
    const { owner, generation, output, outputBytes } = fixture(t)
    assert.equal(owner.consumeOutput({ generation }, assert.fail), false)
    const received = owner.output(generation)
    let extra
    const overflow = owner.output(generation).then(result => { extra = result })
    await Promise.resolve()
    assert.equal(extra, 'busy')
    await overflow
    const bytes = Uint8Array.from({ length: 65_537 }, (_, i) => (i + 17) % 251)
    writeOutput(output, outputBytes, 0xffff_fffe, bytes)
    const first = await received
    assert.deepEqual(first, { generation, sequence: 1, size: 65_536 })
    assert.equal(await owner.output(generation), 'busy')
    assert.equal(owner.consumeOutput({ ...first, sequence: 2 }, () => {
        assert.fail('wrong sequence delivered')
    }), false)
    assert.equal(Atomics.load(output, 0), -2)
    assert.throws(() => owner.consumeOutput(first, () => { throw new Error('sink refused') }), /sink refused/)
    assert.equal(Atomics.load(output, 0), -2)
    const notifications = []
    const notify = Atomics.notify
    t.mock.method(Atomics, 'notify', (marks, index) => {
        notifications.push([marks.buffer === output.buffer, marks.byteOffset, index, Atomics.load(marks, index)])
        return notify(marks, index)
    })
    assert.equal(owner.consumeOutput(first, accepted => {
        assert.deepEqual(accepted, bytes.subarray(0, 65_536))
        assert.equal(owner.consumeOutput(first, () => assert.fail('nested output delivered')), false)
    }), true)
    assert.equal(Atomics.load(output, 0), 65_534)
    assert.deepEqual(notifications, [[true, OFFSET, 0, 65_534]], 'output notification sees the published read cursor')
    assert.equal(owner.consumeOutput(first, assert.fail), false)
    const tail = await owner.output(generation)
    assert.deepEqual(tail, { generation, sequence: 2, size: 1 })
    assert.equal(owner.consumeOutput(tail, byte => assert.deepEqual(byte, bytes.subarray(65_536))), true)
    assert.deepEqual(Array.from(output), [65_535, 65_535, 0])
})

test('detach wakes a parked input producer, drain waiter, and empty output receiver', async t => {
    const { owner, generation, input, output } = fixture(t)
    input[1] = CAPACITY
    const send = owner.input(generation, Uint8Array.of(9))
    const drain = owner.inputDrained(generation)
    const receive = owner.output(generation)
    const notifications = []
    const notify = Atomics.notify
    t.mock.method(Atomics, 'notify', (marks, index) => {
        notifications.push([marks.byteOffset, index])
        return notify(marks, index)
    })
    assert.equal(owner.detach(generation), true)
    // Release any leaked waits before asserting so a missing notify is reported as an assertion.
    notify(input, 0)
    notify(output, 1)
    assert.deepEqual(notifications, [[0, 0], [0, 1], [OFFSET, 0], [OFFSET, 1]])
    assert.deepEqual(await Promise.all([send, drain, receive]), ['stale', 'stale', 'stale'])
    assert.deepEqual(Array.from(input), [0, 1_048_576, 1])
    assert.deepEqual(Array.from(output), [0, 0, 1])
    assert.equal(await owner.input(generation, Uint8Array.of(9)), 'stale')
    assert.equal(await owner.inputDrained(generation), 'stale')
    assert.equal(await owner.output(generation), 'stale')
})

test('retired output cannot cross an attachment created during delivery', async t => {
    const { owner, generation, output, outputBytes } = fixture(t)
    writeOutput(output, outputBytes, 0, Uint8Array.of(0x41))
    const first = await owner.output(generation)
    const next = memory()
    let successor
    assert.equal(owner.consumeOutput(first, byte => {
        assert.deepEqual(byte, Uint8Array.of(0x41))
        assert.equal(owner.detach(generation), true)
        successor = owner.attach(next.buffer, 0, OFFSET)
    }), true)
    t.after(() => owner.detach(successor))
    assert.deepEqual(Array.from(output), [0, 1, 1])
    writeOutput(next.output, next.outputBytes, 0, Uint8Array.of(0x42))
    const newCredit = await owner.output(successor)
    assert.equal(newCredit.sequence, first.sequence)
    assert.equal(owner.consumeOutput(first, assert.fail), false)
    assert.equal(owner.consumeOutput(newCredit, byte => assert.deepEqual(byte, Uint8Array.of(0x42))), true)
})

test('a missing owner never admits work or tears down an unassigned generation', async () => {
    const owner = new FixtureSessions()
    assert.equal(await owner.input(undefined, Uint8Array.of(1)), 'stale')
    assert.equal(await owner.inputDrained(undefined), 'stale')
    assert.equal(await owner.output(undefined), 'stale')
    assert.equal(owner.consumeOutput({}, assert.fail), false)
    assert.equal(owner.detach(undefined), false)
})

test('wakeups from retired rings ignore bytes and cannot apply to a successor', async t => {
    const { owner, generation, input, output } = fixture(t)
    input[1] = CAPACITY
    const send = owner.input(generation, Uint8Array.of(7))
    const drain = owner.inputDrained(generation)
    const receive = owner.output(generation)
    assert.equal(owner.detach(generation), true)
    const next = memory()
    const active = owner.attach(next.buffer, 0, OFFSET)
    t.after(() => owner.detach(active))

    // A late peer may update its old buffer before the fixture's queued promises resume.
    Atomics.store(input, 0, CAPACITY)
    Atomics.store(output, 1, 1)
    assert.deepEqual(await Promise.all([send, drain, receive]), ['stale', 'stale', 'stale'])
    assert.equal(await owner.input(generation, Uint8Array.of(7)), 'stale')
    assert.equal(await owner.inputDrained(generation), 'stale')
    writeOutput(next.output, next.outputBytes, 0, Uint8Array.of(0x42))
    assert.equal(await owner.output(generation), 'stale')
    const current = await owner.output(active)
    assert.equal(owner.consumeOutput(current, data => assert.deepEqual(data, Uint8Array.of(0x42))), true)
    assert.deepEqual(Array.from(input), [CAPACITY, CAPACITY, 1])
    assert.deepEqual(Array.from(output), [0, 1, 1])
    assert.deepEqual(Array.from(next.input), [0, 0, 0])
})
