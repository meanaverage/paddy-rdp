#!/usr/bin/env node
// Verify the shipped IronRDP assets and the local patches recorded in their manifest.
import { createHash } from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../rdp-plugin/', import.meta.url))
let checked = 0
for (const line of fs.readFileSync(path.join(root, 'vendor/SHA256SUMS'), 'utf8').split(/\r?\n/)) {
    const match = /^([a-f0-9]{64})\s+(vendor\/[^\s]+|ironrdp\/[^/\s]+\.patch)$/.exec(line)
    if (!match) continue
    const actual = createHash('sha256').update(fs.readFileSync(path.join(root, match[2]))).digest('hex')
    if (actual !== match[1]) throw new Error(`RDP asset or patch differs from its manifest: ${match[2]}`)
    checked++
}
if (!checked) throw new Error('The RDP asset manifest lists no vendor assets')
console.log(`Verified ${checked} RDP assets and patches`)
