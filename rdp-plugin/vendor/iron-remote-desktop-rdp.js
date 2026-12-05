var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
class q {
  static __wrap(A) {
    const I = Object.create(q.prototype);
    return I.__wbg_ptr = A, $.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, $.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_clipboarddata_free(A, 0);
  }
  /**
   * @param {string} mime_type
   * @param {Uint8Array} binary
   */
  addBinary(A, I) {
    const g = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), B = M, E = tA(I, C.__wbindgen_malloc), D = M;
    C.clipboarddata_addBinary(this.__wbg_ptr, g, B, E, D);
  }
  /**
   * @param {string} mime_type
   * @param {string} text
   */
  addText(A, I) {
    const g = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), B = M, E = F(I, C.__wbindgen_malloc, C.__wbindgen_realloc), D = M;
    C.clipboarddata_addText(this.__wbg_ptr, g, B, E, D);
  }
  constructor() {
    const A = C.clipboarddata_create();
    return this.__wbg_ptr = A, $.register(this, this.__wbg_ptr, this), this;
  }
  /**
   * @returns {boolean}
   */
  isEmpty() {
    return C.clipboarddata_isEmpty(this.__wbg_ptr) !== 0;
  }
  /**
   * @returns {ClipboardItem[]}
   */
  items() {
    const A = C.clipboarddata_items(this.__wbg_ptr);
    var I = lA(A[0], A[1]);
    return C.__wbindgen_free(A[0], A[1] * 4, 4), I;
  }
}
Symbol.dispose && (q.prototype[Symbol.dispose] = q.prototype.free);
class z {
  static __wrap(A) {
    const I = Object.create(z.prototype);
    return I.__wbg_ptr = A, wA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, wA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_clipboarditem_free(A, 0);
  }
  /**
   * @returns {string}
   */
  mimeType() {
    let A, I;
    try {
      const g = C.clipboarditem_mimeType(this.__wbg_ptr);
      return A = g[0], I = g[1], R(g[0], g[1]);
    } finally {
      C.__wbindgen_free(A, I, 1);
    }
  }
  /**
   * @returns {any}
   */
  value() {
    return C.clipboarditem_value(this.__wbg_ptr);
  }
}
Symbol.dispose && (z.prototype[Symbol.dispose] = z.prototype.free);
class l {
  static __wrap(A) {
    const I = Object.create(l.prototype);
    return I.__wbg_ptr = A, AA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, AA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_desktopsize_free(A, 0);
  }
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(A, I) {
    const g = C.desktopsize_create(A, I);
    return this.__wbg_ptr = g, AA.register(this, this.__wbg_ptr, this), this;
  }
  /**
   * @returns {number}
   */
  get height() {
    return C.__wbg_get_desktopsize_height(this.__wbg_ptr);
  }
  /**
   * @returns {number}
   */
  get width() {
    return C.__wbg_get_desktopsize_width(this.__wbg_ptr);
  }
  /**
   * @param {number} arg0
   */
  set height(A) {
    C.__wbg_set_desktopsize_height(this.__wbg_ptr, A);
  }
  /**
   * @param {number} arg0
   */
  set width(A) {
    C.__wbg_set_desktopsize_width(this.__wbg_ptr, A);
  }
}
Symbol.dispose && (l.prototype[Symbol.dispose] = l.prototype.free);
class K {
  static __wrap(A) {
    const I = Object.create(K.prototype);
    return I.__wbg_ptr = A, GA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, GA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_deviceevent_free(A, 0);
  }
  /**
   * @param {number} scancode
   * @returns {DeviceEvent}
   */
  static keyPressed(A) {
    const I = C.deviceevent_keyPressed(A);
    return K.__wrap(I);
  }
  /**
   * @param {number} scancode
   * @returns {DeviceEvent}
   */
  static keyReleased(A) {
    const I = C.deviceevent_keyReleased(A);
    return K.__wrap(I);
  }
  /**
   * @param {number} button
   * @returns {DeviceEvent}
   */
  static mouseButtonPressed(A) {
    const I = C.deviceevent_mouseButtonPressed(A);
    return K.__wrap(I);
  }
  /**
   * @param {number} button
   * @returns {DeviceEvent}
   */
  static mouseButtonReleased(A) {
    const I = C.deviceevent_mouseButtonReleased(A);
    return K.__wrap(I);
  }
  /**
   * @param {number} x
   * @param {number} y
   * @returns {DeviceEvent}
   */
  static mouseMove(A, I) {
    const g = C.deviceevent_mouseMove(A, I);
    return K.__wrap(g);
  }
  /**
   * @param {string} unicode
   * @returns {DeviceEvent}
   */
  static unicodePressed(A) {
    const I = A.codePointAt(0);
    YA(I);
    const g = C.deviceevent_unicodePressed(I);
    return K.__wrap(g);
  }
  /**
   * @param {string} unicode
   * @returns {DeviceEvent}
   */
  static unicodeReleased(A) {
    const I = A.codePointAt(0);
    YA(I);
    const g = C.deviceevent_unicodeReleased(I);
    return K.__wrap(g);
  }
  /**
   * @param {boolean} vertical
   * @param {number} rotation_amount
   * @param {RotationUnit} rotation_unit
   * @returns {DeviceEvent}
   */
  static wheelRotations(A, I, g) {
    const B = C.deviceevent_wheelRotations(A, I, g);
    return K.__wrap(B);
  }
}
Symbol.dispose && (K.prototype[Symbol.dispose] = K.prototype.free);
class G {
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, oA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_extension_free(A, 0);
  }
  /**
   * @param {string} ident
   * @param {any} value
   */
  constructor(A, I) {
    const g = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), B = M, E = C.extension_create(g, B, I);
    return this.__wbg_ptr = E, oA.register(this, this.__wbg_ptr, this), this;
  }
}
Symbol.dispose && (G.prototype[Symbol.dispose] = G.prototype.free);
class _ {
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, NA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_inputtransaction_free(A, 0);
  }
  /**
   * @param {DeviceEvent} event
   */
  addEvent(A) {
    j(A, K);
    var I = A.__destroy_into_raw();
    C.inputtransaction_addEvent(this.__wbg_ptr, I);
  }
  constructor() {
    const A = C.inputtransaction_create();
    return this.__wbg_ptr = A, NA.register(this, this.__wbg_ptr, this), this;
  }
}
Symbol.dispose && (_.prototype[Symbol.dispose] = _.prototype.free);
class P {
  static __wrap(A) {
    const I = Object.create(P.prototype);
    return I.__wbg_ptr = A, kA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, kA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_ironerror_free(A, 0);
  }
  /**
   * @returns {string}
   */
  backtrace() {
    let A, I;
    try {
      const g = C.ironerror_backtrace(this.__wbg_ptr);
      return A = g[0], I = g[1], R(g[0], g[1]);
    } finally {
      C.__wbindgen_free(A, I, 1);
    }
  }
  /**
   * @returns {IronErrorKind}
   */
  kind() {
    return C.ironerror_kind(this.__wbg_ptr);
  }
  /**
   * @returns {RDCleanPathDetails | undefined}
   */
  rdcleanpathDetails() {
    const A = C.ironerror_rdcleanpathDetails(this.__wbg_ptr);
    return A === 0 ? void 0 : n.__wrap(A);
  }
}
Symbol.dispose && (P.prototype[Symbol.dispose] = P.prototype.free);
class n {
  static __wrap(A) {
    const I = Object.create(n.prototype);
    return I.__wbg_ptr = A, MA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, MA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_rdcleanpathdetails_free(A, 0);
  }
  /**
   * RDCleanPath error code sent by the proxy.
   *
   * Common values:
   * - 1: General error
   * - 100: Credential expired
   * - 103: Target unreachable
   *
   * Codes 16384 to 32767 are implementation-specific: their meaning depends on the proxy.
   * @returns {number | undefined}
   */
  get errorCode() {
    const A = C.rdcleanpathdetails_errorCode(this.__wbg_ptr);
    return A === 16777215 ? void 0 : A;
  }
  /**
   * HTTP status code if the error originated from an HTTP response.
   *
   * Common values:
   * - 403: Forbidden (e.g., deleted VNET, insufficient permissions)
   * - 404: Not Found
   * - 500: Internal Server Error
   * - 502: Bad Gateway
   * - 503: Service Unavailable
   * @returns {number | undefined}
   */
  get httpStatusCode() {
    const A = C.rdcleanpathdetails_httpStatusCode(this.__wbg_ptr);
    return A === 16777215 ? void 0 : A;
  }
  /**
   * TLS alert code if the error occurred during TLS handshake.
   *
   * Common values:
   * - 40: Handshake failure
   * - 42: Bad certificate
   * - 45: Certificate expired
   * - 48: Unknown CA
   * - 112: Unrecognized name
   * @returns {number | undefined}
   */
  get tlsAlertCode() {
    const A = C.rdcleanpathdetails_tlsAlertCode(this.__wbg_ptr);
    return A === 16777215 ? void 0 : A;
  }
  /**
   * Windows Socket API (WSA) error code.
   *
   * Common values:
   * - 10013: Permission denied (WSAEACCES) - often indicates deleted/invalid VNET
   * - 10060: Connection timed out (WSAETIMEDOUT)
   * - 10061: Connection refused (WSAECONNREFUSED)
   * - 10051: Network is unreachable (WSAENETUNREACH)
   * - 10065: No route to host (WSAEHOSTUNREACH)
   * @returns {number | undefined}
   */
  get wsaErrorCode() {
    const A = C.rdcleanpathdetails_wsaErrorCode(this.__wbg_ptr);
    return A === 16777215 ? void 0 : A;
  }
}
Symbol.dispose && (n.prototype[Symbol.dispose] = n.prototype.free);
class iA {
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, FA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_rdpfile_free(A, 0);
  }
  constructor() {
    const A = C.rdpfile_create();
    return this.__wbg_ptr = A, FA.register(this, this.__wbg_ptr, this), this;
  }
  /**
   * @param {string} key
   * @returns {number | undefined}
   */
  getInt(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.rdpfile_getInt(this.__wbg_ptr, I, g);
    return B === Number.MAX_SAFE_INTEGER ? void 0 : B;
  }
  /**
   * @param {string} key
   * @returns {string | undefined}
   */
  getStr(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.rdpfile_getStr(this.__wbg_ptr, I, g);
    let E;
    return B[0] !== 0 && (E = R(B[0], B[1]), C.__wbindgen_free(B[0], B[1] * 1, 1)), E;
  }
  /**
   * @param {string} key
   * @param {number} value
   */
  insertInt(A, I) {
    const g = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), B = M;
    C.rdpfile_insertInt(this.__wbg_ptr, g, B, I);
  }
  /**
   * @param {string} key
   * @param {string} value
   */
  insertStr(A, I) {
    const g = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), B = M, E = F(I, C.__wbindgen_malloc, C.__wbindgen_realloc), D = M;
    C.rdpfile_insertStr(this.__wbg_ptr, g, B, E, D);
  }
  /**
   * @param {string} config
   */
  parse(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M;
    C.rdpfile_parse(this.__wbg_ptr, I, g);
  }
  /**
   * @returns {string}
   */
  write() {
    let A, I;
    try {
      const g = C.rdpfile_write(this.__wbg_ptr);
      return A = g[0], I = g[1], R(g[0], g[1]);
    } finally {
      C.__wbindgen_free(A, I, 1);
    }
  }
}
Symbol.dispose && (iA.prototype[Symbol.dispose] = iA.prototype.free);
class v {
  static __wrap(A) {
    const I = Object.create(v.prototype);
    return I.__wbg_ptr = A, RA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, RA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_session_free(A, 0);
  }
  /**
   * @param {InputTransaction} transaction
   */
  applyInputs(A) {
    j(A, _);
    var I = A.__destroy_into_raw();
    const g = C.session_applyInputs(this.__wbg_ptr, I);
    if (g[1])
      throw s(g[0]);
  }
  /**
   * @returns {DesktopSize}
   */
  desktopSize() {
    const A = C.session_desktopSize(this.__wbg_ptr);
    return l.__wrap(A);
  }
  /**
   * @param {Extension} ext
   * @returns {any}
   */
  invokeExtension(A) {
    j(A, G);
    var I = A.__destroy_into_raw();
    const g = C.session_invokeExtension(this.__wbg_ptr, I);
    if (g[2])
      throw s(g[1]);
    return s(g[0]);
  }
  /**
   * Queue a browser clipboard offer whose permission can expire while the response is in flight.
   * @param {ClipboardData} data
   * @param {Function} is_current
   */
  offerClipboard(A, I) {
    j(A, q);
    const g = C.session_offerClipboard(this.__wbg_ptr, A.__wbg_ptr, I);
    if (g[1])
      throw s(g[0]);
  }
  /**
   * @param {ClipboardData} content
   * @returns {Promise<void>}
   */
  onClipboardPaste(A) {
    return j(A, q), C.session_onClipboardPaste(this.__wbg_ptr, A.__wbg_ptr);
  }
  releaseAllInputs() {
    const A = C.session_releaseAllInputs(this.__wbg_ptr);
    if (A[1])
      throw s(A[0]);
  }
  /**
   * @param {number} width
   * @param {number} height
   * @param {number | null} [scale_factor]
   * @param {number | null} [physical_width]
   * @param {number | null} [physical_height]
   */
  resize(A, I, g, B, E) {
    C.session_resize(this.__wbg_ptr, A, I, S(g) ? Number.MAX_SAFE_INTEGER : g >>> 0, S(B) ? Number.MAX_SAFE_INTEGER : B >>> 0, S(E) ? Number.MAX_SAFE_INTEGER : E >>> 0);
  }
  /**
   * @returns {Promise<SessionTerminationInfo>}
   */
  run() {
    return C.session_run(this.__wbg_ptr);
  }
  shutdown() {
    const A = C.session_shutdown(this.__wbg_ptr);
    if (A[1])
      throw s(A[0]);
  }
  /**
   * @returns {boolean}
   */
  supportsUnicodeKeyboardShortcuts() {
    return C.session_supportsUnicodeKeyboardShortcuts(this.__wbg_ptr) !== 0;
  }
  /**
   * @param {boolean} scroll_lock
   * @param {boolean} num_lock
   * @param {boolean} caps_lock
   * @param {boolean} kana_lock
   */
  synchronizeLockKeys(A, I, g, B) {
    const E = C.session_synchronizeLockKeys(this.__wbg_ptr, A, I, g, B);
    if (E[1])
      throw s(E[0]);
  }
}
Symbol.dispose && (v.prototype[Symbol.dispose] = v.prototype.free);
class y {
  static __wrap(A) {
    const I = Object.create(y.prototype);
    return I.__wbg_ptr = A, IA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, IA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_sessionbuilder_free(A, 0);
  }
  /**
   * @param {string} token
   * @returns {SessionBuilder}
   */
  authToken(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.sessionbuilder_authToken(this.__wbg_ptr, I, g);
    return y.__wrap(B);
  }
  /**
   * @param {Function} callback
   * @returns {SessionBuilder}
   */
  canvasResizedCallback(A) {
    const I = C.sessionbuilder_canvasResizedCallback(this.__wbg_ptr, A);
    return y.__wrap(I);
  }
  /**
   * @returns {Promise<Session>}
   */
  connect() {
    return C.sessionbuilder_connect(this.__wbg_ptr);
  }
  constructor() {
    const A = C.sessionbuilder_create();
    return this.__wbg_ptr = A, IA.register(this, this.__wbg_ptr, this), this;
  }
  /**
   * @param {DesktopSize} desktop_size
   * @returns {SessionBuilder}
   */
  desktopSize(A) {
    j(A, l);
    var I = A.__destroy_into_raw();
    const g = C.sessionbuilder_desktopSize(this.__wbg_ptr, I);
    return y.__wrap(g);
  }
  /**
   * @param {string} destination
   * @returns {SessionBuilder}
   */
  destination(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.sessionbuilder_destination(this.__wbg_ptr, I, g);
    return y.__wrap(B);
  }
  /**
   * @param {Extension} ext
   * @returns {SessionBuilder}
   */
  extension(A) {
    j(A, G);
    var I = A.__destroy_into_raw();
    const g = C.sessionbuilder_extension(this.__wbg_ptr, I);
    return y.__wrap(g);
  }
  /**
   * @param {Function} callback
   * @returns {SessionBuilder}
   */
  forceClipboardUpdateCallback(A) {
    const I = C.sessionbuilder_forceClipboardUpdateCallback(this.__wbg_ptr, A);
    return y.__wrap(I);
  }
  /**
   * @param {string} password
   * @returns {SessionBuilder}
   */
  password(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.sessionbuilder_password(this.__wbg_ptr, I, g);
    return y.__wrap(B);
  }
  /**
   * @param {string} address
   * @returns {SessionBuilder}
   */
  proxyAddress(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.sessionbuilder_proxyAddress(this.__wbg_ptr, I, g);
    return y.__wrap(B);
  }
  /**
   * @param {Function} callback
   * @returns {SessionBuilder}
   */
  remoteClipboardChangedCallback(A) {
    const I = C.sessionbuilder_remoteClipboardChangedCallback(this.__wbg_ptr, A);
    return y.__wrap(I);
  }
  /**
   * @param {HTMLCanvasElement} canvas
   * @returns {SessionBuilder}
   */
  renderCanvas(A) {
    const I = C.sessionbuilder_renderCanvas(this.__wbg_ptr, A);
    return y.__wrap(I);
  }
  /**
   * @param {string} server_domain
   * @returns {SessionBuilder}
   */
  serverDomain(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.sessionbuilder_serverDomain(this.__wbg_ptr, I, g);
    return y.__wrap(B);
  }
  /**
   * @param {any} context
   * @returns {SessionBuilder}
   */
  setCursorStyleCallbackContext(A) {
    const I = C.sessionbuilder_setCursorStyleCallbackContext(this.__wbg_ptr, A);
    return y.__wrap(I);
  }
  /**
   * @param {Function} callback
   * @returns {SessionBuilder}
   */
  setCursorStyleCallback(A) {
    const I = C.sessionbuilder_setCursorStyleCallback(this.__wbg_ptr, A);
    return y.__wrap(I);
  }
  /**
   * @param {string} username
   * @returns {SessionBuilder}
   */
  username(A) {
    const I = F(A, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M, B = C.sessionbuilder_username(this.__wbg_ptr, I, g);
    return y.__wrap(B);
  }
  /**
   * @param {Array<any>} protocols
   * @returns {SessionBuilder}
   */
  webSocketProtocols(A) {
    const I = C.sessionbuilder_webSocketProtocols(this.__wbg_ptr, A);
    return y.__wrap(I);
  }
}
Symbol.dispose && (y.prototype[Symbol.dispose] = y.prototype.free);
class r {
  static __wrap(A) {
    const I = Object.create(r.prototype);
    return I.__wbg_ptr = A, yA.register(I, I.__wbg_ptr, I), I;
  }
  __destroy_into_raw() {
    const A = this.__wbg_ptr;
    return this.__wbg_ptr = 0, yA.unregister(this), A;
  }
  free() {
    const A = this.__destroy_into_raw();
    C.__wbg_sessionterminationinfo_free(A, 0);
  }
  /**
   * @returns {string}
   */
  reason() {
    let A, I;
    try {
      const g = C.sessionterminationinfo_reason(this.__wbg_ptr);
      return A = g[0], I = g[1], R(g[0], g[1]);
    } finally {
      C.__wbindgen_free(A, I, 1);
    }
  }
}
Symbol.dispose && (r.prototype[Symbol.dispose] = r.prototype.free);
function KA(Q, A) {
  const I = F(Q, C.__wbindgen_malloc, C.__wbindgen_realloc), g = M;
  C.setup(I, g, A);
}
function aA() {
  return {
    __proto__: null,
    "./ironrdp_web_bg.js": {
      __proto__: null,
      __wbg___wbindgen_boolean_get_5b446f51afd21013: function(A) {
        const I = A, g = typeof I == "boolean" ? I : void 0;
        return S(g) ? 16777215 : g ? 1 : 0;
      },
      __wbg___wbindgen_debug_string_4687d8d8c2017d52: function(A, I) {
        const g = QA(I), B = F(g, C.__wbindgen_malloc, C.__wbindgen_realloc), E = M;
        Y().setInt32(A + 4, E, true), Y().setInt32(A + 0, B, true);
      },
      __wbg___wbindgen_is_function_1f9d30630b8b1d3d: function(A) {
        return typeof A == "function";
      },
      __wbg___wbindgen_is_null_e343b7d08827ba72: function(A) {
        return A === null;
      },
      __wbg___wbindgen_is_object_3c45d4f2dde4e749: function(A) {
        const I = A;
        return typeof I == "object" && I !== null;
      },
      __wbg___wbindgen_is_string_90b56bc79aad6f6c: function(A) {
        return typeof A == "string";
      },
      __wbg___wbindgen_is_undefined_8865fb403f8fe9d8: function(A) {
        return A === void 0;
      },
      __wbg___wbindgen_number_get_2e0e7dee9f701a71: function(A, I) {
        const g = I, B = typeof g == "number" ? g : void 0;
        Y().setFloat64(A + 8, S(B) ? 0 : B, true), Y().setInt32(A + 0, !S(B), true);
      },
      __wbg___wbindgen_string_get_0380ccaa2f57f0d9: function(A, I) {
        const g = I, B = typeof g == "string" ? g : void 0;
        var E = S(B) ? 0 : F(B, C.__wbindgen_malloc, C.__wbindgen_realloc), D = M;
        Y().setInt32(A + 4, D, true), Y().setInt32(A + 0, E, true);
      },
      __wbg___wbindgen_throw_41e9ee4f547fc59a: function(A, I) {
        throw new Error(R(A, I));
      },
      __wbg__wbg_cb_unref_dcc1a90847f04c41: function(A) {
        A._wbg_cb_unref();
      },
      __wbg_addEventListener_4d0db17c671ea324: function() {
        return N(function(A, I, g, B) {
          A.addEventListener(R(I, g), B);
        }, arguments);
      },
      __wbg_addEventListener_8d3235978b9c69a8: function() {
        return N(function(A, I, g, B, E) {
          A.addEventListener(R(I, g), B, E);
        }, arguments);
      },
      __wbg_apply_a910804df6e1e433: function() {
        return N(function(A, I, g) {
          return A.apply(I, g);
        }, arguments);
      },
      __wbg_apply_b3c0654aebfdfdcd: function() {
        return N(function(A, I, g) {
          return Reflect.apply(A, I, g);
        }, arguments);
      },
      __wbg_arrayBuffer_f07be74819944ea2: function() {
        return N(function(A) {
          return A.arrayBuffer();
        }, arguments);
      },
      __wbg_call_1875a20c43a36133: function() {
        return N(function(A, I, g, B) {
          return A.call(I, g, B);
        }, arguments);
      },
      __wbg_call_187d372bd5fdd4aa: function() {
        return N(function(A, I, g) {
          return A.call(I, g);
        }, arguments);
      },
      __wbg_call_6137034ef55c9d0f: function() {
        return N(function(A, I) {
          return A.call(I);
        }, arguments);
      },
      __wbg_clearInterval_26ba580547547579: function(A) {
        return clearInterval(A);
      },
      __wbg_clearTimeout_3629d6209dfcc46e: function(A) {
        return clearTimeout(A);
      },
      __wbg_clipboarddata_new: function(A) {
        return q.__wrap(A);
      },
      __wbg_clipboarditem_new: function(A) {
        return z.__wrap(A);
      },
      __wbg_close_d3ed56b5763be5ae: function() {
        return N(function(A) {
          A.close();
        }, arguments);
      },
      __wbg_code_4cb6dbcfceec1eac: function(A) {
        return A.code;
      },
      __wbg_data_522f7abc70721269: function(A) {
        return A.data;
      },
      __wbg_debug_52bda05ddf50b736: function(A) {
        console.debug(A);
      },
      __wbg_dispatchEvent_57e1a8af186ff471: function() {
        return N(function(A, I) {
          return A.dispatchEvent(I);
        }, arguments);
      },
      __wbg_done_b41a1d26cdb37fb6: function(A) {
        return A.done;
      },
      __wbg_error_757e9472f8410341: function(A, I) {
        let g, B;
        try {
          g = A, B = I, console.error(R(A, I));
        } finally {
          C.__wbindgen_free(g, B, 1);
        }
      },
      __wbg_error_c9cf3fc2064683a9: function(A) {
        console.error(A);
      },
      __wbg_fetch_9b478faef8cda538: function(A) {
        return fetch(A);
      },
      __wbg_from_296ca31f8d0f1c52: function(A) {
        return Array.from(A);
      },
      __wbg_getContext_635e36719cad2623: function() {
        return N(function(A, I, g) {
          const B = A.getContext(R(I, g));
          return S(B) ? 0 : p(B);
        }, arguments);
      },
      __wbg_getRandomValues_436a51d0629d84e1: function() {
        return N(function(A, I) {
          globalThis.crypto.getRandomValues(t(A, I));
        }, arguments);
      },
      __wbg_getRandomValues_869eb80731672410: function() {
        return N(function(A, I) {
          globalThis.crypto.getRandomValues(t(A, I));
        }, arguments);
      },
      __wbg_getRandomValues_a608c4436c19407a: function() {
        return N(function(A, I) {
          globalThis.crypto.getRandomValues(t(A, I));
        }, arguments);
      },
      __wbg_getTime_f5a55efff2585d5d: function(A) {
        return A.getTime();
      },
      __wbg_get_31af05bd4842a84f: function() {
        return N(function(A, I) {
          return Reflect.get(A, I);
        }, arguments);
      },
      __wbg_get_658f6698067d9515: function() {
        return N(function(A, I) {
          return Reflect.get(A, I);
        }, arguments);
      },
      __wbg_get_6c896e0571ddae51: function(A, I) {
        return A[I >>> 0];
      },
      __wbg_get_unchecked_288889d017702237: function(A, I) {
        return A[I >>> 0];
      },
      __wbg_info_26925f73a2eee895: function(A) {
        console.info(A);
      },
      __wbg_instanceof_ArrayBuffer_a99f175873e5d9b8: function(A) {
        let I;
        try {
          I = A instanceof ArrayBuffer;
        } catch {
          I = false;
        }
        return I;
      },
      __wbg_instanceof_CanvasRenderingContext2d_769208c72dcbf5e6: function(A) {
        let I;
        try {
          I = A instanceof CanvasRenderingContext2D;
        } catch {
          I = false;
        }
        return I;
      },
      __wbg_instanceof_Error_80a725f81f2e102d: function(A) {
        let I;
        try {
          I = A instanceof Error;
        } catch {
          I = false;
        }
        return I;
      },
      __wbg_instanceof_Object_67a83cdc00c5d141: function(A) {
        let I;
        try {
          I = A instanceof Object;
        } catch {
          I = false;
        }
        return I;
      },
      __wbg_instanceof_Response_b8758567269c30b2: function(A) {
        let I;
        try {
          I = A instanceof Response;
        } catch {
          I = false;
        }
        return I;
      },
      __wbg_instanceof_Uint8Array_828cef2aaacafc31: function(A) {
        let I;
        try {
          I = A instanceof Uint8Array;
        } catch {
          I = false;
        }
        return I;
      },
      __wbg_instanceof_Window_82d71df4eddf88bc: function(A) {
        let I;
        try {
          I = A instanceof Window;
        } catch {
          I = false;
        }
        return I;
      },
      __wbg_ironerror_new: function(A) {
        return P.__wrap(A);
      },
      __wbg_isArray_e15a2ff68ffdbef2: function(A) {
        return Array.isArray(A);
      },
      __wbg_iterator_e3c31c892080e444: function() {
        return Symbol.iterator;
      },
      __wbg_length_7f3c00c40364105e: function(A) {
        return A.length;
      },
      __wbg_length_d4bdea10311bd9cf: function(A) {
        return A.length;
      },
      __wbg_message_5f8387f0c32b90a7: function(A) {
        return A.message;
      },
      __wbg_name_e2eac7cdfa054f65: function(A) {
        return A.name;
      },
      __wbg_navigator_2156486643462a87: function(A) {
        return A.navigator;
      },
      __wbg_new_0_72d020f0c63443d4: function() {
        return /* @__PURE__ */ new Date();
      },
      __wbg_new_1dbf7428bba60a42: function(A) {
        return new Uint8Array(A);
      },
      __wbg_new_227d7c05414eb861: function() {
        return new Error();
      },
      __wbg_new_4059fb0406225e04: function() {
        return N(function(A, I) {
          return new WebSocket(R(A, I));
        }, arguments);
      },
      __wbg_new_617a8cdb8bb1130e: function() {
        return new Object();
      },
      __wbg_new_820eb53f620ccf82: function() {
        return N(function(A, I) {
          return new URL(R(A, I));
        }, arguments);
      },
      __wbg_new_83ca405eae412a62: function() {
        return N(function() {
          return new Headers();
        }, arguments);
      },
      __wbg_new_d92488e3f585ed02: function() {
        return N(function() {
          return new URLSearchParams();
        }, arguments);
      },
      __wbg_new_ee2291f50781bf1d: function() {
        return new Array();
      },
      __wbg_new_from_slice_37a3c3a194266cb8: function(A, I) {
        return new Uint32Array(VA(A, I));
      },
      __wbg_new_from_slice_9a868026ffa4208a: function(A, I) {
        return new Uint8Array(t(A, I));
      },
      __wbg_new_typed_b01cb72a8af741a3: function(A, I) {
        try {
          var g = { a: A, b: I }, B = (D, i) => {
            const w = g.a;
            g.a = 0;
            try {
              return pA(w, g.b, D, i);
            } finally {
              g.a = w;
            }
          };
          return new Promise(B);
        } finally {
          g.a = 0;
        }
      },
      __wbg_new_with_event_init_dict_92dd01bedbb7ac30: function() {
        return N(function(A, I, g) {
          return new CloseEvent(R(A, I), g);
        }, arguments);
      },
      __wbg_new_with_str_2d1292ac88699448: function() {
        return N(function(A, I) {
          return new Request(R(A, I));
        }, arguments);
      },
      __wbg_new_with_str_and_init_4618dee4e950224f: function() {
        return N(function(A, I, g) {
          return new Request(R(A, I), g);
        }, arguments);
      },
      __wbg_new_with_str_sequence_f79e461d58fdeacc: function() {
        return N(function(A, I, g) {
          return new WebSocket(R(A, I), g);
        }, arguments);
      },
      __wbg_new_with_u8_array_sequence_f380e3e783ae5617: function() {
        return N(function(A) {
          return new Blob(A);
        }, arguments);
      },
      __wbg_new_with_u8_clamped_array_and_sh_af3f0dee40638e18: function() {
        return N(function(A, I, g, B) {
          return new ImageData(WA(A, I), g >>> 0, B >>> 0);
        }, arguments);
      },
      __wbg_next_33784799010f1bbe: function(A) {
        return A.next;
      },
      __wbg_next_f4aac29c42af995c: function() {
        return N(function(A) {
          return A.next();
        }, arguments);
      },
      __wbg_now_aa4ccb83129e9e55: function() {
        return Date.now();
      },
      __wbg_now_d0b7f4bea9f38490: function(A) {
        return A.now();
      },
      __wbg_now_e7c6795a7f81e10f: function(A) {
        return A.now();
      },
      __wbg_of_d5dbecdc59e02e34: function(A) {
        return Array.of(A);
      },
      __wbg_ok_125878a7db256ecb: function(A) {
        return A.ok;
      },
      __wbg_performance_3fcf6e32a7e1ed0a: function(A) {
        return A.performance;
      },
      __wbg_performance_d0d7b03fc649b694: function(A) {
        const I = A.performance;
        return S(I) ? 0 : p(I);
      },
      __wbg_prototypesetcall_bc27214492979395: function(A, I, g) {
        Uint8Array.prototype.set.call(t(A, I), g);
      },
      __wbg_push_2baf45db356cf468: function(A, I) {
        return A.push(I);
      },
      __wbg_putImageData_11570c06086c9e05: function() {
        return N(function(A, I, g, B) {
          A.putImageData(I, g, B);
        }, arguments);
      },
      __wbg_queueMicrotask_9833f9a49df95a49: function(A) {
        return A.queueMicrotask;
      },
      __wbg_queueMicrotask_a72f977e97f23c5f: function(A) {
        queueMicrotask(A);
      },
      __wbg_readyState_d8514376867e415b: function(A) {
        return A.readyState;
      },
      __wbg_reason_832acaf5f4083b7b: function(A, I) {
        const g = I.reason, B = F(g, C.__wbindgen_malloc, C.__wbindgen_realloc), E = M;
        Y().setInt32(A + 4, E, true), Y().setInt32(A + 0, B, true);
      },
      __wbg_removeEventListener_6e68185345978771: function() {
        return N(function(A, I, g, B) {
          A.removeEventListener(R(I, g), B);
        }, arguments);
      },
      __wbg_resolve_0076e10020304ede: function(A) {
        return Promise.resolve(A);
      },
      __wbg_search_c401c3a62c560ce7: function(A, I) {
        const g = I.search, B = F(g, C.__wbindgen_malloc, C.__wbindgen_realloc), E = M;
        Y().setInt32(A + 4, E, true), Y().setInt32(A + 0, B, true);
      },
      __wbg_send_5420ae0bcef8c110: function() {
        return N(function(A, I) {
          A.send(I);
        }, arguments);
      },
      __wbg_send_b5bdd806efe4baf6: function() {
        return N(function(A, I, g) {
          A.send(R(I, g));
        }, arguments);
      },
      __wbg_session_new: function(A) {
        return v.__wrap(A);
      },
      __wbg_sessionterminationinfo_new: function(A) {
        return r.__wrap(A);
      },
      __wbg_setInterval_cbf1c35c6a692d37: function() {
        return N(function(A, I) {
          return setInterval(A, I);
        }, arguments);
      },
      __wbg_setTimeout_56bcdccbad22fd44: function() {
        return N(function(A, I) {
          return setTimeout(A, I);
        }, arguments);
      },
      __wbg_set_145a351398b48c65: function() {
        return N(function(A, I, g) {
          return Reflect.set(A, I, g);
        }, arguments);
      },
      __wbg_set_af5932e3f78b5648: function() {
        return N(function(A, I, g, B, E) {
          A.set(R(I, g), R(B, E));
        }, arguments);
      },
      __wbg_set_binaryType_21835bf0df8f70aa: function(A, I) {
        A.binaryType = jA[I];
      },
      __wbg_set_body_1fb0f1008bfc7df6: function(A, I) {
        A.body = I;
      },
      __wbg_set_code_f385a2b721072cea: function(A, I) {
        A.code = I;
      },
      __wbg_set_headers_40ad33dcf016613f: function(A, I) {
        A.headers = I;
      },
      __wbg_set_height_c9789c1c77eaedff: function(A, I) {
        A.height = I >>> 0;
      },
      __wbg_set_method_dcb32343247ec427: function(A, I, g) {
        A.method = R(I, g);
      },
      __wbg_set_once_8c45bbbfb71d1b34: function(A, I) {
        A.once = I !== 0;
      },
      __wbg_set_reason_b18f2b84e16d9b48: function(A, I, g) {
        A.reason = R(I, g);
      },
      __wbg_set_search_de4e8694f3b52c24: function(A, I, g) {
        A.search = R(I, g);
      },
      __wbg_set_width_b0e1267db4b196b5: function(A, I) {
        A.width = I >>> 0;
      },
      __wbg_stack_3b0d974bbf31e44f: function(A, I) {
        const g = I.stack, B = F(g, C.__wbindgen_malloc, C.__wbindgen_realloc), E = M;
        Y().setInt32(A + 4, E, true), Y().setInt32(A + 0, B, true);
      },
      __wbg_static_accessor_GLOBAL_266715b9d96ba635: function() {
        const A = typeof global > "u" ? null : global;
        return S(A) ? 0 : p(A);
      },
      __wbg_static_accessor_GLOBAL_THIS_10fb7dc1ae063179: function() {
        const A = typeof globalThis > "u" ? null : globalThis;
        return S(A) ? 0 : p(A);
      },
      __wbg_static_accessor_SELF_0b583911f537483a: function() {
        const A = typeof self > "u" ? null : self;
        return S(A) ? 0 : p(A);
      },
      __wbg_static_accessor_WINDOW_d7f903d1508cbdc4: function() {
        const A = typeof window > "u" ? null : window;
        return S(A) ? 0 : p(A);
      },
      __wbg_statusText_bceed558320dd590: function(A, I) {
        const g = I.statusText, B = F(g, C.__wbindgen_malloc, C.__wbindgen_realloc), E = M;
        Y().setInt32(A + 4, E, true), Y().setInt32(A + 0, B, true);
      },
      __wbg_status_ce0a98d3c57125f3: function(A) {
        return A.status;
      },
      __wbg_then_c949d5a25a4e78f8: function(A, I, g) {
        return A.then(I, g);
      },
      __wbg_then_e71170d78fcf8954: function(A, I) {
        return A.then(I);
      },
      __wbg_toString_0a6162345e699dea: function(A) {
        return A.toString();
      },
      __wbg_toString_83fab3d7c865ecd3: function(A) {
        return A.toString();
      },
      __wbg_url_7bfada5c2297bc70: function(A, I) {
        const g = I.url, B = F(g, C.__wbindgen_malloc, C.__wbindgen_realloc), E = M;
        Y().setInt32(A + 4, E, true), Y().setInt32(A + 0, B, true);
      },
      __wbg_userAgent_cde4c65cc98db425: function() {
        return N(function(A, I) {
          const g = I.userAgent, B = F(g, C.__wbindgen_malloc, C.__wbindgen_realloc), E = M;
          Y().setInt32(A + 4, E, true), Y().setInt32(A + 0, B, true);
        }, arguments);
      },
      __wbg_value_f3c585ee8f5ba40c: function(A) {
        return A.value;
      },
      __wbg_warn_13abc63e0d4b3527: function(A) {
        console.warn(A);
      },
      __wbg_wasClean_b246ecade802c6ff: function(A) {
        return A.wasClean;
      },
      __wbindgen_generic_0000000000000001: function(A, I) {
        return Z(A, I, ZA);
      },
      __wbindgen_generic_0000000000000002: function(A, I) {
        return Z(A, I, HA);
      },
      __wbindgen_generic_0000000000000003: function(A, I) {
        return Z(A, I, sA);
      },
      __wbindgen_generic_0000000000000004: function(A, I) {
        return Z(A, I, qA);
      },
      __wbindgen_generic_0000000000000005: function(A, I) {
        return Z(A, I, dA);
      },
      __wbindgen_generic_0000000000000006: function(A, I) {
        return Z(A, I, SA);
      },
      __wbindgen_generic_0000000000000007: function(A, I) {
        return Z(A, I, LA);
      },
      __wbindgen_generic_0000000000000008: function(A) {
        return A;
      },
      __wbindgen_generic_0000000000000009: function(A, I) {
        return R(A, I);
      },
      __wbindgen_generic_000000000000000a: function(A) {
        return BigInt.asUintN(64, A);
      },
      __wbindgen_init_externref_table: function() {
        const A = C.__wbindgen_externrefs, I = A.grow(4);
        A.set(0, void 0), A.set(I + 0, void 0), A.set(I + 1, null), A.set(I + 2, true), A.set(I + 3, false);
      }
    }
  };
}
function SA(Q, A) {
  C.wasm_bindgen__convert__closures_____invoke__hda0c6eb1ba57bb78(Q, A);
}
function LA(Q, A) {
  C.wasm_bindgen__convert__closures_____invoke__hed1c9475885aec45(Q, A);
}
function HA(Q, A, I) {
  C.wasm_bindgen__convert__closures_____invoke__h69dcddf96fe0df48(Q, A, I);
}
function sA(Q, A, I) {
  C.wasm_bindgen__convert__closures_____invoke__h69dcddf96fe0df48_70(Q, A, I);
}
function qA(Q, A, I) {
  C.wasm_bindgen__convert__closures_____invoke__h69dcddf96fe0df48_71(Q, A, I);
}
function ZA(Q, A, I) {
  const g = C.wasm_bindgen__convert__closures_____invoke__hc8af3a46fbf9a387(Q, A, I);
  if (g[1])
    throw s(g[0]);
}
function pA(Q, A, I, g) {
  C.wasm_bindgen__convert__closures_____invoke__h0870fb11242d97da(Q, A, I, g);
}
function dA(Q, A, I, g, B) {
  C.wasm_bindgen__convert__closures_____invoke__h45e93a08182a7336(Q, A, I, g, B);
}
const jA = ["blob", "arraybuffer"], $ = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_clipboarddata_free(Q, 1)), wA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_clipboarditem_free(Q, 1)), AA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_desktopsize_free(Q, 1)), GA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_deviceevent_free(Q, 1)), oA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_extension_free(Q, 1)), NA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_inputtransaction_free(Q, 1)), kA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_ironerror_free(Q, 1)), MA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_rdcleanpathdetails_free(Q, 1)), FA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_rdpfile_free(Q, 1)), RA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_session_free(Q, 1)), IA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_sessionbuilder_free(Q, 1)), yA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbg_sessionterminationinfo_free(Q, 1));
function p(Q) {
  const A = C.__externref_table_alloc();
  return C.__wbindgen_externrefs.set(A, Q), A;
}
function YA(Q) {
  if (typeof Q == "number" && (Q >= 1114112 || Q >= 55296 && Q < 57344)) throw new Error(`expected a valid Unicode scalar value, found ${Q}`);
}
function j(Q, A) {
  if (!(Q instanceof A))
    throw new Error(`expected instance of ${A.name}`);
}
const JA = typeof FinalizationRegistry > "u" ? { register: () => {
}, unregister: () => {
} } : new FinalizationRegistry((Q) => C.__wbindgen_destroy_closure(Q.a, Q.b));
function QA(Q) {
  const A = typeof Q;
  if (A == "number" || A == "boolean" || Q == null)
    return `${Q}`;
  if (A == "string")
    return `"${Q}"`;
  if (A == "symbol") {
    const B = Q.description;
    return B == null ? "Symbol" : `Symbol(${B})`;
  }
  if (A == "function") {
    const B = Q.name;
    return typeof B == "string" && B.length > 0 ? `Function(${B})` : "Function";
  }
  if (Array.isArray(Q)) {
    const B = Q.length;
    let E = "[";
    B > 0 && (E += QA(Q[0]));
    for (let D = 1; D < B; D++)
      E += ", " + QA(Q[D]);
    return E += "]", E;
  }
  const I = /\[object ([^\]]+)\]/.exec(toString.call(Q));
  let g;
  if (I && I.length > 1)
    g = I[1];
  else
    return toString.call(Q);
  if (g == "Object")
    try {
      return "Object(" + JSON.stringify(Q) + ")";
    } catch {
      return "Object";
    }
  return Q instanceof Error ? `${Q.name}: ${Q.message}
${Q.stack}` : g;
}
function lA(Q, A) {
  Q = Q >>> 0;
  const I = Y(), g = [];
  for (let B = Q; B < Q + 4 * A; B += 4)
    g.push(C.__wbindgen_externrefs.get(I.getUint32(B, true)));
  return C.__externref_drop_slice(Q, A), g;
}
function VA(Q, A) {
  return Q = Q >>> 0, xA().subarray(Q / 4, Q / 4 + A);
}
function t(Q, A) {
  return Q = Q >>> 0, x().subarray(Q / 1, Q / 1 + A);
}
function WA(Q, A) {
  return Q = Q >>> 0, TA().subarray(Q / 1, Q / 1 + A);
}
let d = null;
function Y() {
  return (d === null || d.buffer.detached === true || d.buffer.detached === void 0 && d.buffer !== C.memory.buffer) && (d = new DataView(C.memory.buffer)), d;
}
function R(Q, A) {
  return mA(Q >>> 0, A);
}
let m = null;
function xA() {
  return (m === null || m.byteLength === 0) && (m = new Uint32Array(C.memory.buffer)), m;
}
let O = null;
function x() {
  return (O === null || O.byteLength === 0) && (O = new Uint8Array(C.memory.buffer)), O;
}
let X = null;
function TA() {
  return (X === null || X.byteLength === 0) && (X = new Uint8ClampedArray(C.memory.buffer)), X;
}
function N(Q, A) {
  try {
    return Q.apply(this, A);
  } catch (I) {
    const g = p(I);
    C.__wbindgen_exn_store(g);
  }
}
function S(Q) {
  return Q == null;
}
function Z(Q, A, I) {
  const g = { a: Q, b: A, cnt: 1 }, B = (...E) => {
    g.cnt++;
    const D = g.a;
    g.a = 0;
    try {
      return I(D, g.b, ...E);
    } finally {
      g.a = D, B._wbg_cb_unref();
    }
  };
  return B._wbg_cb_unref = () => {
    --g.cnt === 0 && (C.__wbindgen_destroy_closure(g.a, g.b), g.a = 0, JA.unregister(g));
  }, JA.register(B, g, g), B;
}
function tA(Q, A) {
  const I = A(Q.length * 1, 1) >>> 0;
  return x().set(Q, I / 1), M = Q.length, I;
}
function F(Q, A, I) {
  if (I === void 0) {
    const i = f.encode(Q), w = A(i.length, 1) >>> 0;
    return x().subarray(w, w + i.length).set(i), M = i.length, w;
  }
  let g = Q.length, B = A(g, 1) >>> 0;
  const E = x();
  let D = 0;
  for (; D < g; D++) {
    const i = Q.charCodeAt(D);
    if (i > 127) break;
    E[B + D] = i;
  }
  if (D !== g) {
    D !== 0 && (Q = Q.slice(D)), B = I(B, g, g = D + Q.length * 3, 1) >>> 0;
    const i = x().subarray(B + D, B + g), w = f.encodeInto(Q, i);
    D += w.written, B = I(B, g, D, 1) >>> 0;
  }
  return M = D, B;
}
function s(Q) {
  const A = C.__wbindgen_externrefs.get(Q);
  return C.__externref_table_dealloc(Q), A;
}
let u = new TextDecoder("utf-8", { ignoreBOM: true, fatal: true });
u.decode();
const bA = 2146435072;
let gA = 0;
function mA(Q, A) {
  return gA += A, gA >= bA && (u = new TextDecoder("utf-8", { ignoreBOM: true, fatal: true }), u.decode(), gA = A), u.decode(x().subarray(Q, Q + A));
}
const f = new TextEncoder();
"encodeInto" in f || (f.encodeInto = function(Q, A) {
  const I = f.encode(Q);
  return A.set(I), {
    read: Q.length,
    written: I.length
  };
});
let M = 0, C;
function OA(Q, A) {
  return C = Q.exports, d = null, m = null, O = null, X = null, C.__wbindgen_start(), C;
}
async function XA(Q, A) {
  if (typeof Response == "function" && Q instanceof Response) {
    if (!Q.ok)
      throw new Error(`failed to fetch Wasm: ${Q.status} ${Q.statusText} fetching '${Q.url}'`);
    if (typeof WebAssembly.instantiateStreaming == "function")
      try {
        return await WebAssembly.instantiateStreaming(Q, A);
      } catch (B) {
        if (I(Q.type) && Q.headers.get("Content-Type") !== "application/wasm")
          console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", B);
        else
          throw B;
      }
    const g = await Q.arrayBuffer();
    return await WebAssembly.instantiate(g, A);
  } else {
    const g = await WebAssembly.instantiate(Q, A);
    return g instanceof WebAssembly.Instance ? { instance: g, module: Q } : g;
  }
  function I(g) {
    switch (g) {
      case "basic":
      case "cors":
      case "default":
        return true;
    }
    return false;
  }
}
async function fA(Q) {
  if (C !== void 0) return C;
  Q !== void 0 && (Object.getPrototypeOf(Q) === Object.prototype ? { module_or_path: Q } = Q : console.warn("using deprecated parameters for the initialization function; pass a single object instead")), Q === void 0 && (Q = new URL("ironrdp_web_bg.wasm", import.meta.url));
  const A = aA();
  (typeof Q == "string" || typeof Request == "function" && Q instanceof Request || typeof URL == "function" && Q instanceof URL) && (Q = fetch(Q));
  const { instance: I, module: g } = await XA(await Q, A);
  return OA(I);
}
const zA = "avc1.640033";
function cA() {
  return {
    codec: zA,
    optimizeForLatency: true,
    hardwareAcceleration: "no-preference",
    colorSpace: { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: true }
  };
}
async function EI() {
  if (typeof VideoDecoder > "u" || typeof EncodedVideoChunk > "u")
    return false;
  try {
    return (await VideoDecoder.isConfigSupported(cA())).supported === true;
  } catch {
    return false;
  }
}
const _J = class _J {
  constructor(A = {}) {
    __publicField(this, "stats", {
      frames: 0,
      keyFrames: 0,
      auxiliary: 0,
      skipped: 0,
      dropped: 0,
      pending: 0,
      lastLatencyMs: 0,
      maxLatencyMs: 0,
      readback: "copyTo"
    });
    /** Why the decoder failed, once it has. */
    __publicField(this, "failed", null);
    /**
     * The failure was the browser taking an idle decoder back (WebCodecs codec reclamation, in a hidden page with
     * many decoders around), not a decoding problem: a new session can use H.264 again.
     */
    __publicField(this, "reclaimed", false);
    __publicField(this, "surfaces", /* @__PURE__ */ new Map());
    /** Decoders of surfaces whose streams ended, bringing out the frames given to them before they close. */
    __publicField(this, "retiring", /* @__PURE__ */ new Set());
    /** Surfaces waiting for their first key frame; bounded independently of browser decoders. */
    __publicField(this, "waitingForKey", /* @__PURE__ */ new Map());
    __publicField(this, "maxDecoders");
    /** The bytes of H.264 in the decoders: the access units of the pending frames. */
    __publicField(this, "pendingBytes", 0);
    /** The bytes the pictures being read back are read into: the RGBA of their frames' regions. */
    __publicField(this, "readbackBytes", 0);
    /** Full decoded pictures retained by async copies, independently of their dirty regions' size. */
    __publicField(this, "readbackPictures", /* @__PURE__ */ new Set());
    __publicField(this, "readbackPixels", 0);
    /** How fast decoders open, for all surfaces together (see `SESSION_OPENS`). */
    __publicField(this, "opens");
    /** How fast decoders open for each surface (see `SURFACE_OPENS`), kept while a surface's count matters. */
    __publicField(this, "surfaceOpens", /* @__PURE__ */ new Map());
    __publicField(this, "stallMs");
    __publicField(this, "now");
    __publicField(this, "watchdog", null);
    __publicField(this, "canvas", null);
    __publicField(this, "closed", false);
    if (this.options = A, this.maxDecoders = A.maxDecoders ?? _J.MAX_DECODERS, !Number.isInteger(this.maxDecoders) || this.maxDecoders < 1 || this.maxDecoders > _J.MAX_DECODERS)
      throw new RangeError("maxDecoders must be an integer from 1 to 32");
    this.stallMs = A.stallMs ?? 3e3, this.now = A.now ?? (() => performance.now()), this.opens = new UA(_J.SESSION_OPENS, this.now());
  }
  decode(A, I) {
    if (this.failed !== null || this.closed) {
      I(A.id, null, this.failed ?? "the H.264 decoder is closed");
      return;
    }
    this.watchdog ?? (this.watchdog = setInterval(() => this.checkStalls(), Math.min(250, this.stallMs))), this.endSurfaces(A.endedSurfaces ?? []);
    let g = this.surfaces.get(A.surfaceId);
    if (g === void 0) {
      if (!A.keyFrame) {
        !this.waitingForKey.has(A.surfaceId) && this.waitingForKey.size < this.maxDecoders && this.waitingForKey.set(A.surfaceId, this.now()), this.stats.skipped++, I(A.id, null);
        return;
      }
      if (this.waitingForKey.delete(A.surfaceId), this.surfaces.size + this.retiring.size >= this.maxDecoders) {
        this.fail(`H.264 for more than ${this.maxDecoders} surfaces at once`), I(A.id, null, this.failed ?? void 0);
        return;
      }
      const w = this.countOpen(A.surfaceId);
      if (w !== null) {
        this.fail(w), I(A.id, null, this.failed ?? void 0);
        return;
      }
      g = this.open(A.surfaceId);
    }
    const B = A.data.byteLength;
    if (g.pending.size >= _J.MAX_PENDING_FRAMES) {
      this.fail(`more than ${_J.MAX_PENDING_FRAMES} frames in a decoder`), I(A.id, null, this.failed ?? void 0);
      return;
    }
    if (this.pendingBytes + B > _J.MAX_PENDING_BYTES) {
      this.fail(
        `more than ${_J.MAX_PENDING_BYTES / (1024 * 1024)} MiB of H.264 in the decoders`
      ), I(A.id, null, this.failed ?? void 0);
      return;
    }
    A.keyFrame && this.stats.keyFrames++;
    const { id: E, destination: D, regions: i } = A;
    g.pending.set(E, { frame: { id: E, destination: D, regions: i }, done: I, since: this.now(), bytes: B }), this.stats.pending++, this.pendingBytes += B;
    try {
      g.decoder.decode(
        new EncodedVideoChunk({
          type: A.keyFrame ? "key" : "delta",
          timestamp: A.id,
          data: A.data
        })
      );
    } catch (w) {
      this.fail(`decode: ${BA(w)}`);
    }
  }
  close() {
    this.closed = true, this.stopWatchdog();
    for (const A of [...this.surfaces.values(), ...this.retiring])
      e(A.decoder);
    this.surfaces.clear(), this.retiring.clear(), this.waitingForKey.clear(), this.stats.pending = 0, this.pendingBytes = 0, this.clearReadbacks(), this.canvas = null;
  }
  /** Releases streams as soon as their surfaces end, including when no later H.264 frame arrives. */
  endSurfaces(A) {
    for (const I of A)
      this.waitingForKey.delete(I), this.retire(I);
  }
  /**
   * Counts a decoder opening for the surface; says why it may not instead, when that is faster than `SURFACE_OPENS`
   * or `SESSION_OPENS` allow.
   */
  countOpen(A) {
    const I = this.now();
    let g = this.surfaceOpens.get(A);
    if (g === void 0) {
      if (this.surfaceOpens.size >= _J.MAX_DECODERS)
        for (const [B, E] of this.surfaceOpens)
          E.rested(I) && this.surfaceOpens.delete(B);
      g = new UA(_J.SURFACE_OPENS, I), this.surfaceOpens.set(A, g);
    }
    if (!g.take(I)) {
      const { inARow: B, perSecond: E } = _J.SURFACE_OPENS;
      return `H.264 decoders opened for surface ${A} faster than ${B} in a row and ${E} a second`;
    }
    if (!this.opens.take(I)) {
      const { inARow: B, perSecond: E } = _J.SESSION_OPENS;
      return `H.264 decoders opened faster than ${B} in a row and ${E} a second`;
    }
    return null;
  }
  open(A) {
    const I = {
      decoder: new VideoDecoder({
        output: (g) => this.output(I, g),
        error: (g) => {
          this.reclaimed = g.name === "QuotaExceededError", this.fail(BA(g));
        }
      }),
      pending: /* @__PURE__ */ new Map()
    };
    return I.decoder.configure(cA()), this.surfaces.set(A, I), I;
  }
  /** The server is done with a surface: its decoder closes once the frames given to it are out. */
  retire(A) {
    const I = this.surfaces.get(A);
    if (I === void 0)
      return;
    if (this.surfaces.delete(A), I.pending.size === 0) {
      e(I.decoder);
      return;
    }
    this.retiring.add(I);
    const g = () => {
      if (this.retiring.delete(I)) {
        for (const B of [...I.pending.values()])
          this.settle(I, B), this.stats.dropped++, B.done(B.frame.id, null);
        e(I.decoder);
      }
    };
    try {
      I.decoder.flush().then(g, g);
    } catch {
      g();
    }
  }
  output(A, I) {
    const g = I.timestamp, B = A.pending.get(g);
    if (B === void 0 || this.failed !== null || this.closed) {
      I.close();
      return;
    }
    const E = I.codedWidth * I.codedHeight;
    if (!Number.isSafeInteger(E) || E <= 0 || E > _J.MAX_PICTURE_PIXELS) {
      I.close(), this.fail("decoded H.264 picture exceeds the pixel budget");
      return;
    }
    for (const [w, o] of A.pending) {
      if (w >= g)
        break;
      this.settle(A, o), this.stats.dropped++, o.done(w, null);
    }
    this.settle(A, B);
    const D = B.frame.regions.reduce((w, o) => w + (o.right - o.left) * (o.bottom - o.top) * 4, 0);
    if (this.readbackPictures.size >= _J.MAX_READBACKS) {
      I.close(), this.fail(`more than ${_J.MAX_READBACKS} pictures being read back`), B.done(g, null, this.failed ?? void 0);
      return;
    }
    if (this.readbackBytes + D > _J.MAX_READBACK_BYTES) {
      I.close(), this.fail(
        `more than ${_J.MAX_READBACK_BYTES / (1024 * 1024)} MiB of pictures being read back`
      ), B.done(g, null, this.failed ?? void 0);
      return;
    }
    if (this.readbackPixels + E > _J.MAX_READBACK_PIXELS) {
      I.close(), this.fail("more than 128 Mi pixels of decoded pictures being read back"), B.done(g, null, this.failed ?? void 0);
      return;
    }
    this.readbackBytes += D, this.readbackPixels += E, this.readbackPictures.add(I);
    const i = () => {
      this.readbackPictures.delete(I) && (this.readbackBytes -= D, this.readbackPixels -= E);
    };
    this.readRegions(I, B.frame).then(
      (w) => {
        if (I.close(), i(), this.failed !== null || this.closed)
          return;
        const o = this.now() - B.since;
        this.stats.frames++, B.frame.regions.length === 0 && this.stats.auxiliary++, this.stats.lastLatencyMs = o, this.stats.maxLatencyMs = Math.max(this.stats.maxLatencyMs, o), B.done(g, w);
      },
      (w) => {
        I.close(), i(), !(this.failed !== null || this.closed) && (this.fail(`reading the picture: ${BA(w)}`), B.done(g, null, this.failed ?? void 0));
      }
    );
  }
  /** Takes a frame out of the pending ones. */
  settle(A, I) {
    A.pending.delete(I.frame.id), this.stats.pending--, this.pendingBytes -= I.bytes;
  }
  /** The RGBA of the frame's regions, in turn. */
  async readRegions(A, I) {
    const g = A.visibleRect ?? { x: 0, y: 0, width: A.codedWidth, height: A.codedHeight }, B = I.destination, [E, D] = g.width >= B.right && g.height >= B.bottom ? [0, 0] : [B.left, B.top], i = I.regions.map((k) => ({
      x: k.left - E,
      y: k.top - D,
      width: k.right - k.left,
      height: k.bottom - k.top
    }));
    for (const k of i)
      if (k.x < 0 || k.y < 0 || k.x + k.width > g.width || k.y + k.height > g.height)
        throw new Error(
          `region ${JSON.stringify(k)} is outside the ${g.width}x${g.height} picture`
        );
    const w = i.reduce((k, H) => k + H.width * H.height * 4, 0), o = new Uint8Array(w);
    if (i.length === 0)
      return o;
    let [a, U, h, V] = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
    for (const k of i)
      a = Math.min(a, k.x), U = Math.min(U, k.y), h = Math.max(h, k.x + k.width), V = Math.max(V, k.y + k.height);
    const L = { x: a, y: U, width: h - a, height: V - U };
    if (i.length === 1)
      return await this.readBox(A, g, L, o), o;
    if (L.width * L.height * 4 > w * _J.BOX_WASTE) {
      let k = 0;
      for (const H of i) {
        const W = H.width * H.height * 4;
        await this.readBox(A, g, H, o.subarray(k, k + W)), k += W;
      }
      return o;
    }
    const CA = new Uint8Array(L.width * L.height * 4);
    await this.readBox(A, g, L, CA);
    let EA = 0;
    for (const k of i) {
      const H = k.width * 4;
      for (let W = 0; W < k.height; W++) {
        const DA = ((k.y - L.y + W) * L.width + (k.x - L.x)) * 4;
        o.set(CA.subarray(DA, DA + H), EA), EA += H;
      }
    }
    return o;
  }
  async readBox(A, I, g, B) {
    if (this.failed !== null || this.closed)
      throw new Error("the H.264 decoder is closed");
    if (this.stats.readback === "copyTo") {
      const D = { x: I.x + g.x, y: I.y + g.y, width: g.width, height: g.height };
      try {
        if (A.allocationSize({ rect: D, format: "RGBA" }) === g.width * g.height * 4) {
          await A.copyTo(B, { rect: D, format: "RGBA", colorSpace: "srgb" });
          return;
        }
        this.stats.readback = "canvas";
      } catch (i) {
        if (!(i instanceof DOMException && i.name === "NotSupportedError") && !(i instanceof TypeError))
          throw i;
        this.stats.readback = "canvas";
      }
    }
    if (this.failed !== null || this.closed)
      throw new Error("the H.264 decoder is closed");
    (this.canvas === null || this.canvas.width < g.width || this.canvas.height < g.height) && (this.canvas = new OffscreenCanvas(g.width, g.height));
    const E = this.canvas.getContext("2d", { willReadFrequently: true, colorSpace: "srgb" });
    if (E === null)
      throw new Error("no 2D canvas context");
    E.drawImage(A, -g.x, -g.y, I.width, I.height), B.set(E.getImageData(0, 0, g.width, g.height).data);
  }
  clearReadbacks() {
    for (const A of this.readbackPictures)
      A.close();
    this.readbackPictures.clear(), this.readbackBytes = 0, this.readbackPixels = 0;
  }
  stopWatchdog() {
    this.watchdog !== null && (clearInterval(this.watchdog), this.watchdog = null);
  }
  checkStalls() {
    if (this.failed !== null || this.closed)
      return;
    const A = this.now();
    for (const I of this.waitingForKey.values())
      if (A - I > this.stallMs) {
        this.fail(`no key frame for ${Math.round(A - I)} ms`);
        return;
      }
    for (const I of [...this.surfaces.values(), ...this.retiring])
      for (const g of I.pending.values())
        if (A - g.since > this.stallMs) {
          this.fail(`no picture from the decoder for ${Math.round(A - g.since)} ms`);
          return;
        }
  }
  /** Fails for good: every frame in flight completes with the error, which ends the session. */
  fail(A) {
    var _a, _b;
    if (this.failed !== null || this.closed)
      return;
    this.failed = A, this.stopWatchdog();
    const I = [...this.surfaces.values(), ...this.retiring], g = I.flatMap((B) => [...B.pending.values()]);
    for (const B of I)
      e(B.decoder);
    this.surfaces.clear(), this.retiring.clear(), this.waitingForKey.clear(), this.stats.pending = 0, this.pendingBytes = 0, this.clearReadbacks(), this.canvas = null, (_b = (_a = this.options).onFailure) == null ? void 0 : _b.call(_a, A);
    for (const { frame: B, done: E } of g)
      E(B.id, null, A);
  }
};
/**
 * The most decoders at once. Servers stream H.264 to a surface per monitor, and a session has 16 monitors at most
 * (MS-RDPBCGR 2.2.1.3.6); after a reset, the decoders of the surfaces it destroyed may still be finishing their
 * frames while those of the new ones start.
 */
