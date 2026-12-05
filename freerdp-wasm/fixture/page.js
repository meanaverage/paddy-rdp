const diagnostic = []
const worker = new Worker('/worker.js')
const result = await new Promise(resolve => {
    let ready
    let input
    let output
    const timer = setTimeout(() => finish({ error: 'FreeRDP worker timed out', ready }), 15_000)
    function finish (report) {
        clearTimeout(timer)
        worker.terminate()
        resolve({ crossOriginIsolated, secureContext: isSecureContext, diagnostic, ...report })
    }
    worker.onerror = event => finish({ error: event.message, ready })
    worker.onmessage = ({ data }) => {
        try {
            if (data.type === 'diagnostic') {
                diagnostic.push(data.message)
                return
            }
            if (data.type === 'ready') {
                input = new Int32Array(data.memory, data.inputAddress, 3)
                output = new Int32Array(data.memory, data.outputAddress, 3)
                ready = {
                    sharedMemory: data.memory instanceof SharedArrayBuffer,
                    bytes: data.memory.byteLength,
                    distinctRings: Math.abs(data.inputAddress - data.outputAddress) >= 12 + 1024 * 1024,
                    created: data.created,
                    active: data.active,
                    input: Array.from(input),
                    output: Array.from(output),
                }
                // IPC 8 uses a one-byte kind, big-endian u32 length, then that many payload bytes.
                // A non-start frame reaches the native exit path without opening any connection.
                const frame = [0x51, 0, 0, 0, 3, 0xab, 0xcd, 0xef]
                new Uint8Array(data.memory, data.inputAddress + 12, frame.length).set(frame)
                Atomics.store(input, 1, frame.length)
                Atomics.notify(input, 1)
                return
            }
            if (data.type === 'exit') {
                finish({ ready, exit: data, input: Array.from(input), output: Array.from(output) })
                return
            }
            finish({ error: data.message ?? 'Unexpected worker message', ready })
        } catch (error) {
            finish({ error: String(error), ready })
        }
    }
})
await fetch('/result', { method: 'POST', body: JSON.stringify(result) })
