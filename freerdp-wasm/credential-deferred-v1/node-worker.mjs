// Adapt local worker_threads to the browser surface used by the unmodified Emscripten launcher.
import { runInThisContext } from 'node:vm'
import { parentPort, Worker, workerData } from 'node:worker_threads'

const { launcherSource, wasmBytes, script, name } = workerData
const origin = 'https://freerdp-fixture.invalid/'
const launcher = new URL('tabby-freerdp.js', origin).href
const wasm = new URL('tabby-freerdp.wasm', origin).href

Object.assign(globalThis, {
    self: globalThis,
    WorkerGlobalScope: class {},
    location: new URL(script, origin),
    name,
    postMessage: message => parentPort.postMessage(message),
    importScripts (url) {
        if (url !== launcher) throw new Error(`Unexpected launcher URL: ${url}`)
        runInThisContext(launcherSource, { filename: url })
    },
    async fetch (url) {
        if (url !== wasm) throw new Error(`Unexpected Wasm URL: ${url}`)
        return new Response(wasmBytes, {
            headers: { 'Content-Type': 'application/wasm' },
        })
    },
    WebSocket: class {
        constructor () {
            throw new Error('Sockets are disabled in the credential fixture')
        }
    },
    addEventListener: (...args) => events.addEventListener(...args),
    removeEventListener: (...args) => events.removeEventListener(...args),
})

const events = new EventTarget()
globalThis.Worker = class extends EventTarget {
    constructor (url, { name }) {
        super()
        if (String(url) !== location.href || name !== 'em-pthread') throw new Error(`Unexpected nested worker: ${url} (${name})`)
        this.thread = new Worker(new URL(import.meta.url), { workerData: { launcherSource, script: url, name } })
        this.thread.on('message', data => {
            const event = new MessageEvent('message', { data })
            this.dispatchEvent(event)
            this.onmessage?.(event)
        })
        this.thread.on('error', error => {
            this.dispatchEvent(Object.assign(new Event('error'), { message: error.message }))
        })
    }
    postMessage (...args) { this.thread.postMessage(...args) }
    terminate () { return this.thread.terminate() }
}

if (name === 'em-pthread') {
    importScripts(launcher)
} else {
    await import('../fixture/worker.js')
}
parentPort.on('message', data => {
    const event = new MessageEvent('message', { data })
    events.dispatchEvent(event)
    globalThis.onmessage?.(event)
})
