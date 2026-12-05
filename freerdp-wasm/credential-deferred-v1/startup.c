/* SPDX-License-Identifier: MIT */
#include <limits.h>
#include <stdint.h>
#include <string.h>
#include <freerdp/freerdp.h>
#include <freerdp/transport_io.h>
#include <winpr/crt.h>
#include <winpr/wlog.h>

#include "wasm-io.h"
/* The statically linked 3.34.1 dispatch called by nla_client_init. */
#include "core/transport.h"

enum { BINDING_SIZE = 6, KEY_SIZE = 6 };
static const char marker[] = "paddy-v1-dummy";
typedef struct
{
    BYTE kind;
    UINT32 length;
    BYTE bytes[BINDING_SIZE + sizeof(marker)];
} Frame;

typedef struct
{
    BYTE key[KEY_SIZE];
} Peer;

static const Peer peers[] = {
    { { 0x30, 0x04, 0x02, 0x02, 0x00, 0xa7 } },
    { { 0x30, 0x04, 0x02, 0x02, 0x00, 0xb9 } },
};

/* Shared evidence remains readable after the worker closes both rings. */
enum { SETTING_WRITES, MARKER_READBACKS, KEY_DISPATCHES, AUTH_WRITES, SOCKET_ATTEMPTS,
       CREDENTIAL_SETTINGS, EVIDENCE_COUNT };
enum { HAS_USERNAME = 1, HAS_PASSWORD = 2, HAS_DOMAIN = 4 };
static _Atomic uint32_t evidence[EVIDENCE_COUNT];

EMSCRIPTEN_KEEPALIVE uintptr_t tabby_fixture_evidence(void)
{
    return (uintptr_t)evidence;
}

BOOL __real_freerdp_settings_set_string(rdpSettings* settings, FreeRDP_Settings_Keys_String id,
                                       const char* value);
BOOL __wrap_freerdp_settings_set_string(rdpSettings* settings, FreeRDP_Settings_Keys_String id,
                                       const char* value)
{
    if (id == FreeRDP_Username || id == FreeRDP_Password || id == FreeRDP_Domain)
        atomic_fetch_add(&evidence[SETTING_WRITES], 1);
    const BOOL ok = __real_freerdp_settings_set_string(settings, id, value);
    if (ok && id == FreeRDP_Password)
    {
        const char* stored = freerdp_settings_get_string(settings, id);
        if (stored && strcmp(stored, marker) == 0)
            atomic_fetch_add(&evidence[MARKER_READBACKS], 1);
    }
    return ok;
}

int __wrap_socket(int domain, int type, int protocol)
{
    (void)domain;
    (void)type;
    (void)protocol;
    atomic_fetch_add(&evidence[SOCKET_ATTEMPTS], 1);
    return -1;
}

BOOL __real_transport_get_public_key(rdpTransport* transport, const BYTE** data, DWORD* length);
BOOL __wrap_transport_get_public_key(rdpTransport* transport, const BYTE** data, DWORD* length)
{
    const BOOL ok = __real_transport_get_public_key(transport, data, length);
    if (ok)
        atomic_fetch_add(&evidence[KEY_DISPATCHES], 1);
    return ok;
}

static int deny_write(rdpTransport* transport, wStream* stream)
{
    (void)transport;
    (void)stream;
    atomic_fetch_add(&evidence[AUTH_WRITES], 1);
    return -1;
}

static BOOL public_key(rdpTransport* transport, const BYTE** data, DWORD* length)
{
    const Peer* peer = freerdp_get_io_callback_context(transport_get_context(transport));
    *data = peer->key;
    *length = sizeof(peer->key);
    return TRUE;
}

static BOOL read_frame(Frame* frame)
{
    BYTE header[5];
    if (!wasm_read(header, sizeof(header)))
        return FALSE;
    frame->kind = header[0];
    frame->length = ((UINT32)header[1] << 24) | ((UINT32)header[2] << 16) |
                    ((UINT32)header[3] << 8) | header[4];
    if (frame->length >= sizeof(frame->bytes) || !wasm_read(frame->bytes, frame->length))
        return FALSE;
    frame->bytes[frame->length] = 0;
    return TRUE;
}

