import { FixtureSessions } from '../fixture/session.mjs'

const marker = [...new TextEncoder().encode('paddy-v1-dummy')]
const first = [1, 0, 0, 0, 1, 0]
const next = [1, 0, 0, 0, 2, 1]
const successor = [1, 0, 0, 0, 3, 1]
const key = [0x30, 0x04, 0x02, 0x02, 0x00, 0xa7]
const nextKey = [0x30, 0x04, 0x02, 0x02, 0x00, 0xb9]
const untouched = [0, 0, 0, 0, 0, 0]
// The last word holds the presence bits for Username, Password and Domain.
const installed = [1, 1, 1, 0, 0, 0b010]

function expect (actual, expected, message) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
    }
}

function frame (kind, bytes = []) {
    return [kind.charCodeAt(0), 0, 0, 0, bytes.length, ...bytes]
}

function password (binding = first) {
    return frame('p', [...binding, ...marker])
}

class Attempt {
    constructor (worker, sessions) {
        this.worker = worker
        this.sessions = sessions
        this.ready = Promise.withResolvers()
        this.exit = Promise.withResolvers()
        this.failure = Promise.withResolvers()
        this.deadline = AbortSignal.timeout(12_000)
        this.deadline.addEventListener('abort', this.timeout, { once: true })
        worker.onerror = event => this.failure.reject(new Error(event.message))
        worker.onmessage = ({ data }) => {
            if (data.type === 'ready') this.ready.resolve(data)
            else if (data.type === 'exit') this.exit.resolve(data)
            else this.failure.reject(new Error(data.message ?? 'Unexpected fixture worker event'))
        }
    }

    timeout = () => this.failure.reject(new Error('Credential fixture worker timed out'))

    exitedBefore (phase) {
        return this.exit.promise.then(({ code }) => { throw new Error(`Worker exited ${code} before ${phase}`) })
    }

    async start () {
        const ready = await Promise.race([this.ready.promise, this.failure.promise, this.exitedBefore('fixture startup')])
        const { memory, inputAddress, outputAddress, evidenceAddress, created, active } = ready
        expect([memory.byteLength, created, active], [134_217_728, 16, 16], 'bounded Worker startup')
        this.generation = this.sessions.attach(memory, inputAddress, outputAddress)
        this.evidence = new Uint32Array(memory, evidenceAddress, untouched.length)
        this.input = new Uint32Array(memory, inputAddress, 3)
        this.published = new Uint8Array(memory, inputAddress + 12, 1024)
        this.output = new Uint32Array(memory, outputAddress, 3)
        this.worker.postMessage({ type: 'start' })
    }

    async send (bytes) {
        expect(await this.sessions.input(this.generation, Uint8Array.from(bytes)), 'stored', 'input publication')
    }

    async event (expected) {
        const bytes = []
        while (bytes.length < expected.length) {
            const receipt = await Promise.race([
                this.sessions.output(this.generation),
                this.exitedBefore('fixture event'),
            ])
            expect(this.sessions.consumeOutput(receipt, chunk => bytes.push(...chunk)), true, 'fixture output credit')
        }
        expect(bytes, expected, 'native event bytes')
    }

    async drainInput () {
        const result = await Promise.race([
            this.sessions.inputDrained(this.generation),
            this.exitedBefore('fixture input drained'),
        ])
        expect(result, 'drained', 'native consumed the partial frame')
    }

    async wait (binding = first) {
        await this.send(frame('d', binding))
        await this.event(frame('w', binding))
        this.beforeCredentials('waiting')
    }

    async approve (binding = first) {
        await this.send(frame('a', binding))
        await this.event(frame('a', binding))
        this.beforeCredentials('approved without credentials')
    }

    markerPublications () {
        const bytes = this.published.subarray(0, Atomics.load(this.input, 1))
        return bytes.reduce((count, _, offset) =>
            count + Number(marker.every((byte, index) => bytes[offset + index] === byte)), 0)
    }

    nativeEvidence (expected, state) {
        const actual = Array.from(this.evidence, (_, index) => Atomics.load(this.evidence, index))
        expect(actual.at(-1), expected.at(-1), `${state} native credential settings`)
        expect(actual.slice(0, -1), expected.slice(0, -1), `${state} native boundaries`)
    }

