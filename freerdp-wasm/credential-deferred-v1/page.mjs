import { cases } from './qualification.mjs'

const report = { isolated: crossOriginIsolated, secure: isSecureContext, passed: [] }
try {
    if (!report.isolated || !report.secure) throw new Error('Credential fixture needs a secure isolated origin')
    for (const [name, scenario] of cases) {
        await scenario(() => new Worker('/worker.js?credential-deferred-v1'))
        report.passed.push(name)
    }
} catch (error) {
    report.error = String(error)
}
await fetch('/result', { method: 'POST', body: JSON.stringify(report) })
