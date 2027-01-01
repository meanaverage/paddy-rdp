import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

// The Paddy build outputs, release license, and local patch inputs in rdp-plugin/README.md.
const ironRDPFiles = [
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

function replaceManifestEntry (root, file, replace) {
    const manifest = path.join(root, 'rdp-plugin/vendor/SHA256SUMS')
    const lines = readFileSync(manifest, 'utf8').split(/\r?\n/)
    const index = lines.findIndex(line => line.endsWith(`  ${file}`))
    assert.notEqual(index, -1, `Missing fixture entry for ${file}`)
    lines.splice(index, 1, ...replace(lines[index]))
    writeFileSync(manifest, lines.join('\n'))
}

test('accepts the packaged IronRDP and FreeRDP files', t => {
    const result = checkAssets(fixture(t))
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Verified 10 RDP assets and patches/)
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

for (const file of ironRDPFiles) {
    test(`rejects a missing IronRDP manifest entry for ${file}`, t => {
        const root = fixture(t)
        replaceManifestEntry(root, file, () => [])
        const result = checkAssets(root)
        assert.equal(result.status, 1, `Expected a missing manifest entry failure for ${file}`)
        assert.ok(result.stderr.includes(`Error: Missing SHA-256 entry for ${file} in vendor/SHA256SUMS`), result.stderr)
    })
}

for (const file of ['vendor/IRONRDP-LICENSE', 'ironrdp/guarded-clipboard.patch']) {
    test(`rejects a duplicate IronRDP manifest entry for ${file}`, t => {
        const root = fixture(t)
        replaceManifestEntry(root, file, line => [line, line])
        const result = checkAssets(root)
        assert.equal(result.status, 1, `Expected a duplicate manifest entry failure for ${file}`)
        assert.ok(result.stderr.includes(`Error: Duplicate SHA-256 entry for ${file} in vendor/SHA256SUMS`), result.stderr)
    })

    test(`rejects a missing IronRDP file ${file}`, t => {
        const root = fixture(t)
        const asset = path.join(root, 'rdp-plugin', file)
        unlinkSync(asset)
        const result = checkAssets(root)
        assert.equal(result.status, 1, `Expected a missing file failure for ${file}`)
        assert.ok(result.stderr.includes(`Error: ENOENT: no such file or directory, open '${asset}'`), result.stderr)
    })
}

test('rejects an invalid digest for an IronRDP manifest entry', t => {
    const root = fixture(t)
    const file = 'vendor/ironrdp_web_bg.wasm'
    replaceManifestEntry(root, file, line => [`g${line.slice(1)}`])
    const result = checkAssets(root)
    assert.equal(result.status, 1, 'Expected an invalid digest failure')
    assert.ok(result.stderr.includes(`Error: Missing SHA-256 entry for ${file} in vendor/SHA256SUMS`), result.stderr)
})

test('rejects an altered local IronRDP patch', t => {
    const root = fixture(t)
    const file = 'ironrdp/permission-and-recovery.patch'
    appendFileSync(path.join(root, 'rdp-plugin', file), Buffer.of(0))
    const result = checkAssets(root)
    assert.equal(result.status, 1, result.stderr)
    assert.ok(result.stderr.includes(`Error: RDP asset or patch differs from its manifest: ${file}`), result.stderr)
})

test('verifies a further shipped entry in the IronRDP manifest', t => {
    const root = fixture(t)
    const file = 'vendor/extra.js'
    const asset = path.join(root, 'rdp-plugin', file)
    writeFileSync(asset, '')
    // The SHA-256 of an empty file.
    appendFileSync(path.join(root, 'rdp-plugin/vendor/SHA256SUMS'),
        `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  ${file}\n`)
    const valid = checkAssets(root)
    assert.equal(valid.status, 0, valid.stderr)
    assert.match(valid.stdout, /Verified 11 RDP assets and patches/)

    appendFileSync(asset, Buffer.of(0))
    const invalid = checkAssets(root)
    assert.equal(invalid.status, 1, `Expected a checksum failure for ${file}`)
    assert.ok(invalid.stderr.includes(`Error: RDP asset or patch differs from its manifest: ${file}`), invalid.stderr)
})
