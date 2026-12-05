/* SPDX-License-Identifier: MIT */
#include <errno.h>
#include <limits.h>
#include <stdatomic.h>
#include <string.h>

#include <emscripten.h>
#include <emscripten/threading.h>
#include <freerdp/freerdp.h>
#include <winpr/asn1.h>
#include <winpr/wlog.h>

#include "core/transport.h"

enum { CAPACITY = 64 * 1024, BINDING = 17, MAX_KEY = 1024, MAX_NAME = 253 };
enum { PHASE, INSTALLS, KEY_LENGTH, SELECTED, READ_WAIT, WRITE_WAIT, LAST_ERROR, SOCKETS };
typedef struct
{
    _Atomic uint32_t read, write, closed, changed;
    BYTE bytes[CAPACITY];
} Ring;

static Ring input, output;
static struct
{
    _Atomic uint32_t state[8];
    BYTE nlaKey[MAX_KEY];
} evidence;

EMSCRIPTEN_KEEPALIVE uintptr_t tabby_input_buffer(void) { return (uintptr_t)&input; }
EMSCRIPTEN_KEEPALIVE uintptr_t tabby_output_buffer(void) { return (uintptr_t)&output; }
EMSCRIPTEN_KEEPALIVE uintptr_t paddy_stream_v1_evidence(void) { return (uintptr_t)&evidence; }

typedef struct
{
    BYTE binding[BINDING], confirm[NATIVE_CONFIRM_SIZE], key[MAX_KEY];
    char name[MAX_NAME + 1];
    DWORD keyLength;
    rdpTransportIo original;
    BOOL initialNlaPending;
} Worker;

static void changed(Ring* ring)
{
    atomic_fetch_add(&ring->changed, 1);
    emscripten_futex_wake(&ring->changed, INT_MAX);
}

static int read_bytes(void* context, void* data, int size)
{
    (void)context;
    const uint32_t closed = atomic_load(&input.closed);
    if (closed == 1)
        return 0;
    const uint32_t read = atomic_load(&input.read);
    const uint32_t available = atomic_load(&input.write) - read;
    if (!available)
    {
        if (closed)
            return 0;
        errno = EAGAIN;
        return -1;
    }
    const uint32_t position = read % CAPACITY;
    const uint32_t count = MIN((uint32_t)size, MIN(available, CAPACITY - position));
    memcpy(data, input.bytes + position, count);
    atomic_store(&input.read, read + count);
    changed(&input);
    return (int)count;
}

/* Readable EOF lets the real ReadPdu path report transport closure. */
static BOOL wait_read(DWORD timeout, BOOL countWait)
{
    const double deadline = emscripten_get_now() + timeout;
    for (;;)
    {
        const uint32_t version = atomic_load(&input.changed);
        if (atomic_load(&input.closed) || atomic_load(&input.read) != atomic_load(&input.write))
            return TRUE;
        const double remaining = deadline - emscripten_get_now();
        if (remaining <= 0)
            return FALSE;
        if (countWait)
            atomic_fetch_add(&evidence.state[READ_WAIT], 1);
        emscripten_futex_wait(&input.changed, version, remaining);
    }
}

static BOOL layer_wait(void* context, BOOL write, DWORD timeout)
{
    (void)context;
    return !write && wait_read(timeout, TRUE);
}

static BOOL exact(BYTE* data, size_t size)
{
    while (size)
    {
        if (!wait_read(30000, FALSE))
            return FALSE;
        const int count = read_bytes(NULL, data, (int)size);
        if (count <= 0)
            return FALSE;
        data += count;
        size -= count;
    }
    return TRUE;
}

static int write_bytes(void* context, const void* data, int size)
{
    (void)context;
    for (;;)
    {
        const uint32_t version = atomic_load(&output.changed);
        if (atomic_load(&output.closed))
            return -1;
        const uint32_t write = atomic_load(&output.write);
        const uint32_t freeSpace = CAPACITY - (write - atomic_load(&output.read));
        if (freeSpace)
        {
            const uint32_t position = write % CAPACITY;
            const uint32_t count = MIN((uint32_t)size, MIN(freeSpace, CAPACITY - position));
            memcpy(output.bytes + position, data, count);
            atomic_store(&output.write, write + count);
            changed(&output);
            return (int)count;
        }
        atomic_fetch_add(&evidence.state[WRITE_WAIT], 1);
        emscripten_futex_wait(&output.changed, version, __builtin_inf());
    }
}

int __wrap_socket(int domain, int type, int protocol)
{
    (void)domain;
    (void)type;
    (void)protocol;
    atomic_fetch_add(&evidence.state[SOCKETS], 1);
    errno = EPERM;
    return -1;
}

static Worker* worker_for(rdpTransport* transport)
{
    return freerdp_get_io_callback_context(transport_get_context(transport));
}

static BOOL public_key(rdpTransport* transport, const BYTE** data, DWORD* length)
{
    Worker* worker = worker_for(transport);
    *data = worker->key;
    *length = worker->keyLength;
    memcpy(evidence.nlaKey, *data, *length);
    atomic_store(&evidence.state[KEY_LENGTH], *length);
    worker->initialNlaPending = TRUE;
    return TRUE;
}

