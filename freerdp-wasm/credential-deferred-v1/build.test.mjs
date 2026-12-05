import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { readFixtureArtifacts } from './artifacts.mjs'

const component = fileURLToPath(new URL('../../', import.meta.url))
const build = fileURLToPath(new URL('../build.mjs', import.meta.url))
const guardedCheck = fileURLToPath(new URL('../fixture/check.mjs', import.meta.url))
const mode = '--credential-deferred-v1'
const source = process.env.PADDY_DEFERRED_SOURCE
const artifacts = process.env.PADDY_DEFERRED_ARTIFACTS

async function inScratch (action) {
    const scratch = await mkdtemp(join(tmpdir(), 'paddy-fixture-test-'))
    try {
        await action(scratch)
    } finally {
        await rm(scratch, { recursive: true, force: true })
    }
}

function rejectsBuild (args, message) {
    const child = spawnSync(process.execPath, [build, ...args], { encoding: 'utf8' })
    assert.equal(child.status, 1)
    assert.match(child.stderr, message)
}

test('fixture build rejects mixed options and misplaced mode flags', async () => {
    await inScratch(async scratch => {
        const inputs = [component, component, component, join(scratch, 'build')]
        rejectsBuild([...inputs, '--unrelated'], /Usage: node build.mjs/)
        rejectsBuild([...inputs, mode, '--unrelated'], /Usage: node build.mjs/)
        rejectsBuild([...inputs, mode, mode], /Usage: node build.mjs/)
        rejectsBuild([mode, ...inputs.slice(1)], /Usage: node build.mjs/)
        rejectsBuild(['', ...inputs.slice(1)], /Usage: node build.mjs/)
    })
})

test('fixture build rejects the wrong checkout before export', async () => {
    await inScratch(async scratch => {
        rejectsBuild([component, component, component, join(scratch, 'build'), mode],
            /Use the exact Tabby RDP fixture release 908ebc6/)
    })
})

test('guarded check rejects mixed modes and still requires a private copy', () => {
    const env = { ...process.env }
    delete env.TABBI_DEBUG_PORT
    delete env.TABBI_DATA_DIR
    for (const [flags, message] of [
        [[mode, '--bounded'], /Use at most one FreeRDP fixture mode/],
        [['--unrelated'], /Unknown fixture mode/],
        [[mode], /Run under the guarded copy launcher/],
        [['--bounded'], /Run under the guarded copy launcher/],
        [[], /Run under the guarded copy launcher/],
    ]) {
        const child = spawnSync(process.execPath, [guardedCheck, component, component, ...flags],
            { encoding: 'utf8', env })
        assert.equal(child.status, 1)
        assert.match(child.stderr, message)
    }
})

test('fixture build rejects destinations in the checkout and linked input directories', async () => {
    assert.ok(source, 'Set PADDY_DEFERRED_SOURCE to the retained Tabby RDP checkout')
    await inScratch(async scratch => {
        const linked = join(scratch, 'retained')
        await symlink(source, linked, 'dir')
        for (const path of [component, join(component, 'fixture-output'), join(linked, 'fixture-output')]) {
            rejectsBuild([source, component, component, path, mode],
                /Use a private fixture build directory outside the component and its inputs/)
        }
        rejectsBuild([source, component, component, join(scratch, 'build'), mode], /Use emsdk commit/)
    })
})

async function fixtureInputs (change, check) {
    assert.ok(artifacts, 'Set PADDY_DEFERRED_ARTIFACTS to the rebuilt credential fixture assets')
    await inScratch(async scratch => {
        const manifest = JSON.parse(await readFile(join(artifacts, 'BUILD.json'), 'utf8'))
        await change(manifest)
        await writeFile(join(scratch, 'BUILD.json'), JSON.stringify(manifest))
        for (const path of ['tabby-freerdp.js', 'tabby-freerdp.wasm']) {
            await copyFile(join(artifacts, path), join(scratch, path))
        }
        await check(scratch)
    })
}

for (const [name, change] of [
    ['release manifest', manifest => { delete manifest.fixture }],
    ['different fixture version', manifest => { manifest.fixture.id = 'credential-deferred-v2' }],
    ['non-Worker environment', manifest => { manifest.environment = 'node' }],
    ['wrong upstream version', manifest => { manifest.upstream.commit = 'other' }],
]) {
    test(`artifact admission rejects a ${name}`, () => fixtureInputs(change, async scratch => {
        await assert.rejects(readFixtureArtifacts(scratch), /Expected a credential-deferred-v1 Worker build/)
    }))
}

for (const [name, change] of [
    ['upstream.patch', manifest => { manifest.fixture.patchSHA256 = 'other' }],
    ['startup.c', manifest => { manifest.buildSources['native/paddy-credential-deferred-v1.c'] = 'other' }],
]) {
    test(`artifact admission rejects mismatched ${name} provenance`, () => fixtureInputs(change, async scratch => {
        await assert.rejects(readFixtureArtifacts(scratch), { message: `Fixture build source mismatch: ${name}` })
    }))
}

for (const path of ['tabby-freerdp.js', 'tabby-freerdp.wasm']) {
    test(`artifact admission rejects a mixed ${path}`, () => fixtureInputs(() => {}, async scratch => {
        await writeFile(join(scratch, path), 'unrelated artifact')
        await assert.rejects(readFixtureArtifacts(scratch), { message: `Fixture artifact checksum mismatch: ${path}` })
    }))
}
