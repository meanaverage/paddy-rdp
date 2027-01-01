var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var _t2, _e2, _a, _b;
typeof window < "u" && (window.__svelte || (window.__svelte = { v: /* @__PURE__ */ new Set() })).v.add("5");
const lr = 2, dr = "[", ur = "]", tt = {}, I = Symbol(), ni = false, Q = 2, yi = 4, Rt = 8, Yt = 16, Ee = 32, ze = 64, vt = 128, j = 256, mt = 512, q = 1024, ke = 2048, Ie = 4096, wt = 8192, Dt = 16384, cr = 32768, hr = 65536, fr = 1 << 19, Ci = 1 << 20, ct = Symbol("$state"), pr = Symbol("legacy props");
var xi = Array.isArray, br = Array.prototype.indexOf, vr = Array.from, gt = Object.keys, yt = Object.defineProperty, Ue = Object.getOwnPropertyDescriptor, mr = Object.getOwnPropertyDescriptors, wr = Object.prototype, gr = Array.prototype, _i = Object.getPrototypeOf;
function Ei(t) {
  for (var e = 0; e < t.length; e++)
    t[e]();
}
let st = [], Kt = [];
function ki() {
  var t = st;
  st = [], Ei(t);
}
function yr() {
  var t = Kt;
  Kt = [], Ei(t);
}
function Xt(t) {
  st.length === 0 && queueMicrotask(ki), st.push(t);
}
function oi() {
  st.length > 0 && ki(), Kt.length > 0 && yr();
}
function Si(t) {
  return t === this.v;
}
function Cr(t, e) {
  return t != t ? e == e : t !== e || t !== null && typeof t == "object" || typeof t == "function";
}
function xr(t) {
  return !Cr(t, this.v);
}
function _r(t) {
  throw new Error("https://svelte.dev/e/effect_in_teardown");
}
function Er() {
  throw new Error("https://svelte.dev/e/effect_in_unowned_derived");
}
function kr(t) {
  throw new Error("https://svelte.dev/e/effect_orphan");
}
function Sr() {
  throw new Error("https://svelte.dev/e/effect_update_depth_exceeded");
}
function Rr() {
  throw new Error("https://svelte.dev/e/hydration_failed");
}
function Dr() {
  throw new Error("https://svelte.dev/e/state_descriptors_fixed");
}
function Tr() {
  throw new Error("https://svelte.dev/e/state_prototype_fixed");
}
function Or() {
  throw new Error("https://svelte.dev/e/state_unsafe_local_read");
}
function Ar() {
  throw new Error("https://svelte.dev/e/state_unsafe_mutation");
}
let $r = false;
function oe(t, e) {
  var i = {
    f: 0,
    // TODO ideally we could skip this altogether, but it causes type errors
    v: t,
    reactions: null,
    equals: Si,
    rv: 0,
    wv: 0
  };
  return i;
}
function Ft(t) {
  return /* @__PURE__ */ Lr(oe(t));
}
// @__NO_SIDE_EFFECTS__
function Ri(t, e = false) {
  const i = oe(t);
  return e || (i.equals = xr), i;
}
// @__NO_SIDE_EFFECTS__
function Lr(t) {
  return k !== null && !Z && (k.f & Q) !== 0 && (ae === null ? Br([t]) : ae.push(t)), t;
}
function V(t, e) {
  return k !== null && !Z && Xi() && (k.f & (Q | Yt)) !== 0 && // If the source was created locally within the current derived, then
  // we allow the mutation.
  (ae === null || !ae.includes(t)) && Ar(), Pr(t, e);
}
function Pr(t, e) {
  return t.equals(e) || (t.v, t.v = e, t.wv = Bi(), Di(t, ke), R !== null && (R.f & q) !== 0 && (R.f & (Ee | ze)) === 0 && (ce === null ? Ur([t]) : ce.push(t))), e;
}
function Di(t, e) {
  var i = t.reactions;
  if (i !== null)
    for (var r = i.length, s = 0; s < r; s++) {
      var n = i[s], l = n.f;
      (l & ke) === 0 && (fe(n, e), (l & (q | j)) !== 0 && ((l & Q) !== 0 ? Di(
        /** @type {Derived} */
        n,
        Ie
      ) : ei(
        /** @type {Effect} */
        n
      )));
    }
}
// @__NO_SIDE_EFFECTS__
function Ti(t) {
  var e = Q | ke, i = k !== null && (k.f & Q) !== 0 ? (
    /** @type {Derived} */
    k
  ) : null;
  return R === null || i !== null && (i.f & j) !== 0 ? e |= j : R.f |= Ci, {
    ctx: U,
    deps: null,
    effects: null,
    equals: Si,
    f: e,
    fn: t,
    reactions: null,
    rv: 0,
    v: (
      /** @type {V} */
      null
    ),
    wv: 0,
    parent: i ?? R
  };
}
function Oi(t) {
  var e = t.effects;
  if (e !== null) {
    t.effects = null;
    for (var i = 0; i < e.length; i += 1)
      _e(
        /** @type {Effect} */
        e[i]
      );
  }
}
function Mr(t) {
  for (var e = t.parent; e !== null; ) {
    if ((e.f & Q) === 0)
      return (
        /** @type {Effect} */
        e
      );
    e = e.parent;
  }
  return null;
}
function Fr(t) {
  var e, i = R;
  xe(Mr(t));
  try {
    Oi(t), e = zi(t);
  } finally {
    xe(i);
  }
  return e;
}
function Ai(t) {
  var e = Fr(t), i = (ye || (t.f & j) !== 0) && t.deps !== null ? Ie : q;
  fe(t, i), t.equals(e) || (t.v = e, t.wv = Bi());
}
function Zt(t) {
  console.warn("https://svelte.dev/e/hydration_mismatch");
}
let J = false;
function dt(t) {
  J = t;
}
let z;
function Ct(t) {
  if (t === null)
    throw Zt(), tt;
  return z = t;
}
function $i() {
  return Ct(
    /** @type {TemplateNode} */
    /* @__PURE__ */ Tt(z)
  );
}
function Nt(t) {
  if (J) {
    if (/* @__PURE__ */ Tt(z) !== null)
      throw Zt(), tt;
    z = t;
  }
}
function De(t, e = null, i) {
  if (typeof t != "object" || t === null || ct in t)
    return t;
  const r = _i(t);
  if (r !== wr && r !== gr)
    return t;
  var s = /* @__PURE__ */ new Map(), n = xi(t), l = oe(0);
  n && s.set("length", oe(
    /** @type {any[]} */
    t.length
  ));
  var c;
  return new Proxy(
    /** @type {any} */
    t,
    {
      defineProperty(f, h, m) {
        (!("value" in m) || m.configurable === false || m.enumerable === false || m.writable === false) && Dr();
        var p = s.get(h);
        return p === void 0 ? (p = oe(m.value), s.set(h, p)) : V(p, De(m.value, c)), true;
      },
      deleteProperty(f, h) {
        var m = s.get(h);
        if (m === void 0)
          h in f && s.set(h, oe(I));
        else {
          if (n && typeof h == "string") {
            var p = (
              /** @type {Source<number>} */
              s.get("length")
            ), o = Number(h);
            Number.isInteger(o) && o < p.v && V(p, o);
          }
          V(m, I), ai(l);
        }
        return true;
      },
      get(f, h, m) {
        var _a2;
        if (h === ct)
          return t;
        var p = s.get(h), o = h in f;
        if (p === void 0 && (!o || ((_a2 = Ue(f, h)) == null ? void 0 : _a2.writable)) && (p = oe(De(o ? f[h] : I, c)), s.set(h, p)), p !== void 0) {
          var u = B(p);
          return u === I ? void 0 : u;
        }
        return Reflect.get(f, h, m);
      },
      getOwnPropertyDescriptor(f, h) {
        var m = Reflect.getOwnPropertyDescriptor(f, h);
        if (m && "value" in m) {
          var p = s.get(h);
          p && (m.value = B(p));
        } else if (m === void 0) {
          var o = s.get(h), u = o == null ? void 0 : o.v;
          if (o !== void 0 && u !== I)
            return {
              enumerable: true,
              configurable: true,
              value: u,
              writable: true
            };
        }
        return m;
      },
      has(f, h) {
        var _a2;
        if (h === ct)
          return true;
        var m = s.get(h), p = m !== void 0 && m.v !== I || Reflect.has(f, h);
        if (m !== void 0 || R !== null && (!p || ((_a2 = Ue(f, h)) == null ? void 0 : _a2.writable))) {
          m === void 0 && (m = oe(p ? De(f[h], c) : I), s.set(h, m));
          var o = B(m);
          if (o === I)
            return false;
        }
        return p;
      },
      set(f, h, m, p) {
        var _a2;
        var o = s.get(h), u = h in f;
        if (n && h === "length")
          for (var a = m; a < /** @type {Source<number>} */
          o.v; a += 1) {
            var d = s.get(a + "");
            d !== void 0 ? V(d, I) : a in f && (d = oe(I), s.set(a + "", d));
          }
        o === void 0 ? (!u || ((_a2 = Ue(f, h)) == null ? void 0 : _a2.writable)) && (o = oe(void 0), V(o, De(m, c)), s.set(h, o)) : (u = o.v !== I, V(o, De(m, c)));
        var b = Reflect.getOwnPropertyDescriptor(f, h);
        if ((b == null ? void 0 : b.set) && b.set.call(p, m), !u) {
          if (n && typeof h == "string") {
            var O = (
              /** @type {Source<number>} */
              s.get("length")
            ), A = Number(h);
            Number.isInteger(A) && A >= O.v && V(O, A + 1);
          }
          ai(l);
        }
        return true;
      },
      ownKeys(f) {
        B(l);
        var h = Reflect.ownKeys(f).filter((o) => {
          var u = s.get(o);
          return u === void 0 || u.v !== I;
        });
        for (var [m, p] of s)
          p.v !== I && !(m in f) && h.push(m);
        return h;
      },
      setPrototypeOf() {
        Tr();
      }
    }
  );
}
function ai(t, e = 1) {
  V(t, t.v + e);
}
var li, Li, Pi, Mi;
function Vt() {
  if (li === void 0) {
    li = window, Li = /Firefox/.test(navigator.userAgent);
    var t = Element.prototype, e = Node.prototype;
    Pi = Ue(e, "firstChild").get, Mi = Ue(e, "nextSibling").get, t.__click = void 0, t.__className = void 0, t.__attributes = null, t.__styles = null, t.__e = void 0, Text.prototype.__t = void 0;
  }
}
function Fi(t = "") {
  return document.createTextNode(t);
}
// @__NO_SIDE_EFFECTS__
function xt(t) {
  return Pi.call(t);
}
// @__NO_SIDE_EFFECTS__
function Tt(t) {
  return Mi.call(t);
}
function Bt(t, e) {
  if (!J)
    return /* @__PURE__ */ xt(t);
  var i = (
    /** @type {TemplateNode} */
    /* @__PURE__ */ xt(z)
  );
  return i === null && (i = z.appendChild(Fi())), Ct(i), i;
}
function Nr(t) {
  t.textContent = "";
}
let ht = false, _t = false, Et = null, ft = false, Qt = false;
function di(t) {
  Qt = t;
}
let it = [];
let k = null, Z = false;
function Ce(t) {
  k = t;
}
let R = null;
function xe(t) {
  R = t;
}
let ae = null;
function Br(t) {
  ae = t;
}
let N = null, K = 0, ce = null;
function Ur(t) {
  ce = t;
}
let Ni = 1, kt = 0, ye = false;
function Bi() {
  return ++Ni;
}
function Ot(t) {
  var _a2;
  var e = t.f;
  if ((e & ke) !== 0)
    return true;
  if ((e & Ie) !== 0) {
    var i = t.deps, r = (e & j) !== 0;
    if (i !== null) {
      var s, n, l = (e & mt) !== 0, c = r && R !== null && !ye, f = i.length;
      if (l || c) {
        var h = (
          /** @type {Derived} */
          t
        ), m = h.parent;
        for (s = 0; s < f; s++)
          n = i[s], (l || !((_a2 = n == null ? void 0 : n.reactions) == null ? void 0 : _a2.includes(h))) && (n.reactions ?? (n.reactions = [])).push(h);
        l && (h.f ^= mt), c && m !== null && (m.f & j) === 0 && (h.f ^= j);
      }
      for (s = 0; s < f; s++)
        if (n = i[s], Ot(
          /** @type {Derived} */
          n
        ) && Ai(
          /** @type {Derived} */
          n
        ), n.wv > t.wv)
          return true;
    }
    (!r || R !== null && !ye) && fe(t, q);
  }
  return false;
}
function zr(t, e) {
  for (var i = e; i !== null; ) {
    if ((i.f & vt) !== 0)
      try {
        i.fn(t);
        return;
      } catch {
        i.f ^= vt;
      }
    i = i.parent;
  }
  throw ht = false, t;
}
function Ir(t) {
  return (t.f & Dt) === 0 && (t.parent === null || (t.parent.f & vt) === 0);
}
function At(t, e, i, r) {
  if (ht) {
    if (i === null && (ht = false), Ir(e))
      throw t;
    return;
  }
  i !== null && (ht = true);
  {
    zr(t, e);
    return;
  }
}
function Ui(t, e, i = true) {
  var r = t.reactions;
  if (r !== null)
    for (var s = 0; s < r.length; s++) {
      var n = r[s];
      (n.f & Q) !== 0 ? Ui(
        /** @type {Derived} */
        n,
        e,
        false
      ) : e === n && (i ? fe(n, ke) : (n.f & q) !== 0 && fe(n, Ie), ei(
        /** @type {Effect} */
        n
      ));
    }
}
function zi(t) {
  var _a2;
  var e = N, i = K, r = ce, s = k, n = ye, l = ae, c = U, f = Z, h = t.f;
  N = /** @type {null | Value[]} */
  null, K = 0, ce = null, ye = (h & j) !== 0 && (Z || !ft || k === null), k = (h & (Ee | ze)) === 0 ? t : null, ae = null, ui(t.ctx), Z = false, kt++;
  try {
    var m = (
      /** @type {Function} */
      (0, t.fn)()
    ), p = t.deps;
    if (N !== null) {
      var o;
      if (St(t, K), p !== null && K > 0)
        for (p.length = K + N.length, o = 0; o < N.length; o++)
          p[K + o] = N[o];
      else
        t.deps = p = N;
      if (!ye)
        for (o = K; o < p.length; o++)
          ((_a2 = p[o]).reactions ?? (_a2.reactions = [])).push(t);
    } else p !== null && K < p.length && (St(t, K), p.length = K);
    if (Xi() && ce !== null && !Z && p !== null && (t.f & (Q | Ie | ke)) === 0)
      for (o = 0; o < /** @type {Source[]} */
      ce.length; o++)
        Ui(
          ce[o],
          /** @type {Effect} */
          t
        );
    return s !== null && kt++, m;
  } finally {
    N = e, K = i, ce = r, k = s, ye = n, ae = l, ui(c), Z = f;
  }
}
function Wr(t, e) {
  let i = e.reactions;
  if (i !== null) {
    var r = br.call(i, t);
    if (r !== -1) {
      var s = i.length - 1;
      s === 0 ? i = e.reactions = null : (i[r] = i[s], i.pop());
    }
  }
  i === null && (e.f & Q) !== 0 && // Destroying a child effect while updating a parent effect can cause a dependency to appear
  // to be unused, when in fact it is used by the currently-updating parent. Checking `new_deps`
  // allows us to skip the expensive work of disconnecting and immediately reconnecting it
  (N === null || !N.includes(e)) && (fe(e, Ie), (e.f & (j | mt)) === 0 && (e.f ^= mt), Oi(
    /** @type {Derived} **/
    e
  ), St(
    /** @type {Derived} **/
    e,
    0
  ));
}
function St(t, e) {
  var i = t.deps;
  if (i !== null)
    for (var r = e; r < i.length; r++)
      Wr(t, i[r]);
}
function Jt(t) {
  var e = t.f;
  if ((e & Dt) === 0) {
    fe(t, q);
    var i = R, r = U, s = ft;
    R = t, ft = true;
    try {
      (e & Yt) !== 0 ? is(t) : Vi(t), Ki(t);
      var n = zi(t);
      t.teardown = typeof n == "function" ? n : null, t.wv = Ni;
      var l = t.deps, c;
      ni && $r && t.f & ke;
    } catch (f) {
      At(f, t, i, r || t.ctx);
    } finally {
      ft = s, R = i;
    }
  }
}
function Kr() {
  try {
    Sr();
  } catch (t) {
    if (Et !== null)
      At(t, Et, null);
    else
      throw t;
  }
}
function Ii() {
  try {
    for (var t = 0; it.length > 0; ) {
      t++ > 1e3 && Kr();
      var e = it, i = e.length;
      it = [];
      for (var r = 0; r < i; r++) {
        var s = e[r];
        (s.f & q) === 0 && (s.f ^= q);
        var n = qr(s);
        Vr(n);
      }
    }
  } finally {
    _t = false, Et = null;
  }
}
function Vr(t) {
  var e = t.length;
  if (e !== 0)
    for (var i = 0; i < e; i++) {
      var r = t[i];
      if ((r.f & (Dt | wt)) === 0)
        try {
          Ot(r) && (Jt(r), r.deps === null && r.first === null && r.nodes_start === null && (r.teardown === null ? qi(r) : r.fn = null));
        } catch (s) {
          At(s, r, null, r.ctx);
        }
    }
}
function ei(t) {
  _t || (_t = true, queueMicrotask(Ii));
  for (var e = Et = t; e.parent !== null; ) {
    e = e.parent;
    var i = e.f;
    if ((i & (ze | Ee)) !== 0) {
      if ((i & q) === 0) return;
      e.f ^= q;
    }
  }
  it.push(e);
}
function qr(t) {
  for (var e = [], i = t.first; i !== null; ) {
    var r = i.f, s = (r & Ee) !== 0, n = s && (r & q) !== 0;
    if (!n && (r & wt) === 0) {
      if ((r & yi) !== 0)
        e.push(i);
      else if (s)
        i.f ^= q;
      else {
        var l = k;
        try {
          k = i, Ot(i) && Jt(i);
        } catch (h) {
          At(h, i, null, i.ctx);
        } finally {
          k = l;
        }
      }
      var c = i.first;
      if (c !== null) {
        i = c;
        continue;
      }
    }
    var f = i.parent;
    for (i = i.next; i === null && f !== null; )
      i = f.next, f = f.parent;
  }
  return e;
}
function Ne(t) {
  var e;
  for (oi(); it.length > 0; )
    _t = true, Ii(), oi();
  return (
    /** @type {T} */
    e
  );
}
function B(t) {
  var e = t.f, i = (e & Q) !== 0;
  if (k !== null && !Z) {
    ae !== null && ae.includes(t) && Or();
    var r = k.deps;
    t.rv < kt && (t.rv = kt, N === null && r !== null && r[K] === t ? K++ : N === null ? N = [t] : (!ye || !N.includes(t)) && N.push(t));
  } else if (i && /** @type {Derived} */
  t.deps === null && /** @type {Derived} */
  t.effects === null) {
    var s = (
      /** @type {Derived} */
      t
    ), n = s.parent;
    n !== null && (n.f & j) === 0 && (s.f ^= j);
  }
  return i && (s = /** @type {Derived} */
  t, Ot(s) && Ai(s)), t.v;
}
function $t(t) {
  var e = Z;
  try {
    return Z = true, t();
  } finally {
    Z = e;
  }
}
const Gr = -7169;
function fe(t, e) {
  t.f = t.f & Gr | e;
}
function Hr(t) {
  R === null && k === null && kr(), k !== null && (k.f & j) !== 0 && R === null && Er(), Qt && _r();
}
function jr(t, e) {
  var i = e.last;
  i === null ? e.last = e.first = t : (i.next = t, t.prev = i, e.last = t);
}
function Te(t, e, i, r = true) {
  var s = (t & ze) !== 0, n = R, l = {
    ctx: U,
    deps: null,
    nodes_start: null,
    nodes_end: null,
    f: t | ke,
    first: null,
    fn: e,
    last: null,
    next: null,
    parent: s ? null : n,
    prev: null,
    teardown: null,
    transitions: null,
    wv: 0
  };
  if (i)
    try {
      Jt(l), l.f |= cr;
    } catch (h) {
      throw _e(l), h;
    }
  else e !== null && ei(l);
  var c = i && l.deps === null && l.first === null && l.nodes_start === null && l.teardown === null && (l.f & (Ci | vt)) === 0;
  if (!c && !s && r && (n !== null && jr(l, n), k !== null && (k.f & Q) !== 0)) {
    var f = (
      /** @type {Derived} */
      k
    );
    (f.effects ?? (f.effects = [])).push(l);
  }
  return l;
}
function Yr(t) {
  const e = Te(Rt, null, false);
  return fe(e, q), e.teardown = t, e;
}
function Xr(t) {
  Hr();
  var e = R !== null && (R.f & Ee) !== 0 && U !== null && !U.m;
  if (e) {
    var i = (
      /** @type {ComponentContext} */
      U
    );
    (i.e ?? (i.e = [])).push({
      fn: t,
      effect: R,
      reaction: k
    });
  } else {
    var r = ti(t);
    return r;
  }
}
function Zr(t) {
  const e = Te(ze, t, true);
  return () => {
    _e(e);
  };
}
function Qr(t) {
  const e = Te(ze, t, true);
  return (i = {}) => new Promise((r) => {
    i.outro ? rs(e, () => {
      _e(e), r(void 0);
    }) : (_e(e), r(void 0));
  });
}
function ti(t) {
  return Te(yi, t, false);
}
function Wi(t) {
  return Te(Rt, t, true);
}
function Jr(t, e = [], i = Ti) {
  const r = e.map(i);
  return es(() => t(...r.map(B)));
}
function es(t, e = 0) {
  return Te(Rt | Yt | e, t, true);
}
function ts(t, e = true) {
  return Te(Rt | Ee, t, true, e);
}
function Ki(t) {
  var e = t.teardown;
  if (e !== null) {
    const i = Qt, r = k;
    di(true), Ce(null);
    try {
      e.call(null);
    } finally {
      di(i), Ce(r);
    }
  }
}
function Vi(t, e = false) {
  var i = t.first;
  for (t.first = t.last = null; i !== null; ) {
    var r = i.next;
    _e(i, e), i = r;
  }
}
function is(t) {
  for (var e = t.first; e !== null; ) {
    var i = e.next;
    (e.f & Ee) === 0 && _e(e), e = i;
  }
}
function _e(t, e = true) {
  var i = false;
  if ((e || (t.f & fr) !== 0) && t.nodes_start !== null) {
    for (var r = t.nodes_start, s = t.nodes_end; r !== null; ) {
      var n = r === s ? null : (
        /** @type {TemplateNode} */
        /* @__PURE__ */ Tt(r)
      );
      r.remove(), r = n;
    }
    i = true;
  }
  Vi(t, e && !i), St(t, 0), fe(t, Dt);
  var l = t.transitions;
  if (l !== null)
    for (const f of l)
      f.stop();
  Ki(t);
  var c = t.parent;
  c !== null && c.first !== null && qi(t), t.next = t.prev = t.teardown = t.ctx = t.deps = t.fn = t.nodes_start = t.nodes_end = null;
}
function qi(t) {
  var e = t.parent, i = t.prev, r = t.next;
  i !== null && (i.next = r), r !== null && (r.prev = i), e !== null && (e.first === t && (e.first = r), e.last === t && (e.last = i));
}
function rs(t, e) {
  var i = [];
  Gi(t, i, true), ss(i, () => {
    _e(t), e && e();
  });
}
function ss(t, e) {
  var i = t.length;
  if (i > 0) {
    var r = () => --i || e();
    for (var s of t)
      s.out(r);
  } else
    e();
}
function Gi(t, e, i) {
  if ((t.f & wt) === 0) {
    if (t.f ^= wt, t.transitions !== null)
      for (const l of t.transitions)
        (l.is_global || i) && e.push(l);
    for (var r = t.first; r !== null; ) {
      var s = r.next, n = (r.f & hr) !== 0 || (r.f & Ee) !== 0;
      Gi(r, e, n ? i : false), r = s;
    }
  }
}
function Hi(t) {
  throw new Error("https://svelte.dev/e/lifecycle_outside_component");
}
let U = null;
function ui(t) {
  U = t;
}
function ji(t, e = false, i) {
  U = {
    p: U,
    c: null,
    e: null,
    m: false,
    s: t,
    x: null,
    l: null
  };
}
function Yi(t) {
  const e = U;
  if (e !== null) {
    t !== void 0 && (e.x = t);
    const l = e.e;
    if (l !== null) {
      var i = R, r = k;
      e.e = null;
      try {
        for (var s = 0; s < l.length; s++) {
          var n = l[s];
          xe(n.effect), Ce(n.reaction), ti(n.fn);
        }
      } finally {
        xe(i), Ce(r);
      }
    }
    U = e.p, e.m = true;
  }
  return t || /** @type {T} */
  {};
}
function Xi() {
  return true;
}
const ns = ["touchstart", "touchmove"];
function os(t) {
  return ns.includes(t);
}
function as(t) {
  var e = k, i = R;
  Ce(null), xe(null);
  try {
    return t();
  } finally {
    Ce(e), xe(i);
  }
}
const Zi = /* @__PURE__ */ new Set(), qt = /* @__PURE__ */ new Set();
function ls(t, e, i, r = {}) {
  function s(n) {
    if (r.capture || Qe.call(e, n), !n.cancelBubble)
      return as(() => i == null ? void 0 : i.call(this, n));
  }
  return t.startsWith("pointer") || t.startsWith("touch") || t === "wheel" ? Xt(() => {
    e.addEventListener(t, s, r);
  }) : e.addEventListener(t, s, r), s;
}
function ut(t, e, i, r, s) {
  var n = { capture: r, passive: s }, l = ls(t, e, i, n);
  (e === document.body || e === window || e === document) && Yr(() => {
    e.removeEventListener(t, l, n);
  });
}
function ds(t) {
  for (var e = 0; e < t.length; e++)
    Zi.add(t[e]);
  for (var i of qt)
    i(t);
}
function Qe(t) {
  var _a2;
  var e = this, i = (
    /** @type {Node} */
    e.ownerDocument
  ), r = t.type, s = ((_a2 = t.composedPath) == null ? void 0 : _a2.call(t)) || [], n = (
    /** @type {null | Element} */
    s[0] || t.target
  ), l = 0, c = t.__root;
  if (c) {
    var f = s.indexOf(c);
    if (f !== -1 && (e === document || e === /** @type {any} */
    window)) {
      t.__root = e;
      return;
    }
    var h = s.indexOf(e);
    if (h === -1)
      return;
    f <= h && (l = f);
  }
  if (n = /** @type {Element} */
  s[l] || t.target, n !== e) {
    yt(t, "currentTarget", {
      configurable: true,
      get() {
        return n || i;
      }
    });
    var m = k, p = R;
    Ce(null), xe(null);
    try {
      for (var o, u = []; n !== null; ) {
        var a = n.assignedSlot || n.parentNode || /** @type {any} */
        n.host || null;
        try {
          var d = n["__" + r];
          if (d !== void 0 && (!/** @type {any} */
          n.disabled || // DOM could've been updated already by the time this is reached, so we check this as well
          // -> the target could not have been disabled because it emits the event in the first place
          t.target === n))
            if (xi(d)) {
              var [b, ...O] = d;
              b.apply(n, [t, ...O]);
            } else
              d.call(n, t);
        } catch (A) {
          o ? u.push(A) : o = A;
        }
        if (t.cancelBubble || a === e || a === null)
          break;
        n = a;
      }
      if (o) {
        for (let A of u)
          queueMicrotask(() => {
            throw A;
          });
        throw o;
      }
    } finally {
      t.__root = e, delete t.currentTarget, Ce(m), xe(p);
    }
  }
}
function us(t) {
  var e = document.createElement("template");
  return e.innerHTML = t, e.content;
}
function Gt(t, e) {
  var i = (
    /** @type {Effect} */
    R
  );
  i.nodes_start === null && (i.nodes_start = t, i.nodes_end = e);
}
// @__NO_SIDE_EFFECTS__
function cs(t, e) {
  var i = (e & lr) !== 0, r, s = !t.startsWith("<!>");
  return () => {
    if (J)
      return Gt(z, null), z;
    r === void 0 && (r = us(s ? t : "<!>" + t), r = /** @type {Node} */
    /* @__PURE__ */ xt(r));
    var n = (
      /** @type {TemplateNode} */
      i || Li ? document.importNode(r, true) : r.cloneNode(true)
    );
    return Gt(n, n), n;
  };
}
function Qi(t, e) {
  if (J) {
    R.nodes_end = z, $i();
    return;
  }
  t !== null && t.before(
    /** @type {Node} */
    e
  );
}
function Ji(t, e) {
  return er(t, e);
}
function hs(t, e) {
  Vt(), e.intro = e.intro ?? false;
  const i = e.target, r = J, s = z;
  try {
    for (var n = (
      /** @type {TemplateNode} */
      /* @__PURE__ */ xt(i)
    ); n && (n.nodeType !== 8 || /** @type {Comment} */
    n.data !== dr); )
      n = /** @type {TemplateNode} */
      /* @__PURE__ */ Tt(n);
    if (!n)
      throw tt;
    dt(true), Ct(
      /** @type {Comment} */
      n
    ), $i();
    const l = er(t, { ...e, anchor: n });
    if (z === null || z.nodeType !== 8 || /** @type {Comment} */
    z.data !== ur)
      throw Zt(), tt;
    return dt(false), /**  @type {Exports} */
    l;
  } catch (l) {
    if (l === tt)
      return e.recover === false && Rr(), Vt(), Nr(i), dt(false), Ji(t, e);
    throw l;
  } finally {
    dt(r), Ct(s);
  }
}
const Fe = /* @__PURE__ */ new Map();
function er(t, { target: e, anchor: i, props: r = {}, events: s, context: n, intro: l = true }) {
  Vt();
  var c = /* @__PURE__ */ new Set(), f = (p) => {
    for (var o = 0; o < p.length; o++) {
      var u = p[o];
      if (!c.has(u)) {
        c.add(u);
        var a = os(u);
        e.addEventListener(u, Qe, { passive: a });
        var d = Fe.get(u);
        d === void 0 ? (document.addEventListener(u, Qe, { passive: a }), Fe.set(u, 1)) : Fe.set(u, d + 1);
      }
    }
  };
  f(vr(Zi)), qt.add(f);
  var h = void 0, m = Qr(() => {
    var p = i ?? e.appendChild(Fi());
    return ts(() => {
      if (n) {
        ji({});
        var o = (
          /** @type {ComponentContext} */
          U
        );
        o.c = n;
      }
      s && (r.$$events = s), J && Gt(
        /** @type {TemplateNode} */
        p,
        null
      ), h = t(p, r) || {}, J && (R.nodes_end = z), n && Yi();
    }), () => {
      var _a2;
      for (var o of c) {
        e.removeEventListener(o, Qe);
        var u = (
          /** @type {number} */
          Fe.get(o)
        );
        --u === 0 ? (document.removeEventListener(o, Qe), Fe.delete(o)) : Fe.set(o, u);
      }
      qt.delete(f), p !== i && ((_a2 = p.parentNode) == null ? void 0 : _a2.removeChild(p));
    };
  });
  return Ht.set(h, m), h;
}
let Ht = /* @__PURE__ */ new WeakMap();
function fs(t, e) {
  const i = Ht.get(t);
  return i ? (Ht.delete(t), i(e)) : Promise.resolve();
}
function ps(t, e) {
  Xt(() => {
    var i = t.getRootNode(), r = (
      /** @type {ShadowRoot} */
      i.host ? (
        /** @type {ShadowRoot} */
        i
      ) : (
        /** @type {Document} */
        i.head ?? /** @type {Document} */
        i.ownerDocument.head
      )
    );
    if (!r.querySelector("#" + e.hash)) {
      const s = document.createElement("style");
      s.id = e.hash, s.textContent = e.code, r.appendChild(s);
    }
  });
}
const ci = [...` 	
\r\f\xA0\v\uFEFF`];
function bs(t, e, i) {
  var r = t == null ? "" : "" + t;
  if (r = r ? r + " " + e : e, i) {
    for (var s in i)
      if (i[s])
        r = r ? r + " " + s : s;
      else if (r.length)
        for (var n = s.length, l = 0; (l = r.indexOf(s, l)) >= 0; ) {
          var c = l + n;
          (l === 0 || ci.includes(r[l - 1])) && (c === r.length || ci.includes(r[c])) ? r = (l === 0 ? "" : r.substring(0, l)) + r.substring(c + 1) : l = c;
        }
  }
  return r === "" ? null : r;
}
function vs(t, e, i, r, s, n) {
  var l = t.__className;
  if (J || l !== i) {
    var c = bs(i, r, n);
    (!J || c !== t.getAttribute("class")) && (c == null ? t.removeAttribute("class") : t.className = c), t.__className = i;
  } else if (n)
    for (var f in n) {
      var h = !!n[f];
      (s == null || h !== !!s[f]) && t.classList.toggle(f, h);
    }
  return n;
}
function hi(t, e, i, r) {
  var s = t.__attributes ?? (t.__attributes = {});
  J && (s[e] = t.getAttribute(e)), s[e] !== (s[e] = i) && ("__styles" in t && (t.__styles = {}), i == null ? t.removeAttribute(e) : typeof i != "string" && ms(t).includes(e) ? t[e] = i : t.setAttribute(e, i));
}
var fi = /* @__PURE__ */ new Map();
function ms(t) {
  var e = fi.get(t.nodeName);
  if (e) return e;
  fi.set(t.nodeName, e = []);
  for (var i, r = t, s = Element.prototype; s !== r; ) {
    i = mr(r);
    for (var n in i)
      i[n].set && e.push(n);
    r = _i(r);
  }
  return e;
}
function pi(t, e) {
  return t === e || (t == null ? void 0 : t[ct]) === e;
}
function Ut(t = {}, e, i, r) {
  return ti(() => {
    var s, n;
    return Wi(() => {
      s = n, n = [], $t(() => {
        t !== i(...n) && (e(t, ...n), s && pi(i(...s), t) && e(null, ...s));
      });
    }), () => {
      Xt(() => {
        n && pi(i(...n), t) && e(null, ...n);
      });
    };
  }), t;
}
function tr(t) {
  U === null && Hi(), Xr(() => {
    const e = $t(t);
    if (typeof e == "function") return (
      /** @type {() => void} */
      e
    );
  });
}
function ws(t) {
  U === null && Hi(), tr(() => () => $t(t));
}
function Ze(t, e, i, r) {
  var s;
  s = /** @type {V} */
  t[e];
  var n = (
    /** @type {V} */
    r
  ), l = true, c = false, f = () => (c = true, l && (l = false, n = /** @type {V} */
  r), n);
  s === void 0 && r !== void 0 && (s = f());
  var h;
  h = () => {
    var u = (
      /** @type {V} */
      t[e]
    );
    return u === void 0 ? f() : (l = true, c = false, u);
  };
  var m = false, p = /* @__PURE__ */ Ri(s), o = /* @__PURE__ */ Ti(() => {
    var u = h(), a = B(p);
    return m ? (m = false, a) : p.v = u;
  });
  return function(u, a) {
    if (arguments.length > 0) {
      const d = a ? B(o) : u;
      return o.equals(d) || (m = true, V(p, d), c && n !== void 0 && (n = d), $t(() => B(o))), u;
    }
    return B(o);
  };
}
function gs(t) {
  return new ys(t);
}
class ys {
  /**
   * @param {ComponentConstructorOptions & {
   *  component: any;
   * }} options
   */
  constructor(e) {
    /** @type {any} */
    __privateAdd(this, _t2);
    /** @type {Record<string, any>} */
    __privateAdd(this, _e2);
    var _a2;
    var i = /* @__PURE__ */ new Map(), r = (n, l) => {
      var c = /* @__PURE__ */ Ri(l);
      return i.set(n, c), c;
    };
    const s = new Proxy(
      { ...e.props || {}, $$events: {} },
      {
        get(n, l) {
          return B(i.get(l) ?? r(l, Reflect.get(n, l)));
        },
        has(n, l) {
          return l === pr ? true : (B(i.get(l) ?? r(l, Reflect.get(n, l))), Reflect.has(n, l));
        },
        set(n, l, c) {
          return V(i.get(l) ?? r(l, c), c), Reflect.set(n, l, c);
        }
      }
    );
    __privateSet(this, _e2, (e.hydrate ? hs : Ji)(e.component, {
      target: e.target,
      anchor: e.anchor,
      props: s,
      context: e.context,
      intro: e.intro ?? false,
      recover: e.recover
    })), (!((_a2 = e == null ? void 0 : e.props) == null ? void 0 : _a2.$$host) || e.sync === false) && Ne(), __privateSet(this, _t2, s.$$events);
    for (const n of Object.keys(__privateGet(this, _e2)))
      n === "$set" || n === "$destroy" || n === "$on" || yt(this, n, {
        get() {
          return __privateGet(this, _e2)[n];
        },
        /** @param {any} value */
        set(l) {
          __privateGet(this, _e2)[n] = l;
        },
        enumerable: true
      });
    __privateGet(this, _e2).$set = /** @param {Record<string, any>} next */
    (n) => {
      Object.assign(s, n);
    }, __privateGet(this, _e2).$destroy = () => {
      fs(__privateGet(this, _e2));
    };
  }
  /** @param {Record<string, any>} props */
  $set(e) {
    __privateGet(this, _e2).$set(e);
  }
  /**
   * @param {string} event
   * @param {(...args: any[]) => any} callback
   * @returns {any}
   */
  $on(e, i) {
    __privateGet(this, _t2)[e] = __privateGet(this, _t2)[e] || [];
    const r = (...s) => i.call(this, ...s);
    return __privateGet(this, _t2)[e].push(r), () => {
      __privateGet(this, _t2)[e] = __privateGet(this, _t2)[e].filter(
        /** @param {any} fn */
        (s) => s !== r
      );
    };
  }
  $destroy() {
    __privateGet(this, _e2).$destroy();
  }
}
_t2 = new WeakMap();
_e2 = new WeakMap();
let ir;
typeof HTMLElement == "function" && (ir = class extends HTMLElement {
  /**
   * @param {*} $$componentCtor
   * @param {*} $$slots
   * @param {*} use_shadow_dom
   */
  constructor(t, e, i) {
    super();
    /** The Svelte component constructor */
    __publicField(this, "$$ctor");
    /** Slots */
    __publicField(this, "$$s");
    /** @type {any} The Svelte component instance */
    __publicField(this, "$$c");
    /** Whether or not the custom element is connected */
    __publicField(this, "$$cn", false);
    /** @type {Record<string, any>} Component props data */
    __publicField(this, "$$d", {});
    /** `true` if currently in the process of reflecting component props back to attributes */
    __publicField(this, "$$r", false);
    /** @type {Record<string, CustomElementPropDefinition>} Props definition (name, reflected, type etc) */
    __publicField(this, "$$p_d", {});
    /** @type {Record<string, EventListenerOrEventListenerObject[]>} Event listeners */
    __publicField(this, "$$l", {});
    /** @type {Map<EventListenerOrEventListenerObject, Function>} Event listener unsubscribe functions */
    __publicField(this, "$$l_u", /* @__PURE__ */ new Map());
    /** @type {any} The managed render effect for reflecting attributes */
    __publicField(this, "$$me");
    this.$$ctor = t, this.$$s = e, i && this.attachShadow({ mode: "open" });
  }
  /**
   * @param {string} type
   * @param {EventListenerOrEventListenerObject} listener
   * @param {boolean | AddEventListenerOptions} [options]
   */
  addEventListener(t, e, i) {
    if (this.$$l[t] = this.$$l[t] || [], this.$$l[t].push(e), this.$$c) {
      const r = this.$$c.$on(t, e);
      this.$$l_u.set(e, r);
    }
    super.addEventListener(t, e, i);
  }
  /**
   * @param {string} type
   * @param {EventListenerOrEventListenerObject} listener
   * @param {boolean | AddEventListenerOptions} [options]
   */
  removeEventListener(t, e, i) {
    if (super.removeEventListener(t, e, i), this.$$c) {
      const r = this.$$l_u.get(e);
      r && (r(), this.$$l_u.delete(e));
    }
  }
  async connectedCallback() {
    if (this.$$cn = true, !this.$$c) {
      let t = function(r) {
        return (s) => {
          const n = document.createElement("slot");
          r !== "default" && (n.name = r), Qi(s, n);
        };
      };
      if (await Promise.resolve(), !this.$$cn || this.$$c)
        return;
      const e = {}, i = Cs(this);
      for (const r of this.$$s)
        r in i && (r === "default" && !this.$$d.children ? (this.$$d.children = t(r), e.default = true) : e[r] = t(r));
      for (const r of this.attributes) {
        const s = this.$$g_p(r.name);
        s in this.$$d || (this.$$d[s] = pt(s, r.value, this.$$p_d, "toProp"));
      }
      for (const r in this.$$p_d)
        !(r in this.$$d) && this[r] !== void 0 && (this.$$d[r] = this[r], delete this[r]);
      this.$$c = gs({
        component: this.$$ctor,
        target: this.shadowRoot || this,
        props: {
          ...this.$$d,
          $$slots: e,
          $$host: this
        }
      }), this.$$me = Zr(() => {
        Wi(() => {
          var _a2;
          this.$$r = true;
          for (const r of gt(this.$$c)) {
            if (!((_a2 = this.$$p_d[r]) == null ? void 0 : _a2.reflect)) continue;
            this.$$d[r] = this.$$c[r];
            const s = pt(
              r,
              this.$$d[r],
              this.$$p_d,
              "toAttribute"
            );
            s == null ? this.removeAttribute(this.$$p_d[r].attribute || r) : this.setAttribute(this.$$p_d[r].attribute || r, s);
          }
          this.$$r = false;
        });
      });
      for (const r in this.$$l)
        for (const s of this.$$l[r]) {
          const n = this.$$c.$on(r, s);
          this.$$l_u.set(s, n);
        }
      this.$$l = {};
    }
  }
  // We don't need this when working within Svelte code, but for compatibility of people using this outside of Svelte
  // and setting attributes through setAttribute etc, this is helpful
  /**
   * @param {string} attr
   * @param {string} _oldValue
   * @param {string} newValue
   */
  attributeChangedCallback(t, e, i) {
    var _a2;
    this.$$r || (t = this.$$g_p(t), this.$$d[t] = pt(t, i, this.$$p_d, "toProp"), (_a2 = this.$$c) == null ? void 0 : _a2.$set({ [t]: this.$$d[t] }));
  }
  disconnectedCallback() {
    this.$$cn = false, Promise.resolve().then(() => {
      !this.$$cn && this.$$c && (this.$$c.$destroy(), this.$$me(), this.$$c = void 0);
    });
  }
  /**
   * @param {string} attribute_name
   */
  $$g_p(t) {
    return gt(this.$$p_d).find(
      (e) => this.$$p_d[e].attribute === t || !this.$$p_d[e].attribute && e.toLowerCase() === t
    ) || t;
  }
});
function pt(t, e, i, r) {
  var _a2;
  const s = (_a2 = i[t]) == null ? void 0 : _a2.type;
  if (e = s === "Boolean" && typeof e != "boolean" ? e != null : e, !r || !i[t])
    return e;
  if (r === "toAttribute")
    switch (s) {
      case "Object":
      case "Array":
        return e == null ? null : JSON.stringify(e);
      case "Boolean":
        return e ? "" : null;
      case "Number":
        return e ?? null;
      default:
        return e;
    }
  else
    switch (s) {
      case "Object":
      case "Array":
        return e && JSON.parse(e);
      case "Boolean":
        return e;
      // conversion already handled above
      case "Number":
        return e != null ? +e : e;
      default:
        return e;
    }
}
function Cs(t) {
  const e = {};
  return t.childNodes.forEach((i) => {
    e[
      /** @type {Element} node */
      i.slot || "default"
    ] = true;
  }), e;
}
function xs(t, e, i, r, s, n) {
  let l = class extends ir {
    constructor() {
      super(t, i, s), this.$$p_d = e;
    }
    static get observedAttributes() {
      return gt(e).map(
        (c) => (e[c].attribute || c).toLowerCase()
      );
    }
  };
  return gt(e).forEach((c) => {
    yt(l.prototype, c, {
      get() {
        return this.$$c && c in this.$$c ? this.$$c[c] : this.$$d[c];
      },
      set(f) {
        var _a2;
        f = pt(c, f, e), this.$$d[c] = f;
        var h = this.$$c;
        if (h) {
          var m = (_a2 = Ue(h, c)) == null ? void 0 : _a2.get;
          m ? h[c] = f : h.$set({ [c]: f });
        }
      }
    });
  }), r.forEach((c) => {
    yt(l.prototype, c, {
      get() {
        var _a2;
        return (_a2 = this.$$c) == null ? void 0 : _a2[c];
      }
    });
  }), n && (l = n(l)), t.element = /** @type {any} */
  l, l;
}
class _s {
  constructor() {
    __publicField(this, "verbose", false);
  }
  info(e) {
    this.verbose && console.log(e);
  }
  error(e, i) {
    this.verbose && console.error(e, i);
  }
}
const M = new _s();
function Es(t) {
  return t && t.__esModule && Object.prototype.hasOwnProperty.call(t, "default") ? t.default : t;
}
var Je = { exports: {} }, ks = Je.exports, bi;
function Ss() {
  return bi || (bi = 1, (function(t, e) {
    (function(i, r) {
      var s = "1.0.41", n = "", l = "?", c = "function", f = "undefined", h = "object", m = "string", p = "major", o = "model", u = "name", a = "type", d = "vendor", b = "version", O = "architecture", A = "console", g = "mobile", w = "tablet", L = "smarttv", F = "wearable", pe = "embedded", be = 500, ee = "Amazon", le = "Apple", nt = "ASUS", ot = "BlackBerry", Oe = "Browser", te = "Chrome", Lt = "Edge", Ae = "Firefox", $e = "Google", at = "Honor", We = "Huawei", Pt = "Lenovo", Le = "LG", Ke = "Microsoft", Ve = "Motorola", qe = "Nvidia", Ge = "OnePlus", Se = "Opera", He = "OPPO", ie = "Samsung", je = "Sharp", ve = "Sony", me = "Xiaomi", de = "Zebra", Ye = "Facebook", Pe = "Chromium OS", G = "Mac OS", v = " Browser", D = function(x, _) {
        var C = {};
        for (var S in x)
          _[S] && _[S].length % 2 === 0 ? C[S] = _[S].concat(x[S]) : C[S] = x[S];
        return C;
      }, $ = function(x) {
        for (var _ = {}, C = 0; C < x.length; C++)
          _[x[C].toUpperCase()] = x[C];
        return _;
      }, T = function(x, _) {
        return typeof x === m ? P(_).indexOf(P(x)) !== -1 : false;
      }, P = function(x) {
        return x.toLowerCase();
      }, Y = function(x) {
        return typeof x === m ? x.replace(/[^\d\.]/g, n).split(".")[0] : r;
      }, re = function(x, _) {
        if (typeof x === m)
          return x = x.replace(/^\s\s*/, n), typeof _ === f ? x : x.substring(0, be);
      }, we = function(x, _) {
        for (var C = 0, S, ue, se, E, y, ne; C < _.length && !y; ) {
          var Mt = _[C], si = _[C + 1];
          for (S = ue = 0; S < Mt.length && !y && Mt[S]; )
            if (y = Mt[S++].exec(x), y)
              for (se = 0; se < si.length; se++)
                ne = y[++ue], E = si[se], typeof E === h && E.length > 0 ? E.length === 2 ? typeof E[1] == c ? this[E[0]] = E[1].call(this, ne) : this[E[0]] = E[1] : E.length === 3 ? typeof E[1] === c && !(E[1].exec && E[1].test) ? this[E[0]] = ne ? E[1].call(this, ne, E[2]) : r : this[E[0]] = ne ? ne.replace(E[1], E[2]) : r : E.length === 4 && (this[E[0]] = ne ? E[3].call(this, ne.replace(E[1], E[2])) : r) : this[E] = ne || r;
          C += 2;
        }
      }, Xe = function(x, _) {
        for (var C in _)
          if (typeof _[C] === h && _[C].length > 0) {
            for (var S = 0; S < _[C].length; S++)
              if (T(_[C][S], x))
                return C === l ? r : C;
          } else if (T(_[C], x))
            return C === l ? r : C;
        return _.hasOwnProperty("*") ? _["*"] : x;
      }, ar = {
        "1.0": "/8",
        "1.2": "/1",
        "1.3": "/3",
        "2.0": "/412",
        "2.0.2": "/416",
        "2.0.3": "/417",
        "2.0.4": "/419",
        "?": "/"
      }, ii = {
        ME: "4.90",
        "NT 3.11": "NT3.51",
        "NT 4.0": "NT4.0",
        2e3: "NT 5.0",
        XP: ["NT 5.1", "NT 5.2"],
        Vista: "NT 6.0",
        7: "NT 6.1",
        8: "NT 6.2",
        "8.1": "NT 6.3",
        10: ["NT 6.4", "NT 10.0"],
        RT: "ARM"
      }, ri = {
        browser: [
          [
            /\b(?:crmo|crios)\/([\w\.]+)/i
            // Chrome for Android/iOS
          ],
          [b, [u, "Chrome"]],
          [
            /edg(?:e|ios|a)?\/([\w\.]+)/i
            // Microsoft Edge
          ],
          [b, [u, "Edge"]],
          [
            // Presto based
            /(opera mini)\/([-\w\.]+)/i,
            // Opera Mini
            /(opera [mobiletab]{3,6})\b.+version\/([-\w\.]+)/i,
            // Opera Mobi/Tablet
            /(opera)(?:.+version\/|[\/ ]+)([\w\.]+)/i
            // Opera
          ],
          [u, b],
          [
            /opios[\/ ]+([\w\.]+)/i
            // Opera mini on iphone >= 8.0
          ],
          [b, [u, Se + " Mini"]],
          [
            /\bop(?:rg)?x\/([\w\.]+)/i
            // Opera GX
          ],
          [b, [u, Se + " GX"]],
          [
            /\bopr\/([\w\.]+)/i
            // Opera Webkit
          ],
          [b, [u, Se]],
          [
            // Mixed
            /\bb[ai]*d(?:uhd|[ub]*[aekoprswx]{5,6})[\/ ]?([\w\.]+)/i
            // Baidu
          ],
          [b, [u, "Baidu"]],
          [
            /\b(?:mxbrowser|mxios|myie2)\/?([-\w\.]*)\b/i
            // Maxthon
          ],
          [b, [u, "Maxthon"]],
          [
            /(kindle)\/([\w\.]+)/i,
            // Kindle
            /(lunascape|maxthon|netfront|jasmine|blazer|sleipnir)[\/ ]?([\w\.]*)/i,
            // Lunascape/Maxthon/Netfront/Jasmine/Blazer/Sleipnir
            // Trident based
            /(avant|iemobile|slim(?:browser|boat|jet))[\/ ]?([\d\.]*)/i,
            // Avant/IEMobile/SlimBrowser/SlimBoat/Slimjet
            /(?:ms|\()(ie) ([\w\.]+)/i,
            // Internet Explorer
            // Blink/Webkit/KHTML based                                         // Flock/RockMelt/Midori/Epiphany/Silk/Skyfire/Bolt/Iron/Iridium/PhantomJS/Bowser/QupZilla/Falkon
            /(flock|rockmelt|midori|epiphany|silk|skyfire|ovibrowser|bolt|iron|vivaldi|iridium|phantomjs|bowser|qupzilla|falkon|rekonq|puffin|brave|whale(?!.+naver)|qqbrowserlite|duckduckgo|klar|helio|(?=comodo_)?dragon)\/([-\w\.]+)/i,
            // Rekonq/Puffin/Brave/Whale/QQBrowserLite/QQ//Vivaldi/DuckDuckGo/Klar/Helio/Dragon
            /(heytap|ovi|115)browser\/([\d\.]+)/i,
            // HeyTap/Ovi/115
            /(weibo)__([\d\.]+)/i
            // Weibo
          ],
          [u, b],
          [
            /quark(?:pc)?\/([-\w\.]+)/i
            // Quark
          ],
          [b, [u, "Quark"]],
          [
            /\bddg\/([\w\.]+)/i
            // DuckDuckGo
          ],
          [b, [u, "DuckDuckGo"]],
          [
            /(?:\buc? ?browser|(?:juc.+)ucweb)[\/ ]?([\w\.]+)/i
            // UCBrowser
          ],
          [b, [u, "UC" + Oe]],
          [
            /microm.+\bqbcore\/([\w\.]+)/i,
            // WeChat Desktop for Windows Built-in Browser
            /\bqbcore\/([\w\.]+).+microm/i,
            /micromessenger\/([\w\.]+)/i
            // WeChat
          ],
          [b, [u, "WeChat"]],
          [
            /konqueror\/([\w\.]+)/i
            // Konqueror
          ],
          [b, [u, "Konqueror"]],
          [
            /trident.+rv[: ]([\w\.]{1,9})\b.+like gecko/i
            // IE11
          ],
          [b, [u, "IE"]],
          [
            /ya(?:search)?browser\/([\w\.]+)/i
            // Yandex
          ],
          [b, [u, "Yandex"]],
          [
            /slbrowser\/([\w\.]+)/i
            // Smart Lenovo Browser
          ],
          [b, [u, "Smart Lenovo " + Oe]],
          [
            /(avast|avg)\/([\w\.]+)/i
            // Avast/AVG Secure Browser
          ],
          [[u, /(.+)/, "$1 Secure " + Oe], b],
          [
            /\bfocus\/([\w\.]+)/i
            // Firefox Focus
          ],
          [b, [u, Ae + " Focus"]],
          [
            /\bopt\/([\w\.]+)/i
            // Opera Touch
          ],
          [b, [u, Se + " Touch"]],
          [
            /coc_coc\w+\/([\w\.]+)/i
            // Coc Coc Browser
          ],
          [b, [u, "Coc Coc"]],
          [
            /dolfin\/([\w\.]+)/i
            // Dolphin
          ],
          [b, [u, "Dolphin"]],
          [
            /coast\/([\w\.]+)/i
            // Opera Coast
          ],
          [b, [u, Se + " Coast"]],
          [
            /miuibrowser\/([\w\.]+)/i
            // MIUI Browser
          ],
          [b, [u, "MIUI" + v]],
          [
            /fxios\/([\w\.-]+)/i
            // Firefox for iOS
          ],
          [b, [u, Ae]],
          [
            /\bqihoobrowser\/?([\w\.]*)/i
            // 360
          ],
          [b, [u, "360"]],
          [
            /\b(qq)\/([\w\.]+)/i
            // QQ
          ],
          [[u, /(.+)/, "$1Browser"], b],
          [
            /(oculus|sailfish|huawei|vivo|pico)browser\/([\w\.]+)/i
          ],
          [[u, /(.+)/, "$1" + v], b],
          [
            // Oculus/Sailfish/HuaweiBrowser/VivoBrowser/PicoBrowser
            /samsungbrowser\/([\w\.]+)/i
            // Samsung Internet
          ],
          [b, [u, ie + " Internet"]],
          [
            /metasr[\/ ]?([\d\.]+)/i
            // Sogou Explorer
          ],
          [b, [u, "Sogou Explorer"]],
          [
            /(sogou)mo\w+\/([\d\.]+)/i
            // Sogou Mobile
          ],
          [[u, "Sogou Mobile"], b],
          [
            /(electron)\/([\w\.]+) safari/i,
            // Electron-based App
            /(tesla)(?: qtcarbrowser|\/(20\d\d\.[-\w\.]+))/i,
            // Tesla
            /m?(qqbrowser|2345(?=browser|chrome|explorer))\w*[\/ ]?v?([\w\.]+)/i
            // QQ/2345
          ],
          [u, b],
          [
            /(lbbrowser|rekonq)/i,
            // LieBao Browser/Rekonq
            /\[(linkedin)app\]/i
            // LinkedIn App for iOS & Android
          ],
          [u],
          [
            /ome\/([\w\.]+) \w* ?(iron) saf/i,
            // Iron
            /ome\/([\w\.]+).+qihu (360)[es]e/i
            // 360
          ],
          [b, u],
          [
            // WebView
            /((?:fban\/fbios|fb_iab\/fb4a)(?!.+fbav)|;fbav\/([\w\.]+);)/i
            // Facebook App for iOS & Android
          ],
          [[u, Ye], b],
          [
            /(Klarna)\/([\w\.]+)/i,
            // Klarna Shopping Browser for iOS & Android
            /(kakao(?:talk|story))[\/ ]([\w\.]+)/i,
            // Kakao App
            /(naver)\(.*?(\d+\.[\w\.]+).*\)/i,
            // Naver InApp
            /(daum)apps[\/ ]([\w\.]+)/i,
            // Daum App
            /safari (line)\/([\w\.]+)/i,
            // Line App for iOS
            /\b(line)\/([\w\.]+)\/iab/i,
            // Line App for Android
            /(alipay)client\/([\w\.]+)/i,
            // Alipay
            /(twitter)(?:and| f.+e\/([\w\.]+))/i,
            // Twitter
            /(chromium|instagram|snapchat)[\/ ]([-\w\.]+)/i
            // Chromium/Instagram/Snapchat
          ],
          [u, b],
          [
            /\bgsa\/([\w\.]+) .*safari\//i
            // Google Search Appliance on iOS
          ],
          [b, [u, "GSA"]],
          [
            /musical_ly(?:.+app_?version\/|_)([\w\.]+)/i
            // TikTok
          ],
          [b, [u, "TikTok"]],
          [
            /headlesschrome(?:\/([\w\.]+)| )/i
            // Chrome Headless
          ],
          [b, [u, te + " Headless"]],
          [
            / wv\).+(chrome)\/([\w\.]+)/i
            // Chrome WebView
          ],
          [[u, te + " WebView"], b],
          [
            /droid.+ version\/([\w\.]+)\b.+(?:mobile safari|safari)/i
            // Android Browser
          ],
          [b, [u, "Android " + Oe]],
          [
            /(chrome|omniweb|arora|[tizenoka]{5} ?browser)\/v?([\w\.]+)/i
            // Chrome/OmniWeb/Arora/Tizen/Nokia
          ],
          [u, b],
          [
            /version\/([\w\.\,]+) .*mobile\/\w+ (safari)/i
            // Mobile Safari
          ],
          [b, [u, "Mobile Safari"]],
          [
            /version\/([\w(\.|\,)]+) .*(mobile ?safari|safari)/i
            // Safari & Safari Mobile
          ],
          [b, u],
          [
            /webkit.+?(mobile ?safari|safari)(\/[\w\.]+)/i
            // Safari < 3.0
          ],
          [u, [b, Xe, ar]],
          [
            /(webkit|khtml)\/([\w\.]+)/i
          ],
          [u, b],
          [
            // Gecko based
            /(navigator|netscape\d?)\/([-\w\.]+)/i
            // Netscape
          ],
          [[u, "Netscape"], b],
          [
            /(wolvic|librewolf)\/([\w\.]+)/i
            // Wolvic/LibreWolf
          ],
          [u, b],
          [
            /mobile vr; rv:([\w\.]+)\).+firefox/i
            // Firefox Reality
          ],
          [b, [u, Ae + " Reality"]],
          [
            /ekiohf.+(flow)\/([\w\.]+)/i,
            // Flow
            /(swiftfox)/i,
            // Swiftfox
            /(icedragon|iceweasel|camino|chimera|fennec|maemo browser|minimo|conkeror)[\/ ]?([\w\.\+]+)/i,
            // IceDragon/Iceweasel/Camino/Chimera/Fennec/Maemo/Minimo/Conkeror
            /(seamonkey|k-meleon|icecat|iceape|firebird|phoenix|palemoon|basilisk|waterfox)\/([-\w\.]+)$/i,
            // Firefox/SeaMonkey/K-Meleon/IceCat/IceApe/Firebird/Phoenix
            /(firefox)\/([\w\.]+)/i,
            // Other Firefox-based
            /(mozilla)\/([\w\.]+) .+rv\:.+gecko\/\d+/i,
            // Mozilla
            // Other
            /(amaya|dillo|doris|icab|ladybird|lynx|mosaic|netsurf|obigo|polaris|w3m|(?:go|ice|up)[\. ]?browser)[-\/ ]?v?([\w\.]+)/i,
            // Polaris/Lynx/Dillo/iCab/Doris/Amaya/w3m/NetSurf/Obigo/Mosaic/Go/ICE/UP.Browser/Ladybird
            /\b(links) \(([\w\.]+)/i
            // Links
          ],
          [u, [b, /_/g, "."]],
          [
            /(cobalt)\/([\w\.]+)/i
            // Cobalt
          ],
          [u, [b, /master.|lts./, ""]]
        ],
        cpu: [
          [
            /\b((amd|x|x86[-_]?|wow|win)64)\b/i
            // AMD64 (x64)
          ],
          [[O, "amd64"]],
          [
            /(ia32(?=;))/i,
            // IA32 (quicktime)
            /\b((i[346]|x)86)(pc)?\b/i
            // IA32 (x86)
          ],
          [[O, "ia32"]],
          [
            /\b(aarch64|arm(v?[89]e?l?|_?64))\b/i
            // ARM64
          ],
          [[O, "arm64"]],
          [
            /\b(arm(v[67])?ht?n?[fl]p?)\b/i
            // ARMHF
          ],
          [[O, "armhf"]],
          [
            // PocketPC mistakenly identified as PowerPC
            /( (ce|mobile); ppc;|\/[\w\.]+arm\b)/i
          ],
          [[O, "arm"]],
          [
            /((ppc|powerpc)(64)?)( mac|;|\))/i
            // PowerPC
          ],
          [[O, /ower/, n, P]],
          [
            / sun4\w[;\)]/i
            // SPARC
          ],
          [[O, "sparc"]],
          [
            /\b(avr32|ia64(?=;)|68k(?=\))|\barm(?=v([1-7]|[5-7]1)l?|;|eabi)|(irix|mips|sparc)(64)?\b|pa-risc)/i
            // IA64, 68K, ARM/64, AVR/32, IRIX/64, MIPS/64, SPARC/64, PA-RISC
          ],
          [[O, P]]
        ],
        device: [
          [
            //////////////////////////
            // MOBILES & TABLETS
            /////////////////////////
            // Samsung
            /\b(sch-i[89]0\d|shw-m380s|sm-[ptx]\w{2,4}|gt-[pn]\d{2,4}|sgh-t8[56]9|nexus 10)/i
          ],
          [o, [d, ie], [a, w]],
          [
            /\b((?:s[cgp]h|gt|sm)-(?![lr])\w+|sc[g-]?[\d]+a?|galaxy nexus)/i,
            /samsung[- ]((?!sm-[lr])[-\w]+)/i,
            /sec-(sgh\w+)/i
          ],
          [o, [d, ie], [a, g]],
          [
            // Apple
            /(?:\/|\()(ip(?:hone|od)[\w, ]*)(?:\/|;)/i
            // iPod/iPhone
          ],
          [o, [d, le], [a, g]],
          [
            /\((ipad);[-\w\),; ]+apple/i,
            // iPad
            /applecoremedia\/[\w\.]+ \((ipad)/i,
            /\b(ipad)\d\d?,\d\d?[;\]].+ios/i
          ],
          [o, [d, le], [a, w]],
          [
            /(macintosh);/i
          ],
          [o, [d, le]],
          [
            // Sharp
            /\b(sh-?[altvz]?\d\d[a-ekm]?)/i
          ],
          [o, [d, je], [a, g]],
          [
            // Honor
            /\b((?:brt|eln|hey2?|gdi|jdn)-a?[lnw]09|(?:ag[rm]3?|jdn2|kob2)-a?[lw]0[09]hn)(?: bui|\)|;)/i
          ],
          [o, [d, at], [a, w]],
          [
            /honor([-\w ]+)[;\)]/i
          ],
          [o, [d, at], [a, g]],
          [
            // Huawei
            /\b((?:ag[rs][2356]?k?|bah[234]?|bg[2o]|bt[kv]|cmr|cpn|db[ry]2?|jdn2|got|kob2?k?|mon|pce|scm|sht?|[tw]gr|vrd)-[ad]?[lw][0125][09]b?|605hw|bg2-u03|(?:gem|fdr|m2|ple|t1)-[7a]0[1-4][lu]|t1-a2[13][lw]|mediapad[\w\. ]*(?= bui|\)))\b(?!.+d\/s)/i
          ],
          [o, [d, We], [a, w]],
          [
            /(?:huawei)([-\w ]+)[;\)]/i,
            /\b(nexus 6p|\w{2,4}e?-[atu]?[ln][\dx][012359c][adn]?)\b(?!.+d\/s)/i
          ],
          [o, [d, We], [a, g]],
          [
            // Xiaomi
            /oid[^\)]+; (2[\dbc]{4}(182|283|rp\w{2})[cgl]|m2105k81a?c)(?: bui|\))/i,
            /\b((?:red)?mi[-_ ]?pad[\w- ]*)(?: bui|\))/i
            // Mi Pad tablets
          ],
          [[o, /_/g, " "], [d, me], [a, w]],
          [
            /\b(poco[\w ]+|m2\d{3}j\d\d[a-z]{2})(?: bui|\))/i,
            // Xiaomi POCO
            /\b; (\w+) build\/hm\1/i,
            // Xiaomi Hongmi 'numeric' models
            /\b(hm[-_ ]?note?[_ ]?(?:\d\w)?) bui/i,
            // Xiaomi Hongmi
            /\b(redmi[\-_ ]?(?:note|k)?[\w_ ]+)(?: bui|\))/i,
            // Xiaomi Redmi
            /oid[^\)]+; (m?[12][0-389][01]\w{3,6}[c-y])( bui|; wv|\))/i,
            // Xiaomi Redmi 'numeric' models
            /\b(mi[-_ ]?(?:a\d|one|one[_ ]plus|note lte|max|cc)?[_ ]?(?:\d?\w?)[_ ]?(?:plus|se|lite|pro)?)(?: bui|\))/i,
            // Xiaomi Mi
            / ([\w ]+) miui\/v?\d/i
          ],
          [[o, /_/g, " "], [d, me], [a, g]],
          [
            // OPPO
            /; (\w+) bui.+ oppo/i,
            /\b(cph[12]\d{3}|p(?:af|c[al]|d\w|e[ar])[mt]\d0|x9007|a101op)\b/i
          ],
          [o, [d, He], [a, g]],
          [
            /\b(opd2(\d{3}a?))(?: bui|\))/i
          ],
          [o, [d, Xe, { OnePlus: ["304", "403", "203"], "*": He }], [a, w]],
          [
            // Vivo
            /vivo (\w+)(?: bui|\))/i,
            /\b(v[12]\d{3}\w?[at])(?: bui|;)/i
          ],
          [o, [d, "Vivo"], [a, g]],
          [
            // Realme
            /\b(rmx[1-3]\d{3})(?: bui|;|\))/i
          ],
          [o, [d, "Realme"], [a, g]],
          [
            // Motorola
            /\b(milestone|droid(?:[2-4x]| (?:bionic|x2|pro|razr))?:?( 4g)?)\b[\w ]+build\//i,
            /\bmot(?:orola)?[- ](\w*)/i,
            /((?:moto(?! 360)[\w\(\) ]+|xt\d{3,4}|nexus 6)(?= bui|\)))/i
          ],
          [o, [d, Ve], [a, g]],
          [
            /\b(mz60\d|xoom[2 ]{0,2}) build\//i
          ],
          [o, [d, Ve], [a, w]],
          [
            // LG
            /((?=lg)?[vl]k\-?\d{3}) bui| 3\.[-\w; ]{10}lg?-([06cv9]{3,4})/i
          ],
          [o, [d, Le], [a, w]],
          [
            /(lm(?:-?f100[nv]?|-[\w\.]+)(?= bui|\))|nexus [45])/i,
            /\blg[-e;\/ ]+((?!browser|netcast|android tv|watch)\w+)/i,
            /\blg-?([\d\w]+) bui/i
          ],
          [o, [d, Le], [a, g]],
          [
            // Lenovo
            /(ideatab[-\w ]+|602lv|d-42a|a101lv|a2109a|a3500-hv|s[56]000|pb-6505[my]|tb-?x?\d{3,4}(?:f[cu]|xu|[av])|yt\d?-[jx]?\d+[lfmx])( bui|;|\)|\/)/i,
            /lenovo ?(b[68]0[08]0-?[hf]?|tab(?:[\w- ]+?)|tb[\w-]{6,7})( bui|;|\)|\/)/i
          ],
          [o, [d, Pt], [a, w]],
          [
            // Nokia
            /(nokia) (t[12][01])/i
          ],
          [d, o, [a, w]],
          [
            /(?:maemo|nokia).*(n900|lumia \d+|rm-\d+)/i,
            /nokia[-_ ]?(([-\w\. ]*))/i
          ],
          [[o, /_/g, " "], [a, g], [d, "Nokia"]],
          [
            // Google
            /(pixel (c|tablet))\b/i
            // Google Pixel C/Tablet
          ],
          [o, [d, $e], [a, w]],
          [
            /droid.+; (pixel[\daxl ]{0,6})(?: bui|\))/i
            // Google Pixel
          ],
          [o, [d, $e], [a, g]],
          [
            // Sony
            /droid.+; (a?\d[0-2]{2}so|[c-g]\d{4}|so[-gl]\w+|xq-a\w[4-7][12])(?= bui|\).+chrome\/(?![1-6]{0,1}\d\.))/i
          ],
          [o, [d, ve], [a, g]],
          [
            /sony tablet [ps]/i,
            /\b(?:sony)?sgp\w+(?: bui|\))/i
          ],
          [[o, "Xperia Tablet"], [d, ve], [a, w]],
          [
            // OnePlus
            / (kb2005|in20[12]5|be20[12][59])\b/i,
            /(?:one)?(?:plus)? (a\d0\d\d)(?: b|\))/i
          ],
          [o, [d, Ge], [a, g]],
          [
            // Amazon
            /(alexa)webm/i,
            /(kf[a-z]{2}wi|aeo(?!bc)\w\w)( bui|\))/i,
            // Kindle Fire without Silk / Echo Show
            /(kf[a-z]+)( bui|\)).+silk\//i
            // Kindle Fire HD
          ],
          [o, [d, ee], [a, w]],
          [
            /((?:sd|kf)[0349hijorstuw]+)( bui|\)).+silk\//i
            // Fire Phone
          ],
          [[o, /(.+)/g, "Fire Phone $1"], [d, ee], [a, g]],
          [
            // BlackBerry
            /(playbook);[-\w\),; ]+(rim)/i
            // BlackBerry PlayBook
          ],
          [o, d, [a, w]],
          [
            /\b((?:bb[a-f]|st[hv])100-\d)/i,
            /\(bb10; (\w+)/i
            // BlackBerry 10
          ],
          [o, [d, ot], [a, g]],
          [
            // Asus
            /(?:\b|asus_)(transfo[prime ]{4,10} \w+|eeepc|slider \w+|nexus 7|padfone|p00[cj])/i
          ],
          [o, [d, nt], [a, w]],
          [
            / (z[bes]6[027][012][km][ls]|zenfone \d\w?)\b/i
          ],
          [o, [d, nt], [a, g]],
          [
            // HTC
            /(nexus 9)/i
            // HTC Nexus 9
          ],
          [o, [d, "HTC"], [a, w]],
          [
            /(htc)[-;_ ]{1,2}([\w ]+(?=\)| bui)|\w+)/i,
            // HTC
            // ZTE
            /(zte)[- ]([\w ]+?)(?: bui|\/|\))/i,
            /(alcatel|geeksphone|nexian|panasonic(?!(?:;|\.))|sony(?!-bra))[-_ ]?([-\w]*)/i
            // Alcatel/GeeksPhone/Nexian/Panasonic/Sony
          ],
          [d, [o, /_/g, " "], [a, g]],
          [
            // TCL
            /droid [\w\.]+; ((?:8[14]9[16]|9(?:0(?:48|60|8[01])|1(?:3[27]|66)|2(?:6[69]|9[56])|466))[gqswx])\w*(\)| bui)/i
          ],
          [o, [d, "TCL"], [a, w]],
          [
            // itel
            /(itel) ((\w+))/i
          ],
          [[d, P], o, [a, Xe, { tablet: ["p10001l", "w7001"], "*": "mobile" }]],
          [
            // Acer
            /droid.+; ([ab][1-7]-?[0178a]\d\d?)/i
          ],
          [o, [d, "Acer"], [a, w]],
          [
            // Meizu
            /droid.+; (m[1-5] note) bui/i,
            /\bmz-([-\w]{2,})/i
          ],
          [o, [d, "Meizu"], [a, g]],
          [
            // Ulefone
            /; ((?:power )?armor(?:[\w ]{0,8}))(?: bui|\))/i
          ],
          [o, [d, "Ulefone"], [a, g]],
          [
            // Energizer
            /; (energy ?\w+)(?: bui|\))/i,
            /; energizer ([\w ]+)(?: bui|\))/i
          ],
          [o, [d, "Energizer"], [a, g]],
          [
            // Cat
            /; cat (b35);/i,
            /; (b15q?|s22 flip|s48c|s62 pro)(?: bui|\))/i
          ],
          [o, [d, "Cat"], [a, g]],
          [
            // Smartfren
            /((?:new )?andromax[\w- ]+)(?: bui|\))/i
          ],
          [o, [d, "Smartfren"], [a, g]],
          [
            // Nothing
            /droid.+; (a(?:015|06[35]|142p?))/i
          ],
          [o, [d, "Nothing"], [a, g]],
          [
            // Archos
            /; (x67 5g|tikeasy \w+|ac[1789]\d\w+)( b|\))/i,
            /archos ?(5|gamepad2?|([\w ]*[t1789]|hello) ?\d+[\w ]*)( b|\))/i
          ],
          [o, [d, "Archos"], [a, w]],
          [
            /archos ([\w ]+)( b|\))/i,
            /; (ac[3-6]\d\w{2,8})( b|\))/i
          ],
          [o, [d, "Archos"], [a, g]],
          [
            // MIXED
            /(imo) (tab \w+)/i,
            // IMO
            /(infinix) (x1101b?)/i
            // Infinix XPad
          ],
          [d, o, [a, w]],
          [
            /(blackberry|benq|palm(?=\-)|sonyericsson|acer|asus(?! zenw)|dell|jolla|meizu|motorola|polytron|infinix|tecno|micromax|advan)[-_ ]?([-\w]*)/i,
            // BlackBerry/BenQ/Palm/Sony-Ericsson/Acer/Asus/Dell/Meizu/Motorola/Polytron/Infinix/Tecno/Micromax/Advan
            /; (hmd|imo) ([\w ]+?)(?: bui|\))/i,
            // HMD/IMO
            /(hp) ([\w ]+\w)/i,
            // HP iPAQ
            /(microsoft); (lumia[\w ]+)/i,
            // Microsoft Lumia
            /(lenovo)[-_ ]?([-\w ]+?)(?: bui|\)|\/)/i,
            // Lenovo
            /(oppo) ?([\w ]+) bui/i
            // OPPO
          ],
          [d, o, [a, g]],
          [
            /(kobo)\s(ereader|touch)/i,
            // Kobo
            /(hp).+(touchpad(?!.+tablet)|tablet)/i,
            // HP TouchPad
            /(kindle)\/([\w\.]+)/i,
            // Kindle
            /(nook)[\w ]+build\/(\w+)/i,
            // Nook
            /(dell) (strea[kpr\d ]*[\dko])/i,
            // Dell Streak
            /(le[- ]+pan)[- ]+(\w{1,9}) bui/i,
            // Le Pan Tablets
            /(trinity)[- ]*(t\d{3}) bui/i,
            // Trinity Tablets
            /(gigaset)[- ]+(q\w{1,9}) bui/i,
            // Gigaset Tablets
            /(vodafone) ([\w ]+)(?:\)| bui)/i
            // Vodafone
          ],
          [d, o, [a, w]],
          [
            /(surface duo)/i
            // Surface Duo
          ],
          [o, [d, Ke], [a, w]],
          [
            /droid [\d\.]+; (fp\du?)(?: b|\))/i
            // Fairphone
          ],
          [o, [d, "Fairphone"], [a, g]],
          [
            /(u304aa)/i
            // AT&T
          ],
          [o, [d, "AT&T"], [a, g]],
          [
            /\bsie-(\w*)/i
            // Siemens
          ],
          [o, [d, "Siemens"], [a, g]],
          [
            /\b(rct\w+) b/i
            // RCA Tablets
          ],
          [o, [d, "RCA"], [a, w]],
          [
            /\b(venue[\d ]{2,7}) b/i
            // Dell Venue Tablets
          ],
          [o, [d, "Dell"], [a, w]],
          [
            /\b(q(?:mv|ta)\w+) b/i
            // Verizon Tablet
          ],
          [o, [d, "Verizon"], [a, w]],
          [
            /\b(?:barnes[& ]+noble |bn[rt])([\w\+ ]*) b/i
            // Barnes & Noble Tablet
          ],
          [o, [d, "Barnes & Noble"], [a, w]],
          [
            /\b(tm\d{3}\w+) b/i
          ],
          [o, [d, "NuVision"], [a, w]],
          [
            /\b(k88) b/i
            // ZTE K Series Tablet
          ],
          [o, [d, "ZTE"], [a, w]],
          [
            /\b(nx\d{3}j) b/i
            // ZTE Nubia
          ],
          [o, [d, "ZTE"], [a, g]],
          [
            /\b(gen\d{3}) b.+49h/i
            // Swiss GEN Mobile
          ],
          [o, [d, "Swiss"], [a, g]],
          [
            /\b(zur\d{3}) b/i
            // Swiss ZUR Tablet
          ],
          [o, [d, "Swiss"], [a, w]],
          [
            /\b((zeki)?tb.*\b) b/i
            // Zeki Tablets
          ],
          [o, [d, "Zeki"], [a, w]],
          [
            /\b([yr]\d{2}) b/i,
            /\b(dragon[- ]+touch |dt)(\w{5}) b/i
            // Dragon Touch Tablet
          ],
          [[d, "Dragon Touch"], o, [a, w]],
          [
            /\b(ns-?\w{0,9}) b/i
            // Insignia Tablets
          ],
          [o, [d, "Insignia"], [a, w]],
          [
            /\b((nxa|next)-?\w{0,9}) b/i
            // NextBook Tablets
          ],
          [o, [d, "NextBook"], [a, w]],
          [
            /\b(xtreme\_)?(v(1[045]|2[015]|[3469]0|7[05])) b/i
            // Voice Xtreme Phones
          ],
          [[d, "Voice"], o, [a, g]],
          [
            /\b(lvtel\-)?(v1[12]) b/i
            // LvTel Phones
          ],
          [[d, "LvTel"], o, [a, g]],
          [
            /\b(ph-1) /i
            // Essential PH-1
          ],
          [o, [d, "Essential"], [a, g]],
          [
            /\b(v(100md|700na|7011|917g).*\b) b/i
            // Envizen Tablets
          ],
          [o, [d, "Envizen"], [a, w]],
          [
            /\b(trio[-\w\. ]+) b/i
            // MachSpeed Tablets
          ],
          [o, [d, "MachSpeed"], [a, w]],
          [
            /\btu_(1491) b/i
            // Rotor Tablets
          ],
          [o, [d, "Rotor"], [a, w]],
          [
            /((?:tegranote|shield t(?!.+d tv))[\w- ]*?)(?: b|\))/i
            // Nvidia Tablets
          ],
          [o, [d, qe], [a, w]],
          [
            /(sprint) (\w+)/i
            // Sprint Phones
          ],
          [d, o, [a, g]],
          [
            /(kin\.[onetw]{3})/i
            // Microsoft Kin
          ],
          [[o, /\./g, " "], [d, Ke], [a, g]],
          [
            /droid.+; (cc6666?|et5[16]|mc[239][23]x?|vc8[03]x?)\)/i
            // Zebra
          ],
          [o, [d, de], [a, w]],
          [
            /droid.+; (ec30|ps20|tc[2-8]\d[kx])\)/i
          ],
          [o, [d, de], [a, g]],
          [
            ///////////////////
            // SMARTTVS
            ///////////////////
            /smart-tv.+(samsung)/i
            // Samsung
          ],
          [d, [a, L]],
          [
            /hbbtv.+maple;(\d+)/i
          ],
          [[o, /^/, "SmartTV"], [d, ie], [a, L]],
          [
            /(nux; netcast.+smarttv|lg (netcast\.tv-201\d|android tv))/i
            // LG SmartTV
          ],
          [[d, Le], [a, L]],
          [
            /(apple) ?tv/i
            // Apple TV
          ],
          [d, [o, le + " TV"], [a, L]],
          [
            /crkey/i
            // Google Chromecast
          ],
          [[o, te + "cast"], [d, $e], [a, L]],
          [
            /droid.+aft(\w+)( bui|\))/i
            // Fire TV
          ],
          [o, [d, ee], [a, L]],
          [
            /(shield \w+ tv)/i
            // Nvidia Shield TV
          ],
          [o, [d, qe], [a, L]],
          [
            /\(dtv[\);].+(aquos)/i,
            /(aquos-tv[\w ]+)\)/i
            // Sharp
          ],
          [o, [d, je], [a, L]],
          [
            /(bravia[\w ]+)( bui|\))/i
            // Sony
          ],
          [o, [d, ve], [a, L]],
          [
            /(mi(tv|box)-?\w+) bui/i
            // Xiaomi
          ],
          [o, [d, me], [a, L]],
          [
            /Hbbtv.*(technisat) (.*);/i
            // TechniSAT
          ],
          [d, o, [a, L]],
          [
            /\b(roku)[\dx]*[\)\/]((?:dvp-)?[\d\.]*)/i,
            // Roku
            /hbbtv\/\d+\.\d+\.\d+ +\([\w\+ ]*; *([\w\d][^;]*);([^;]*)/i
            // HbbTV devices
          ],
          [[d, re], [o, re], [a, L]],
          [
            // SmartTV from Unidentified Vendors
            /droid.+; ([\w- ]+) (?:android tv|smart[- ]?tv)/i
          ],
          [o, [a, L]],
          [
            /\b(android tv|smart[- ]?tv|opera tv|tv; rv:)\b/i
          ],
          [[a, L]],
          [
            ///////////////////
            // CONSOLES
            ///////////////////
            /(ouya)/i,
            // Ouya
            /(nintendo) ([wids3utch]+)/i
            // Nintendo
          ],
          [d, o, [a, A]],
          [
            /droid.+; (shield)( bui|\))/i
            // Nvidia Portable
          ],
          [o, [d, qe], [a, A]],
          [
            /(playstation \w+)/i
            // Playstation
          ],
          [o, [d, ve], [a, A]],
          [
            /\b(xbox(?: one)?(?!; xbox))[\); ]/i
            // Microsoft Xbox
          ],
          [o, [d, Ke], [a, A]],
          [
            ///////////////////
            // WEARABLES
            ///////////////////
            /\b(sm-[lr]\d\d[0156][fnuw]?s?|gear live)\b/i
            // Samsung Galaxy Watch
          ],
          [o, [d, ie], [a, F]],
          [
            /((pebble))app/i,
            // Pebble
            /(asus|google|lg|oppo) ((pixel |zen)?watch[\w ]*)( bui|\))/i
            // Asus ZenWatch / LG Watch / Pixel Watch
          ],
          [d, o, [a, F]],
          [
            /(ow(?:19|20)?we?[1-3]{1,3})/i
            // Oppo Watch
          ],
          [o, [d, He], [a, F]],
          [
            /(watch)(?: ?os[,\/]|\d,\d\/)[\d\.]+/i
            // Apple Watch
          ],
          [o, [d, le], [a, F]],
          [
            /(opwwe\d{3})/i
            // OnePlus Watch
          ],
          [o, [d, Ge], [a, F]],
          [
            /(moto 360)/i
            // Motorola 360
          ],
          [o, [d, Ve], [a, F]],
          [
            /(smartwatch 3)/i
            // Sony SmartWatch
          ],
          [o, [d, ve], [a, F]],
          [
            /(g watch r)/i
            // LG G Watch R
          ],
          [o, [d, Le], [a, F]],
          [
            /droid.+; (wt63?0{2,3})\)/i
          ],
          [o, [d, de], [a, F]],
          [
            ///////////////////
            // XR
            ///////////////////
            /droid.+; (glass) \d/i
            // Google Glass
          ],
          [o, [d, $e], [a, F]],
          [
            /(pico) (4|neo3(?: link|pro)?)/i
            // Pico
          ],
          [d, o, [a, F]],
          [
            /; (quest( \d| pro)?)/i
            // Oculus Quest
          ],
          [o, [d, Ye], [a, F]],
          [
            ///////////////////
            // EMBEDDED
            ///////////////////
            /(tesla)(?: qtcarbrowser|\/[-\w\.]+)/i
            // Tesla
          ],
          [d, [a, pe]],
          [
            /(aeobc)\b/i
            // Echo Dot
          ],
          [o, [d, ee], [a, pe]],
          [
            /(homepod).+mac os/i
            // Apple HomePod
          ],
          [o, [d, le], [a, pe]],
          [
            /windows iot/i
          ],
          [[a, pe]],
          [
            ////////////////////
            // MIXED (GENERIC)
            ///////////////////
            /droid .+?; ([^;]+?)(?: bui|; wv\)|\) applew).+? mobile safari/i
            // Android Phones from Unidentified Vendors
          ],
          [o, [a, g]],
          [
            /droid .+?; ([^;]+?)(?: bui|\) applew).+?(?! mobile) safari/i
            // Android Tablets from Unidentified Vendors
          ],
          [o, [a, w]],
          [
            /\b((tablet|tab)[;\/]|focus\/\d(?!.+mobile))/i
            // Unidentifiable Tablet
          ],
          [[a, w]],
          [
            /(phone|mobile(?:[;\/]| [ \w\/\.]*safari)|pda(?=.+windows ce))/i
            // Unidentifiable Mobile
          ],
          [[a, g]],
          [
            /droid .+?; ([\w\. -]+)( bui|\))/i
            // Generic Android Device
          ],
          [o, [d, "Generic"]]
        ],
        engine: [
          [
            /windows.+ edge\/([\w\.]+)/i
            // EdgeHTML
          ],
          [b, [u, Lt + "HTML"]],
          [
            /(arkweb)\/([\w\.]+)/i
            // ArkWeb
          ],
          [u, b],
          [
            /webkit\/537\.36.+chrome\/(?!27)([\w\.]+)/i
            // Blink
          ],
          [b, [u, "Blink"]],
          [
            /(presto)\/([\w\.]+)/i,
            // Presto
            /(webkit|trident|netfront|netsurf|amaya|lynx|w3m|goanna|servo)\/([\w\.]+)/i,
            // WebKit/Trident/NetFront/NetSurf/Amaya/Lynx/w3m/Goanna/Servo
            /ekioh(flow)\/([\w\.]+)/i,
            // Flow
            /(khtml|tasman|links)[\/ ]\(?([\w\.]+)/i,
            // KHTML/Tasman/Links
            /(icab)[\/ ]([23]\.[\d\.]+)/i,
            // iCab
            /\b(libweb)/i
            // LibWeb
          ],
          [u, b],
          [
            /ladybird\//i
          ],
          [[u, "LibWeb"]],
          [
            /rv\:([\w\.]{1,9})\b.+(gecko)/i
            // Gecko
          ],
          [b, u]
        ],
        os: [
          [
            // Windows
            /microsoft (windows) (vista|xp)/i
            // Windows (iTunes)
          ],
          [u, b],
          [
            /(windows (?:phone(?: os)?|mobile|iot))[\/ ]?([\d\.\w ]*)/i
            // Windows Phone
          ],
          [u, [b, Xe, ii]],
          [
            /windows nt 6\.2; (arm)/i,
            // Windows RT
            /windows[\/ ]([ntce\d\. ]+\w)(?!.+xbox)/i,
            /(?:win(?=3|9|n)|win 9x )([nt\d\.]+)/i
          ],
          [[b, Xe, ii], [u, "Windows"]],
          [
            // iOS/macOS
            /[adehimnop]{4,7}\b(?:.*os ([\w]+) like mac|; opera)/i,
            // iOS
            /(?:ios;fbsv\/|iphone.+ios[\/ ])([\d\.]+)/i,
            /cfnetwork\/.+darwin/i
          ],
          [[b, /_/g, "."], [u, "iOS"]],
          [
            /(mac os x) ?([\w\. ]*)/i,
            /(macintosh|mac_powerpc\b)(?!.+haiku)/i
            // Mac OS
          ],
          [[u, G], [b, /_/g, "."]],
          [
            // Mobile OSes
            /droid ([\w\.]+)\b.+(android[- ]x86|harmonyos)/i
            // Android-x86/HarmonyOS
          ],
          [b, u],
          [
            /(ubuntu) ([\w\.]+) like android/i
            // Ubuntu Touch
          ],
          [[u, /(.+)/, "$1 Touch"], b],
          [
            // Android/Blackberry/WebOS/QNX/Bada/RIM/KaiOS/Maemo/MeeGo/S40/Sailfish OS/OpenHarmony/Tizen
            /(android|bada|blackberry|kaios|maemo|meego|openharmony|qnx|rim tablet os|sailfish|series40|symbian|tizen|webos)\w*[-\/; ]?([\d\.]*)/i
          ],
          [u, b],
          [
            /\(bb(10);/i
            // BlackBerry 10
          ],
          [b, [u, ot]],
          [
            /(?:symbian ?os|symbos|s60(?=;)|series ?60)[-\/ ]?([\w\.]*)/i
            // Symbian
          ],
          [b, [u, "Symbian"]],
          [
            /mozilla\/[\d\.]+ \((?:mobile|tablet|tv|mobile; [\w ]+); rv:.+ gecko\/([\w\.]+)/i
            // Firefox OS
          ],
          [b, [u, Ae + " OS"]],
          [
            /web0s;.+rt(tv)/i,
            /\b(?:hp)?wos(?:browser)?\/([\w\.]+)/i
            // WebOS
          ],
          [b, [u, "webOS"]],
          [
            /watch(?: ?os[,\/]|\d,\d\/)([\d\.]+)/i
            // watchOS
          ],
          [b, [u, "watchOS"]],
          [
            // Google Chromecast
            /crkey\/([\d\.]+)/i
            // Google Chromecast
          ],
          [b, [u, te + "cast"]],
          [
            /(cros) [\w]+(?:\)| ([\w\.]+)\b)/i
            // Chromium OS
          ],
          [[u, Pe], b],
          [
            // Smart TVs
            /panasonic;(viera)/i,
            // Panasonic Viera
            /(netrange)mmh/i,
            // Netrange
            /(nettv)\/(\d+\.[\w\.]+)/i,
            // NetTV
            // Console
            /(nintendo|playstation) ([wids345portablevuch]+)/i,
            // Nintendo/Playstation
            /(xbox); +xbox ([^\);]+)/i,
            // Microsoft Xbox (360, One, X, S, Series X, Series S)
            // Other
            /\b(joli|palm)\b ?(?:os)?\/?([\w\.]*)/i,
            // Joli/Palm
            /(mint)[\/\(\) ]?(\w*)/i,
            // Mint
            /(mageia|vectorlinux)[; ]/i,
            // Mageia/VectorLinux
            /([kxln]?ubuntu|debian|suse|opensuse|gentoo|arch(?= linux)|slackware|fedora|mandriva|centos|pclinuxos|red ?hat|zenwalk|linpus|raspbian|plan 9|minix|risc os|contiki|deepin|manjaro|elementary os|sabayon|linspire)(?: gnu\/linux)?(?: enterprise)?(?:[- ]linux)?(?:-gnu)?[-\/ ]?(?!chrom|package)([-\w\.]*)/i,
            // Ubuntu/Debian/SUSE/Gentoo/Arch/Slackware/Fedora/Mandriva/CentOS/PCLinuxOS/RedHat/Zenwalk/Linpus/Raspbian/Plan9/Minix/RISCOS/Contiki/Deepin/Manjaro/elementary/Sabayon/Linspire
            /(hurd|linux)(?: arm\w*| x86\w*| ?)([\w\.]*)/i,
            // Hurd/Linux
            /(gnu) ?([\w\.]*)/i,
            // GNU
            /\b([-frentopcghs]{0,5}bsd|dragonfly)[\/ ]?(?!amd|[ix346]{1,2}86)([\w\.]*)/i,
            // FreeBSD/NetBSD/OpenBSD/PC-BSD/GhostBSD/DragonFly
            /(haiku) (\w+)/i
            // Haiku
          ],
          [u, b],
          [
            /(sunos) ?([\w\.\d]*)/i
            // Solaris
          ],
          [[u, "Solaris"], b],
          [
            /((?:open)?solaris)[-\/ ]?([\w\.]*)/i,
            // Solaris
            /(aix) ((\d)(?=\.|\)| )[\w\.])*/i,
            // AIX
            /\b(beos|os\/2|amigaos|morphos|openvms|fuchsia|hp-ux|serenityos)/i,
            // BeOS/OS2/AmigaOS/MorphOS/OpenVMS/Fuchsia/HP-UX/SerenityOS
            /(unix) ?([\w\.]*)/i
            // UNIX
          ],
          [u, b]
        ]
      }, X = function(x, _) {
        if (typeof x === h && (_ = x, x = r), !(this instanceof X))
          return new X(x, _).getResult();
        var C = typeof i !== f && i.navigator ? i.navigator : r, S = x || (C && C.userAgent ? C.userAgent : n), ue = C && C.userAgentData ? C.userAgentData : r, se = _ ? D(ri, _) : ri, E = C && C.userAgent == S;
        return this.getBrowser = function() {
          var y = {};
          return y[u] = r, y[b] = r, we.call(y, S, se.browser), y[p] = Y(y[b]), E && C && C.brave && typeof C.brave.isBrave == c && (y[u] = "Brave"), y;
        }, this.getCPU = function() {
          var y = {};
          return y[O] = r, we.call(y, S, se.cpu), y;
        }, this.getDevice = function() {
          var y = {};
          return y[d] = r, y[o] = r, y[a] = r, we.call(y, S, se.device), E && !y[a] && ue && ue.mobile && (y[a] = g), E && y[o] == "Macintosh" && C && typeof C.standalone !== f && C.maxTouchPoints && C.maxTouchPoints > 2 && (y[o] = "iPad", y[a] = w), y;
        }, this.getEngine = function() {
          var y = {};
          return y[u] = r, y[b] = r, we.call(y, S, se.engine), y;
        }, this.getOS = function() {
          var y = {};
          return y[u] = r, y[b] = r, we.call(y, S, se.os), E && !y[u] && ue && ue.platform && ue.platform != "Unknown" && (y[u] = ue.platform.replace(/chrome os/i, Pe).replace(/macos/i, G)), y;
        }, this.getResult = function() {
          return {
            ua: this.getUA(),
            browser: this.getBrowser(),
            engine: this.getEngine(),
            os: this.getOS(),
            device: this.getDevice(),
            cpu: this.getCPU()
          };
        }, this.getUA = function() {
          return S;
        }, this.setUA = function(y) {
          return S = typeof y === m && y.length > be ? re(y, be) : y, this;
        }, this.setUA(S), this;
      };
      X.VERSION = s, X.BROWSER = $([u, b, p]), X.CPU = $([O]), X.DEVICE = $([o, d, a, A, g, L, w, F, pe]), X.ENGINE = X.OS = $([u, b]), t.exports && (e = t.exports = X), e.UAParser = X;
      var Me = typeof i !== f && (i.jQuery || i.Zepto);
      if (Me && !Me.ua) {
        var lt = new X();
        Me.ua = lt.getResult(), Me.ua.get = function() {
          return lt.getUA();
        }, Me.ua.set = function(x) {
          lt.setUA(x);
          var _ = lt.getResult();
          for (var C in _)
            Me.ua[C] = _[C];
        };
      }
    })(typeof window == "object" ? window : ks);
  })(Je, Je.exports)), Je.exports;
}
var Rs = Ss();
const Ds = /* @__PURE__ */ Es(Rs), Ts = new Ds(), rr = Ts.getResult(), Os = (_a = rr.engine.name) == null ? void 0 : _a.toLowerCase(), vi = Number((_b = rr.engine.version) == null ? void 0 : _b.split(".")[0]), zt = {
  "0x0001": "Escape",
  "0x0002": "Digit1",
  "0x0003": "Digit2",
  "0x0004": "Digit3",
  "0x0005": "Digit4",
  "0x0006": "Digit5",
  "0x0007": "Digit6",
  "0x0008": "Digit7",
  "0x0009": "Digit8",
  "0x000A": "Digit9",
  "0x000B": "Digit0",
  "0x000C": "Minus",
  "0x000D": "Equal",
  "0x000E": "Backspace",
  "0x000F": "Tab",
  "0x0010": "KeyQ",
  "0x0011": "KeyW",
  "0x0012": "KeyE",
  "0x0013": "KeyR",
  "0x0014": "KeyT",
  "0x0015": "KeyY",
  "0x0016": "KeyU",
  "0x0017": "KeyI",
  "0x0018": "KeyO",
  "0x0019": "KeyP",
  "0x001A": "BracketLeft",
  "0x001B": "BracketRight",
  "0x001C": "Enter",
  "0x001D": "ControlLeft",
  "0x001E": "KeyA",
  "0x001F": "KeyS",
  "0x0020": "KeyD",
  "0x0021": "KeyF",
  "0x0022": "KeyG",
  "0x0023": "KeyH",
  "0x0024": "KeyJ",
  "0x0025": "KeyK",
  "0x0026": "KeyL",
  "0x0027": "Semicolon",
  "0x0028": "Quote",
  "0x0029": "Backquote",
  "0x002A": "ShiftLeft",
  "0x002B": "Backslash",
  "0x002C": "KeyZ",
  "0x002D": "KeyX",
  "0x002E": "KeyC",
  "0x002F": "KeyV",
  "0x0030": "KeyB",
  "0x0031": "KeyN",
  "0x0032": "KeyM",
  "0x0033": "Comma",
  "0x0034": "Period",
  "0x0035": "Slash",
  "0x0036": "ShiftRight",
  "0x0037": "NumpadMultiply",
  "0x0038": "AltLeft",
  "0x0039": "Space",
  "0x003A": "CapsLock",
  "0x003B": "F1",
  "0x003C": "F2",
  "0x003D": "F3",
  "0x003E": "F4",
  "0x003F": "F5",
  "0x0040": "F6",
  "0x0041": "F7",
  "0x0042": "F8",
  "0x0043": "F9",
  "0x0044": "F10",
  "0x0045": "Pause",
  "0x0046": "ScrollLock",
  "0x0047": "Numpad7",
  "0x0048": "Numpad8",
  "0x0049": "Numpad9",
  "0x004A": "NumpadSubtract",
  "0x004B": "Numpad4",
  "0x004C": "Numpad5",
  "0x004D": "Numpad6",
  "0x004E": "NumpadAdd",
  "0x004F": "Numpad1",
  "0x0050": "Numpad2",
  "0x0051": "Numpad3",
  "0x0052": "Numpad0",
  "0x0053": "NumpadDecimal",
  "0x0056": "IntlBackslash",
  "0x0057": "F11",
  "0x0058": "F12",
  "0x0059": "NumpadEqual",
  "0x0064": "F13",
  "0x0065": "F14",
  "0x0066": "F15",
  "0x0067": "F16",
  "0x0068": "F17",
  "0x0069": "F18",
  "0x006A": "F19",
  "0x006B": "F20",
  "0x006C": "F21",
  "0x006D": "F22",
  "0x006E": "F23",
  "0x0070": "KanaMode",
  "0x0071": "Lang2",
  "0x0072": "Lang1",
  "0x0073": "IntlRo",
  "0x0076": "F24",
  "0x0079": "Convert",
  "0x007B": "NonConvert",
  "0x007D": "IntlYen",
  "0x007E": "NumpadComma",
  "0xE010": "MediaTrackPrevious",
  "0xE019": "MediaTrackNext",
  "0xE01C": "NumpadEnter",
  "0xE01D": "ControlRight",
  "0xE021": "LaunchApp2",
  "0xE022": "MediaPlayPause",
  "0xE024": "MediaStop",
  "0xE032": "BrowserHome",
  "0xE035": "NumpadDivide",
  "0xE037": "PrintScreen",
  "0xE038": "AltRight",
  "0xE045": "NumLock",
  "0xE046": "Pause",
  "0xE047": "Home",
  "0xE048": "ArrowUp",
  "0xE049": "PageUp",
  "0xE04B": "ArrowLeft",
  "0xE04D": "ArrowRight",
  "0xE04F": "End",
  "0xE050": "ArrowDown",
  "0xE051": "PageDown",
  "0xE052": "Insert",
  "0xE053": "Delete",
  "0xE05D": "ContextMenu",
  "0xE05E": "Power",
  "0xE065": "BrowserSearch",
  "0xE066": "BrowserFavorites",
  "0xE067": "BrowserRefresh",
  "0xE068": "BrowserStop",
  "0xE069": "BrowserForward",
  "0xE06A": "BrowserBack",
  "0xE06B": "LaunchApp1",
  "0xE06C": "LaunchMail",
  "0xE06D": "MediaSelect"
}, mi = {
  "0x0077": "Lang4",
  "0x0078": "Lang3",
  "0xE008": "Undo",
  "0xE00A": "Paste",
  "0xE017": "Cut",
  "0xE018": "Copy",
  "0xE020": "AudioVolumeMute",
  "0xE02C": "Eject",
  "0xE02E": "AudioVolumeDown",
  "0xE030": "AudioVolumeUp",
  "0xE03B": "Help",
  "0xE05B": "MetaLeft",
  "0xE05C": "MetaRight",
  "0xE05F": "Sleep",
  "0xE063": "WakeUp"
}, As = {
  "0x0054": "PrintScreen",
  "0xE020": "VolumeMute",
  // The documentation says it's 'AudioVolumeMute', but the actual test shows that it's 'VolumeMute'.
  "0xE02E": "VolumeDown",
  "0xE030": "VolumeUp",
  "0xE05B": vi > 117 ? "MetaLeft" : "OSLeft",
  "0xE05C": vi > 117 ? "MetaRight" : "OSRight"
}, $s = {
  blink: It({ ...zt, ...mi }),
  gecko: It({ ...zt, ...As }),
  webkit: It({ ...zt, ...mi })
};
function It(t) {
  const e = {};
  for (const [i, r] of Object.entries(t))
    e[r] = i;
  return e;
}
const wi = function(t) {
  const e = $s[Os];
  return parseInt(e[t], 16);
};
var jt = /* @__PURE__ */ ((t) => (t.CTRL_LEFT = "ControlLeft", t.SHIFT_LEFT = "ShiftLeft", t.SHIFT_RIGHT = "ShiftRight", t.ALT_LEFT = "AltLeft", t.CTRL_RIGHT = "ControlRight", t.ALT_RIGHT = "AltRight", t.ControlLeft = "ControlLeft", t.ShiftLeft = "ShiftLeft", t.ShiftRight = "ShiftRight", t.AltLeft = "AltLeft", t.ControlRight = "ControlRight", t.AltRight = "AltRight", t))(jt || {}), Be = /* @__PURE__ */ ((t) => (t.CAPS_LOCK = "CapsLock", t.NUM_LOCK = "NumLock", t.SCROLL_LOCK = "ScrollLock", t.KANA_MODE = "KanaMode", t.CapsLock = "CapsLock", t.ScrollLock = "ScrollLock", t.NumLock = "NumLock", t.KanaMode = "KanaMode", t))(Be || {}), he = /* @__PURE__ */ ((t) => (t[t.CTRL_ALT_DEL = 0] = "CTRL_ALT_DEL", t[t.META = 1] = "META", t[t.CTRL_C = 2] = "CTRL_C", t[t.CTRL_V = 3] = "CTRL_V", t))(he || {}), ge = /* @__PURE__ */ ((t) => (t[t.Fit = 1] = "Fit", t[t.Full = 2] = "Full", t[t.Real = 3] = "Real", t))(ge || {}), et = /* @__PURE__ */ ((t) => (t[t.Pixel = 0] = "Pixel", t[t.Line = 1] = "Line", t[t.Page = 2] = "Page", t))(et || {});
class Ls {
  constructor(e, i, r) {
    __publicField(this, "username");
    __publicField(this, "password");
    __publicField(this, "destination");
    __publicField(this, "proxyAddress");
    __publicField(this, "webSocketProtocols");
    __publicField(this, "serverDomain");
    __publicField(this, "authToken");
    __publicField(this, "desktopSize");
    __publicField(this, "extensions");
    this.username = e.username, this.password = e.password, this.proxyAddress = i.address, this.authToken = i.authToken, this.destination = r.destination, this.serverDomain = r.serverDomain, this.webSocketProtocols = r.webSocketProtocols ?? [], this.extensions = r.extensions, this.desktopSize = r.desktopSize;
  }
}
class Ps {
  /**
   * Creates a new ConfigBuilder instance.
   */
  constructor() {
    __publicField(this, "username", "");
    __publicField(this, "password", "");
    __publicField(this, "destination", "");
    __publicField(this, "proxyAddress", "");
    __publicField(this, "webSocketProtocols", []);
    __publicField(this, "serverDomain", "");
    __publicField(this, "authToken", "");
    __publicField(this, "desktopSize");
    __publicField(this, "extensions", []);
  }
  /**
   * Optional parameter
   *
   * @param username - The username to use for authentication
   * @returns The builder instance for method chaining
   */
  withUsername(e) {
    return this.username = e, this;
  }
  /**
   * Optional parameter
   *
   * @param password - The password for authentication
   * @returns The builder instance for method chaining
   */
  withPassword(e) {
    return this.password = e, this;
  }
  /**
   * Required parameter
   *
   * @param destination - The destination address to connect to
   * @returns The builder instance for method chaining
   */
  withDestination(e) {
    return this.destination = e, this;
  }
  /**
   * Required parameter
   *
   * @param proxyAddress - The address of the proxy server
   * @returns The builder instance for method chaining
   */
  withProxyAddress(e) {
    return this.proxyAddress = e, this;
  }
  /**
   * Optional parameter
   *
   * @param protocols - The WebSocket subprotocols offered during the opening handshake
   * @returns The builder instance for method chaining
   */
  withWebSocketProtocols(e) {
    return this.webSocketProtocols = [...e], this;
  }
  /**
   * Optional parameter
   *
   * @param serverDomain - The server domain to connect to
   * @returns The builder instance for method chaining
   */
  withServerDomain(e) {
    return this.serverDomain = e, this;
  }
  /**
   * Required parameter
   *
   * @param authToken - JWT token to connect to the proxy
   * @returns The builder instance for method chaining
   */
  withAuthToken(e) {
    return this.authToken = e, this;
  }
  /**
   * Optional parameter
   *
   * @param ext - The extension
   * @returns The builder instance for method chaining
   */
  withExtension(e) {
    return this.extensions.push(e), this;
  }
  /**
   * Optional
   *
   * @param desktopSize - The desktop size configuration object
   * @returns The builder instance for method chaining
   */
  withDesktopSize(e) {
    return this.desktopSize = e, this;
  }
  /**
   * Builds a new Config instance.
   *
   * @throws {Error} If required parameters (destination, proxyAddress, authToken) are not set
   * @returns A new Config instance with the configured values
   */
  build() {
    if (this.destination === "")
      throw new Error("destination has to be specified");
    if (this.proxyAddress === "")
      throw new Error("proxy address has to be specified");
    if (this.authToken === "")
      throw new Error("authentication token has to be specified");
    const e = { username: this.username, password: this.password }, i = { address: this.proxyAddress, authToken: this.authToken }, r = {
      destination: this.destination,
      serverDomain: this.serverDomain,
      webSocketProtocols: this.webSocketProtocols,
      extensions: this.extensions,
      desktopSize: this.desktopSize
    };
    return new Ls(e, i, r);
  }
}
class Re {
  constructor() {
    __publicField(this, "subscribers");
    this.subscribers = [];
  }
  subscribe(e) {
    this.subscribers.push(e);
  }
  publish(e) {
    for (const i of this.subscribers)
      i(e);
  }
}
class Ms {
  constructor(e) {
    __publicField(this, "module");
    __publicField(this, "canvas");
    __publicField(this, "keyboardUnicodeMode", false);
    __publicField(this, "backendSupportsUnicodeKeyboardShortcuts");
    __publicField(this, "onRemoteClipboardChanged");
    __publicField(this, "onForceClipboardUpdate");
    __publicField(this, "onCanvasResized");
    __publicField(this, "onWarningCallback");
    __publicField(this, "onClipboardRemoteUpdate");
    __publicField(this, "fileTransferProvider");
    __publicField(this, "cursorHasOverride", false);
    __publicField(this, "cursorScale", 1);
    __publicField(this, "cursorStyle", (e) => "default");
    __publicField(this, "enableClipboard", true);
    __publicField(this, "_autoClipboard", true);
    __publicField(this, "sessionStartedObservable", new Re());
    /// Published when the session ends: shut down, or its run() returned.
    __publicField(this, "sessionEndedObservable", new Re());
    __publicField(this, "resizeObservable", new Re());
    __publicField(this, "connectionGeneration", 0);
    __publicField(this, "session");
    __publicField(this, "modifierKeyPressed", []);
    __publicField(this, "mousePositionObservable", new Re());
    __publicField(this, "changeVisibilityObservable", new Re());
    __publicField(this, "scaleObservable", new Re());
    __publicField(this, "dynamicResizeObservable", new Re());
    this.module = e, M.info("Web bridge initialized.");
  }
  get autoClipboard() {
    return this._autoClipboard;
  }
  // If set to false, the clipboard will not be enabled and the callbacks will not be registered to the Rust side
  setEnableClipboard(e) {
    this.enableClipboard = e;
  }
  // If set to true, automatic clipboard synchronization with the server is enabled.
  //
  // If set to false, then the client must invoke `PublicAPI.saveRemoteClipboardData` and
  // `PublicAPI.sendClipboardData` to write to clipboard and to send clipboard data to the server.
  setEnableAutoClipboard(e) {
    this._autoClipboard = e;
  }
  /// Callback to set the local clipboard content to data received from the remote.
  setOnRemoteClipboardChanged(e) {
    this.onRemoteClipboardChanged = e;
  }
  /// Callback which is called when the remote requests a forced clipboard update (e.g. on
  /// clipboard initialization sequence)
  setOnForceClipboardUpdate(e) {
    this.onForceClipboardUpdate = e;
  }
  /// Callback which is called when the canvas is resized.
  setOnCanvasResized(e) {
    this.onCanvasResized = e;
  }
  /// Callback which is called when the warning event is emitted.
  setOnWarningCallback(e) {
    this.onWarningCallback = e;
  }
  /// Callback which is called when the clipboard remote update event is emitted.
  setOnClipboardRemoteUpdate(e) {
    this.onClipboardRemoteUpdate = e;
  }
  /**
   * Enable file transfer support. Must be called before connect().
   * Implicitly enables clipboard (required for file transfer protocol).
   *
   * @param provider - Protocol-specific file transfer provider (e.g., RdpFileTransferProvider)
   * @returns The same provider, for chaining
   */
  enableFileTransfer(e) {
    var _a2;
    return (_a2 = this.fileTransferProvider) == null ? void 0 : _a2.dispose(), this.fileTransferProvider = e, this.enableClipboard = true, e;
  }
  mouseIn(e) {
    if (!this.session) return;
    this.syncModifier(e);
    const r = [
      [1, 0],
      // left button
      [2, 2],
      // right button
      [4, 1]
      // middle button
    ].filter(([s]) => (e.buttons & s) === 0).map(([, s]) => this.module.DeviceEvent.mouseButtonReleased(s));
    r.length > 0 && this.doTransactionFromDeviceEvents(r);
  }
  mouseOut(e) {
    this.releaseAllInputs();
  }
  focusLost() {
    this.releaseAllInputs();
  }
  sendKeyboardEvent(e) {
    this.sendKeyboard(e);
  }
  shutdown() {
    var _a2;
    this.connectionGeneration++;
    const e = this.session;
    this.session = void 0, this.sessionEndedObservable.publish(null), (_a2 = this.fileTransferProvider) == null ? void 0 : _a2.dispose(), e == null ? void 0 : e.shutdown(), this.setVisibility(false);
  }
  mouseButtonState(e, i, r) {
    r && e.preventDefault();
    const s = i ? this.module.DeviceEvent.mouseButtonPressed : this.module.DeviceEvent.mouseButtonReleased;
    this.doTransactionFromDeviceEvents([s(e.button)]);
  }
  updateMousePosition(e) {
    this.doTransactionFromDeviceEvents([this.module.DeviceEvent.mouseMove(e.x, e.y)]), this.mousePositionObservable.publish(e);
  }
  configBuilder() {
    return new Ps();
  }
  async connect(e) {
    var _a2, _b2;
    const i = ++this.connectionGeneration, r = this.session;
    r && (this.session = void 0, this.sessionEndedObservable.publish(null), r.shutdown());
    const s = () => i === this.connectionGeneration && this.session !== void 0, n = new this.module.SessionBuilder();
    if (n.proxyAddress(e.proxyAddress), n.webSocketProtocols(e.webSocketProtocols ?? []), n.destination(e.destination), n.serverDomain(e.serverDomain), n.password(e.password), n.authToken(e.authToken), n.username(e.username), n.renderCanvas(this.canvas), n.setCursorStyleCallbackContext(this), n.setCursorStyleCallback(this.setCursorStyleCallback), e.extensions.forEach((f) => {
      n.extension(f);
    }), this.onRemoteClipboardChanged != null && this.enableClipboard && n.remoteClipboardChangedCallback((f, h) => {
      var _a3;
      s() && ((_a3 = this.onRemoteClipboardChanged) == null ? void 0 : _a3.call(this, f, h));
    }), this.onForceClipboardUpdate != null && this.enableClipboard && n.forceClipboardUpdateCallback(() => {
      var _a3;
      if (s()) return (_a3 = this.onForceClipboardUpdate) == null ? void 0 : _a3.call(this);
    }), this.fileTransferProvider != null && this.enableClipboard)
      for (const f of this.fileTransferProvider.getBuilderExtensions())
        n.extension(f);
    this.onCanvasResized != null && n.canvasResizedCallback(this.onCanvasResized), e.desktopSize != null && n.desktopSize(
      new this.module.DesktopSize(e.desktopSize.width, e.desktopSize.height)
    );
    const l = await n.connect();
    if (i !== this.connectionGeneration) {
      try {
        l.shutdown();
      } finally {
        (_a2 = l.free) == null ? void 0 : _a2.call(l);
      }
      throw new Error("The connection was replaced or closed.");
    }
    this.session = l, (_b2 = this.fileTransferProvider) == null ? void 0 : _b2.setSession(l), this.resizeObservable.publish({
      desktopSize: l.desktopSize(),
      sessionId: 0
    }), this.sessionStartedObservable.publish(null);
    const c = async () => {
      try {
        return M.info("Starting the session."), await l.run();
      } finally {
        s() && (this.session = void 0, this.sessionEndedObservable.publish(null), this.setVisibility(false));
      }
    };
    return {
      sessionId: 0,
      initialDesktopSize: l.desktopSize(),
      websocketPort: 0,
      run: c
    };
  }
  sendSpecialCombination(e) {
    switch (e) {
      case he.CTRL_ALT_DEL:
        this.ctrlAltDel();
        break;
      case he.META:
        this.sendMeta();
        break;
      case he.CTRL_C:
        this.sendCtrlC();
        break;
      case he.CTRL_V:
        this.sendCtrlV();
        break;
    }
  }
  rotation_unit_from_wheel_event(e) {
    switch (e.deltaMode) {
      case e.DOM_DELTA_PIXEL:
        return et.Pixel;
      case e.DOM_DELTA_LINE:
        return et.Line;
      case e.DOM_DELTA_PAGE:
        return et.Page;
      default:
        return et.Pixel;
    }
  }
  mouseWheel(e) {
    const i = e.deltaY !== 0, r = i ? e.deltaY : e.deltaX, s = this.rotation_unit_from_wheel_event(e);
    this.doTransactionFromDeviceEvents([
      this.module.DeviceEvent.wheelRotations(i, -r, s)
    ]);
  }
  emitWarningEvent(e) {
    var _a2;
    (_a2 = this.onWarningCallback) == null ? void 0 : _a2.call(this, e);
  }
  emitClipboardRemoteUpdateEvent() {
    var _a2;
    (_a2 = this.onClipboardRemoteUpdate) == null ? void 0 : _a2.call(this);
  }
  setVisibility(e) {
    this.changeVisibilityObservable.publish(e);
  }
  setScale(e) {
    this.scaleObservable.publish(e);
  }
  /// Whether this session's component has the keyboard focus within the page, which can show several sessions.
  hasFocus() {
    var _a2;
    const e = (_a2 = this.canvas) == null ? void 0 : _a2.getRootNode();
    return e instanceof ShadowRoot ? e.host === document.activeElement : true;
  }
  setCanvas(e) {
    this.canvas = e;
  }
  resizeDynamic(e, i, r, s, n) {
    var _a2;
    this.dynamicResizeObservable.publish({ width: e, height: i }), (_a2 = this.session) == null ? void 0 : _a2.resize(e, i, r, s, n), r !== void 0 && this.cursorScale !== r / 100 && (this.cursorScale = r / 100, this.cursorHasOverride || this.applyCursor());
  }
  /// Triggered by the browser when local clipboard is updated. Clipboard backend should
  /// cache the content and send it to the server when it is requested.
  async onClipboardChanged(e, i, r) {
    const s = this.session;
    if (!(!s || !i()))
      if (s.offerClipboard)
        s.offerClipboard(e, () => this.session === s && i());
      else {
        if (r)
          throw new Error("This clipboard backend cannot guard local offers.");
        await s.onClipboardPaste(e);
      }
  }
  async onClipboardChangedEmpty() {
    const e = this.session;
    if (!e) return;
    const i = new this.module.ClipboardData();
    e.offerClipboard ? e.offerClipboard(i, () => this.session === e) : await e.onClipboardPaste(i);
  }
  setKeyboardUnicodeMode(e) {
    this.keyboardUnicodeMode = e;
  }
  setCursorStyleOverride(e) {
    e == null ? (this.applyCursor(), this.cursorHasOverride = false) : (this.canvas.style.cursor = e, this.cursorHasOverride = true);
  }
  invokeExtension(e) {
    var _a2;
    (_a2 = this.session) == null ? void 0 : _a2.invokeExtension(e);
  }
  releaseAllInputs() {
    var _a2;
    (_a2 = this.session) == null ? void 0 : _a2.releaseAllInputs();
  }
  supportsUnicodeKeyboardShortcuts() {
    var _a2, _b2;
    return this.backendSupportsUnicodeKeyboardShortcuts !== void 0 ? this.backendSupportsUnicodeKeyboardShortcuts : ((_a2 = this.session) == null ? void 0 : _a2.supportsUnicodeKeyboardShortcuts) ? (this.backendSupportsUnicodeKeyboardShortcuts = (_b2 = this.session) == null ? void 0 : _b2.supportsUnicodeKeyboardShortcuts(), this.backendSupportsUnicodeKeyboardShortcuts) : true;
  }
  sendKeyboard(e) {
    e.preventDefault();
    let i, r;
    e.type === "keydown" ? (i = this.module.DeviceEvent.keyPressed, r = this.module.DeviceEvent.unicodePressed) : e.type === "keyup" && (i = this.module.DeviceEvent.keyReleased, r = this.module.DeviceEvent.unicodeReleased);
    let s = true;
    if (!this.supportsUnicodeKeyboardShortcuts()) {
      for (const c of ["Alt", "Control", "Meta", "AltGraph", "OS"])
        if (e.getModifierState(c)) {
          s = false;
          break;
        }
    }
    const n = e.code in jt, l = e.code in Be;
    if (n && this.updateModifierKeyState(e), l && this.syncModifier(e), !e.repeat || !n && !l) {
      const c = wi(e.code), f = Number.isNaN(c);
      if (!this.keyboardUnicodeMode && i && !f) {
        this.doTransactionFromDeviceEvents([i(c)]);
        return;
      }
      if (this.keyboardUnicodeMode && r && i) {
        if (["Dead", "Unidentified"].indexOf(e.key) != -1)
          return;
        const h = wi(e.key);
        Number.isNaN(h) && e.key.length === 1 && !n && s ? this.doTransactionFromDeviceEvents([r(e.key)]) : f || this.doTransactionFromDeviceEvents([i(c)]);
        return;
      }
    }
  }
  setCursorStyleCallback(e, i, r, s, n = 1) {
    switch (e) {
      case "hidden": {
        this.cursorStyle = () => "none";
        break;
      }
      case "default": {
        this.cursorStyle = () => "default";
        break;
      }
      case "url": {
        if (i == null || r == null || s == null) {
          console.error("Invalid custom cursor parameters.");
          return;
        }
        const l = new Image();
        l.src = i, this.cursorStyle = (c) => {
          var _a2, _b2;
          const f = Number((c * n).toFixed(4));
          return f > 1 && ((_b2 = (_a2 = globalThis.CSS) == null ? void 0 : _a2.supports) == null ? void 0 : _b2.call(_a2, "cursor", 'image-set(url("data:,") 2x) 0 0, default')) ? `image-set(url("${i}") ${f}x) ${Math.round(r / f)} ${Math.round(s / f)}, default` : `url(${i}) ${Math.round(r)} ${Math.round(s)}, default`;
        };
        break;
      }
      default: {
        console.error(`Unsupported cursor style: ${e}.`);
        return;
      }
    }
    this.cursorHasOverride || this.applyCursor();
  }
  applyCursor() {
    const e = this.cursorStyle(this.cursorScale);
    this.canvas && this.canvas.style.cursor !== e && (this.canvas.style.cursor = e);
  }
  syncModifier(e) {
    var _a2;
    const i = e.getModifierState(Be.CAPS_LOCK), r = e.getModifierState(Be.NUM_LOCK), s = e.getModifierState(Be.SCROLL_LOCK), n = e.getModifierState(Be.KANA_MODE);
    (_a2 = this.session) == null ? void 0 : _a2.synchronizeLockKeys(
      s,
      r,
      i,
      n
    );
  }
  updateModifierKeyState(e) {
    const i = jt[e.code];
    this.modifierKeyPressed.indexOf(i) === -1 ? this.modifierKeyPressed.push(i) : e.type === "keyup" && this.modifierKeyPressed.splice(this.modifierKeyPressed.indexOf(i), 1);
  }
  doTransactionFromDeviceEvents(e) {
    var _a2;
    const i = new this.module.InputTransaction();
    e.forEach((r) => i.addEvent(r)), (_a2 = this.session) == null ? void 0 : _a2.applyInputs(i);
  }
  ctrlAltDel() {
    const e = parseInt("0x001D", 16), i = parseInt("0x0038", 16), r = parseInt("0xE053", 16);
    this.doTransactionFromDeviceEvents([
      this.module.DeviceEvent.keyPressed(e),
      this.module.DeviceEvent.keyPressed(i),
      this.module.DeviceEvent.keyPressed(r),
      this.module.DeviceEvent.keyReleased(e),
      this.module.DeviceEvent.keyReleased(i),
      this.module.DeviceEvent.keyReleased(r)
    ]);
  }
  sendMeta() {
    const e = parseInt("0xE05B", 16);
    this.doTransactionFromDeviceEvents([
      this.module.DeviceEvent.keyPressed(e),
      this.module.DeviceEvent.keyReleased(e)
    ]);
  }
  sendCtrlC() {
    const e = parseInt("0x001D", 16), i = parseInt("0x002E", 16);
    this.doTransactionFromDeviceEvents([
      this.module.DeviceEvent.keyPressed(e),
      this.module.DeviceEvent.keyPressed(i),
      this.module.DeviceEvent.keyReleased(i),
      this.module.DeviceEvent.keyReleased(e)
    ]);
  }
  sendCtrlV() {
    const e = parseInt("0x001D", 16), i = parseInt("0x002F", 16);
    this.doTransactionFromDeviceEvents([
      this.module.DeviceEvent.keyPressed(e),
      this.module.DeviceEvent.keyPressed(i),
      this.module.DeviceEvent.keyReleased(i),
      this.module.DeviceEvent.keyReleased(e)
    ]);
  }
}
class Fs {
  constructor(e, i) {
    __publicField(this, "remoteDesktopService");
    __publicField(this, "clipboardService");
    this.remoteDesktopService = e, this.clipboardService = i;
  }
  configBuilder() {
    return this.remoteDesktopService.configBuilder();
  }
  connect(e) {
    return M.info("Initializing connection."), this.remoteDesktopService.connect(e);
  }
  ctrlAltDel() {
    this.remoteDesktopService.sendSpecialCombination(he.CTRL_ALT_DEL);
  }
  metaKey() {
    this.remoteDesktopService.sendSpecialCombination(he.META);
  }
  ctrlC() {
    this.remoteDesktopService.sendSpecialCombination(he.CTRL_C);
  }
  ctrlV() {
    this.remoteDesktopService.sendSpecialCombination(he.CTRL_V);
  }
  // Keys for this session whether or not its canvas has the focus, for a host that routes the keyboard itself (the
  // same keys to several sessions, for one). Handled as the canvas's own: codes as scancodes, modifiers kept in sync.
  sendKeyboardEvent(e) {
    this.remoteDesktopService.sendKeyboardEvent(e);
  }
  setVisibility(e) {
    M.info(`Change component visibility to: ${e}`), this.remoteDesktopService.setVisibility(e);
  }
  setScale(e) {
    this.remoteDesktopService.setScale(e);
  }
  shutdown() {
    this.remoteDesktopService.shutdown();
  }
  setKeyboardUnicodeMode(e) {
    this.remoteDesktopService.setKeyboardUnicodeMode(e);
  }
  setCursorStyleOverride(e) {
    this.remoteDesktopService.setCursorStyleOverride(e);
  }
  resize(e, i, r, s, n) {
    this.remoteDesktopService.resizeDynamic(e, i, r, s, n);
  }
  setEnableClipboard(e) {
    this.remoteDesktopService.setEnableClipboard(e);
  }
  setEnableAutoClipboard(e) {
    this.remoteDesktopService.setEnableAutoClipboard(e);
  }
  setOnWarningCallback(e) {
    this.remoteDesktopService.setOnWarningCallback(e);
  }
  setOnClipboardRemoteUpdateCallback(e) {
    this.remoteDesktopService.setOnClipboardRemoteUpdate(e);
  }
  async saveRemoteClipboardData(e) {
    return await this.clipboardService.saveRemoteClipboardData(e);
  }
  async sendClipboardData() {
    return await this.clipboardService.sendClipboardData();
  }
  async setClipboardPaused(e) {
    return await this.clipboardService.setPaused(e);
  }
  invokeExtension(e) {
    this.remoteDesktopService.invokeExtension(e);
  }
  enableFileTransfer(e) {
    const i = e.onUploadStarted, r = e.onUploadFinished;
    return e.onUploadStarted = () => {
      i == null ? void 0 : i(), this.clipboardService.suppressMonitoring();
    }, e.onUploadFinished = () => {
      this.clipboardService.resumeMonitoring(), r == null ? void 0 : r();
    }, this.remoteDesktopService.enableFileTransfer(e);
  }
  getExposedFunctions() {
    return {
      setVisibility: this.setVisibility.bind(this),
      configBuilder: this.configBuilder.bind(this),
      connect: this.connect.bind(this),
      onWarningCallback: this.setOnWarningCallback.bind(this),
      onClipboardRemoteUpdateCallback: this.setOnClipboardRemoteUpdateCallback.bind(this),
      setScale: this.setScale.bind(this),
      ctrlAltDel: this.ctrlAltDel.bind(this),
      metaKey: this.metaKey.bind(this),
      ctrlC: this.ctrlC.bind(this),
      ctrlV: this.ctrlV.bind(this),
      sendKeyboardEvent: this.sendKeyboardEvent.bind(this),
      shutdown: this.shutdown.bind(this),
      setKeyboardUnicodeMode: this.setKeyboardUnicodeMode.bind(this),
      setCursorStyleOverride: this.setCursorStyleOverride.bind(this),
      resize: this.resize.bind(this),
      setEnableClipboard: this.setEnableClipboard.bind(this),
      setClipboardAccess: (e, i) => this.clipboardService.setClipboardAccess(e, i),
      setEnableAutoClipboard: this.setEnableAutoClipboard.bind(this),
      hasRemoteClipboardData: () => this.clipboardService.hasRemoteClipboardData(),
      saveRemoteClipboardData: this.saveRemoteClipboardData.bind(this),
      sendClipboardData: this.sendClipboardData.bind(this),
      setClipboardPaused: this.setClipboardPaused.bind(this),
      invokeExtension: this.invokeExtension.bind(this),
      enableFileTransfer: this.enableFileTransfer.bind(this)
    };
  }
}
var W = /* @__PURE__ */ ((t) => (t[t.Full = 0] = "Full", t[t.TextOnly = 1] = "TextOnly", t[t.TextOnlyServerOnly = 2] = "TextOnlyServerOnly", t[t.None = 3] = "None", t))(W || {}), sr = /* @__PURE__ */ ((t) => (t[t.General = 0] = "General", t[t.WrongPassword = 1] = "WrongPassword", t[t.LogonFailure = 2] = "LogonFailure", t[t.AccessDenied = 3] = "AccessDenied", t[t.RDCleanPath = 4] = "RDCleanPath", t[t.ProxyConnect = 5] = "ProxyConnect", t[t.NegotiationFailure = 6] = "NegotiationFailure", t))(sr || {});
const Ns = 100, bt = "application/x-ironrdp-remote-clipboard", rt = "web " + bt;
async function Wt() {
  const [t] = await navigator.clipboard.read();
  if (!t) return { contents: {} };
  if (t.types.includes(rt)) {
    const i = await t.getType(rt);
    return i.size === 36 ? { marker: await i.text() } : null;
  }
  if (!t.types.some((i) => i.startsWith("text/") || i === "image/png")) return null;
  const e = {};
  for (const i of t.types) {
    const r = await t.getType(i);
    e[i] = i.startsWith("text/") ? await r.text() : new Uint8Array(await r.arrayBuffer());
  }
  return { contents: e };
}
function Bs(t, e) {
  const i = Object.keys(t);
  return i.length === Object.keys(e).length && i.every((r) => {
    const s = t[r], n = e[r];
    return typeof s == "string" ? s === n : n instanceof Uint8Array && s.length === n.length && s.every((l, c) => l === n[c]);
  });
}
function Us(t, e) {
  return !t || !e ? false : "marker" in t ? "marker" in e && t.marker === e.marker : "contents" in e && Bs(t.contents, e.contents);
}
const gi = /* @__PURE__ */ new WeakMap();
function zs(t) {
  let e = gi.get(t);
  return e || (e = {
    writing: false,
    writeRevision: 0,
    observed: { entry: { contents: {} }, remote: false },
    markerRefused: false,
    pending: /* @__PURE__ */ new Map()
  }, gi.set(t, e)), e;
}
function H(t, e = false) {
  throw {
    kind: () => sr.General,
    backtrace: () => t,
    clipboardWriteBusy: e
  };
}
class Is {
  constructor(e, i) {
    __publicField(this, "remoteDesktopService");
    __publicField(this, "module");
    __publicField(this, "ClipboardApiSupported", W.None);
    __publicField(this, "shared", zs(document));
    __publicField(this, "lastSentObserved", null);
    __publicField(this, "lastSentClipboardData", null);
    __publicField(this, "clipboardDataToSave", null);
    __publicField(this, "lastClipboardMonitorLoopError", null);
    // When true, the clipboard monitoring loop skips reading/sending clipboard updates.
    // Used to prevent the monitoring loop from clobbering an active file upload's
    // FormatList with a text/image clipboard update.
    __publicField(this, "monitoringSuppressed", false);
    // Each component owns its monitoring lifecycle. Disposing it leaves other panes' monitors and pending copies alone.
    __publicField(this, "disposed", false);
    __publicField(this, "monitoringActive", false);
    __publicField(this, "monitoringGeneration", 0);
    // A queued write or retry can finish after a newer copy, pause or disconnect.
    __publicField(this, "remoteCopyRevision", 0);
    __publicField(this, "remoteOffer");
    __publicField(this, "monitorTimer");
    // Aborting it removes the listener that restarts monitoring once the `clipboard-read` permission is granted.
    __publicField(this, "resumeOnGrant");
    __publicField(this, "readPermission", null);
    __publicField(this, "permissionListener");
    __publicField(this, "nativeClipboard", false);
    __publicField(this, "nativeReadQueryFailed", false);
    __publicField(this, "maySend", () => true);
    __publicField(this, "mayReceive", () => true);
    __publicField(this, "readRevision", 0);
    // While paused (see setPaused), the clipboard goes neither way.
    __publicField(this, "paused", false);
    // Whether the latest clipboard announced to the server is the one this side sent, as far as this side knows: the
    // server's own copies are known only by the content the session fetches of them.
    __publicField(this, "offeredLatest", false);
    // Whether pausing withdrew what this side had offered, which resuming offers again.
    __publicField(this, "withdrawn", false);
    this.remoteDesktopService = e, this.module = i;
  }
  /**
   * Suppress clipboard monitoring. While suppressed, the 100ms monitoring
   * loop will skip reading the local clipboard and sending updates to the
   * remote. This prevents the monitor from clobbering a file upload's
   * FormatList announcement with a text/image clipboard update.
   */
  suppressMonitoring() {
    this.monitoringSuppressed = true;
  }
  /**
   * Resume clipboard monitoring after a previous {@link suppressMonitoring} call.
   */
  resumeMonitoring() {
    this.monitoringSuppressed = false;
  }
  setClipboardAccess(e, i) {
    this.maySend = e, this.mayReceive = i, e() || this.revokeLocalOffer(), i() || this.clearRemoteCopy();
  }
  revokeLocalOffer() {
    this.readRevision++, this.lastSentObserved = null, this.lastSentClipboardData = null, this.offeredLatest && (this.offeredLatest = false, this.monitoringSuppressed || this.remoteDesktopService.onClipboardChangedEmpty().catch(console.error));
  }
  /**
   * Pauses the clipboard both ways, or resumes it: for a session that is only watched, say. While paused, the local
   * clipboard is neither read nor sent, and what the server's clipboard gets is dropped, not kept for later. Pausing
   * withdraws what this side offered the server, if it is still the latest there (the server is sent an empty
   * clipboard), so that a paste there gets nothing from here; a copy of the server's own since then is left alone.
   * Resuming offers the local clipboard again if pausing withdrew it, else only once it changes, as usual.
   */
  async setPaused(e) {
    if (e !== this.paused) {
      if (this.paused = e, !e) {
        this.withdrawn && (this.withdrawn = false, this.lastSentObserved = null);
        return;
      }
      this.readRevision++, this.clearRemoteCopy(), this.offeredLatest && (this.offeredLatest = false, this.withdrawn = true, this.lastSentClipboardData = null, await this.remoteDesktopService.onClipboardChangedEmpty());
    }
  }
  /**
   * Stops the monitoring loop and drops the clipboard write waiting for focus, until the next session starts.
   */
  stopMonitoring() {
    var _a2;
    this.monitoringGeneration++, this.monitoringActive = false, (_a2 = this.resumeOnGrant) == null ? void 0 : _a2.abort(), this.resumeOnGrant = void 0, clearTimeout(this.monitorTimer), this.monitorTimer = void 0, this.clearRemoteCopy(), this.lastSentObserved = null, this.lastSentClipboardData = null, this.lastClipboardMonitorLoopError = null, this.offeredLatest = false, this.withdrawn = false;
  }
  clearRemoteCopy() {
    this.remoteCopyRevision++, this.remoteOffer = void 0, this.removePendingCopy(), this.clipboardDataToSave !== null && (this.clipboardDataToSave = null, this.remoteDesktopService.emitClipboardRemoteUpdateEvent());
  }
  removePendingCopy(e = this.shared.pending.get(this)) {
    var _a2;
    return !e || this.shared.pending.get(this) !== e ? false : ((_a2 = e.focus) == null ? void 0 : _a2.release(), this.shared.pending.delete(this));
  }
  recoverPendingCopy(e) {
    this.removePendingCopy(e) && this.mayReceive() && this.offerRemoteCopy(e.data);
  }
  hasRemoteClipboardData() {
    return this.clipboardDataToSave !== null;
  }
  /**
   * For when the component is destroyed: nothing is read from or written to the clipboard anymore.
   */
  dispose() {
    var _a2;
    this.disposed = true, (_a2 = this.permissionListener) == null ? void 0 : _a2.abort(), this.stopMonitoring();
  }
  async initClipboard(e = false) {
    if (this.nativeClipboard = e === true, !window.isSecureContext) {
      this.remoteDesktopService.emitWarningEvent("Clipboard is available only in secure contexts (HTTPS).");
      return;
    }
    if (navigator.clipboard != null && (navigator.clipboard.read != null && navigator.clipboard.write != null ? this.ClipboardApiSupported = W.Full : navigator.clipboard.readText != null ? (this.ClipboardApiSupported = W.TextOnly, this.remoteDesktopService.emitWarningEvent(
      "Clipboard is limited to text-only data types due to an outdated browser version!"
    )) : navigator.clipboard.writeText != null && (this.ClipboardApiSupported = W.TextOnlyServerOnly, this.remoteDesktopService.emitWarningEvent(
      "Clipboard reading is not supported and writing is limited to text-only data types due to an outdated browser version!"
    ))), this.ClipboardApiSupported === W.Full || this.nativeClipboard) {
      const i = await this.queryClipboardReadPermission();
      if (this.disposed) return;
      if (this.observeReadPermission(i), !this.readPermission && this.ClipboardApiSupported === W.Full) {
        if (/AppleWebKit\//.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent))
          this.remoteDesktopService.autoClipboard && e !== true && (this.ClipboardApiSupported = W.TextOnly);
        else if (!this.nativeClipboard || i === "unsupported")
          try {
            await navigator.clipboard.read();
          } catch {
            this.ClipboardApiSupported = W.TextOnly;
          }
      }
    }
    if (this.ClipboardApiSupported === W.None) {
      this.remoteDesktopService.emitWarningEvent(
        "Clipboard is not supported due to an outdated browser version!"
      );
      return;
    }
    this.disposed || (this.remoteDesktopService.sessionEndedObservable.subscribe(() => this.stopMonitoring()), this.remoteDesktopService.setOnForceClipboardUpdate(this.onForceClipboardUpdate.bind(this)), this.ClipboardApiSupported === W.Full ? this.remoteDesktopService.autoClipboard ? (this.remoteDesktopService.setOnRemoteClipboardChanged(this.onRemoteClipboardChangedAutoMode.bind(this)), this.remoteDesktopService.sessionStartedObservable.subscribe(() => {
      this.disposed || (this.monitoringActive = true, this.readPermission && this.isClipboardReadBlocked() ? this.resumeMonitoringOnceGranted(this.readPermission, this.monitoringGeneration) : this.scheduleOnMonitorClipboardUpdate());
    })) : this.remoteDesktopService.setOnRemoteClipboardChanged(
      this.onRemoteClipboardChangedManualMode.bind(this)
    ) : this.remoteDesktopService.setOnRemoteClipboardChanged(this.ffOnRemoteClipboardChanged.bind(this)));
  }
  // Copies clipboard content received from the server to the local clipboard.
  // Returns the result of the operation. On failure, it additionally raises an error session event.
  async saveRemoteClipboardData(e) {
    const i = this.clipboardDataToSave;
    i === null && H("The server did not send the clipboard data."), (!this.mayReceive() || e && !e()) && H("The remote clipboard copy is no longer allowed."), this.shared.writing && H("A clipboard write is in progress.", true);
    try {
      await this.writeRemoteCopy(i, void 0, e);
    } catch (r) {
      H("Failed to write to the clipboard: " + r);
    }
  }
  async writeRemoteCopy(e, i, r) {
    const s = this.remoteCopyRevision, n = this.remoteDesktopService.autoClipboard, l = () => !this.paused && !this.disposed && s === this.remoteCopyRevision && this.mayReceive() && ((r == null ? void 0 : r()) ?? true) && (i === void 0 || n && this.remoteDesktopService.autoClipboard && i === this.shared.observed);
    this.shared.writing = true;
    const c = ++this.shared.writeRevision;
    try {
      const f = {};
      let h;
      if (typeof e == "string")
        f["text/plain"] = e, await this.dispatchClipboardWrite(e, l);
      else {
        const p = {};
        for (const o of e.items()) {
          const u = o.mimeType(), a = o.value();
          f[u] = a, p[u] = new Blob([a], { type: u });
        }
        h = await this.writeClipboardItem(p, l, i);
      }
      const m = h ? { marker: h } : { contents: f };
      this.shared.observed = { entry: m, remote: true };
      for (const p of this.shared.pending.values())
        p.waitingForWrite === c && (p.expected = this.shared.observed);
      s === this.remoteCopyRevision && (this.clipboardDataToSave = null);
    } finally {
      this.shared.writing = false;
      for (const f of this.shared.pending.values())
        f.waitingForWrite === c && (f.waitingForWrite = void 0);
      for (const f of this.shared.pending.keys())
        f.flushFocused();
    }
  }
  async writeClipboardItem(e, i, r) {
    var _a2;
    const s = !this.nativeClipboard && !this.shared.markerRefused && Object.keys(e).length > 0 && typeof crypto.randomUUID == "function" && ((_a2 = ClipboardItem.supports) == null ? void 0 : _a2.call(ClipboardItem, rt));
    if (s) {
      const n = crypto.randomUUID();
      try {
        const l = new ClipboardItem({ ...e, [rt]: new Blob([n], { type: bt }) });
        return await this.dispatchClipboardWrite([l], i), n;
      } catch (l) {
        if (!(l instanceof TypeError || l instanceof DOMException && (l.name === "NotSupportedError" || l.name === "DataError" || l.message.includes(bt))) || !i()) throw l;
        if (r !== void 0) {
          const f = this.shared.writeRevision, h = await this.readClipboardForWrite(r);
          if (!i() || this.shared.writeRevision !== f || this.shared.observed !== r || !this.observeClipboard(h)) throw l;
        }
        l.message.includes(bt) && (this.shared.markerRefused = true);
      }
    }
    await this.dispatchClipboardWrite([new ClipboardItem(e)], i), s && (this.shared.markerRefused = true);
  }
  async dispatchClipboardWrite(e, i) {
    if (!i()) throw new Error("The remote clipboard copy is no longer allowed.");
    const r = navigator.clipboard;
    if (this.nativeClipboard) {
      if (!r.writeIfCurrent) throw new Error("The native clipboard cannot guard a pending write.");
      if (!await r.writeIfCurrent(e, i))
        throw new Error("The remote clipboard copy is no longer allowed.");
    } else typeof e == "string" ? await r.writeText(e) : await r.write(e);
  }
  // Sends local clipboard's content to the server.
  // Returns the result of the operation. On failure, it additionally raises an error session event.
  async sendClipboardData() {
    const e = this.localOfferAuthority();
    if (this.assertCanSendClipboard(e), this.ClipboardApiSupported !== W.Full)
      return await this.ffSendClipboardData(e);
    const i = await navigator.clipboard.read().catch((n) => {
      H("Failed to read from the clipboard: " + n);
    });
    i.length == 0 && H("The clipboard has no data.");
    const r = i[0];
    r.types.some((n) => n.startsWith("text/") || n.startsWith("image/png")) || H("The clipboard has no data of supported type (text or image).");
    const s = new this.module.ClipboardData();
    for (const n of r.types) {
      if (n === rt) continue;
      const l = n.startsWith("text/"), c = await r.getType(n);
      l ? s.addText(n, await c.text()) : s.addBinary(n, new Uint8Array(await c.arrayBuffer()));
    }
    await this.sendLocalClipboardData(s, e);
  }
  isClipboardReadBlocked() {
    var _a2;
    const e = (_a2 = this.readPermission) == null ? void 0 : _a2.state;
    return e === "denied" || this.nativeClipboard && (e === "prompt" || this.nativeReadQueryFailed);
  }
  localOfferAuthority() {
    const e = this.monitoringGeneration, i = this.readRevision;
    return () => !this.disposed && !this.paused && this.maySend() && !this.isClipboardReadBlocked() && e === this.monitoringGeneration && i === this.readRevision;
  }
  assertCanSendClipboard(e) {
    var _a2;
    this.isClipboardReadBlocked() && H(((_a2 = this.readPermission) == null ? void 0 : _a2.state) === "denied" ? "Clipboard read permission is denied." : "Clipboard read permission is not granted."), e() || H("The clipboard offer is no longer allowed.");
  }
  async sendLocalClipboardData(e, i) {
    this.assertCanSendClipboard(i), e.isEmpty() || (this.lastSentClipboardData = e, this.offeredLatest = true, await this.remoteDesktopService.onClipboardChanged(e, i, this.nativeClipboard));
  }
  scheduleOnMonitorClipboardUpdate() {
    clearTimeout(this.monitorTimer), this.monitorTimer = this.monitoringActive && !this.disposed ? setTimeout(() => {
      this.monitorTimer = void 0, this.onMonitorClipboard();
    }, Ns) : void 0;
  }
  // With several sessions on a page, the automatic clipboard sync belongs to the one with the keyboard focus: the
  // others neither send the local clipboard nor overwrite it.
  isFocused() {
    return document.hasFocus() && this.remoteDesktopService.hasFocus();
  }
  bindNativeCopyFocus(e, i) {
    this.nativeClipboard && i && (e.focus ?? (e.focus = this.watchNativeCopyFocus(e)));
  }
  watchNativeCopyFocus(e) {
    const i = document.activeElement, r = document.defaultView;
    let s = true;
    const n = () => {
      s && (s = false, r == null ? void 0 : r.removeEventListener("blur", l, true));
    }, l = (c) => {
      c.target !== i && c.target !== r || (n(), e.phase !== "writing" && this.recoverPendingCopy(e));
    };
    return r == null ? void 0 : r.addEventListener("blur", l, true), { current: () => s && document.activeElement === i && this.isFocused(), release: n };
  }
  // An unavailable read or superseded expectation returns undefined. An opaque item is a real observation (null).
  async readClipboardForWrite(e) {
    if (e !== this.shared.observed) return;
    const i = e.entry ?? void 0, r = () => this.maySend() && !this.monitoringSuppressed && !this.isClipboardReadBlocked() && (!this.resumeOnGrant || this.resumeOnGrant.signal.aborted);
    if (!r()) return i;
    const s = this.remoteCopyRevision, n = this.shared.writeRevision, l = this.nativeClipboard ? null : document.defaultView;
    let c = false;
    const f = () => {
      c = true;
    };
    l == null ? void 0 : l.addEventListener("blur", f, true);
    try {
      const h = await Wt().catch((p) => {
        var _a2;
        if (p instanceof DOMException && p.name === "NotAllowedError" && ((_a2 = this.readPermission) == null ? void 0 : _a2.state) !== "granted")
          return i;
      });
      if (!c) return h;
      if (!this.isFocused() || !r() || s !== this.remoteCopyRevision || n !== this.shared.writeRevision || e !== this.shared.observed) return;
      c = false;
      const m = await Wt();
      return c ? void 0 : m;
    } catch {
      return;
    } finally {
      l == null ? void 0 : l.removeEventListener("blur", f, true);
    }
  }
  // Call only after the read's focus, session and document state have been rechecked.
  // Publish a changed entry for every pane. Two opaque clipboard items can never establish a match.
  observeClipboard(e) {
    if (e === void 0) return false;
    const i = this.shared.observed.entry;
    return e !== null && (i === e || Us(i, e)) ? true : (this.shared.observed = { entry: e, remote: false }, false);
  }
  /** Write the latest automatic copy once its session has the focus and the previous write has settled. */
  async flushFocused() {
    var _a2, _b2;
    const e = this.shared.pending.get(this);
    if (!e || e.phase) return;
    if (!this.mayReceive()) {
      this.removePendingCopy(e);
      return;
    }
    const i = ((_a2 = e.focus) == null ? void 0 : _a2.current()) ?? this.isFocused();
    if (e.focus && !i) {
      this.recoverPendingCopy(e);
      return;
    }
    if (this.bindNativeCopyFocus(e, i), this.shared.writing || !i) {
      e.deferred = true;
      return;
    }
    if (e.deferred) {
      const r = this.shared.writeRevision, s = this.shared.observed;
      e.phase = "checking";
      const n = await this.readClipboardForWrite(e.expected);
      if (e.phase = void 0, this.shared.pending.get(this) !== e) return;
      if (!(((_b2 = e.focus) == null ? void 0 : _b2.current()) ?? this.isFocused())) {
        e.focus && this.recoverPendingCopy(e);
        return;
      }
      if (!this.mayReceive()) {
        this.removePendingCopy(e);
        return;
      }
      if (this.shared.writing || this.shared.writeRevision !== r || this.shared.observed !== s)
        return this.flushFocused();
      if (!this.observeClipboard(n)) {
        this.recoverPendingCopy(e);
        return;
      }
    }
    e.phase = "writing";
    try {
      await this.writeRemoteCopy(e.data, e.expected, () => {
        var _a3;
        return this.shared.pending.get(this) === e && (((_a3 = e.focus) == null ? void 0 : _a3.current()) ?? this.isFocused());
      });
    } catch {
      this.recoverPendingCopy(e);
    } finally {
      this.removePendingCopy(e);
    }
  }
  offerRemoteCopy(e) {
    this.clipboardDataToSave = e, this.remoteDesktopService.emitClipboardRemoteUpdateEvent();
  }
  // This callback is required to send initial clipboard state if available.
  async onForceClipboardUpdate() {
    try {
      if (this.disposed)
        return;
      const e = this.localOfferAuthority();
      this.lastSentClipboardData && e() ? await this.sendLocalClipboardData(this.lastSentClipboardData, e) : (this.withdrawn || (this.withdrawn = this.paused && this.lastSentClipboardData !== null), this.offeredLatest = false, this.isClipboardReadBlocked() && this.revokeLocalOffer(), await this.remoteDesktopService.onClipboardChangedEmpty());
    } catch (e) {
      console.error("Failed to send initial clipboard state: " + e);
    }
  }
  // The server copied something of its own: the latest there is no longer this side's, and nothing of this side's is
  // to be offered again on resuming. True when the copy is to be dropped: while paused.
  serverCopied() {
    return this.clearRemoteCopy(), this.offeredLatest = false, this.withdrawn = false, this.paused || this.disposed || !this.mayReceive();
  }
  acceptsRemoteClipboardData(e, i) {
    return i === void 0 ? !this.serverCopied() && !e.isEmpty() : e.isEmpty() ? (this.serverCopied() || (this.remoteOffer = i), false) : this.remoteOffer === i && !this.paused && !this.disposed && this.mayReceive();
  }
  onRemoteClipboardChangedManualMode(e, i) {
    this.acceptsRemoteClipboardData(e, i) && this.offerRemoteCopy(e);
  }
  onRemoteClipboardChangedAutoMode(e, i) {
    if (!this.acceptsRemoteClipboardData(e, i)) return;
    this.removePendingCopy();
    const r = this.isFocused(), s = {
      data: e,
      expected: this.shared.observed,
      waitingForWrite: this.shared.writing ? this.shared.writeRevision : void 0,
      deferred: this.shared.writing || !r
    };
    this.shared.pending.set(this, s), this.bindNativeCopyFocus(s, r), queueMicrotask(() => this.flushFocused());
  }
  isCurrentMonitor(e) {
    return !this.disposed && this.monitoringActive && e === this.monitoringGeneration;
  }
  // Called periodically to monitor clipboard changes
  async onMonitorClipboard() {
    var _a2, _b2;
    const e = this.monitoringGeneration, i = this.shared.writeRevision, r = this.shared.observed, s = this.remoteCopyRevision;
    let n = false;
    try {
      if (!this.isCurrentMonitor(e) || this.monitoringSuppressed || this.shared.writing || !this.isFocused())
        return;
      const l = this.localOfferAuthority();
      if (!l()) return;
      const c = await Wt();
      if (!this.isCurrentMonitor(e) || this.monitoringSuppressed || !this.isFocused() || this.shared.writing || i !== this.shared.writeRevision || this.shared.observed !== r || s !== this.remoteCopyRevision || !l()) return;
      const f = this.observeClipboard(c);
      if (!c || "marker" in c || f && r.remote) {
        this.lastSentObserved = null;
        return;
      }
      if (f && ((_a2 = this.shared.pending.get(this)) == null ? void 0 : _a2.expected) === this.shared.observed || this.lastSentObserved === this.shared.observed) return;
      this.lastSentObserved = this.shared.observed;
      const h = new this.module.ClipboardData();
      for (const [m, p] of Object.entries(c.contents))
        m.startsWith("text/") && typeof p == "string" ? h.addText(m, p) : m.startsWith("image/") && p instanceof Uint8Array && h.addBinary(m, p);
      await this.sendLocalClipboardData(h, l);
    } catch (l) {
      if (!this.isCurrentMonitor(e) || this.isClipboardReadBlocked())
        return;
      if (l instanceof DOMException && l.name === "NotAllowedError" && document.hasFocus()) {
        const c = await this.queryClipboardReadPermission();
        if (!this.isCurrentMonitor(e))
          return;
        if (this.observeReadPermission(c), ((_b2 = this.readPermission) == null ? void 0 : _b2.state) !== "granted") {
          console.warn(`Clipboard monitoring disabled: ${l.message}`), this.readPermission && this.resumeMonitoringOnceGranted(this.readPermission, e), n = true;
          return;
        }
      }
      l instanceof Error && ((this.lastClipboardMonitorLoopError === null || this.lastClipboardMonitorLoopError.toString() !== l.toString()) && console.error("Clipboard monitoring error: " + l), this.lastClipboardMonitorLoopError = l);
    } finally {
      if (!n && this.isCurrentMonitor(e)) {
        const l = this.readPermission;
        l && this.isClipboardReadBlocked() ? this.resumeMonitoringOnceGranted(l, e) : this.scheduleOnMonitorClipboardUpdate();
      }
    }
  }
  async queryClipboardReadPermission() {
    var _a2;
    try {
      return ((_a2 = navigator.permissions) == null ? void 0 : _a2.query) ? await navigator.permissions.query({ name: "clipboard-read" }) : "unsupported";
    } catch (e) {
      return e instanceof TypeError || e instanceof DOMException && e.name === "NotSupportedError" ? "unsupported" : "failed";
    }
  }
  observeReadPermission(e) {
    var _a2, _b2, _c;
    (_a2 = this.permissionListener) == null ? void 0 : _a2.abort(), this.nativeReadQueryFailed = e === "failed", this.readPermission = typeof e == "string" ? null : e;
    const i = () => {
      this.isClipboardReadBlocked() && this.revokeLocalOffer();
    };
    this.permissionListener = new AbortController(), (_c = (_b2 = this.readPermission) == null ? void 0 : _b2.addEventListener) == null ? void 0 : _c.call(_b2, "change", i, { signal: this.permissionListener.signal }), i();
  }
  // Restarts monitoring when the user grants the permission (e.g. in the site settings), without a page reload.
  resumeMonitoringOnceGranted(e, i) {
    var _a2;
    (_a2 = this.resumeOnGrant) == null ? void 0 : _a2.abort();
    const r = new AbortController();
    this.resumeOnGrant = r, e.addEventListener(
      "change",
      () => {
        !this.isCurrentMonitor(i) || e.state !== "granted" || (r.abort(), this.scheduleOnMonitorClipboardUpdate());
      },
      { signal: r.signal }
    );
  }
  // Firefox v126 and below does not support `navigator.clipboard.read` and `navigator.clipboard.write`.
  // So, we need to define specific methods to handle text-only clipboard.
  //
  // Also, Firefox v124 and below does not support `navigator.clipboard.readText`.
  // Because of this, we cannot read the data from the clipboard at all.
  // This function is required to retrieve the text data from the `ClipboardData`.
  ffRetrieveTextData(e) {
    for (const i of e.items())
      if (i.mimeType().startsWith("text/")) {
        const r = i.value();
        if (typeof r == "string") return r;
      }
    return "";
  }
  // Firefox specific function.
  // This callback is required to update client clipboard state when remote side has changed.
  ffOnRemoteClipboardChanged(e, i) {
    if (!this.acceptsRemoteClipboardData(e, i))
      return;
    const r = this.ffRetrieveTextData(e);
    r !== "" && this.offerRemoteCopy(r);
  }
  // Firefox specific function. We are using text-only clipboard API here.
  //
  // Sends local clipboard's content to the server.
  // Returns the result of the operation. On failure, it additionally raises an error session event.
  async ffSendClipboardData(e) {
    this.ClipboardApiSupported !== W.TextOnly && H("The browser does not support clipboard read.");
    const i = await navigator.clipboard.readText().catch((s) => {
      H("Failed to read from the clipboard: " + s);
    });
    i.length == 0 && H("The clipboard has no data.");
    const r = new this.module.ClipboardData();
    r.addText("text/plain", i), await this.sendLocalClipboardData(r, e);
  }
}
function nr(t = window) {
  const e = t.document.documentElement, i = t.document.getElementsByTagName("body")[0];
  return {
    x: t.innerWidth ?? e.clientWidth ?? i.clientWidth,
    y: t.innerHeight ?? e.clientHeight ?? i.clientHeight
  };
}
function Ws(t, e = window) {
  if (t) {
    const i = t.getBoundingClientRect();
    if (i.width > 0 && i.height > 0)
      return { x: i.right, y: i.bottom };
  }
  return nr(e);
}
var Ks = (t, e) => e(t, true), Vs = (t, e) => e(t, false), qs = (t) => t.preventDefault(), Gs = /* @__PURE__ */ cs('<div class="svelte-1v9cu6x"><div><div class="screen-viewer svelte-1v9cu6x"><canvas id="renderer" tabindex="0" class="svelte-1v9cu6x"></canvas></div></div></div>');
const Hs = {
  hash: "svelte-1v9cu6x",
  code: `.screen-wrapper.svelte-1v9cu6x {position:relative;}.capturing-inputs.svelte-1v9cu6x {outline:1px solid rgba(0, 97, 166, 0.7);outline-offset:-1px;}canvas.svelte-1v9cu6x {
        /* Not inline: an inline canvas sits on a text baseline, so its line box runs a few pixels past it. */display:block;width:100%;height:100%;}.svelte-1v9cu6x::selection {background-color:transparent;}.screen-wrapper.hidden.svelte-1v9cu6x {pointer-events:none !important;position:absolute !important;visibility:hidden;height:100%;width:100%;transform:translate(-100%, -100%);}`
};
function or(t, e) {
  ji(e, true), ps(t, Hs);
  let i = Ze(e, "scale"), r = Ze(e, "verbose"), s = Ze(e, "flexcenter"), n = Ze(e, "module"), l = Ze(e, "nativeClipboard", 7, false), c = Ft(false), f = () => {
    var _a2, _b2;
    return M.info(`
            capturingInputs: ${document.activeElement === p}
            current active element: ${document.activeElement}
        `), ((_b2 = (_a2 = document.activeElement) == null ? void 0 : _a2.shadowRoot) == null ? void 0 : _b2.firstElementChild) === h;
  }, h, m, p, o = Ft(""), u = Ft(""), a = new Ms(n()), d = new Is(a, n()), b = new Fs(a, d), O = ge.Fit, A = false, g;
  function w(v) {
    f() && Ve(v);
  }
  function L() {
    nt(), ot(), window.addEventListener("keydown", w, false), window.addEventListener("keyup", w, false), window.addEventListener("focus", ie), window.addEventListener("focusin", ie), window.addEventListener("blur", je), document.addEventListener("visibilitychange", ve);
  }
  function F() {
    s() === "true" && (h.style.flexGrow = "", h.style.display = "", h.style.justifyContent = "", h.style.alignItems = "");
  }
  function pe(v) {
    s() === "true" && (h.style.flexGrow = "1", h.style.display = "flex", h.style.justifyContent = "center", h.style.alignItems = "center");
  }
  function be(v, D, $) {
    let T = `height: ${v}; width: ${D}`;
    T = `${T}; max-height: ${v}; max-width: ${D}; min-height: ${v}; min-width: ${D}`, V(o, De(T));
  }
  function ee(v, D, $) {
    V(u, `height: ${v}; width: ${D}; overflow: ${$}`);
  }
  const le = (v) => {
    te(i());
  };
  function nt() {
    a.resizeObservable.subscribe((v) => {
      M.info(`Resize canvas to: ${v.desktopSize.width}x${v.desktopSize.height}`), p.width = v.desktopSize.width, p.height = v.desktopSize.height, te(i());
    });
  }
  function ot() {
    window.addEventListener("resize", le), a.scaleObservable.subscribe((v) => {
      M.info("Change scale!"), te(v);
    }), a.dynamicResizeObservable.subscribe((v) => {
      M.info(`Dynamic resize!, width: ${v.width}, height: ${v.height}`), be(v.height.toString() + "px", v.width.toString() + "px");
    }), a.changeVisibilityObservable.subscribe((v) => {
      V(c, De(v)), v && (ee("100%", "100%", "hidden"), clearTimeout(g), g = setTimeout(() => te(i()), 150));
    });
  }
  function Oe() {
    te(O);
  }
  function te(v) {
    if (!A && (F(), B(c)))
      switch (v) {
        case "fit":
        case ge.Fit:
          M.info("Size to fit"), O = ge.Fit, i("fit"), Ae();
          break;
        case "full":
        case ge.Full:
          M.info("Size to full"), O = ge.Full, Lt(), i("full");
          break;
        case "real":
        case ge.Real:
          M.info("Size to real"), O = ge.Real, $e(), i("real");
          break;
      }
  }
  function Lt() {
    const v = qe(), D = v.x, $ = v.y;
    let T = p.width, P = p.height;
    const Y = Math.min(D / p.width, $ / p.height);
    T = T * Y, P = P * Y, ee(`${$}px`, `${D}px`, "hidden"), T = T > 0 ? T : 0, P = P > 0 ? P : 0, be(`${P}px`, `${T}px`);
  }
  function Ae(v = false) {
    const D = Ge(), $ = m.getBoundingClientRect(), T = D.x - $.x, P = D.y - $.y;
    let Y = p.width, re = p.height;
    if (!v || T < p.width || P < p.height) {
      const we = Math.min(T / p.width, P / p.height);
      Y = Y * we, re = re * we;
    }
    Y = Y > 0 ? Y : 0, re = re > 0 ? re : 0, ee("initial", "initial", "hidden"), be(`${re}px`, `${Y}px`), pe();
  }
  function $e() {
    const v = Ge(), D = m.getBoundingClientRect(), $ = v.x - D.x, T = v.y - D.y;
    $ < p.width || T < p.height ? ee(`${Math.min(T, p.height)}px`, `${Math.min($, p.width)}px`, "auto") : ee("initial", "initial", "initial"), be(`${p.height}px`, `${p.width}px`), pe();
  }
  function at(v) {
    const D = p == null ? void 0 : p.getBoundingClientRect(), $ = (p == null ? void 0 : p.width) / D.width, T = (p == null ? void 0 : p.height) / D.height, P = {
      x: Math.round((v.clientX - D.left) * $),
      y: Math.round((v.clientY - D.top) * T)
    };
    a.updateMousePosition(P);
  }
  function We(v, D) {
    a.mouseButtonState(v, D, true);
  }
  function Pt(v) {
    a.mouseWheel(v);
  }
  function Le(v) {
    p.focus({ preventScroll: true }), a.mouseIn(v);
  }
  function Ke(v) {
    a.mouseOut(v);
  }
  function Ve(v) {
    return a.sendKeyboardEvent(v), true;
  }
  function qe() {
    return nr();
  }
  function Ge() {
    return Ws(e.$$host);
  }
  async function Se() {
    M.info("Start canvas initialization..."), p.width = 800, p.height = 600, a.setCanvas(p), a.setOnCanvasResized(Oe), L();
  }
  function He() {
    let v = {
      irgUserInteraction: b.getExposedFunctions()
    };
    M.info("Component ready"), M.info("Dispatching ready event"), h.dispatchEvent(new CustomEvent("ready", {
      detail: v,
      bubbles: true,
      composed: true
    }));
  }
  function ie() {
    d.flushFocused();
  }
  function je() {
    a.focusLost();
  }
  function ve() {
    document.visibilityState === "hidden" && a.focusLost();
  }
  tr(async () => {
    if (M.verbose = r() === "true", M.info("Dom ready"), await Se(), !A) {
      try {
        await d.initClipboard(l());
      } catch (v) {
        M.error("Clipboard initialization failed: " + v);
      }
      A || He();
    }
  }), ws(() => {
    A = true, clearTimeout(g), d.dispose(), window.removeEventListener("resize", le), window.removeEventListener("keydown", w, false), window.removeEventListener("keyup", w, false), window.removeEventListener("focus", ie), window.removeEventListener("focusin", ie), window.removeEventListener("blur", je), document.removeEventListener("visibilitychange", ve);
  });
  var me = Gs(), de = Bt(me);
  let Ye;
  var Pe = Bt(de), G = Bt(Pe);
  return G.__mousemove = at, G.__mousedown = [Ks, We], G.__mouseup = [Vs, We], G.__contextmenu = [qs], Ut(G, (v) => p = v, () => p), Nt(Pe), Nt(de), Ut(de, (v) => m = v, () => m), Nt(me), Ut(me, (v) => h = v, () => h), Jr(() => {
    Ye = vs(de, 1, `screen-wrapper scale-${i() ?? ""}`, "svelte-1v9cu6x", Ye, {
      hidden: !B(c),
      "capturing-inputs": f
    }), hi(de, "style", B(u)), hi(Pe, "style", B(o));
  }), ut("mouseleave", G, (v) => {
    Ke(v);
  }), ut("mouseenter", G, (v) => {
    Le(v);
  }), ut("wheel", G, Pt), ut("selectstart", G, (v) => {
    v.preventDefault();
  }), Qi(t, me), Yi({
    get scale() {
      return i();
    },
    set scale(v) {
      i(v), Ne();
    },
    get verbose() {
      return r();
    },
    set verbose(v) {
      r(v), Ne();
    },
    get flexcenter() {
      return s();
    },
    set flexcenter(v) {
      s(v), Ne();
    },
    get module() {
      return n();
    },
    set module(v) {
      n(v), Ne();
    },
    get nativeClipboard() {
      return l();
    },
    set nativeClipboard(v = false) {
      l(v), Ne();
    }
  });
}
ds([
  "mousemove",
  "mousedown",
  "mouseup",
  "contextmenu"
]);
customElements.define("iron-remote-desktop", xs(
  or,
  {
    scale: {},
    verbose: {},
    flexcenter: {},
    module: {},
    nativeClipboard: {}
  },
  [],
  [],
  false,
  (t) => class extends t {
    constructor() {
      super(), this.attachShadow({ mode: "open", delegatesFocus: true });
    }
  }
));
const js = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: or
}, Symbol.toStringTag, { value: "Module" }));
export {
  Ls as Config,
  Ps as ConfigBuilder,
  js as default
};
