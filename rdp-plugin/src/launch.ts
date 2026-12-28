import { accountsOf, signInName } from './accounts'
import { ClipboardMode } from './clipboard'
import { configText, DesktopKind, DesktopSpec, specOf } from './desktops'

/**
 * Everything a launch of a saved RDP profile by an agent connects with: where to, as whom, and what it shares. The host
 * keeps it with the person's approval and hands it back unchanged (see RemoteDesktopService.resolveLaunch and
 * RDPTabComponent.startLaunch). Its names are the host's wire format.
 */
export interface LaunchSpecification {
    profile_id: string
    profile_name: string
    saved: true
    destination: { host: string, port: number, kind: DesktopKind, desktop_id: string, kind_trusted: boolean }
    /** The saved account it signs in with, as it was approved (see SavedAccount.credentialRevision; '' for none). */
    account: { id: string, name: string, sign_in: string, revision: string } | null
    username: string | null
    domain: string | null
    sharing: {
        clipboard: ClipboardMode
        /** The profile names no clipboard sharing of its own: a setting narrowed later narrows this desktop too. */
        clipboard_from_setting: boolean
        shared_folders: { name: string, path: string, read_only: boolean }[]
        sound: boolean
        microphone: boolean
    }
}

export type LaunchResolution = { specification: LaunchSpecification } | { refusal: string }

/** What became of a desktop asked for: a new connection, one that was open already, or none. */
export type DesktopOpening = 'started' | 'already_open' | 'refused'

export interface LaunchStart { status: DesktopOpening, message?: string }

export const DIRECT_ONLY = 'UNSUPPORTED_ROUTE: Agent launches currently support direct Remote Desktop connections only.'

/** An agent's launch in a remote desktop tab: what it may open, and whether it was told to start. */
export class PaneLaunch {
    started = false
    readonly specification: LaunchSpecification

    constructor (specification: LaunchSpecification) {
        this.specification = frozen(structuredClone(specification))
    }
}

function frozen<T> (value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen)
        Object.freeze(value)
    }
    return value
}

/** The agent's launch a pane was opened for, if it was. */
export function launchOf (pane: object): PaneLaunch | undefined {
    const launch = (pane as { launch?: unknown }).launch
    return launch instanceof PaneLaunch ? launch : undefined
}

/** `options`: the profile's, with its group's and type's defaults. `settings` and `folders`: as they are now. */
export function launchSpecification (
    profile: { id: string, name?: unknown }, options: any, remoteDesktop: any,
    settings: { clipboard: ClipboardMode, sound: boolean, microphone: boolean }, folders: { name: string, path: string, readOnly: boolean }[],
): LaunchResolution {
    if (options?.via) {
        return { refusal: DIRECT_ONLY }
    }
    if (!configText(options?.host).trim()) {
        return { refusal: 'INVALID_PROFILE: The saved remote desktop profile has no destination host.' }
    }
    const spec = specOf({ ...options, name: configText(profile.name) || profile.id, wake: undefined })
    if (!spec) {
        return { refusal: 'INVALID_PROFILE: The saved remote desktop profile has no usable address.' }
    }
    if (spec.gateway) {
        return { refusal: DIRECT_ONLY }
    }
    const account = spec.account ? accountsOf(remoteDesktop).find(a => a.id === spec.account) : undefined
    if (spec.account && !account) {
        return { refusal: 'INVALID_PROFILE: The saved account this remote desktop profile signs in with no longer exists.' }
    }
    return {
        specification: {
            profile_id: profile.id,
            profile_name: spec.name,
            saved: true,
            destination: { host: spec.host, port: spec.port, kind: spec.kind, desktop_id: spec.id, kind_trusted: spec.kindTrusted === true },
            account: account ? { id: account.id, name: account.name, sign_in: signInName(account), revision: account.credentialRevision ?? '' } : null,
            username: spec.username ?? null,
            domain: spec.domain ?? null,
            sharing: {
                clipboard: spec.clipboard ?? settings.clipboard,
                clipboard_from_setting: spec.clipboard === undefined,
                // GNOME Remote Desktop takes no drives (see RemoteDesktopService.runConnection).
                shared_folders: spec.kind === 'gnome' ? [] : folders.map(f => ({ name: f.name, path: f.path, read_only: f.readOnly })),
                sound: settings.sound,
                microphone: settings.microphone,
            },
        },
    }
}

/** The desktop a launch opens: made of its specification alone. */
export function launchDesktop (launch: LaunchSpecification): DesktopSpec {
    const { destination, sharing } = launch
    return {
        id: destination.desktop_id,
        name: launch.profile_name,
        kind: destination.kind,
        kindTrusted: destination.kind_trusted,
        host: destination.host,
        port: destination.port,
        username: launch.username ?? undefined,
        domain: launch.domain ?? undefined,
        account: launch.account?.id,
        clipboard: sharing.clipboard_from_setting ? undefined : sharing.clipboard,
    }
}
