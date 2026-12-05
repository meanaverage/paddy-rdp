import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

// Tabby RDP v0.7.0 ships these files under wasm/freerdp and LICENSE at the repository root.
const releaseFiles = [
    'BUILD.json',
    'LICENSE',
    'licenses/Emscripten-LICENSE',
    'licenses/FreeRDP-LICENSE',
    'licenses/FreeRDP-NOTICE',
    'licenses/LibreSSL-LICENSE',
    'licenses/Unicode-NOTICE',
    'licenses/zlib-LICENSE',
    'tabby-freerdp.js',
    'tabby-freerdp.wasm',
]

function fixture (t) {
    const root = mkdtempSync(path.join(realpathSync(tmpdir()), 'paddy-rdp-assets-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    mkdirSync(path.join(root, 'scripts'))
    cpSync(new URL('./check-rdp-assets.mjs', import.meta.url), path.join(root, 'scripts/check-rdp-assets.mjs'))
    for (const dir of ['vendor', 'ironrdp']) {
        cpSync(new URL(`../rdp-plugin/${dir}`, import.meta.url), path.join(root, 'rdp-plugin', dir), { recursive: true })
    }
    return root
}

function checkAssets (root) {
    const result = spawnSync(process.execPath, ['scripts/check-rdp-assets.mjs'], { cwd: root, encoding: 'utf8' })
    assert.ifError(result.error)
    return result
}

test('accepts the packaged IronRDP and FreeRDP files', t => {
    const result = checkAssets(fixture(t))
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Verified [1-9]\d* RDP assets and patches/)
    assert.match(result.stdout, /Verified 10 FreeRDP release files/)
})

for (const file of releaseFiles) {
    test(`rejects missing FreeRDP ${file}`, t => {
        const root = fixture(t)
        const asset = path.join(root, 'rdp-plugin/vendor/freerdp', file)
        unlinkSync(asset)
        const result = checkAssets(root)
        assert.equal(result.status, 1, `Expected missing asset failure for ${file}\n${result.stderr}`)
        assert.match(result.stderr, /Error: ENOENT: no such file or directory, open /)
        assert.ok(result.stderr.includes(`'${asset}'`), result.stderr)
    })

    test(`rejects altered FreeRDP ${file}`, t => {
        const root = fixture(t)
        appendFileSync(path.join(root, 'rdp-plugin/vendor/freerdp', file), Buffer.of(0))
        const result = checkAssets(root)
        assert.equal(result.status, 1, `Expected checksum failure for ${file}\n${result.stderr}`)
        assert.ok(result.stderr.includes(`Error: FreeRDP asset differs from its pinned SHA-256: ${file}`), result.stderr)
    })
}

test('rejects altered IronRDP Wasm', t => {
    const root = fixture(t)
    appendFileSync(path.join(root, 'rdp-plugin/vendor/ironrdp_web_bg.wasm'), Buffer.of(0))
    const result = checkAssets(root)
    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stderr, /Error: RDP asset or patch differs from its manifest: vendor\/ironrdp_web_bg\.wasm/)
})
