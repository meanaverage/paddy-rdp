import { deepStrictEqual, equal } from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const [artifacts, launcher] = process.argv.slice(2)
if (!artifacts || !launcher || !process.env.TABBI_DEBUG_PORT || !process.env.TABBI_DATA_DIR) {
    throw new Error('Run under the guarded copy launcher with arguments for the artifact directory and check-copy.mjs')
}
const { evaluate } = await import(pathToFileURL(launcher).href)
const headers = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
}
const assets = new Map([
    ['/', ['text/html; charset=utf-8', '<!doctype html><title>FreeRDP worker check</title><script type="module" src="/page.js"></script>']],
    ['/page.js', ['text/javascript', await readFile(new URL('page.js', import.meta.url))]],
    ['/worker.js', ['text/javascript', await readFile(new URL('worker.js', import.meta.url))]],
    ['/tabby-freerdp.js', ['text/javascript', await readFile(join(artifacts, 'tabby-freerdp.js'))]],
    ['/tabby-freerdp.wasm', ['application/wasm', await readFile(join(artifacts, 'tabby-freerdp.wasm'))]],
])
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
        timer = setTimeout(() => reject(new Error('No FreeRDP worker report')), 20_000)
    })])
    console.log(JSON.stringify(result, null, 2))
    equal(result.error, undefined)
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
} finally {
    clearTimeout(timer)
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
}
