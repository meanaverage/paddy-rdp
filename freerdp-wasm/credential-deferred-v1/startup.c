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

static const FreeRDP_Settings_Keys_String fields[] = {
    FreeRDP_Username, FreeRDP_Password, FreeRDP_Domain,
};
enum { WAITING, APPROVED, BEFORE_INSTALL, INSTALLED, SETTLED, PHASE_COUNT };
enum { ABSENT = 1, EXACT_MARKER, OTHER_VALUE, EMPTY };
enum { FIELD, LENGTH, REQUESTED, ALLOWED, SUCCEEDED, STORED, WRITE_WORDS };
enum { FIELD_COUNT = ARRAYSIZE(fields), WRITE_LIMIT = 8 };

/* Counts, phase readbacks and the first eight write records survive context teardown. */
enum { UNEXPECTED_WRITE = FIELD_COUNT, KEY_DISPATCHES, AUTH_WRITES, SOCKET_ATTEMPTS, SNAPSHOTS,
       WRITES = SNAPSHOTS + PHASE_COUNT * FIELD_COUNT,
       EVIDENCE_COUNT = WRITES + WRITE_LIMIT * WRITE_WORDS };
static _Atomic uint32_t evidence[EVIDENCE_COUNT];

/* One attempt runs on the main pthread of each Worker module. */
static const rdpSettings* observed_settings;
static BOOL allow_password;
static unsigned int recorded_writes;

EMSCRIPTEN_KEEPALIVE uintptr_t tabby_fixture_evidence(void)
{
    return (uintptr_t)evidence;
}

static uint32_t stored_value(const char* stored)
{
    if (!stored)
        return ABSENT;
    if (!*stored)
        return EMPTY;
    return strcmp(stored, marker) == 0 ? EXACT_MARKER : OTHER_VALUE;
}

static uint32_t requested_value(const char* next, size_t length)
{
    if (!next)
        return ABSENT;
    if (length == 0 || !*next)
        return EMPTY;
    return length == sizeof(marker) - 1 && strncmp(next, marker, length) == 0 ?
               EXACT_MARKER : OTHER_VALUE;
}

/* Called only by the six credential cases of the pinned FreeRDP string dispatch. */
uint32_t tabby_fixture_credential_begin(const rdpSettings* settings, FreeRDP_Settings_Keys_String id,
                                       const char* next, size_t length)
{
    if (settings != observed_settings)
        return 0;
    const unsigned int field = id == FreeRDP_Username ? 0 : (id == FreeRDP_Password ? 1 : 2);
    const uint32_t requested = requested_value(next, length);
    const BOOL allowed = allow_password && id == FreeRDP_Password && requested == EXACT_MARKER;
    if (allowed)
        allow_password = FALSE;
    else
        atomic_store(&evidence[UNEXPECTED_WRITE], 1);

    atomic_fetch_add(&evidence[field], 1);
    if (recorded_writes == WRITE_LIMIT)
        return 0;
    const uint32_t slot = WRITES + recorded_writes++ * WRITE_WORDS;
    atomic_store(&evidence[slot + FIELD], field + 1);
    atomic_store(&evidence[slot + LENGTH], length);
    atomic_store(&evidence[slot + REQUESTED], requested);
    atomic_store(&evidence[slot + ALLOWED], allowed);
    return slot + 1;
}

void tabby_fixture_credential_end(uint32_t ticket, BOOL ok, const char* stored)
{
    if (ticket == 0)
        return;
    const uint32_t slot = ticket - 1;
    atomic_store(&evidence[slot + SUCCEEDED], ok != FALSE);
    atomic_store(&evidence[slot + STORED], stored_value(stored));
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

static void observe_credentials(const rdpSettings* settings, unsigned int phase)
{
    for (unsigned int field = 0; field < FIELD_COUNT; field++)
    {
        const char* stored = freerdp_settings_get_string(settings, fields[field]);
        atomic_store(&evidence[SNAPSHOTS + phase * FIELD_COUNT + field], stored_value(stored));
    }
}

static int qualify(rdpContext* context, rdpSettings* settings, const Frame* start)
{
    Frame input;
    observe_credentials(settings, WAITING);
    if (!report('w', start->bytes, BINDING_SIZE) || !read_frame(&input))
        return 2;
    if (input.kind == 'r' && matches(&input, start, 0))
        return 3;
    if (input.kind != 'a' || !matches(&input, start, 0))
        return 2;
    observe_credentials(settings, APPROVED);
    if (!report('a', start->bytes, BINDING_SIZE) || !read_frame(&input))
        return 2;
    if (input.kind != 'p' || !matches(&input, start, sizeof(marker) - 1) ||
        memcmp(input.bytes + BINDING_SIZE, marker, sizeof(marker) - 1) != 0)
        return 2;

    observe_credentials(settings, BEFORE_INSTALL);
    allow_password = TRUE;
    const BOOL installed = freerdp_settings_set_string(settings, FreeRDP_Password, marker);
    allow_password = FALSE;
    SecureZeroMemory(input.bytes, sizeof(input.bytes));
    observe_credentials(settings, INSTALLED);
    if (!installed)
        return 1;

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
    rdpSettings* const settings = context->settings;
    observed_settings = settings;
    rdpTransportIo io = *freerdp_get_io_callbacks(context);
    io.GetPublicKey = public_key;
    io.WritePdu = deny_write;
    /* The only mutable state shared with the caller is the bounded IPC and evidence. */
    int status = 1;
    if (freerdp_set_io_callback_context(context, (void*)&peers[start.bytes[5]]) &&
        freerdp_set_io_callbacks(context, &io))
        status = qualify(context, settings, &start);
    observe_credentials(settings, SETTLED);
    observed_settings = NULL;
    freerdp_context_free(instance);
    freerdp_free(instance);
    return status;
}
