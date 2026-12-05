// FreeRDP 3.34.1 IPC 8, native/wasm-io.h in Tabby RDP v0.7.0.
export const RING_BYTES = 1024 * 1024
export const SLAB_BYTES = 64 * 1024
const HEADER_BYTES = 12
const READ = 0
const WRITE = 1
const CLOSED = 2

class Ring {
    constructor (memory, address) {
        this.counters = new Int32Array(memory, address, 3)
        this.bytes = new Uint8Array(memory, address + HEADER_BYTES, RING_BYTES)
    }

    cursors () {
        const read = Atomics.load(this.counters, READ) >>> 0
        const write = Atomics.load(this.counters, WRITE) >>> 0
        const used = (write - read) >>> 0
        if (used > RING_BYTES) {
            throw new Error('FreeRDP ring cursor distance exceeds capacity')
        }
        return { read, write, used }
    }

    // Either the peer changes this cursor or detach wakes it. No retry timer is needed.
    wait (index, value) {
        return Atomics.waitAsync(this.counters, index, value | 0).value
    }

    advance (index, cursor) {
        Atomics.store(this.counters, index, cursor)
        Atomics.notify(this.counters, index)
    }

    close () {
        Atomics.store(this.counters, CLOSED, 1)
        Atomics.notify(this.counters, READ)
        Atomics.notify(this.counters, WRITE)
    }

    write (cursor, data) {
        const start = cursor % RING_BYTES
        const first = Math.min(data.length, RING_BYTES - start)
        this.bytes.set(data.subarray(0, first), start)
        this.bytes.set(data.subarray(first), 0)
        this.advance(WRITE, cursor + data.length)
    }

    copy (cursor, length) {
        const result = new Uint8Array(length)
        const start = cursor % RING_BYTES
        const first = Math.min(length, RING_BYTES - start)
        result.set(this.bytes.subarray(start, start + first))
        result.set(this.bytes.subarray(0, length - first), first)
        return result
    }
}

/** A single isolated fixture session. Every async continuation remains bound to its original rings. */
export class FixtureSessions {
    #active
    #generation = 0

    attach (memory, inputAddress, outputAddress) {
        if (this.#active) {
            throw new Error('A FreeRDP fixture session is already attached')
        }
        const ringSize = RING_BYTES + HEADER_BYTES
        if (!(memory instanceof SharedArrayBuffer) ||
            ![inputAddress, outputAddress].every(address => Number.isInteger(address) && address >= 0 &&
                address % 4 === 0 && address + ringSize <= memory.byteLength) ||
            Math.abs(inputAddress - outputAddress) < ringSize) {
            throw new Error('FreeRDP IPC needs two disjoint shared rings')
        }
        const input = new Ring(memory, inputAddress)
        const output = new Ring(memory, outputAddress)
        if (Atomics.load(input.counters, CLOSED) || Atomics.load(output.counters, CLOSED)) {
            throw new Error('FreeRDP IPC rings have already been closed')
        }
        const generation = ++this.#generation
        this.#active = { generation, input, output, sending: false, waiting: false, pending: null, sequence: 0 }
        return generation
    }

    #session (generation) {
        const session = this.#active
        return session && session.generation === generation ? session : undefined
    }

    async input (generation, data) {
        const session = this.#session(generation)
        if (!session) return 'stale'
        if (session.sending) return 'busy'
        if (!(data instanceof Uint8Array) || !data.length || data.length > SLAB_BYTES) {
            throw new Error('FreeRDP fixture input slab is outside its size bound')
        }

        const bytes = new Uint8Array(data)
        const ring = session.input
        session.sending = true
        try {
            let written = 0
            while (this.#active === session) {
                const { read, write, used } = ring.cursors()
                const count = Math.min(bytes.length - written, RING_BYTES - used)
                if (count) {
                    ring.write(write, bytes.subarray(written, written + count))
                    written += count
                    if (written === bytes.length) return 'stored'
                } else {
                    await ring.wait(READ, read)
                }
            }
            return 'stale'
        } finally {
            session.sending = false
        }
    }

    async inputDrained (generation) {
        const session = this.#session(generation)
        if (!session) return 'stale'
        while (this.#active === session) {
            const { read, used } = session.input.cursors()
            if (!used && !session.sending) return 'drained'
            await session.input.wait(READ, read)
        }
        return 'stale'
    }

    async output (generation) {
        const session = this.#session(generation)
        if (!session) return 'stale'
        if (session.waiting || session.pending) return 'busy'

        const ring = session.output
        session.waiting = true
        try {
            while (this.#active === session) {
                const { read, write, used } = ring.cursors()
                if (used) {
                    const bytes = ring.copy(read, Math.min(SLAB_BYTES, used))
                    const sequence = ++session.sequence
                    session.pending = { sequence, end: read + bytes.length, bytes }
                    return { generation, sequence, size: bytes.length }
                }
                await ring.wait(WRITE, write)
            }
            return 'stale'
        } finally {
            session.waiting = false
        }
    }

    /** Apply the current slab synchronously before returning its credit to the peer. */
    consumeOutput ({ generation, sequence }, consume) {
        const session = this.#session(generation)
        const pending = session?.pending
        if (!pending || pending.sequence !== sequence) {
            return false
        }
        // Keep the slot leased during delivery, including if the consumer calls back synchronously.
        if (pending.delivering) return false
        pending.delivering = true
        try {
            consume(pending.bytes)
        } catch (error) {
            pending.delivering = false
            throw error
        }
        session.pending = null
        if (this.#active === session) {
            session.output.advance(READ, pending.end)
        }
        return true
    }

    detach (generation) {
        const session = this.#session(generation)
        if (!session) {
            return false
        }
        this.#active = undefined
        session.pending = null
        session.input.close()
        session.output.close()
        return true
    }
}