__publicField(_J, "MAX_DECODERS", 32);
/**
 * How fast one surface's decoders may open: 16 in a row, then 4 a second. A decoder opens for a surface's first
 * frame, and again for its first frame after its stream ended (the surface deleted, created again or destroyed by
 * a reset), which servers do when they resize its monitor: a few times in a row at most, and not several times a
 * second for long. Opening a `VideoDecoder` and closing the one before takes the page's thread about 44
 * microseconds (Chrome, software decoding), so a server that created a surface again before each of its frames
 * had that done for every frame: 32,768 times for one message of 90 KB on the wire, which froze the page, and
 * every session in it, for 1.4 s, message after message.
 */
__publicField(_J, "SURFACE_OPENS", { inARow: 16, perSecond: 4 });
/**
 * How fast decoders may open for all surfaces together: 128 in a row, then 32 a second. That is each of 16
 * monitors (MS-RDPBCGR 2.2.1.3.6) resized eight times in a row, then twice a second, and opening that many takes
 * the page's thread under 6 ms, then under 1.5 ms a second.
 */
__publicField(_J, "SESSION_OPENS", { inARow: 128, perSecond: 32 });
/**
 * The most frames one decoder may hold. A decoder keeps up with its stream, so frames wait in it about as long as
 * one takes to decode, and the server stops at its unacknowledged frames: 256 is over two seconds of 60 Hz AVC444
 * (two access units a frame), and a frame that waits longer than `stallMs` (3 s) fails the decoder anyway.
 */