static int read_pdu(rdpTransport* transport, wStream* stream)
{
    Worker* worker = worker_for(transport);
    const int status = worker->original.ReadPdu(transport, stream);
    if (status <= 0)
        return status;
    /* Keep Tabby's minimum binding version before SSPI can produce a proof. */
    WinPrAsn1Decoder decoder = WinPrAsn1Decoder_init(), sequence = WinPrAsn1Decoder_init();
    WinPrAsn1_INTEGER version = 0;
    BOOL error = FALSE;
    WinPrAsn1Decoder_InitMem(&decoder, WINPR_ASN1_DER, Stream_Buffer(stream), (size_t)status);
    if (!WinPrAsn1DecReadSequence(&decoder, &sequence) ||
        !WinPrAsn1DecReadContextualInteger(&sequence, 0, &error, &version) || error || version < 5)
    {
        freerdp_set_last_error(transport_get_context(transport), FREERDP_ERROR_SECURITY_NEGO_CONNECT_FAILED);
        return -1;
    }
    /* This worker qualifies only the initial token. End before SSPI reads a challenge. */
    freerdp_set_last_error(transport_get_context(transport), FREERDP_ERROR_CONNECT_CANCELLED);
    return -1;
}

static int write_initial_pdu(rdpTransport* transport, wStream* stream)
{
    Worker* worker = worker_for(transport);
    if (!worker->initialNlaPending)
        return -1;
    worker->initialNlaPending = FALSE;
    atomic_store(&evidence.state[SELECTED], freerdp_settings_get_uint32(
        transport_get_context(transport)->settings, FreeRDP_SelectedProtocol));
    return worker->original.WritePdu(transport, stream);
}

/* V1 contains no destination, routing token, or credential fields. The two
 * control records after startup echo the native owner's one-use binding. */
static BOOL matches(const Worker* worker, BYTE kind)
{
    BYTE control[BINDING + 1];
    return exact(control, sizeof(control)) && control[0] == kind &&
           memcmp(control + 1, worker->binding, BINDING) == 0;
}

static BOOL receive_acceptance(Worker* worker)
{
    BYTE lengths[3];
    if (!exact(worker->binding, BINDING) || worker->binding[0] != 1)
        return FALSE;
    atomic_store(&evidence.state[PHASE], 1);
    if (!matches(worker, 'a') || !exact(worker->confirm, sizeof(worker->confirm)) ||
        !exact(lengths, sizeof(lengths)))
        return FALSE;
    const size_t nameLength = lengths[0];
    worker->keyLength = (DWORD)lengths[1] << 8 | lengths[2];
    if (!nameLength || nameLength > MAX_NAME || !worker->keyLength || worker->keyLength > MAX_KEY ||
        !exact((BYTE*)worker->name, nameLength) || memchr(worker->name, 0, nameLength) ||
        !exact(worker->key, worker->keyLength))
        return FALSE;
    atomic_store(&evidence.state[PHASE], 2);
    return TRUE;
}

static BOOL authenticate(freerdp* instance, char** user, char** password, char** domain,
                         rdp_auth_reason reason)
{
    (void)domain;
    Worker* worker = freerdp_get_io_callback_context(instance->context);
    if (reason != AUTH_NLA || atomic_load(&evidence.state[INSTALLS]) || !matches(worker, 'p'))
        return FALSE;

    char* name = _strdup("paddy-fixture");
    char* secret = _strdup("paddy-v1-dummy");
    if (!name || !secret)
    {
        free(name);
        free(secret);
        return FALSE;
    }
    free(*user);
    free(*password);
    *user = name;
    *password = secret;
    atomic_fetch_add(&evidence.state[INSTALLS], 1);
    return TRUE;
}

int main(void)
{
    Worker worker = { 0 };
    if (!receive_acceptance(&worker))
        return 2;

    freerdp* instance = freerdp_new();
    if (!instance)
        return 3;
    int result = 3;
    instance->AuthenticateEx = authenticate;
    if (freerdp_context_new(instance))
    {
        rdpContext* context = instance->context;
        rdpSettings* settings = context->settings;
        rdpTransport* transport = freerdp_get_transport(context);
        worker.original = *freerdp_get_io_callbacks(context);
        rdpTransportIo io = worker.original;
        io.GetPublicKey = public_key;
        io.ReadPdu = read_pdu;
        io.WritePdu = write_initial_pdu;
        rdpTransportLayer* layer = transport_layer_new(transport, 0);
        if (layer)
        {
            layer->Read = read_bytes;
            layer->Write = write_bytes;
            layer->Wait = layer_wait;
            if (freerdp_set_io_callback_context(context, &worker) &&
                freerdp_set_io_callbacks(context, &io) &&
                transport_adopt_native(transport, layer, worker.confirm))
            {
                layer = NULL; /* The attached BIO now owns the layer. */
                if (freerdp_settings_set_string(settings, FreeRDP_ServerHostname, worker.name) &&
                    freerdp_settings_set_bool(settings, FreeRDP_RdpSecurity, FALSE) &&
                    freerdp_settings_set_bool(settings, FreeRDP_TlsSecurity, FALSE) &&
                    freerdp_settings_set_bool(settings, FreeRDP_NlaSecurity, TRUE) &&
                    freerdp_settings_set_bool(settings, FreeRDP_ExtSecurity, TRUE))
                {
                    result = freerdp_connect(instance) ? 0 : 1;
                    atomic_store(&evidence.state[LAST_ERROR], freerdp_get_last_error(context));
                }
            }
            transport_layer_free(layer);
        }
        freerdp_context_free(instance);
    }
    freerdp_free(instance);
    return result;
}
