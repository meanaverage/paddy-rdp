import { FixtureSessions, RING_BYTES, SLAB_BYTES } from '/session.mjs'

const worker = new Worker('/worker.js?bounded')
const sessions = new FixtureSessions()
const ready = Promise.withResolvers()
const exit = Promise.withResolvers()
const failure = Promise.withResolvers()
let generation
const timer = setTimeout(() => failure.reject(new Error('Bounded FreeRDP fixture timed out')), 15_000)
worker.onerror = event => failure.reject(new Error(event.message))
worker.onmessage = ({ data }) => {
    if (data.type === 'ready') ready.resolve(data)
    else if (data.type === 'exit') exit.resolve(data)
    else if (data.type !== 'diagnostic') failure.reject(new Error(data.message ?? 'Unexpected worker event'))
}

function check (condition, message) {
    if (!condition) throw new Error(message)
}

function counters (memory, address) {
    return new Int32Array(memory, address, 3)
}

// Independent producer for the output-pressure case. The release reader never sees a start command.
function produce (memory, address, data) {
    const marks = counters(memory, address)
    const read = Atomics.load(marks, 0) >>> 0
    const write = Atomics.load(marks, 1) >>> 0
    const occupied = (write - read) >>> 0
    if (Atomics.load(marks, 2) || data.length > RING_BYTES - occupied) return false
    const bytes = new Uint8Array(memory, address + 12, RING_BYTES)
    for (let i = 0; i < data.length; i++) bytes[(write + i) % RING_BYTES] = data[i]
    Atomics.store(marks, 1, write + data.length)
    Atomics.notify(marks, 1)
    return true
}