__publicField(_J, "MAX_PENDING_FRAMES", 256);
/**
 * The most bytes of H.264 the decoders may hold at once: over a second at the highest bitrate any H.264 level
 * allows (level 6.2, High profile: 1,000 Mbit/s), where servers send a few to tens of Mbit/s.
 */
__publicField(_J, "MAX_PENDING_BYTES", 128 * 1024 * 1024);
/**
 * The most bytes the pictures being read back may be read into at once: the RGBA of their frames' regions. A
 * picture is read back as it comes out, while its decoder goes on, so readbacks overlap when pictures come out
 * faster than they are read. This is two of the largest frames ironrdp-egfx reads back (256 MiB, what its
 * compositor holds), or four whole 8K pictures (7680x4320, 127 MiB each). Regions read back as their bounding box
 * take the box as well while it is read, at most twice what they hold.
 */
__publicField(_J, "MAX_READBACK_BYTES", 512 * 1024 * 1024);
__publicField(_J, "MAX_READBACKS", 64);
__publicField(_J, "MAX_PICTURE_PIXELS", 64 * 1024 * 1024);
/** Four whole 8K pictures, or 512 MiB at four bytes per coded pixel, regardless of dirty-region size. */
__publicField(_J, "MAX_READBACK_PIXELS", 128 * 1024 * 1024);
/** A bounding box may be this many times what its regions hold before they are read one by one instead. */
__publicField(_J, "BOX_WASTE", 2);
let J = _J;
class UA {
  constructor(A, I) {
    __publicField(this, "allowance");
    __publicField(this, "at");
    this.limit = A, this.allowance = A.inARow, this.at = I;
  }
  /** Counts one more time, unless the limit allows none now. */
  take(A) {
    return this.catchUp(A), this.allowance < 1 ? false : (this.allowance -= 1, true);
  }
  /** Whether all of the allowance is back, as if nothing had been counted. */
  rested(A) {
    return this.catchUp(A), this.allowance >= this.limit.inARow;
  }
  catchUp(A) {
    if (A > this.at) {
      const I = (A - this.at) * this.limit.perSecond / 1e3;
      this.allowance = Math.min(this.limit.inARow, this.allowance + I), this.at = A;
    }
  }
}
function e(Q) {
  if (Q.state !== "closed")
    try {
      Q.close();
    } catch {
    }
}
function BA(Q) {
  return Q instanceof Error || Q instanceof DOMException ? `${Q.name}: ${Q.message}` : String(Q);
}
const DI = {
  /** General error, without a more specific reason. */
  GENERAL: 1,
  /** The proxy credential has expired. */
  EXPIRED: 100,
  /** The proxy credential is not valid yet. */
  NOT_YET_VALID: 101,
  /** The proxy credential has been revoked. */
  REVOKED: 102,
  /** The proxy could not connect to the target. */
  TARGET_UNREACHABLE: 103,
  /** The proxy could not resolve the target host name. */
  DNS_RESOLUTION_FAILED: 104,
  /** The TLS handshake between the proxy and the target failed. */
  TLS_HANDSHAKE_FAILED: 105
}, b = {
  /**
   * Request file size (8-byte unsigned integer).
   * When set: position must be 0, size must be 8.
   */
  SIZE: 1,
  /**
   * Request byte range from file.
   * When set: position and size define the requested range.
   */
  RANGE: 2
};
function PA(Q) {
  return new G("files_available_callback", Q);
}
function nA(Q) {
  return new G("file_contents_request_callback", Q);
}
function vA(Q) {
  return new G("file_contents_response_callback", Q);
}
function rA(Q) {
  return new G("lock_callback", Q);
}
function eA(Q) {
  return new G("unlock_callback", Q);
}
function uA(Q) {
  return new G("locks_expired_callback", Q);
}
function _A(Q) {
  return new G("format_list_response_callback", Q);
}
const iI = {
  PostScript: "MS Publisher Imagesetter",
  MicrosoftPrintToPdf: "Microsoft Print to PDF"
};
function wI(Q) {
  return new G("print_job_stream_callbacks", Q);
}
function GI(Q) {
  return new G("printer_name", Q);
}
function oI(Q) {
  return new G("printer_device_id", Q);
}
function NI(Q) {
  return new G("printer_driver_name", Q);
}
function $A(Q) {
  return new G("request_file_contents", Q);
}
function AI(Q) {
  return new G("submit_file_contents", Q);
}
function II(Q) {
  return new G("initiate_file_copy", Q);
}
class gI {
  constructor() {
    __publicField(this, "chunks", []);
    __publicField(this, "_bytesWritten", 0);
    __publicField(this, "finalized", false);
  }
  get bytesWritten() {
    return this._bytesWritten;
  }
  async write(A) {
    if (this.finalized)
      throw new Error("BlobWriteHandle: write after finalize/abort");
    this.chunks.push(A), this._bytesWritten += A.length;
  }
  async finalize() {
    if (this.finalized)
      throw new Error("BlobWriteHandle: already finalized or aborted");
    this.finalized = true;
    const A = new Blob(this.chunks);
    return this.chunks = [], A;
  }
  async abort() {
    this.finalized || (this.finalized = true, this.chunks = []);
  }
}
class hA {
  constructor() {
    __publicField(this, "name", "blob");
  }
  async createWriteHandle(A, I) {
    return new gI();
  }
  async dispose() {
  }
}
class BI {
  constructor(A, I, g, B) {
    __publicField(this, "writable");
    __publicField(this, "_bytesWritten", 0);
    __publicField(this, "finalized", false);
    this.fileHandle = A, this.sessionDir = I, this.entryName = g, this.writable = B;
  }
  get bytesWritten() {
    return this._bytesWritten;
  }
  async write(A) {
    if (this.finalized || !this.writable)
      throw new Error("OpfsWriteHandle: write after finalize/abort");
    await this.writable.write(A), this._bytesWritten += A.length;
  }
  async finalize() {
    if (this.finalized)
      throw new Error("OpfsWriteHandle: already finalized or aborted");
    return this.finalized = true, this.writable && (await this.writable.close(), this.writable = void 0), this.fileHandle.getFile();
  }
  async abort() {
    if (!this.finalized) {
      if (this.finalized = true, this.writable) {
        try {
          await this.writable.abort();
        } catch {
        }
        this.writable = void 0;
      }
      try {
        await this.sessionDir.removeEntry(this.entryName);
      } catch {
      }
    }
  }
}
const _T = class _T {
  constructor(A, I, g) {
    __publicField(this, "name", "opfs");
    /** Sequence counter for generating unique temp file names. */
    __publicField(this, "sequence", 0);
    this.opfsRoot = A, this.sessionDir = I, this.sessionId = g;
  }
  /**
   * Create an OPFS backend, including the per-session directory.
   *
   * Call {@link probe} first to verify OPFS is available before
   * constructing -- this factory assumes OPFS works.
   */
  static async create(A, I) {
    const g = I ?? `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, B = await A.getDirectoryHandle("ironrdp-transfers", { create: true }), E = await B.getDirectoryHandle(g, { create: true });
    return _T.cleanupStale(B, g), new _T(A, E, g);
  }
  // 24 hours
  /**
   * Remove session directories older than {@link STALE_SESSION_THRESHOLD_MS}.
   *
   * Session IDs generated by {@link create} embed a timestamp in the
   * format `s-{Date.now()}-{random}`.  This method parses that timestamp
   * to determine age.  Directories with unparsable names or those
   * belonging to the current session are skipped.
   */
  static async cleanupStale(A, I) {
    const g = Date.now();
    try {
      for await (const B of A.keys()) {
        if (B === I)
          continue;
        const E = /^s-(\d+)-/.exec(B);
        if (!E)
          continue;
        const D = Number(E[1]);
        if (g - D > _T.STALE_SESSION_THRESHOLD_MS)
          try {
            await A.removeEntry(B, { recursive: true });
          } catch {
          }
      }
    } catch {
    }
  }
  /**
   * Probe whether OPFS is usable in the current context.
   *
   * Performs a full round-trip: creates a temp file, opens a writable,
   * closes it, and deletes it.  This catches environments where the API
   * exists but throws at runtime (e.g., some private browsing modes).
   */
  static async probe(A) {
    try {
      return await (await (await A.getFileHandle(".ironrdp-opfs-probe", { create: true })).createWritable()).close(), await A.removeEntry(".ironrdp-opfs-probe"), true;
    } catch {
      return false;
    }
  }
  async createWriteHandle(A, I) {
    if (!this.sessionDir)
      throw new Error("OpfsStorageBackend: backend has been disposed");
    const B = `${this.sequence++}-${QI(A)}`, E = await this.sessionDir.getFileHandle(B, { create: true }), D = await E.createWritable();
    return new BI(E, this.sessionDir, B, D);
  }
  async dispose() {
    if (!this.sessionDir)
      return;
    const A = this.sessionDir;
    this.sessionDir = void 0;
    try {
      const I = await this.opfsRoot.getDirectoryHandle("ironrdp-transfers");
      await I.removeEntry(this.sessionId, { recursive: true });
      let g = false;
      for await (const B of I.values()) {
        g = true;
        break;
      }
      g || await this.opfsRoot.removeEntry("ironrdp-transfers");
    } catch (I) {
      console.debug("OPFS session directory removal failed, falling back to per-file cleanup:", I);
      try {
        for await (const g of A.keys())
          try {
            await A.removeEntry(g);
          } catch {
          }
      } catch {
      }
    }
  }
};
/** Maximum age (in milliseconds) before a session directory is considered stale. */
__publicField(_T, "STALE_SESSION_THRESHOLD_MS", 1440 * 60 * 1e3);
let T = _T;
function QI(Q) {
  let A = Q.replace(/[\u0000-\u001f]/g, "");
  A = A.replace(/[/\\]/g, "_"), A = A.replace(/^\.+/, ""), A.length === 0 && (A = "unnamed");
  const I = new TextEncoder();
  if (I.encode(A).byteLength > 200) {
    for (; I.encode(A).byteLength > 200; )
      A = A.slice(0, -1);
    A.length === 0 && (A = "unnamed");
  }
  return A;
}
async function CI(Q = "auto", A) {
  var _a, _b;
  if (Q === "blob")
    return new hA();
  if (typeof ((_b = (_a = globalThis.navigator) == null ? void 0 : _a.storage) == null ? void 0 : _b.getDirectory) == "function")
    try {
      const I = await navigator.storage.getDirectory();
      if (await T.probe(I))
        return T.create(I, A);
      console.debug("OPFS probe failed (createWritable not functional), falling back to blob storage");
    } catch (I) {
      console.debug("OPFS unavailable, falling back to blob storage:", I);
    }
  return new hA();
}
const _c = class _c {
  constructor(A) {
    __publicField(this, "session");
    __publicField(this, "chunkSize");
    __publicField(this, "onUploadStarted");
    __publicField(this, "onUploadFinished");
    __publicField(this, "storagePreference");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    __publicField(this, "eventHandlers", /* @__PURE__ */ new Map());
    __publicField(this, "storageBackend");
    __publicField(this, "storageBackendReady");
    __publicField(this, "activeDownloads", /* @__PURE__ */ new Map());
    __publicField(this, "uploadState");
    // Upload paste-window watchdog. Armed when we advertise an upload, disarmed on the
    // first FileContentsRequest (the remote pulled the files). Being armed is the single
    // "advertised but not yet pulled" signal: on timeout it resumes monitoring and fails
    // the never-pulled upload, and handleFormatListResponse consults it to fail a refused
    // paste early (handleUnlock is a deliberate no-op: Unlock is not a reliable failure
    // signal). Upload completion/failure run only after that first request, so they need
    // not touch it.
    __publicField(this, "pasteAckTimeout");
    // Upload inactivity watchdog. Armed/reset on each FileContentsRequest once the remote
    // starts pulling; fires if pulls stop for UPLOAD_INACTIVITY_TIMEOUT_MS (a stalled or
    // clipboard-superseded paste) to release uploadState. Complements the paste-ack
    // watchdog above, which only covers the "advertised but never pulled" case.
    __publicField(this, "uploadInactivityTimeout");
    // True between onUploadStarted (suppress monitoring) and onUploadFinished
    // (resume), so resume fires exactly once even though it is now deferred until
    // the paste is pulled, times out, fails, or the provider is disposed.
    __publicField(this, "uploadMonitoringSuppressed", false);
    // DroppedFile metadata retained after upload completes so re-paste works
    // without re-dropping. Cleared when a new upload starts or the manager is disposed.
    __publicField(this, "retainedFiles");
    __publicField(this, "availableFiles", []);
    // Clipboard lock ID received with the most recent file list. The Rust layer
    // acquires this lock automatically when FileGroupDescriptorW is detected in
    // the FormatList. Downloads use it instead of explicit lock/unlock calls -
    // the lock lifecycle is managed entirely by the Rust cliprdr processor.
    __publicField(this, "clipDataId");
    __publicField(this, "nextStreamId", 1);
    __publicField(this, "disposed", false);
    this.chunkSize = (A == null ? void 0 : A.chunkSize) ?? 65536, this.onUploadStarted = A == null ? void 0 : A.onUploadStarted, this.onUploadFinished = A == null ? void 0 : A.onUploadFinished;
    const I = A == null ? void 0 : A.storageBackend;
    if (typeof I == "object" && I !== null) {
      if (typeof I.createWriteHandle != "function" || typeof I.dispose != "function")
        throw new Error(
          "storageBackend: expected 'auto', 'blob', or a FileStorageBackend with createWriteHandle() and dispose() methods"
        );
      this.storageBackend = I, this.storagePreference = "auto";
    } else {
      const g = I ?? "auto";
      if (g !== "auto" && g !== "blob")
        throw new Error(
          `storageBackend: invalid preference '${g}', expected 'auto', 'blob', or a FileStorageBackend instance`
        );
      this.storagePreference = g;
    }
  }
  /**
   * Set the session instance after connection is established.
   * Called by the web component's connect() flow via the FileTransferProvider interface.
   */
  setSession(A) {
    this.session = A;
  }
  ensureSession() {
    if (this.session === void 0)
      throw new Error("RdpFileTransferProvider: Session not available. Ensure connect() has been called.");
    return this.session;
  }
  /**
   * Lazily initialize and return the storage backend.
   *
   * Detection is performed once and cached.  Concurrent callers share
   * the same initialization promise so the probe only runs once.
   * If detection fails the cached promise is cleared so subsequent
   * downloads can retry.
   */
  async ensureStorageBackend() {
    return this.storageBackend ? this.storageBackend : (this.storageBackendReady || (this.storageBackendReady = CI(this.storagePreference).then((A) => (this.storageBackend = A, console.debug(`File transfer storage: ${A.name}`), A)).catch((A) => {
      throw this.storageBackendReady = void 0, A;
    })), this.storageBackendReady);
  }
  // --- Extension-based session method wrappers ---
  // These replace direct session.requestFileContents() etc. calls
  // with invokeExtension() to keep the Session interface protocol-agnostic.
  sendRequestFileContents(A, I, g, B, E, D) {
    this.ensureSession().invokeExtension(
      $A({
        stream_id: A,
        file_index: I,
        flags: g,
        position: B,
        size: E,
        clip_data_id: D
      })
    );
  }
  sendSubmitFileContents(A, I, g) {
    var _a;
    (_a = this.session) == null ? void 0 : _a.invokeExtension(AI({ stream_id: A, is_error: I, data: g }));
  }
  sendInitiateFileCopy(A) {
    this.ensureSession().invokeExtension(II(A));
  }
  /**
   * Returns the extension objects to register on the SessionBuilder before connect().
   * Implements the FileTransferProvider interface.
   */
  getBuilderExtensions() {
    return [
      PA(
        (A, I) => this.handleFilesAvailable(A, I)
      ),
      nA((A) => this.handleFileContentsRequest(A)),
      vA((A) => this.handleFileContentsResponse(A)),
      rA((A) => this.handleLock(A)),
      eA((A) => this.handleUnlock(A)),
      uA((A) => this.handleLocksExpired(A)),
      _A((A) => this.handleFormatListResponse(A))
    ];
  }
  /**
   * Register an event handler.
   *
   * @param event - Event name
   * @param handler - Event handler function
   *
   * @example
   * ```typescript
   * manager.on('download-progress', (progress) => {
   *   console.log(`${progress.fileName}: ${progress.percentage}%`);
   * });
   * ```
   */
  on(A, I) {
    this.eventHandlers.has(A) || this.eventHandlers.set(A, /* @__PURE__ */ new Set()), this.eventHandlers.get(A).add(I);
  }
  /**
   * Unregister an event handler.
   *
   * @param event - Event name
   * @param handler - Event handler function to remove
   */
  off(A, I) {
    const g = this.eventHandlers.get(A);
    g && g.delete(I);
  }
  /**
   * Emit an event to all registered handlers.
   */
  emit(A, ...I) {
    const g = this.eventHandlers.get(A);
    if (g)
      for (const B of g)
        try {
          B(...I);
        } catch (E) {
          console.error(`Error in ${A} handler:`, E);
        }
  }
  /**
   * Download a single file from the remote.
   *
   * Returns a {@link DownloadHandle} with a `transferId` available synchronously
   * (for immediate UI association) and a `completion` promise that resolves with
   * the downloaded blob.
   *
   * @param fileInfo - File metadata from 'files-available' event
   * @param fileIndex - Index of the file in the original file list
   * @returns Handle with synchronous transferId and async completion
   *
   * @example
   * ```typescript
   * const { transferId, completion } = manager.downloadFile(fileInfo, 0);
   * // transferId is available immediately for UI binding
   * const blob = await completion;
   * saveAs(blob, fileInfo.name);
   * ```
   */
  downloadFile(A, I) {
    const g = this.generateStreamId(), B = this.executeDownload(A, I, g);
    return { transferId: g, completion: B };
  }
  /**
   * Internal: execute the async download workflow for a single file.
   */
  async executeDownload(A, I, g) {
    const B = this.clipDataId, E = new Promise((D, i) => {
      const w = {
        fileInfo: A,
        fileIndex: I,
        streamId: g,
        clipDataId: B,
        bytesReceived: 0,
        resolve: D,
        reject: i
      };
      this.activeDownloads.set(g, w);
    });
    try {
      this.sendRequestFileContents(g, I, b.SIZE, 0, 8, B);
    } catch (D) {
      this.activeDownloads.delete(g);
      const i = {
        message: "Failed to request file size",
        transferId: g,
        fileIndex: I,
        fileName: A.name,
        direction: "download",
        cause: D
      };
      throw this.emit("error", i), new Error(i.message, { cause: D });
    }
    return E;
  }
  /**
   * Download multiple files sequentially.
   *
   * @param files - Array of FileInfo from 'files-available' event
   * @returns AsyncGenerator yielding file/blob pairs as they complete
   *
   * @example
   * ```typescript
   * for await (const { file, blob } of manager.downloadFiles(files)) {
   *   saveAs(blob, file.name);
   * }
   * ```
   */
  async *downloadFiles(A) {
    for (let I = 0; I < A.length; I++) {
      const g = A[I], { transferId: B, completion: E } = this.downloadFile(g, I), D = await E;
      yield { file: g, blob: D, transferId: B };
    }
  }
  /**
   * Download multiple files concurrently with configurable parallelism.
   *
   * This method initiates multiple file downloads in parallel, improving
   * performance for multi-file transfers. Each file uses an independent
   * clipboard lock and stream ID.
   *
   * @param files - Array of FileInfo from 'files-available' event
   * @param options - Download options
   * @param options.maxConcurrent - Maximum concurrent downloads (default: 3)
   * @returns Promise resolving to map of fileIndex to Blob
   *
   * @example
   * ```typescript
   * const blobs = await manager.downloadFilesConcurrent(files, { maxConcurrent: 5 });
   * files.forEach((file, i) => saveAs(blobs.get(i)!, file.name));
   * ```
   */
  async downloadFilesConcurrent(A, I = {}) {
    const g = I.maxConcurrent ?? 3, B = /* @__PURE__ */ new Map(), E = [], D = A.map((w, o) => async () => {
      try {
        const { completion: a } = this.downloadFile(w, o), U = await a;
        B.set(o, U);
      } catch (a) {
        E.push({ index: o, error: a });
      }
    }), i = [];
    for (const w of D) {
      const o = w().finally(() => {
        i.splice(i.indexOf(o), 1);
      });
      i.push(o), i.length >= g && await Promise.race(i);
    }
    if (await Promise.all(i), E.length > 0)
      throw new Error(
        `Failed to download ${E.length} file(s): ` + E.map((w) => `file ${w.index}: ${w.error}`).join(", ")
      );
    return B;
  }
  /**
   * Upload files to the remote.
   *
   * Returns an {@link UploadHandle} with per-file `transferIds` available
   * synchronously (for immediate UI association) and a `completion` promise
   * that resolves when all files have been uploaded.
   *
   * @param files - Array of File objects to upload
   * @returns Handle with synchronous transferIds and async completion
   *
   * @example
   * ```typescript
   * const files = await manager.showFilePicker({ multiple: true });
   * const { transferIds, completion } = manager.uploadFiles(files);
   * // transferIds available immediately for UI binding
   * await completion;
   * ```
   */
  uploadFiles(A) {
    this.uploadState !== void 0 && this.supersedeUpload(), this.retainedFiles = void 0;
    const I = _c.normalizeToDroppedFiles(A), g = /* @__PURE__ */ new Map();
    for (let w = 0; w < I.length; w++)
      g.set(w, this.generateStreamId());
    const B = I.map((w) => ({
      name: w.name,
      size: w.size,
      lastModified: w.lastModified,
      path: w.path,
      isDirectory: w.isDirectory
    })), E = I.filter((w) => w.isDirectory !== true).length, D = I.map((w) => w.file), i = new Promise((w, o) => {
      this.uploadState = {
        files: D,
        droppedFiles: I,
        failedFiles: /* @__PURE__ */ new Set(),
        expectedFileCount: E,
        completedFiles: /* @__PURE__ */ new Set(),
        bytesServed: /* @__PURE__ */ new Map(),
        activeReaders: /* @__PURE__ */ new Map(),
        readerTimeouts: /* @__PURE__ */ new Map(),
        transferIds: g,
        resolve: w,
        reject: o
      }, this.suppressUploadMonitoring();
      try {
        this.sendInitiateFileCopy(B), this.emit("upload-batch-started", g, I);
      } catch (a) {
        this.uploadState = void 0, this.resumeUploadMonitoring();
        const U = {
          message: "Failed to initiate file upload",
          direction: "upload",
          cause: a
        };
        this.emit("error", U), o(new Error(U.message, { cause: a }));
        return;
      }
      this.armPasteAckWatchdog();
    });
    return { transferIds: g, completion: i };
  }
  /** Whether an upload batch is currently advertised or in flight (a fresh upload, or a re-paste
   *  rebuilt from retained files). */
  isUploadInProgress() {
    return this.uploadState !== void 0;
  }
  /** Suppress clipboard monitoring for an upload's paste window. Idempotent: a supersede keeps
   *  monitoring suppressed across the old->new upload, so this must not re-fire `onUploadStarted`. */
  suppressUploadMonitoring() {
    var _a;
    if (!this.uploadMonitoringSuppressed) {
      this.uploadMonitoringSuppressed = true;
      try {
        (_a = this.onUploadStarted) == null ? void 0 : _a.call(this);
      } catch (A) {
        console.error("Error in onUploadStarted callback:", A);
      }
    }
  }
  /** Resume clipboard monitoring (idempotent: fires onUploadFinished at most once
   *  per upload, since the resume point is now deferred past the wire send). */
  resumeUploadMonitoring() {
    var _a;
    if (this.uploadMonitoringSuppressed) {
      this.uploadMonitoringSuppressed = false;
      try {
        (_a = this.onUploadFinished) == null ? void 0 : _a.call(this);
      } catch (A) {
        console.error("Error in onUploadFinished callback:", A);
      }
    }
  }
  /** Arm the paste-acknowledgment watchdog for the current upload. */
  armPasteAckWatchdog() {
    this.clearPasteAckWatchdog(), this.clearUploadInactivityWatchdog(), this.pasteAckTimeout = setTimeout(() => {
      this.pasteAckTimeout = void 0;
      const A = this.uploadState;
      A !== void 0 && A.isRePaste !== true ? this.failPendingUpload("The remote did not request the files in time, so the paste was not completed") : this.resumeUploadMonitoring();
    }, _c.PASTE_ACK_TIMEOUT_MS);
  }
  /** Disarm the paste-acknowledgment watchdog, if armed. */
  clearPasteAckWatchdog() {
    this.pasteAckTimeout !== void 0 && (clearTimeout(this.pasteAckTimeout), this.pasteAckTimeout = void 0);
  }
  /**
   * (Re)arm the upload inactivity watchdog (see {@link UPLOAD_INACTIVITY_TIMEOUT_MS}).
   * Called on every FileContentsRequest, so continued pulls keep resetting it and a
   * slow-but-progressing transfer is never killed; if pulls stop for the window the
   * upload is failed (releasing uploadState). Skipped for re-pastes, matching the
   * paste-ack watchdog.
   */
  resetUploadInactivityWatchdog() {
    this.clearUploadInactivityWatchdog(), this.uploadInactivityTimeout = setTimeout(() => {
      this.uploadInactivityTimeout = void 0;
      const A = this.uploadState;
      A !== void 0 && A.isRePaste !== true && this.failPendingUpload("The remote stopped requesting the files, so the paste did not complete");
    }, _c.UPLOAD_INACTIVITY_TIMEOUT_MS);
  }
  /** Disarm the upload inactivity watchdog, if armed. */
  clearUploadInactivityWatchdog() {
    this.uploadInactivityTimeout !== void 0 && (clearTimeout(this.uploadInactivityTimeout), this.uploadInactivityTimeout = void 0);
  }
  /**
   * The remote acknowledged the paste by requesting file contents: the clobber
   * window is over, so disarm the paste-ack watchdog and resume clipboard monitoring.
   * Called on every FileContentsRequest; only the first disarms/resumes. Every request
   * also (re)arms the inactivity watchdog so a stall after pulling began is recovered.
   */
  acknowledgePaste() {
    this.pasteAckTimeout !== void 0 && (this.clearPasteAckWatchdog(), this.resumeUploadMonitoring());
    const A = this.uploadState;
    if (A !== void 0 && A.isRePaste !== true && A.expectedFileCount === 0) {
      this.finishUploadBatch(A);
      return;
    }
    this.resetUploadInactivityWatchdog();
  }
  /**
   * Abort any in-flight chunk reads for a batch and clear their timeouts. Without this, a read
   * still running when the batch is torn down keeps its FileReader and a 60s reader-timeout
   * alive. Shared by every upload teardown path (fail, supersede, dispose).
   */
  abortInFlightReads(A) {
    for (const I of A.readerTimeouts.values())
      clearTimeout(I);
    A.readerTimeouts.clear();
    for (const I of A.activeReaders.values())
      I.abort();
    A.activeReaders.clear();
  }
  /**
   * Fail the in-flight upload (reject its completion, emit an upload error, clear
   * uploadState) and resume monitoring. Used when the advertise is rejected or the
   * paste is never pulled, so `uploadState` is released instead of lingering and
   * throwing "Upload already in progress" on every later upload.
   */
  failPendingUpload(A) {
    this.clearPasteAckWatchdog(), this.clearUploadInactivityWatchdog(), this.resumeUploadMonitoring();
    const I = this.uploadState;
    if (I === void 0)
      return;
    this.abortInFlightReads(I);
    const g = { message: A, direction: "upload" };
    this.emit("error", g);
    const { reject: B } = I;
    this.uploadState = void 0, B(new Error(A));
  }
  /**
   * Tear down the current upload because a new paste is replacing it. Unlike
   * {@link failPendingUpload}, this emits no error and leaves monitoring suppressed (a new upload
   * is starting); it aborts in-flight reads, clears the state, and *resolves* the old completion
   * (a replacement, not a failure).
   */
  supersedeUpload() {
    this.clearPasteAckWatchdog(), this.clearUploadInactivityWatchdog();
    const A = this.uploadState;
    if (A === void 0)
      return;
    this.abortInFlightReads(A);
    const { resolve: I } = A;
    this.uploadState = void 0, I();
  }
  /**
   * Finalize a fully-accounted upload batch (every counted file either served in full
   * or permanently failed). Stops the inactivity watchdog so it cannot linger past
   * completion, retains the DroppedFile metadata so a re-paste from the remote can serve
   * the data again, clears `uploadState`, and resolves the completion promise.
   */
  finishUploadBatch(A) {
    this.clearUploadInactivityWatchdog(), this.retainedFiles = A.droppedFiles, this.uploadState = void 0, A.resolve();
  }
  /**
   * Show a file picker dialog and return selected files.
   *
   * Note: This must be called in response to a user gesture (e.g., button click)
   * due to browser security restrictions.
   *
   * @param options - File picker options
   * @returns Promise resolving to selected File objects
   *
   * @example
   * ```typescript
   * button.onclick = async () => {
   *   const files = await manager.showFilePicker({ multiple: true, accept: 'image/*' });
   *   await manager.uploadFiles(files);
   * };
   * ```
   */
  showFilePicker(A) {
    return new Promise((I) => {
      const g = document.createElement("input");
      g.type = "file", g.style.display = "none", (A == null ? void 0 : A.multiple) === true && (g.multiple = true), (A == null ? void 0 : A.accept) !== void 0 && A.accept.length > 0 && (g.accept = A.accept), g.addEventListener("change", () => {
        const i = Array.from(g.files || []);
        E(), window.removeEventListener("focus", D), I(i);
      });
      let B = false;
      const E = () => {
        B || (B = true, g.parentNode && document.body.removeChild(g));
      };
      g.addEventListener("cancel", () => {
        E(), window.removeEventListener("focus", D), I([]);
      });
      const D = () => {
        setTimeout(() => {
          B || (E(), I([])), window.removeEventListener("focus", D);
        }, 300);
      };
      window.addEventListener("focus", D), document.body.appendChild(g), g.click();
    });
  }
  /**
   * Extract files (and recursively traverse directories) from a drag-and-drop event.
   *
   * Uses the File and Directory Entries API (`webkitGetAsEntry`) which is
   * supported across all major browsers (Chrome, Firefox, Safari, Edge).
   * Falls back to `getAsFile()` when the Entries API is unavailable.
   *
   * Directory entries are included in the result with `isDirectory: true`
   * and a `null` file handle.  Files inside directories have their
   * {@link DroppedFile.path} set to the relative backslash-separated path.
   *
   * @param event - DragEvent from drop handler
   * @returns Promise resolving to an array of DroppedFile descriptors
   *
   * @example
   * ```typescript
   * dropZone.addEventListener('drop', async (e) => {
   *   const files = await manager.handleDrop(e);
   *   manager.uploadFiles(files);
   * });
   * ```
   */
  async handleDrop(A) {
    var _a, _b, _c2;
    A.preventDefault();
    const I = [];
    if ((_a = A.dataTransfer) == null ? void 0 : _a.items) {
      const g = [], B = [];
      for (const E of A.dataTransfer.items) {
        if (E.kind !== "file") continue;
        const D = (_b = E.webkitGetAsEntry) == null ? void 0 : _b.call(E);
        if (D)
          g.push(D);
        else {
          const i = E.getAsFile();
          i && B.push(i);
        }
      }
      for (const E of g)
        await this.traverseEntry(E, void 0, I, 0);
      for (const E of B)
        I.push({
          file: E,
          name: E.name,
          size: E.size,
          lastModified: E.lastModified
        });
    } else if ((_c2 = A.dataTransfer) == null ? void 0 : _c2.files)
      for (const g of Array.from(A.dataTransfer.files))
        I.push({
          file: g,
          name: g.name,
          size: g.size,
          lastModified: g.lastModified
        });
    return I;
  }
  /**
   * Normalize a plain `File[]` or `DroppedFile[]` into `DroppedFile[]`.
   * Allows `uploadFiles` to accept either type for backward compatibility.
   */
  static normalizeToDroppedFiles(A) {
    return A.length === 0 ? [] : "file" in A[0] ? A : A.map((g) => ({
      file: g,
      name: g.name,
      size: g.size,
      lastModified: g.lastModified
    }));
  }
  /**
   * Recursively traverse a FileSystemEntry, collecting files and directory
   * entries into `results`.
   */
  async traverseEntry(A, I, g, B) {
    if (!(g.length >= _c.MAX_DIRECTORY_ENTRIES)) {
      if (B > _c.MAX_DIRECTORY_DEPTH) {
        console.warn(
          `Skipping "${A.name}": directory depth exceeds ${_c.MAX_DIRECTORY_DEPTH}`
        );
        return;
      }
      if (A.isFile) {
        const E = await new Promise((D, i) => {
          A.file(D, i);
        });
        g.push({
          file: E,
          name: E.name,
          size: E.size,
          lastModified: E.lastModified,
          path: I
        });
      } else if (A.isDirectory) {
        const E = I !== void 0 ? `${I}\\${A.name}` : A.name;
        g.push({
          file: null,
          name: A.name,
          size: 0,
          lastModified: 0,
          path: I,
          isDirectory: true
        });
        const D = A.createReader(), i = await _c.readAllDirectoryEntries(D);
        for (const w of i)
          await this.traverseEntry(w, E, g, B + 1);
      }
    }
  }
  /**
   * Read all entries from a FileSystemDirectoryReader.  Chromium-based
   * browsers return at most 100 entries per `readEntries()` call, so we
   * must loop until an empty batch is returned.
   */
  static readAllDirectoryEntries(A) {
    return new Promise((I, g) => {
      const B = [], E = () => {
        A.readEntries((D) => {
          D.length === 0 ? I(B) : (B.push(...D), E());
        }, g);
      };
      E();
    });
  }
  /**
   * Prevent default drag-over behavior to enable drop target.
   *
   * This must be called in the dragover event handler for drag-and-drop to work.
   *
   * @param event - DragEvent from dragover handler
   *
   * @example
   * ```typescript
   * dropZone.addEventListener('dragover', (e) => manager.handleDragOver(e));
   * ```
   */
  handleDragOver(A) {
    A.preventDefault();
  }
  /**
   * Cleanup resources and unregister callbacks.
   *
   * Call this when the session is terminating or RdpFileTransferProvider is no longer needed.
   */
  dispose() {
    this.disposed = true, this.clearPasteAckWatchdog(), this.clearUploadInactivityWatchdog(), this.resumeUploadMonitoring();
    for (const A of this.activeDownloads.values())
      this.abortWriteHandle(A), A.reject(new Error("RdpFileTransferProvider disposed"));
    this.activeDownloads.clear(), this.uploadState !== void 0 && (this.abortInFlightReads(this.uploadState), this.uploadState.reject(new Error("RdpFileTransferProvider disposed"))), this.uploadState = void 0, this.retainedFiles = void 0, this.availableFiles = [], this.clipDataId = void 0, this.storageBackend && (this.storageBackend.dispose(), this.storageBackend = void 0, this.storageBackendReady = void 0), this.eventHandlers.clear();
  }
  // ==================== Callback Handlers ====================
  handleFilesAvailable(A, I) {
    this.failPendingUpload("Upload interrupted: the remote clipboard changed");
    const g = A.map((B) => ({
      ...B,
      name: _c.sanitizeFileName(B.name),
      path: B.path !== void 0 ? _c.sanitizePath(B.path) : void 0
    }));
    this.availableFiles = g, this.clipDataId = I, this.emit("files-available", g);
  }
  /**
   * Extract the basename from a file name, stripping any path traversal or
   * directory components. Returns "unnamed_file" if the name is empty or
   * consists entirely of path separators / traversal sequences.
   */
  /** @internal Visible for testing. */
  static sanitizeFileName(A) {
    const I = A.split(/[/\\]/);
    for (let g = I.length - 1; g >= 0; g--) {
      const B = I[g];
      if (B.length > 0 && B !== "." && B !== "..")
        return B;
    }
    return "unnamed_file";
  }
  /**
   * Sanitize a relative directory path by stripping traversal components
   * (`.` and `..`) and absolute path prefixes. Returns undefined if the
   * path is empty after sanitization.
   */
  /** @internal Visible for testing. */
  static sanitizePath(A) {
    const g = A.split(/[/\\]/).filter((B) => B.length > 0 && B !== "." && B !== "..");
    if (g.length > 0 && (g[0] === "?" || g[0] === ".") && (g.shift(), g.length > 0 && /^[A-Za-z]:$/.test(g[0]) && g.shift()), g.length > 0 && /^[A-Za-z]:$/.test(g[0]) && g.shift(), g.length !== 0)
      return g.join("\\");
  }
  handleFileContentsRequest(A) {
    if (this.acknowledgePaste(), !this.uploadState) {
      if (!this.retainedFiles) {
        console.warn("Received file contents request but no upload in progress"), this.sendSubmitFileContents(A.streamId, true, new Uint8Array());
        return;
      }
      this.rebuildUploadStateFromRetained();
    }
    const I = this.uploadState, { files: g, droppedFiles: B } = I;
    if (I.failedFiles.has(A.index)) {
      this.sendSubmitFileContents(A.streamId, true, new Uint8Array());
      return;
    }
    const E = g[A.index], D = B[A.index];
    if (D === void 0) {
      console.error(
        `File index ${A.index} out of range (stream ${A.streamId}, valid: 0..${B.length - 1})`
      ), this.sendSubmitFileContents(A.streamId, true, new Uint8Array());
      return;
    }
    if (E == null) {
      if ((A.flags & b.SIZE) !== 0) {
        const w = new Uint8Array(8);
        this.sendSubmitFileContents(A.streamId, false, w);
      } else
        this.sendSubmitFileContents(A.streamId, true, new Uint8Array());
      return;
    }
    const i = E;
    if ((A.flags & b.SIZE) !== 0) {
      const w = new Uint8Array(8);
      new DataView(w.buffer).setBigUint64(0, BigInt(i.size), true), this.sendSubmitFileContents(A.streamId, false, w), i.size === 0 && this.markUploadFileComplete(A.index, i, I.transferIds.get(A.index) ?? -1);
    } else if ((A.flags & b.RANGE) !== 0) {
      const w = i.slice(A.position, A.position + A.size), o = new FileReader();
      I.activeReaders.set(A.streamId, o);
      const a = setTimeout(() => {
        var _a;
        o.abort(), this.uploadState !== void 0 && (this.uploadState.activeReaders.delete(A.streamId), this.uploadState.readerTimeouts.delete(A.streamId)), this.sendSubmitFileContents(A.streamId, true, new Uint8Array());
        const U = {
          message: `File read timeout after ${_c.FILE_READER_TIMEOUT_MS / 1e3}s`,
          transferId: (_a = this.uploadState) == null ? void 0 : _a.transferIds.get(A.index),
          fileIndex: A.index,
          fileName: D.name,
          direction: "upload"
        };
        this.emit("error", U), this.uploadState !== void 0 && (this.uploadState.failedFiles.add(A.index), this.uploadState.completedFiles.add(A.index), this.uploadState.completedFiles.size >= this.uploadState.expectedFileCount && this.finishUploadBatch(this.uploadState));
      }, _c.FILE_READER_TIMEOUT_MS);
      I.readerTimeouts.set(A.streamId, a), o.onload = () => {
        if (this.uploadState !== void 0) {
          this.uploadState.activeReaders.delete(A.streamId);
          const h = this.uploadState.readerTimeouts.get(A.streamId);
          h !== void 0 && (clearTimeout(h), this.uploadState.readerTimeouts.delete(A.streamId));
        }
        const U = new Uint8Array(o.result);
        if (this.sendSubmitFileContents(A.streamId, false, U), this.uploadState !== void 0) {
          const h = (this.uploadState.bytesServed.get(A.index) ?? 0) + U.length;
          this.uploadState.bytesServed.set(A.index, h);
          const V = this.uploadState.transferIds.get(A.index) ?? -1, L = {
            transferId: V,
            fileIndex: A.index,
            fileName: D.name,
            bytesTransferred: h,
            totalBytes: i.size,
            percentage: i.size === 0 ? 100 : Math.min(h / i.size * 100, 100)
          };
          this.emit("upload-progress", L), h >= i.size && this.markUploadFileComplete(A.index, i, V);
        }
      }, o.onerror = () => {
        var _a, _b;
        if (this.uploadState !== void 0) {
          this.uploadState.activeReaders.delete(A.streamId);
          const h = this.uploadState.readerTimeouts.get(A.streamId);
          h !== void 0 && (clearTimeout(h), this.uploadState.readerTimeouts.delete(A.streamId));
        }
        if (((_a = this.uploadState) == null ? void 0 : _a.failedFiles.has(A.index)) === true)
          return;
        this.sendSubmitFileContents(A.streamId, true, new Uint8Array());
        const U = {
          message: "Failed to read file chunk",
          transferId: (_b = this.uploadState) == null ? void 0 : _b.transferIds.get(A.index),
          fileIndex: A.index,
          fileName: D.name,
          direction: "upload",
          cause: o.error
        };
        this.emit("error", U), this.uploadState !== void 0 && (this.uploadState.failedFiles.add(A.index), this.uploadState.completedFiles.add(A.index), this.uploadState.completedFiles.size >= this.uploadState.expectedFileCount && this.finishUploadBatch(this.uploadState));
      }, o.readAsArrayBuffer(w);
    }
  }
  /**
   * Mark a single upload file as fully served: record it, emit upload-complete once, and
   * finalize the batch once every counted file is accounted for. Shared by the RANGE onload
   * path (final chunk served) and the SIZE path for 0-byte files (which get no RANGE request).
   */
  markUploadFileComplete(A, I, g) {
    const B = this.uploadState;
    B === void 0 || B.completedFiles.has(A) || (B.completedFiles.add(A), this.emit("upload-complete", I, A, g), B.completedFiles.size === B.expectedFileCount && this.finishUploadBatch(B));
  }
  /**
   * Lazily rebuild uploadState from retainedFiles when the remote re-pastes
   * after the original upload completed. This lets the main code path in
   * handleFileContentsRequest handle progress and completion identically.
   * No external promise - resolve/reject are no-ops.
   */
  rebuildUploadStateFromRetained() {
    const A = this.retainedFiles, I = /* @__PURE__ */ new Map();
    for (let B = 0; B < A.length; B++)
      I.set(B, this.generateStreamId());
    const g = A.filter((B) => B.isDirectory !== true).length;
    this.uploadState = {
      files: A.map((B) => B.file),
      droppedFiles: A,
      failedFiles: /* @__PURE__ */ new Set(),
      expectedFileCount: g,
      completedFiles: /* @__PURE__ */ new Set(),
      bytesServed: /* @__PURE__ */ new Map(),
      activeReaders: /* @__PURE__ */ new Map(),
      readerTimeouts: /* @__PURE__ */ new Map(),
      transferIds: I,
      resolve: () => {
      },
      reject: () => {
      },
      isRePaste: true
    }, this.emit("upload-batch-started", I, A);
  }
  handleFileContentsResponse(A) {
    const I = this.activeDownloads.get(A.streamId);
    if (!I) {
      console.warn(`Received response for unknown stream ${A.streamId}`);
      return;
    }
    if (A.isError) {
      this.activeDownloads.delete(A.streamId), this.abortWriteHandle(I);
      const g = {
        message: "Remote failed to provide file contents",
        transferId: I.streamId,
        fileIndex: I.fileIndex,
        fileName: I.fileInfo.name,
        direction: "download"
      };
      this.emit("error", g), I.reject(new Error(g.message));
      return;
    }
    if (I.expectedSize === void 0) {
      if (A.data.length < 8) {
        this.activeDownloads.delete(A.streamId), this.abortWriteHandle(I);
        const E = {
          message: "Invalid SIZE response: expected 8 bytes for file size",
          transferId: I.streamId,
          fileIndex: I.fileIndex,
          fileName: I.fileInfo.name,
          direction: "download"
        };
        this.emit("error", E), I.reject(new Error(E.message));
        return;
      }
      const g = new DataView(A.data.buffer, A.data.byteOffset, A.data.byteLength), B = Number(g.getBigUint64(0, true));
      if (B > _c.MAX_FILE_SIZE) {
        this.activeDownloads.delete(A.streamId), this.abortWriteHandle(I);
        const E = {
          message: `File size ${(B / (1024 * 1024 * 1024)).toFixed(2)}GB exceeds maximum download limit of 2GB`,
          transferId: I.streamId,
          fileIndex: I.fileIndex,
          fileName: I.fileInfo.name,
          direction: "download"
        };
        this.emit("error", E), I.reject(new Error(E.message));
        return;
      }
      if (I.expectedSize = B, B === 0) {
        this.activeDownloads.delete(A.streamId), this.abortWriteHandle(I);
        const E = new Blob([]);
        this.emit("download-complete", I.fileInfo, E, I.fileIndex, I.streamId), I.resolve(E);
        return;
      }
      this.initWriteHandleAndRequestFirstChunk(I);
    } else
      this.handleDataChunk(I, A.data);
  }
  /**
   * Create a write handle for the given transfer and request the first
   * data chunk.  Runs asynchronously because backend initialization
   * (especially OPFS) is async.
   *
   * The init promise is stored on `state.writeHandleReady` so that
   * DATA responses arriving before the handle is ready can await it.
   */
  initWriteHandleAndRequestFirstChunk(A) {
    A.writeHandleReady = (async () => {
      try {
        const I = (async () => (await this.ensureStorageBackend()).createWriteHandle(A.fileInfo.name, A.expectedSize ?? 0))(), g = _c.WRITE_HANDLE_INIT_TIMEOUT_MS, B = await Promise.race([
          I,
          new Promise(
            (E, D) => setTimeout(() => D(new Error(`Storage init timed out after ${g / 1e3}s`)), g)
          )
        ]);
        if (this.disposed || !this.activeDownloads.has(A.streamId)) {
          try {
            await B.abort();
          } catch {
          }
          return;
        }
        A.writeHandle = B;
      } catch (I) {
        this.activeDownloads.delete(A.streamId);
        const g = {
          message: "Failed to initialize storage for download",
          transferId: A.streamId,
          fileIndex: A.fileIndex,
          fileName: A.fileInfo.name,
          direction: "download",
          cause: I
        };
        this.emit("error", g), A.reject(new Error(g.message, { cause: I }));
        return;
      }
      this.requestNextChunk(A);
    })();
  }
  /**
   * Write a data chunk to the storage backend and advance the download.
   *
   * If the write handle is not yet ready (DATA response arrived before
   * backend init completed), this method awaits `state.writeHandleReady`
   * to preserve chunk ordering -- each concurrent caller awaits the same
   * promise in sequence.
   */
  async handleDataChunk(A, I) {
    if (!A.writeHandle && (!A.writeHandleReady || this.disposed || !this.activeDownloads.has(A.streamId) || (await A.writeHandleReady, this.disposed || !this.activeDownloads.has(A.streamId))))
      return;
    const g = A.writeHandle;
    if (g) {
      try {
        await g.write(I);
      } catch (B) {
        this.activeDownloads.delete(A.streamId), this.abortWriteHandle(A);
        const i = {
          message: B instanceof DOMException && B.name === "QuotaExceededError" ? `Storage quota exceeded while downloading "${A.fileInfo.name}"` : "Failed to write download chunk to storage",
          transferId: A.streamId,
          fileIndex: A.fileIndex,
          fileName: A.fileInfo.name,
          direction: "download",
          cause: B
        };
        this.emit("error", i), A.reject(new Error(i.message, { cause: B }));
        return;
      }
      if (A.bytesReceived += I.length, A.expectedSize !== void 0 && A.bytesReceived > A.expectedSize * 2) {
        this.activeDownloads.delete(A.streamId), this.abortWriteHandle(A);
        const B = {
          message: `Received ${A.bytesReceived} bytes but expected ${A.expectedSize} - aborting`,
          transferId: A.streamId,
          fileIndex: A.fileIndex,
          fileName: A.fileInfo.name,
          direction: "download"
        };
        this.emit("error", B), A.reject(new Error(B.message));
        return;
      }
      if (A.expectedSize !== void 0) {
        const B = {
          transferId: A.streamId,
          fileIndex: A.fileIndex,
          fileName: A.fileInfo.name,
          bytesTransferred: A.bytesReceived,
          totalBytes: A.expectedSize,
          percentage: Math.min(A.bytesReceived / A.expectedSize * 100, 100)
        };
        this.emit("download-progress", B);
      }
      if (A.expectedSize !== void 0 && A.bytesReceived >= A.expectedSize) {
        this.activeDownloads.delete(A.streamId);
        try {
          const B = await g.finalize();
          this.emit("download-complete", A.fileInfo, B, A.fileIndex, A.streamId), A.resolve(B);
        } catch (B) {
          this.abortWriteHandle(A);
          const E = {
            message: "Failed to finalize downloaded file",
            transferId: A.streamId,
            fileIndex: A.fileIndex,
            fileName: A.fileInfo.name,
            direction: "download",
            cause: B
          };
          this.emit("error", E), A.reject(new Error(E.message, { cause: B }));
        }
      } else
        this.requestNextChunk(A);
    }
  }
  /** Abort and clean up a write handle, ignoring errors. */
  async abortWriteHandle(A) {
    if (A.writeHandle) {
      try {
        await A.writeHandle.abort();
      } catch {
      }
      A.writeHandle = void 0;
    }
  }
  /**
   * Handle the remote's response to one of our outbound Format Lists, surfaced via
   * `on_format_list_response`. Always re-emitted as a `format-list-response` event so
   * a frontend can drive paste from it (inject on accept, retry on reject).
   *
   * On reject (`ok === false`) the remote silently discards the advertised clipboard
   * (MS-RDPECLIP), so an upload still waiting to be pulled can never complete --
   * previously this left `uploadState` set and every later upload threw "Upload
   * already in progress". The watchdog-armed check scopes the release to an upload
   * that was advertised but not yet pulled, so re-paste and an already-progressing
   * transfer are left alone.
   */
  handleFormatListResponse(A) {
    this.emit("format-list-response", A), !A && this.pasteAckTimeout !== void 0 && this.failPendingUpload("The remote rejected the file list, so the paste was not accepted");
  }
  handleLock(A) {
  }
  handleUnlock(A) {
  }
  handleLocksExpired(A) {
    const I = /* @__PURE__ */ new Set();
    for (let g = 0; g < A.length; g++)
      I.add(A[g]);
    for (const [g, B] of this.activeDownloads)
      if (B.clipDataId !== void 0 && I.has(B.clipDataId)) {
        this.activeDownloads.delete(g), this.abortWriteHandle(B);
        const E = `File download timed out for "${B.fileInfo.name}". Clipboard lock expired due to inactivity. This can happen with slow network connections or large files. Try downloading smaller files, increasing chunk size, or checking your network connection.`;
        B.reject(new Error(E)), this.emit("error", {
          message: E,
          transferId: B.streamId,
          fileIndex: B.fileIndex,
          fileName: B.fileInfo.name,
          direction: "download"
        });
      }
  }
  // ==================== Helper Methods ====================
  requestNextChunk(A) {
    if (A.expectedSize === void 0 || A.expectedSize === 0)
      return;
    const I = A.bytesReceived, g = A.expectedSize - I, B = Math.min(this.chunkSize, g);
    try {
      this.sendRequestFileContents(
        A.streamId,
        A.fileIndex,
        b.RANGE,
        I,
        B,
        A.clipDataId
      );
    } catch (E) {
      this.activeDownloads.delete(A.streamId), this.abortWriteHandle(A);
      const D = {
        message: "Failed to request file chunk",
        transferId: A.streamId,
        fileIndex: A.fileIndex,
        fileName: A.fileInfo.name,
        direction: "download",
        cause: E
      };
      this.emit("error", D), A.reject(new Error(D.message, { cause: E }));
    }
  }
  generateStreamId() {
    const A = this.activeDownloads.size + 2;
    for (let I = 0; I < A; I++) {
      const g = this.nextStreamId;
      if (this.nextStreamId = (this.nextStreamId + 1) % 4294967296, this.nextStreamId === 0 && (this.nextStreamId = 1), !this.activeDownloads.has(g) && g !== 0)
        return g;
    }
    throw new Error("Unable to generate unique stream ID");
  }
};
/** Maximum file size for downloads (2GB) to prevent browser out-of-memory errors */
__publicField(_c, "MAX_FILE_SIZE", 2 * 1024 * 1024 * 1024);
/** Timeout for FileReader operations (60 seconds) to prevent stalled uploads */
__publicField(_c, "FILE_READER_TIMEOUT_MS", 60 * 1e3);
/**
 * How long to keep clipboard monitoring suppressed after advertising an upload
 * while waiting for the remote to pull the files (first FileContentsRequest),
 * before giving up. Matches the Rust cliprdr lock inactivity timeout (60s), so
 * the JS side gives up exactly when the protocol lock does. If the remote never
 * requests contents (the paste landed in a non-file target, or the advertise was
 * clobbered), the watchdog resumes monitoring and fails the upload so its state
 * cannot wedge later uploads.
 */
__publicField(_c, "PASTE_ACK_TIMEOUT_MS", 60 * 1e3);
/**
 * Upload inactivity window. After the remote starts pulling, each FileContentsRequest
 * resets this; if pulls then stop for this long -- e.g. the remote grabbed the
 * clipboard with a text/image copy that never reaches handleFilesAvailable -- the
 * upload is failed so `uploadState` is released and later uploads aren't wedged. A
 * slow-but-progressing transfer keeps resetting it, so it is never killed.
 */
__publicField(_c, "UPLOAD_INACTIVITY_TIMEOUT_MS", 60 * 1e3);
/** Timeout for storage backend write handle initialization (30 seconds). */
__publicField(_c, "WRITE_HANDLE_INIT_TIMEOUT_MS", 30 * 1e3);
/** Maximum recursion depth when traversing dropped directories. */
__publicField(_c, "MAX_DIRECTORY_DEPTH", 32);
/** Maximum total entries (files + directories) collected from a single drop. */
__publicField(_c, "MAX_DIRECTORY_ENTRIES", 1e3);
let c = _c;
async function kI(Q, A, I) {
  await fA(A === void 0 ? void 0 : { module_or_path: A }), KA(Q, I);
}
const MI = {
  DesktopSize: l,
  InputTransaction: _,
  SessionBuilder: y,
  ClipboardData: q,
  DeviceEvent: K
};
function FI(Q) {
  return new G("pcb", Q);
}
function RI(Q, A = "enhanced") {
  if (Q.trim() === "")
    throw new Error("vmconnect requires a VM ID");
  const I = A === "enhanced" ? `${Q};EnhancedMode=1` : Q;
  return new G("vmconnect", I);
}
function yI(Q) {
  return new G("display_control", Q);
}
function YI(Q) {
  return new G("h264_decoder", Q);
}
function JI(Q) {
  return new G("audio_playback", Q);
}
function UI(Q) {
  return new G("drive_redirection", Q);
}
function hI(Q) {
  return new G("audio_input", Q);
}
function cI(Q) {
  const A = Q instanceof Uint8Array ? Q : new Uint8Array(Q.buffer, Q.byteOffset, Q.byteLength);
  return new G("audio_input_data", A);
}
function KI(Q) {
  return new G("camera", Q);
}
function aI(Q) {
  return new G("camera_h264", Q);
}
function SI(Q) {
  return new G("camera_name", Q);
}
function LI(Q) {
  return new G("camera_sample", Q);
}
function HI() {
  return new G("camera_wanted", null);
}
function sI(Q) {
  return new G("graphics_pipeline", Q);
}
function qI(Q) {
  return new G("kdc_proxy_url", Q);
}
function ZI(Q) {
  return new G("outbound_message_size_limit", Q);
}
function pI(Q) {
  return new G("enable_credssp", Q);
}
function dI(Q) {
  return new G("enable_standard_rdp_security", Q);
}
function jI(Q) {
  return new G("enable_server_pointer", Q);
}
function lI(Q) {
  return new G("legacy_graphics", Q);
}
function VI(Q) {
  return new G("performance_flags", Q);
}
function WI(Q) {
  return new G("desktop_scale_factor", Q);
}
function xI(Q) {
  return new G("color_depth", Q);
}
function TI(Q) {
  return new G(
    "monitor_layout",
    Q.flatMap((A) => [A.left, A.top, A.right, A.bottom, A.primary ? 1 : 0])
  );
}
function tI(Q) {
  const A = (I) => {
    const g = [];
    for (let B = 0; B + 4 < I.length; B += 5)
      g.push({
        left: I[B],
        top: I[B + 1],
        right: I[B + 2],
        bottom: I[B + 3],
        primary: (I[B + 4] & 1) !== 0
      });
    Q(g);
  };
  return new G("monitor_layout_callback", A);
}
function bI(Q) {
  return new G("client_name", Q);
}
function mI(Q) {
  return new G("keyboard_layout", Q);
}
export {
  MI as Backend,
  hA as BlobStorageBackend,
  b as FileContentsFlags,
  T as OpfsStorageBackend,
  iI as PrinterDriverName,
  DI as RDCleanPathErrorCode,
  iA as RdpFile,
  c as RdpFileTransferProvider,
  J as WebCodecsH264Decoder,
  hI as audioInput,
  cI as audioInputData,
  JI as audioPlayback,
  KI as camera,
  aI as cameraH264,
  SI as cameraName,
  LI as cameraSample,
  HI as cameraWanted,
  bI as clientName,
  xI as colorDepth,
  WI as desktopScaleFactor,
  CI as detectStorageBackend,
  yI as displayControl,
  UI as driveRedirection,
  pI as enableCredssp,
  jI as enableServerPointer,
  dI as enableStandardRdpSecurity,
  nA as fileContentsRequestCallback,
  vA as fileContentsResponseCallback,
  PA as filesAvailableCallback,
  sI as graphicsPipeline,
  YI as h264Decoder,
  EI as h264Supported,
  kI as init,
  II as initiateFileCopy,
  qI as kdcProxyUrl,
  mI as keyboardLayout,
  lI as legacyGraphics,
  rA as lockCallback,
  uA as locksExpiredCallback,
  TI as monitorLayout,
  tI as monitorLayoutCallback,
  ZI as outboundMessageSizeLimit,
  VI as performanceFlags,
  FI as preConnectionBlob,
  wI as printJobStreamCallbacks,
  oI as printerDeviceId,
  NI as printerDriverName,
  GI as printerName,
  $A as requestFileContents,
  AI as submitFileContents,
  eA as unlockCallback,
  RI as vmConnect
};