    beforeCredentials (state) {
        expect(this.markerPublications(), 0, `${state} marker publications`)
        this.nativeEvidence(untouched, state)
        this.emptyOutput()
    }

    emptyOutput () {
        expect(Atomics.load(this.output, 1) - Atomics.load(this.output, 0), 0, 'unexpected IPC output bytes')
    }

    async exitWith (code, counts = untouched) {
        const unexpectedOutput = this.sessions.output(this.generation).then(receipt => {
            if (receipt === 'stale') return this.exit.promise
            throw new Error('unexpected IPC output before exit')
        })
        const event = await Promise.race([this.exit.promise, unexpectedOutput])
        expect([event.code, event.created, event.active], [code, 16, 0], 'native exit and pthread cleanup')
        this.nativeEvidence(counts, 'settled')
        this.emptyOutput()
    }

    close () { this.sessions.detach(this.generation) }

    async dispose () {
        this.deadline.removeEventListener('abort', this.timeout)
        this.close()
        await this.worker.terminate()
    }
}

async function run (openWorker, scenario, sessions = new FixtureSessions()) {
    const attempt = new Attempt(openWorker(), sessions)
    try {
        await Promise.race([attempt.failure.promise, (async () => {
            await attempt.start()
            await scenario(attempt)
        })()])
    } finally {
        await attempt.dispose()
    }
}

async function installedPassword (attempt, binding, expectedKey) {
    await attempt.send(password(binding))
    await attempt.event(frame('k', [...binding, ...expectedKey]))
    expect(Atomics.load(attempt.input, 0), Atomics.load(attempt.input, 1), 'native consumed the complete credential frame')
    expect(attempt.markerPublications(), 1, 'one ring publication')
    attempt.nativeEvidence(installed, 'after delivery')
}

