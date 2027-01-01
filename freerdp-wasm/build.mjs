import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'

const release = {
    repository: 'https://github.com/meanaverage/tabby-rdp.git',
    tag: 'v0.7.0',
    commit: '908ebc6edafb24584d40e267a0eb11b0cb0eaa94',
}
const args = process.argv.slice(2)
const fixtureId = ['credential-deferred-v1', 'native-stream-v1'].find(id => args[4] === `--${id}`)
const fixture = fixtureId !== undefined
if (args.length !== (fixture ? 5 : 4) || args.slice(0, 4).some(arg => !arg || arg.startsWith('--'))) {
    throw new Error(`Usage: node build.mjs <tabby-rdp-checkout> <emsdk-checkout> <source-archives> <new-build-directory> [--credential-deferred-v1 | --native-stream-v1]`)
}
const [upstream, emsdk, archives, requestedBuild] = args.slice(0, 4).map(arg => resolve(arg))
let build = requestedBuild
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const inputEnv = fixture
    ? Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
    : process.env
const git = (...args) => execFileSync('git', args, { env: inputEnv })
const exported = [
    'LICENSE',
    'native/CMakeLists.txt',
    'native/main.c',
    'native/wasm-io.h',
    'native/options.cmake',
    'native/freerdp-source.json',
    'native/wasm-source.json',
    'native/patches/3.34.1-guard-rail-ipc.patch',
    'scripts/build-freerdp-wasm.mjs',
]
if (fixture) {
    if (git('-C', upstream, 'rev-parse', 'HEAD').toString().trim() !== release.commit) {
        throw new Error(`Use the exact Tabby RDP fixture release ${release.commit}`)
    }
    const canonical = realpathSync.native
    build = existsSync(build) ? canonical(build) : join(canonical(dirname(build)), basename(build))
    const protectedRoots = [new URL('..', import.meta.url), upstream, emsdk, archives].map(path => canonical(path))
    if (protectedRoots.some(root => build === root || build.startsWith(root + sep))) {
        throw new Error('Use a private fixture build directory outside the component and its inputs')
    }
}
const upstreamManifest = git('-C', upstream, 'show', `${release.commit}:wasm/freerdp/BUILD.json`)
const nodeBuild = JSON.parse(upstreamManifest)
if (git('-C', emsdk, 'rev-parse', 'HEAD').toString().trim() !== nodeBuild.toolchain.emsdkCommit) {
    throw new Error(`Use emsdk commit ${nodeBuild.toolchain.emsdkCommit}`)
}

mkdirSync(build)
execFileSync('tar', ['xf', '-', '-C', build], {
    input: git('-C', upstream, 'archive', release.commit, ...exported),
})

const cmake = join(build, 'native/CMakeLists.txt')
const cmakeSource = readFileSync(cmake)
if (hash(cmakeSource) !== nodeBuild.buildSources['native/CMakeLists.txt']) {
    throw new Error('The upstream CMake file does not match its published build manifest')
}
const workerSource = cmakeSource.toString().replace('-sENVIRONMENT=node', '-sENVIRONMENT=worker')
writeFileSync(cmake, workerSource)
const fixtureSource = `native/paddy-${fixtureId}.c`
const recipeEnv = { ...inputEnv, EMSDK: emsdk, EM_CONFIG: join(emsdk, '.emscripten') }
let fixturePatch
if (fixture) {
    // The fresh export has no Git metadata. Pin both patch invocations to that
    // absent directory so git apply cannot silently skip paths in an outer checkout.
    recipeEnv.GIT_DIR = join(build, '.git')
    fixturePatch = readFileSync(new URL(`${fixtureId}/upstream.patch`, import.meta.url))
    execFileSync('git', ['apply', '-'], { cwd: build, env: recipeEnv, input: fixturePatch })
    copyFileSync(new URL(`${fixtureId}/startup.c`, import.meta.url), join(build, fixtureSource))
}

const cache = join(build, '.qa/freerdp-wasm')
mkdirSync(cache, { recursive: true })
for (const [name, pin] of Object.entries({
    freerdp: nodeBuild.freerdp,
    libressl: nodeBuild.toolchain.libressl,
    zlib: nodeBuild.toolchain.zlib,
})) {
    const filename = `${name}-${pin.version}.tar.gz`
    copyFileSync(join(archives, filename), join(cache, filename))
}
execFileSync(process.execPath, ['scripts/build-freerdp-wasm.mjs'], {
    cwd: build,
    env: recipeEnv,
    stdio: 'inherit',
})

const destination = join(build, 'wasm/freerdp')
const adapterLicense = 'licenses/Tabby-RDP-LICENSE'
copyFileSync(join(build, 'LICENSE'), join(destination, adapterLicense))
const manifestPath = join(destination, 'BUILD.json')
const manifest = JSON.parse(readFileSync(manifestPath))
manifest.upstream = { ...release, nodeManifestSHA256: hash(upstreamManifest) }
manifest.environment = 'worker'
manifest.wrapperSHA256 = hash(readFileSync(new URL(import.meta.url)))
if (fixture) {
    manifest.fixture = { id: fixtureId, patchSHA256: hash(fixturePatch) }
    manifest.buildSources[fixtureSource] = hash(readFileSync(join(build, fixtureSource)))
}
const adapterNotice = readFileSync(join(destination, adapterLicense))
manifest.files.push({ path: adapterLicense, sha256: hash(adapterNotice) })
manifest.files.sort((a, b) => a.path.localeCompare(b.path, 'en'))
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
