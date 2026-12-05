// A wake sequence changes on credit, bytes and closure, including a close
// between the peer's condition check and its futex wait.
export const CAPACITY = 64 * 1024
const READ = 0
const WRITE = 1
const CLOSED = 2
const CHANGED = 3

export class StreamRing {
    constructor (memory, address) {
        this.cursors = new Int32Array(memory, address, 4)
        this.bytes = new Uint8Array(memory, address + 16, CAPACITY)
    }

    #notify () {
        Atomics.add(this.cursors, CHANGED, 1)
        Atomics.notify(this.cursors, CHANGED)
    }

    finishInput () {
        Atomics.store(this.cursors, CLOSED, 2)
        this.#notify()
    }

    close () {
        Atomics.store(this.cursors, CLOSED, 1)
        this.#notify()
    }

    #positions () {
        const version = Atomics.load(this.cursors, CHANGED)
        const read = Atomics.load(this.cursors, READ) >>> 0
        const write = Atomics.load(this.cursors, WRITE) >>> 0
        const used = (write - read) >>> 0
        if (used > CAPACITY) throw new Error('Native FreeRDP ring cursor exceeds capacity')
        return { version, read, write, used }
    }

    async write (data) {
        for (let offset = 0; offset < data.length;) {
            const { version, write, used } = this.#positions()
            if (Atomics.load(this.cursors, CLOSED)) return false
            const position = write % CAPACITY
            const count = Math.min(data.length - offset, CAPACITY - used, CAPACITY - position)
            if (!count) {
                await Atomics.waitAsync(this.cursors, CHANGED, version).value
                continue
            }
            this.bytes.set(data.subarray(offset, offset + count), position)
            Atomics.store(this.cursors, WRITE, write + count)
            this.#notify()
            offset += count
        }
        return true
    }

    async drain (deliver) {
        for (;;) {
            const { version, read, used } = this.#positions()
            if (Atomics.load(this.cursors, CLOSED)) return
            if (!used) {
                await Atomics.waitAsync(this.cursors, CHANGED, version).value
                continue
            }
            const position = read % CAPACITY
            const count = Math.min(used, CAPACITY - position)
            await deliver(this.bytes.slice(position, position + count))
            if (Atomics.load(this.cursors, CLOSED)) return
            Atomics.store(this.cursors, READ, read + count)
            this.#notify()
        }
    }
}