static BOOL report(BYTE kind, const BYTE* data, BYTE length)
{
    const BYTE header[] = { kind, 0, 0, 0, length };
    return wasm_write(header, sizeof(header)) && wasm_write(data, length);
}

static BOOL matches(const Frame* frame, const Frame* start, UINT32 tail)
{
    return frame->length == BINDING_SIZE + tail &&
           memcmp(frame->bytes, start->bytes, BINDING_SIZE) == 0;
}

static void observe_credentials(const rdpSettings* settings)
{
    const uint32_t present =
        (freerdp_settings_get_string(settings, FreeRDP_Username) ? HAS_USERNAME : 0) |
        (freerdp_settings_get_string(settings, FreeRDP_Password) ? HAS_PASSWORD : 0) |
        (freerdp_settings_get_string(settings, FreeRDP_Domain) ? HAS_DOMAIN : 0);
    atomic_store(&evidence[CREDENTIAL_SETTINGS], present);
}

static int qualify(rdpContext* context, const Frame* start)
{
    Frame input;
    observe_credentials(context->settings);
    if (!report('w', start->bytes, BINDING_SIZE) || !read_frame(&input))
        return 2;
    if (input.kind == 'r' && matches(&input, start, 0))
        return 3;
    if (input.kind != 'a' || !matches(&input, start, 0))
        return 2;
    observe_credentials(context->settings);
    if (!report('a', start->bytes, BINDING_SIZE) || !read_frame(&input))
        return 2;
    if (input.kind != 'p' || !matches(&input, start, sizeof(marker) - 1) ||
        memcmp(input.bytes + BINDING_SIZE, marker, sizeof(marker) - 1) != 0)
        return 2;

    const BOOL installed = freerdp_settings_set_string(context->settings, FreeRDP_Password,
                                                       (const char*)input.bytes + BINDING_SIZE);
    SecureZeroMemory(input.bytes, sizeof(input.bytes));
    if (!installed)
        return 1;
    observe_credentials(context->settings);

    rdpTransport* transport = freerdp_get_transport(context);
    const BYTE* key = NULL;
    DWORD length = 0;
    if (!transport_get_public_key(transport, &key, &length) || length != KEY_SIZE)
        return 1;
    BYTE result[BINDING_SIZE + KEY_SIZE];
    memcpy(result, start->bytes, BINDING_SIZE);
    memcpy(result + BINDING_SIZE, key, length);
    if (!report('k', result, sizeof(result)))
        return 2;

    /* A second frame is a protocol error. Only EOF ends a successful attempt. */
    BYTE trailing;
    return wasm_read(&trailing, sizeof(trailing)) ? 2 : 0;
}

int main(void)
{
    Frame start;
    if (!read_frame(&start) || start.kind != 'd' || start.length != BINDING_SIZE ||
        start.bytes[0] != 1 || !(start.bytes[1] | start.bytes[2] | start.bytes[3] | start.bytes[4]) ||
        start.bytes[5] >= ARRAYSIZE(peers))
        return 2;

    WLog_SetLogLevel(WLog_GetRoot(), WLOG_OFF);
    freerdp* instance = freerdp_new();
    if (!instance)
        return 1;
    if (!freerdp_context_new(instance))
    {
        freerdp_free(instance);
        return 1;
    }
    rdpContext* context = instance->context;
    rdpTransportIo io = *freerdp_get_io_callbacks(context);
    io.GetPublicKey = public_key;
    io.WritePdu = deny_write;
    /* The only mutable state shared with the caller is the bounded IPC and evidence. */
    int status = 1;
    if (freerdp_set_io_callback_context(context, (void*)&peers[start.bytes[5]]) &&
        freerdp_set_io_callbacks(context, &io))
        status = qualify(context, &start);
    observe_credentials(context->settings);
    freerdp_context_free(instance);
    freerdp_free(instance);
    return status;
}
