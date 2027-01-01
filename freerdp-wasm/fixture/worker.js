const wasmScript = new URL('/tabby-freerdp.js', location.href).href
const mode = new URL(location.href).search
const deferred = mode === '?credential-deferred-v1'
const nativeStream = mode === '?native-stream-v1'
const controlled = mode === '?bounded' || deferred || nativeStream

function reportFailure (error) {
    postMessage({ type: 'error', message: String(error) })
}

async function run () {
    importScripts(wasmScript)
    // Importing the launcher already starts Emscripten's pthread setup.
    if (self.name === 'em-pthread') return

    const BrowserWorker = Worker
    let created = 0
    const active = new Set()
    // Observe the generated runtime's pthread cleanup before the page terminates this worker.
    globalThis.Worker = class extends BrowserWorker {
        constructor (...args) {
            super(...args)
            created++
            active.add(this)
            this.addEventListener('error', event => reportFailure(`FreeRDP pthread: ${event.message}`))
            this.addEventListener('message', ({ data }) => {
                if (data?.type === 'error') reportFailure(`FreeRDP pthread fixture: ${data.message}`)
            })
        }
        terminate () {
            super.terminate()
            active.delete(this)
        }
    }

    const engine = await createFreeRDP({
        mainScriptUrlOrBlob: wasmScript,
        ...controlled ? { noInitialRun: true } : {},
        print: () => {},
        printErr: message => postMessage({ type: 'diagnostic', message }),
        onAbort: reportFailure,
        onExit: code => postMessage({ type: 'exit', code, created, active: active.size }),
    })
    if (deferred !== (typeof engine._tabby_fixture_evidence === 'function')) {
        throw new Error('FreeRDP Worker artifact does not match the fixture mode')
    }
    if (nativeStream !== (typeof engine._paddy_stream_v1_evidence === 'function')) {
        throw new Error('FreeRDP Worker artifact does not match the native stream mode')
    }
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
        ...deferred ? { evidenceAddress: engine._tabby_fixture_evidence() } : {},
        ...nativeStream ? { evidenceAddress: engine._paddy_stream_v1_evidence() } : {},
        created,
        active: active.size,
    })
    if (start) await start
    engine.callMain([])
}

run().catch(reportFailure)
