const wasmScript = new URL('/tabby-freerdp.js', location.href).href
const BrowserWorker = Worker
const controlled = new URL(location.href).search === '?bounded'
let created = 0
const active = new Set()

// Observe the generated runtime's pthread cleanup before the page terminates this worker.
globalThis.Worker = class extends BrowserWorker {
    constructor (...args) {
        super(...args)
        created++
        active.add(this)
    }
    terminate () {
        super.terminate()
        active.delete(this)
    }
}

async function run () {
    importScripts(wasmScript)
    const engine = await createFreeRDP({
        mainScriptUrlOrBlob: wasmScript,
        ...controlled ? { noInitialRun: true } : {},
        print: () => {},
        printErr: message => postMessage({ type: 'diagnostic', message }),
        onAbort: message => postMessage({ type: 'error', message: String(message) }),
        onExit: code => postMessage({ type: 'exit', code, created, active: active.size }),
    })
    const start = controlled ? new Promise(resolve => {
        self.addEventListener('message', function begin ({ data }) {
            if (data?.type !== 'start') return
            self.removeEventListener('message', begin)
            resolve()
        })
    }) : undefined
    postMessage({
        type: 'ready',
        memory: engine.HEAPU8.buffer,
        inputAddress: engine._tabby_input_buffer(),
        outputAddress: engine._tabby_output_buffer(),
        created,
        active: active.size,
    })
    if (start) await start
    engine.callMain([])
}

run().catch(error => postMessage({ type: 'error', message: String(error) }))