async function run () {
    check(crossOriginIsolated && isSecureContext, 'FreeRDP fixture needs a secure isolated origin')
    check(typeof Atomics.waitAsync === 'function', 'This WebKit does not provide asynchronous futex waits')
    const { memory, inputAddress, outputAddress, created, active } = await ready.promise
    generation = sessions.attach(memory, inputAddress, outputAddress)
    const input = counters(memory, inputAddress)
    const output = counters(memory, outputAddress)
    check(Array.from(input).every(value => value === 0) && Array.from(output).every(value => value === 0), 'fresh IPC cursors')
    const releasedOutputStart = output[1]

    // IPC 8 command A accepts up to one MiB of non-NUL authority bytes. They are held before a
    // start command and never used for verification. The five-byte header makes this command exceed the ring.
    const slab = new Uint8Array(SLAB_BYTES).fill(0x78)
    slab.set([0x41, 0, 0x10, 0, 0])
    check(await sessions.input(generation, slab) === 'stored', 'first input slab')
    slab.fill(0x78)
    for (let written = SLAB_BYTES; written < RING_BYTES; written += SLAB_BYTES) {
        check(await sessions.input(generation, slab) === 'stored', 'bounded input slab')
    }
    check(input[0] === 0 && input[1] === RING_BYTES, 'the parked native reader has a full input ring')
    let tailStored = false
    const tail = sessions.input(generation, Uint8Array.of(0x79, 0x7a, 0x7b, 0x7c, 0x7d)).then(outcome => {
        tailStored = outcome === 'stored'
        return outcome
    })
    check(await sessions.input(generation, Uint8Array.of(0x78)) === 'busy' && !tailStored, 'the stalled reader has only one pending slab')
    worker.postMessage({ type: 'start' })
    check(await tail === 'stored', 'the native reader returned input capacity')
    check(await sessions.inputDrained(generation) === 'drained', 'the release reader consumed the entire command')
    const releaseRead = Array.from(input)
    check(output[1] === releasedOutputStart, 'pre-start native reader produced no output')

    // Start near both the ring's wrap and the uint32 wrap. Withhold an acknowledgement while the producer is full.
    Atomics.store(output, 0, -8)
    Atomics.store(output, 1, -8)
    const pending = sessions.output(generation)
    const pattern = Uint8Array.from({ length: SLAB_BYTES }, (_, index) => (index * 7 + 3) % 256)
    for (let written = 0; written < RING_BYTES; written += SLAB_BYTES) {
        check(produce(memory, outputAddress, pattern), 'synthetic output admission')
    }
    const first = await pending
    check(first.generation === generation && first.sequence === 1 && first.size === SLAB_BYTES, 'first output credit')
    check(await sessions.output(generation) === 'busy', 'only one output slab can await acceptance')
    const held = Atomics.load(output, 0)
    check(!produce(memory, outputAddress, Uint8Array.of(0x4f)), 'the synthetic writer cannot exceed the full output ring')
    check(!sessions.consumeOutput({ ...first, sequence: 2 }, () => { throw new Error('wrong credit applied') }), 'wrong output credit is rejected')
    check(Atomics.load(output, 0) === held, 'unaccepted output retains the read cursor')

    const waiting = Atomics.waitAsync(output, 0, held)
    check(waiting.async, 'synthetic writer blocked on its read cursor')
    let accepted = 0
    check(sessions.consumeOutput(first, data => {
        check(data.length === pattern.length && data.every((value, index) => value === pattern[index]), 'output kept its byte order through wrap')
        accepted += data.length
    }), 'accepting the first output slab')
    check(await waiting.value === 'ok' && produce(memory, outputAddress, pattern), 'acceptance wakes and releases synthetic output capacity')
    const oldCredit = await sessions.output(generation)
    check(oldCredit?.generation === generation && oldCredit.sequence === 2 && oldCredit.size === SLAB_BYTES,
        'second output credit is outstanding before detach')
    check(Atomics.load(output, 0) === held + accepted, 'outstanding credit leaves the read cursor unchanged')

    // The release reader retries its futex wait. Register a control on the exact drained cursor so
    // success requires a detach notification even if the native reader exits on its own retry.
    const inputWait = Atomics.waitAsync(input, 1, releaseRead[1])
    check(inputWait.async, 'detach control is parked on the drained input write cursor')
    const notify = Atomics.notify
    let inputWoken = 0
    Atomics.notify = (marks, index, count) => {
        const woken = notify(marks, index, count)
        if (marks.buffer === input.buffer && marks.byteOffset === input.byteOffset && index === 1) {
            inputWoken += woken
        }
        return woken
    }
    const closingAt = performance.now()
    try {
        check(sessions.detach(generation), 'current generation detaches')
    } finally {
        Atomics.notify = notify
    }
    const detachedInput = Array.from(input)
    const detachedOutput = Array.from(output)
    check(inputWoken > 0, 'detach did not wake the drained input write cursor')
    check(await inputWait.value === 'ok', 'detach did not release the parked input control')
    const settled = await exit.promise
    const detachMilliseconds = Math.round(performance.now() - closingAt)

    // Reuse the owner with two fresh fixture rings and a different payload. The old receipt cannot reach the consumer.
    const nextAddress = RING_BYTES + 12
    const nextMemory = new SharedArrayBuffer(2 * nextAddress)
    generation = sessions.attach(nextMemory, 0, nextAddress)
    check(!sessions.consumeOutput(oldCredit, () => { throw new Error('retired generation applied output') }), 'late output is rejected')
    check(produce(nextMemory, nextAddress, Uint8Array.of(0x53, 0x54)), 'successor output')
    const nextCredit = await sessions.output(generation)
    let successor = []
    check(sessions.consumeOutput(nextCredit, data => { successor = [...data] }), 'successor receives its own output')
    sessions.detach(generation)

    return {
        isolated: crossOriginIsolated,
        secure: isSecureContext,
        memory: memory.byteLength,
        workers: [created, active],
        releaseRead,
        releaseOutputBytes: 0,
        syntheticOutputBytes: RING_BYTES + SLAB_BYTES,
        accepted,
        blockedCredit: true,
        detachedInput,
        detachedOutput,
        inputWoken,
        settledInput: Array.from(input),
        settledOutput: Array.from(output),
        detachMilliseconds,
        exit: settled,
        successor,
    }
}

let report
try {
    report = await Promise.race([run(), failure.promise])
} catch (error) {
    report = { error: String(error) }
} finally {
    clearTimeout(timer)
    sessions.detach(generation)
    worker.terminate()
}
await fetch('/result', { method: 'POST', body: JSON.stringify(report) })
