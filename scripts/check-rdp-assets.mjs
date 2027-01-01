#!/usr/bin/env node
// Verify the shipped RDP assets and the local IronRDP patches.
import { createHash } from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../rdp-plugin/', import.meta.url))

// The shipped files and local patch inputs documented in rdp-plugin/README.md.
const requiredIronRDPFiles = [
    'vendor/iron-remote-desktop.js',
    'vendor/iron-remote-desktop-rdp.js',
    'vendor/ironrdp-factory.js',
    'vendor/ironrdp_web_bg.wasm',
    'vendor/IRONRDP-LICENSE',
    'ironrdp/native-clipboard.patch',
    'ironrdp/permission-and-recovery.patch',
    'ironrdp/guarded-clipboard.patch',
    'ironrdp/empty-avc.patch',
    'ironrdp/display.patch',
]
const remaining = new Set(requiredIronRDPFiles)
let checked = 0
for (const line of fs.readFileSync(path.join(root, 'vendor/SHA256SUMS'), 'utf8').split(/\r?\n/)) {
    const match = /^([a-f0-9]{64})\s+(vendor\/[^\s]+|ironrdp\/[^/\s]+\.patch)$/.exec(line)
    if (!match) continue
    const [, expected, file] = match
    if (requiredIronRDPFiles.includes(file) && !remaining.delete(file)) {
        throw new Error(`Duplicate SHA-256 entry for ${file} in vendor/SHA256SUMS`)
    }
    const actual = createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex')
    if (actual !== expected) throw new Error(`RDP asset or patch differs from its manifest: ${file}`)
    checked++
}
const [missing] = remaining
if (missing) throw new Error(`Missing SHA-256 entry for ${missing} in vendor/SHA256SUMS`)
console.log(`Verified ${checked} RDP assets and patches`)

// Tabby RDP v0.7.0 (908ebc6edafb24584d40e267a0eb11b0cb0eaa94).
const freerdpSHA256 = {
    'BUILD.json': '15775f6b133f42193ce26dc8c59809c44e579c3b3ee5fa295c0f8c49caee7e71',
    'LICENSE': '5614a7b6599551c535d3ef63ed00a0ea2579ce91e4c5c94b61cac0c479a485a8',
    'licenses/Emscripten-LICENSE': '620a78084fc7ca97c0b5dea9abf891f3ffcadfdbf305276f099c9c4e12fc1d86',
    'licenses/FreeRDP-LICENSE': 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30',
    'licenses/FreeRDP-NOTICE': 'c870d52f42a8f93023b99a85fe68d02637d6b04e5f35bbcd7f98759adb4e4d49',
    'licenses/LibreSSL-LICENSE': '9853507b8821c3f277aa60bf554eade41441ef06b2df538d247183ad28789b7f',
    'licenses/Unicode-NOTICE': '47e27f87477adf7e9a6cab4f5dceadb82f40cc2f211dc7fc6496b98a1bbee859',
    'licenses/zlib-LICENSE': 'e32ff4e00d9d94930537635291da39e7e612703334bf6fde8c7f1686fe8a45a2',
    'tabby-freerdp.js': 'e97a65023f8d8cf98181c14d680b20f1ccc950c039a3031e2f6e33727015b197',
    'tabby-freerdp.wasm': '5dfde6944404d9ea2773f82c96a5fea1b47851d3dfd977f4fed6c46e09f7d33d',
}
for (const [file, expected] of Object.entries(freerdpSHA256)) {
    const bytes = fs.readFileSync(path.join(root, 'vendor/freerdp', file))
    const actual = createHash('sha256').update(bytes).digest('hex')
    if (actual !== expected) throw new Error(`FreeRDP asset differs from its pinned SHA-256: ${file}`)
}
console.log(`Verified ${Object.keys(freerdpSHA256).length} FreeRDP release files`)