export const cases = new Map([
    ['approval defers the actual FreeRDP password write and returns the peer key', async open => {
        await run(open, async attempt => {
            await attempt.wait()
            await attempt.approve()
            await installedPassword(attempt, first, key)
            attempt.close()
            await attempt.exitWith(0, installed)
        })
    }],
    ['duplicate credential delivery cannot write twice', async open => {
        await run(open, async attempt => {
            await attempt.wait()
            await attempt.approve()
            await installedPassword(attempt, first, key)
            await attempt.send(password())
            await attempt.exitWith(2, installed)
            expect(attempt.markerPublications(), 2, 'both injected deliveries reached the ring')
        })
    }],
    ['duplicate approval terminates without collecting credentials', rejectAfterApproval(frame('a', first))],
    ['credentials before approval cannot reach settings', rejectWhileWaiting(password())],
    ['waiting requires an explicit approval command', rejectWhileWaiting(frame('q', first))],
    ['approval rejects trailing fields', rejectWhileWaiting(frame('a', [...first, 0]))],
    ['refusal terminates the waiting attempt', rejectWhileWaiting(frame('r', first), 3)],
    ['a refusal from another attempt does not decide this attempt', rejectWhileWaiting(frame('r', next))],
    ['another generation cannot approve the waiting attempt', rejectWhileWaiting(frame('a', [1, 0, 0, 0, 2, 0]))],
    ['generation binding includes all four bytes', async open => {
        for (const index of [1, 2, 3]) {
            await run(open, async attempt => {
                const binding = [1, 0, 0, 0, 0, 0].with(index, 0x80)
                await attempt.wait(binding)
                const wrong = binding.with(index, 0x40)
                await attempt.send(frame('a', wrong))
                await attempt.exitWith(2)
            })
        }
    }],
    ['another peer cannot approve the waiting attempt', rejectWhileWaiting(frame('a', [1, 0, 0, 0, 1, 1]))],
    ['another version cannot approve the waiting attempt', rejectWhileWaiting(frame('a', [2, ...first.slice(1)]))],
    ['wrong generation cannot deliver credentials after approval', rejectAfterApproval(password([1, 0, 0, 0, 2, 0]))],
    ['wrong peer cannot deliver credentials after approval', rejectAfterApproval(password([1, 0, 0, 0, 1, 1]))],
    ['the credential command must carry the dummy marker', rejectAfterApproval(frame('q', [...first, ...marker]))],
    ['unrecognized data cannot become the dummy credential', rejectAfterApproval(frame('p', [...first, ...Array(14).fill(120)]))],
    ['wrong marker length cannot reach settings', rejectAfterApproval(frame('p', [...first, ...marker.slice(0, -1)]))],
    ['overlong input is rejected at the native frame header', async open => {
        await run(open, async attempt => {
            await attempt.wait()
            await attempt.approve()
            const before = Atomics.load(attempt.input, 0)
            await attempt.send(frame('p', [...first, ...marker, 0]))
            await attempt.exitWith(2)
            expect(Atomics.load(attempt.input, 0) - before, 5, 'overlong frame consumed only its header')
        })
    }],
    ['each high length byte is checked before reading an otherwise valid payload', async open => {
        for (const index of [1, 2, 3]) {
            await run(open, async attempt => {
                await attempt.wait()
                await attempt.approve()
                const before = Atomics.load(attempt.input, 0)
                await attempt.send(password().with(index, 1))
                await attempt.exitWith(2)
                expect(Atomics.load(attempt.input, 0) - before, 5, 'overlong frame consumed only its header')
            })
        }
    }],
    ['legacy startup is rejected by the isolated fixture artifact', rejectStart(frame('S', first))],
    ['approval before startup cannot arm a later attempt', rejectStart(frame('a', first))],
    ['unknown startup version is rejected', rejectStart(frame('d', [2, ...first.slice(1)]))],
    ['startup rejects trailing target or credential fields', rejectStart(frame('d', [...first, 0]))],
    ['startup requires a nonzero generation', rejectStart(frame('d', [1, 0, 0, 0, 0, 0]))],
    ['startup requires a known synthetic peer', rejectStart(frame('d', [1, 0, 0, 0, 1, 2]))],
    ['partial input at EOF cannot approve the waiting attempt', async open => {
        await run(open, async attempt => {
            await attempt.wait()
            await attempt.send(frame('a', first).slice(0, -1))
            await attempt.drainInput()
            attempt.close()
            await attempt.exitWith(2)
        })
    }],
    ['EOF after approval cannot install a missing credential', async open => {
        await run(open, async attempt => {
            await attempt.wait()
            await attempt.approve()
            attempt.close()
            await attempt.exitWith(2)
        })
    }],
    ['EOF and replacement retire waiting and partially supplied credentials before a fresh peer can qualify', async open => {
        const sessions = new FixtureSessions()
        let retiredGeneration
        await run(open, async retired => {
            retiredGeneration = retired.generation
            await retired.wait()
            retired.close()
            await retired.exitWith(2)
            expect(retired.markerPublications(), 0, 'retired input stayed free of credentials')
        }, sessions)
        await run(open, async attempt => {
            await attempt.wait(next)
            expect(await sessions.input(retiredGeneration, Uint8Array.from(password())), 'stale',
                'retired generation cannot publish a marker to its replacement')
            attempt.beforeCredentials('replacement')
            await attempt.approve(next)
            await attempt.send(password(next).slice(0, -1))
            await attempt.drainInput()
            attempt.close()
            await attempt.exitWith(2)
            expect(attempt.markerPublications(), 0, 'interrupted input had no complete marker')
        }, sessions)
        await run(open, async attempt => {
            await attempt.wait(successor)
            await attempt.approve(successor)
            await installedPassword(attempt, successor, nextKey)
            attempt.close()
            await attempt.exitWith(0, installed)
        }, sessions)
    }],
])

function rejectStart (bytes) {
    return open => run(open, async attempt => {
        await attempt.send(bytes)
        await attempt.exitWith(2)
    })
}

function rejectWhileWaiting (bytes, code = 2) {
    return open => run(open, async attempt => {
        await attempt.wait()
        await attempt.send(bytes)
        await attempt.exitWith(code)
    })
}

function rejectAfterApproval (bytes) {
    return open => run(open, async attempt => {
        await attempt.wait()
        await attempt.approve()
        await attempt.send(bytes)
        await attempt.exitWith(2)
    })
}
