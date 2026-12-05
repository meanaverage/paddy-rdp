import { strict as assert } from 'node:assert'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { readFixtureArtifacts, settingsSHA256, settingsSource } from './artifacts.mjs'

const component = fileURLToPath(new URL('../../', import.meta.url))
const build = fileURLToPath(new URL('../build.mjs', import.meta.url))
const guardedCheck = fileURLToPath(new URL('../fixture/check.mjs', import.meta.url))
const mode = '--credential-deferred-v1'
const source = process.env.PADDY_DEFERRED_SOURCE
const artifacts = process.env.PADDY_DEFERRED_ARTIFACTS
const emsdk = process.env.PADDY_DEFERRED_EMSDK
const archives = process.env.PADDY_DEFERRED_ARCHIVES

async function inScratch (action) {
    const scratch = await mkdtemp(join(tmpdir(), 'paddy-fixture-test-'))
    try {
        await action(scratch)
    } finally {
        await rm(scratch, { recursive: true, force: true })
    }
}

function rejectsBuild (args, message, env = process.env) {
    const child = spawnSync(process.execPath, [build, ...args], { encoding: 'utf8', env, timeout: 30_000 })
    assert.equal(child.status, 1, child.error?.message ?? child.stderr)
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

test('fixture build rejects each protected root and its aliases', async () => {
    assert.ok(source && emsdk && archives, 'Set PADDY_DEFERRED_SOURCE, PADDY_DEFERRED_EMSDK and PADDY_DEFERRED_ARCHIVES')
    await inScratch(async scratch => {
        const linked = join(scratch, 'retained')
        const sdk = join(scratch, 'sdk')
        const inputArchives = join(scratch, 'archives')
        await symlink(source, linked, 'dir')
        await mkdir(sdk)
        await mkdir(inputArchives)
        for (const [name, root] of [['upstream', source], ['emsdk', emsdk], ['archive', archives]]) {
            const alias = join(scratch, name)
            await symlink(root, alias, 'dir')
            for (const destination of [root, alias]) {
                rejectsBuild([source, emsdk, archives, destination, mode],
                    /Use a private fixture build directory outside the component and its inputs/)
            }
        }
        for (const path of [component, ...[component, linked, sdk, inputArchives].map(root => join(root, 'fixture-output'))]) {
            rejectsBuild([source, sdk, inputArchives, path, mode],
                /Use a private fixture build directory outside the component and its inputs/)
        }
        const otherSpelling = join(scratch, 'SDK')
        let distinct = true
        try {
            await mkdir(otherSpelling)
        } catch (error) {
            if (error.code !== 'EEXIST') throw error
            distinct = false
        }
        const child = spawnSync(process.execPath, [build, source, sdk, inputArchives, join(otherSpelling, 'fixture-output'), mode],
            { encoding: 'utf8' })
        assert.equal(child.status, 1, child.stderr)
        assert.equal(child.stderr.includes('Use a private fixture build directory outside the component and its inputs'),
            !distinct, 'filesystem aliases are protected and distinct paths may continue to SDK validation')
        if (distinct) {
            assert.match(child.stderr, /fatal: not a git repository/)
        } else {
            rejectsBuild([source, sdk, inputArchives, otherSpelling, mode],
                /Use a private fixture build directory outside the component and its inputs/)
        }
        rejectsBuild([source, component, inputArchives, join(scratch, 'build'), mode], /Use emsdk commit/)
    })
})

test('nested fixture export applies all patches before the compiler runs', async () => {
    assert.ok(source && emsdk && archives && artifacts, 'Set the retained fixture inputs and rebuilt artifact directory')
    await inScratch(async scratch => {
        const outer = join(scratch, 'private-repo')
        execFileSync('git', ['init', '-q', outer])
        const output = join(outer, 'export')
        // Stop at the FreeRDP configure step after the pinned recipe has unpacked and patched its inputs.
        await writeFile(join(scratch, 'cmake'), `#!/bin/sh
for arg in "$@"; do
    case "$arg" in
        -DFREERDP_SOURCE_DIR=*)
            if git rev-parse --show-toplevel >/dev/null 2>&1; then
                echo 'Fixture build recipe can discover an enclosing Git checkout' >&2
                exit 78
            fi
            echo 'Reached fixture FreeRDP configure' >&2
            exit 77 ;;
    esac
done
`, { mode: 0o755 })
        rejectsBuild([source, emsdk, archives, output, mode], /Reached fixture FreeRDP configure/, {
            ...process.env,
            PATH: [scratch, process.env.PATH].join(delimiter),
            GIT_DIR: join(outer, '.git'),
            GIT_WORK_TREE: outer,
            GIT_CONFIG_COUNT: '1',
            GIT_CONFIG_KEY_0: 'core.bare',
            GIT_CONFIG_VALUE_0: 'true',
        })
        const cmake = await readFile(join(output, 'native/CMakeLists.txt'), 'utf8')
        assert.match(cmake, /^add_executable\(tabby-freerdp paddy-credential-deferred-v1\.c\)$/m,
            'exported CMake selects the fixture entry point')
        const client = await readFile(join(output, '.qa/freerdp-wasm/freerdp/client/common/client.c'), 'utf8')
        assert.match(client, /#if defined\(CHANNEL_RAIL_CLIENT\)\n\s+cctx->railIpc = rail_ipc_new\(\)/,
            'exported recipe applied the FreeRDP RAIL startup guard')
        assert.match(client, /#if defined\(CHANNEL_RAIL_CLIENT\)\n\s+rail_ipc_free\(cctx->railIpc\)/,
            'exported recipe applied the FreeRDP RAIL cleanup guard')
        const actualSettings = createHash('sha256').update(await readFile(join(output, settingsSource))).digest('hex')
        assert.equal(actualSettings, settingsSHA256, 'nested export FreeRDP settings source digest must match the pin')
        const manifest = JSON.parse(await readFile(join(artifacts, 'BUILD.json'), 'utf8'))
        assert.equal(manifest.buildSources?.[settingsSource], settingsSHA256,
            'artifact manifest FreeRDP settings source digest must match the pin')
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

test('artifact admission accepts the exact rebuilt FreeRDP fixture', async () => {
    assert.ok(artifacts, 'Set PADDY_DEFERRED_ARTIFACTS to the rebuilt credential fixture assets')
    const assets = await readFixtureArtifacts(artifacts)
    assert.deepEqual([...assets.keys()], ['tabby-freerdp.js', 'tabby-freerdp.wasm'])
})

test('artifact admission rejects mismatched compiled FreeRDP settings provenance', () =>
    fixtureInputs(manifest => { manifest.buildSources[settingsSource] = 'other' }, async scratch => {
        await assert.rejects(readFixtureArtifacts(scratch), { message: 'Fixture FreeRDP settings source mismatch' })
    }))

for (const [name, change] of [
    ['../build.mjs', manifest => { manifest.wrapperSHA256 = 'other' }],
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
