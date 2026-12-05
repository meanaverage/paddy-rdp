import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const id = 'credential-deferred-v1'
export const settingsSource = '.qa/freerdp-wasm/freerdp/libfreerdp/common/settings_getters.c'
export const settingsSHA256 = 'fe1000cd50c3df4204ea690815f9a646d91688e1dc70227c7bd12f8a8a2a63fd'
const sha256 = data => createHash('sha256').update(data).digest('hex')

export async function readFixtureArtifacts (directory) {
    const manifest = JSON.parse(await readFile(join(directory, 'BUILD.json'), 'utf8'))
    if (manifest.fixture?.id !== id || manifest.environment !== 'worker' ||
        manifest.upstream?.commit !== '908ebc6edafb24584d40e267a0eb11b0cb0eaa94') {
        throw new Error('Expected a credential-deferred-v1 Worker build of Tabby RDP v0.7.0')
    }
    for (const [path, digest] of [
        ['../build.mjs', manifest.wrapperSHA256],
        ['upstream.patch', manifest.fixture.patchSHA256],
        ['startup.c', manifest.buildSources?.['native/paddy-credential-deferred-v1.c']],
    ]) {
        if (sha256(await readFile(new URL(path, import.meta.url))) !== digest) {
            throw new Error(`Fixture build source mismatch: ${path}`)
        }
    }
    if (manifest.buildSources?.[settingsSource] !== settingsSHA256) {
        throw new Error('Fixture FreeRDP settings source mismatch')
    }
    const assets = new Map()
    for (const path of ['tabby-freerdp.js', 'tabby-freerdp.wasm']) {
        const bytes = await readFile(join(directory, path))
        if (sha256(bytes) !== manifest.files.find(entry => entry.path === path)?.sha256) {
            throw new Error(`Fixture artifact checksum mismatch: ${path}`)
        }
        assets.set(path, bytes)
    }
    return assets
}
