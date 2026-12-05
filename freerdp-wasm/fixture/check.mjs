import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFixtureArtifacts } from '../credential-deferred-v1/artifacts.mjs'
import { cases } from '../credential-deferred-v1/qualification.mjs'

const [artifacts, launcher, mode, ...extra] = process.argv.slice(2)
const deferred = mode === '--credential-deferred-v1'
if (extra.length) throw new Error('Use at most one FreeRDP fixture mode')
if (mode && mode !== '--bounded' && !deferred) throw new Error(`Unknown fixture mode: ${mode}`)
const bounded = mode === '--bounded'
if (!artifacts || !launcher || !process.env.TABBI_DEBUG_PORT || !process.env.TABBI_DATA_DIR) {
    throw new Error('Run under the guarded copy launcher with arguments for the artifact directory and check-copy.mjs')
}
const { evaluate } = await import(pathToFileURL(launcher).href)
const headers = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
    ...bounded || deferred ? { 'Content-Security-Policy': "connect-src 'self'" } : {},
}
const deferredAssets = deferred ? await readFixtureArtifacts(artifacts) : undefined
const page = deferred ? '/credential-deferred-v1/page.mjs' : bounded ? '/bounded.js' : '/page.js'
const assets = new Map([
    ['/', ['text/html; charset=utf-8', `<!doctype html><title>FreeRDP worker check</title><script type="module" src="${page}"></script>`]],
    ['/page.js', ['text/javascript', await readFile(new URL('page.js', import.meta.url))]],
    ['/worker.js', ['text/javascript', await readFile(new URL('worker.js', import.meta.url))]],
    ['/tabby-freerdp.js', ['text/javascript', deferredAssets?.get('tabby-freerdp.js') ?? await readFile(join(artifacts, 'tabby-freerdp.js'))]],
    ['/tabby-freerdp.wasm', ['application/wasm', deferredAssets?.get('tabby-freerdp.wasm') ?? await readFile(join(artifacts, 'tabby-freerdp.wasm'))]],
])
if (deferred) {
    assets.set('/worker.js?credential-deferred-v1', assets.get('/worker.js'))
    assets.set('/fixture/session.mjs', ['text/javascript', await readFile(new URL('session.mjs', import.meta.url))])
    for (const path of ['page.mjs', 'qualification.mjs']) {
        assets.set(`/credential-deferred-v1/${path}`,
            ['text/javascript', await readFile(new URL(`../credential-deferred-v1/${path}`, import.meta.url))])
    }
}
if (bounded) {
    assets.set('/worker.js?bounded', assets.get('/worker.js'))
    assets.set('/bounded.js', ['text/javascript', await readFile(new URL('bounded.js', import.meta.url))])
    assets.set('/session.mjs', ['text/javascript', await readFile(new URL('session.mjs', import.meta.url))])
}
const report = Promise.withResolvers()
const server = createServer((request, response) => {
    if (request.method === 'POST' && request.url === '/result') {
        let body = ''
        request.setEncoding('utf8')
        request.on('data', part => {
            body += part
            if (body.length > 4096) request.destroy()
        })
        request.on('end', () => {
            try { report.resolve(JSON.parse(body)) } catch (error) { report.reject(error) }
            response.writeHead(204, headers).end()
        })
        return
    }
    const asset = request.method === 'GET' && assets.get(request.url)
    if (!asset) {
        response.writeHead(404, headers).end()
        return
    }
    response.writeHead(200, { ...headers, 'Content-Type': asset[0] }).end(asset[1])
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}/`
const copy = { port: Number(process.env.TABBI_DEBUG_PORT), data: process.env.TABBI_DATA_DIR }
let timer
try {
    await evaluate(copy, `const pane = await window.browserPanes.open(${JSON.stringify(url)}); return pane?.browserId ?? null`)
    const result = await Promise.race([report.promise, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('No FreeRDP worker report')), deferred ? 60_000 : 20_000)
    })])
    console.log(JSON.stringify(result, null, 2))
    equal(result.error, undefined)
    if (deferred) {
        deepStrictEqual(result, { isolated: true, secure: true, passed: [...cases.keys()] })
        console.log('FreeRDP credential-deferred Worker passed every synthetic attempt')
    } else if (bounded) {
        const { detachMilliseconds, inputWoken, ...observed } = result
        ok(Number.isSafeInteger(detachMilliseconds) && detachMilliseconds >= 0, 'expected measured cooperative teardown latency')
        ok(Number.isSafeInteger(inputWoken) && inputWoken > 0, 'detach must wake a parked input waiter')
        deepStrictEqual(observed, {
            isolated: true,
            secure: true,
            memory: 134_217_728,
            workers: [16, 16],
            releaseRead: [1_048_581, 1_048_581, 0],
            releaseOutputBytes: 0,
            syntheticOutputBytes: 1_114_112,
            accepted: 65_536,
            blockedCredit: true,
            detachedInput: [1_048_581, 1_048_581, 1],
            detachedOutput: [65_528, 1_114_104, 1],
            settledInput: [1_048_581, 1_048_581, 1],
            settledOutput: [65_528, 1_114_104, 1],
            exit: { type: 'exit', code: 2, created: 16, active: 0 },
            successor: [0x53, 0x54],
        })
        console.log('FreeRDP consumed the complete pre-start command and cooperatively exited. Synthetic output respected pressure, credit and generation.')
    } else {
        equal(result.crossOriginIsolated, true)
        equal(result.secureContext, true)
        deepStrictEqual(result.ready, {
            sharedMemory: true,
            bytes: 134_217_728,
            distinctRings: true,
            created: 16,
            active: 16,
            input: [0, 0, 0],
            output: [0, 0, 0],
        })
        deepStrictEqual(result.input, [8, 8, 0])
        deepStrictEqual(result.output, [0, 0, 0])
        deepStrictEqual(result.exit, { type: 'exit', code: 2, created: 16, active: 0 })
        console.log('FreeRDP initialized, consumed the bounded IPC frame, and requested termination of all pthread workers')
    }
} finally {
    clearTimeout(timer)
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
}
