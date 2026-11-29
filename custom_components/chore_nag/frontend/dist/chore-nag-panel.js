/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const J = globalThis, Ie = J.ShadowRoot && (J.ShadyCSS === void 0 || J.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Pe = Symbol(), ze = /* @__PURE__ */ new WeakMap();
let dt = class {
  constructor(e, t, s) {
    if (this._$cssResult$ = !0, s !== Pe) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (Ie && e === void 0) {
      const s = t !== void 0 && t.length === 1;
      s && (e = ze.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && ze.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const Tt = (i) => new dt(typeof i == "string" ? i : i + "", void 0, Pe), _ = (i, ...e) => {
  const t = i.length === 1 ? i[0] : e.reduce((s, r, n) => s + ((a) => {
    if (a._$cssResult$ === !0) return a.cssText;
    if (typeof a == "number") return a;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + a + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + i[n + 1], i[0]);
  return new dt(t, i, Pe);
}, Ot = (i, e) => {
  if (Ie) i.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const s = document.createElement("style"), r = J.litNonce;
    r !== void 0 && s.setAttribute("nonce", r), s.textContent = t.cssText, i.appendChild(s);
  }
}, je = Ie ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const s of e.cssRules) t += s.cssText;
  return Tt(t);
})(i) : i;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: It, defineProperty: Pt, getOwnPropertyDescriptor: Ht, getOwnPropertyNames: Ut, getOwnPropertySymbols: Dt, getPrototypeOf: Rt } = Object, he = globalThis, Fe = he.trustedTypes, Nt = Fe ? Fe.emptyScript : "", Lt = he.reactiveElementPolyfillSupport, U = (i, e) => i, fe = { toAttribute(i, e) {
  switch (e) {
    case Boolean:
      i = i ? Nt : null;
      break;
    case Object:
    case Array:
      i = i == null ? i : JSON.stringify(i);
  }
  return i;
}, fromAttribute(i, e) {
  let t = i;
  switch (e) {
    case Boolean:
      t = i !== null;
      break;
    case Number:
      t = i === null ? null : Number(i);
      break;
    case Object:
    case Array:
      try {
        t = JSON.parse(i);
      } catch {
        t = null;
      }
  }
  return t;
} }, lt = (i, e) => !It(i, e), Be = { attribute: !0, type: String, converter: fe, reflect: !1, useDefault: !1, hasChanged: lt };
Symbol.metadata ??= Symbol("metadata"), he.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let C = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Be) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const s = Symbol(), r = this.getPropertyDescriptor(e, s, t);
      r !== void 0 && Pt(this.prototype, e, r);
    }
  }
  static getPropertyDescriptor(e, t, s) {
    const { get: r, set: n } = Ht(this.prototype, e) ?? { get() {
      return this[t];
    }, set(a) {
      this[t] = a;
    } };
    return { get: r, set(a) {
      const c = r?.call(this);
      n?.call(this, a), this.requestUpdate(e, c, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? Be;
  }
  static _$Ei() {
    if (this.hasOwnProperty(U("elementProperties"))) return;
    const e = Rt(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(U("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(U("properties"))) {
      const t = this.properties, s = [...Ut(t), ...Dt(t)];
      for (const r of s) this.createProperty(r, t[r]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [s, r] of t) this.elementProperties.set(s, r);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, s] of this.elementProperties) {
      const r = this._$Eu(t, s);
      r !== void 0 && this._$Eh.set(r, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const s = new Set(e.flat(1 / 0).reverse());
      for (const r of s) t.unshift(je(r));
    } else e !== void 0 && t.push(je(e));
    return t;
  }
  static _$Eu(e, t) {
    const s = t.attribute;
    return s === !1 ? void 0 : typeof s == "string" ? s : typeof e == "string" ? e.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
  }
  addController(e) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    const e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
    for (const s of t.keys()) this.hasOwnProperty(s) && (e.set(s, this[s]), delete this[s]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Ot(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, s) {
    this._$AK(e, s);
  }
  _$ET(e, t) {
    const s = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, s);
    if (r !== void 0 && s.reflect === !0) {
      const n = (s.converter?.toAttribute !== void 0 ? s.converter : fe).toAttribute(t, s.type);
      this._$Em = e, n == null ? this.removeAttribute(r) : this.setAttribute(r, n), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const s = this.constructor, r = s._$Eh.get(e);
    if (r !== void 0 && this._$Em !== r) {
      const n = s.getPropertyOptions(r), a = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : fe;
      this._$Em = r;
      const c = a.fromAttribute(t, n.type);
      this[r] = c ?? this._$Ej?.get(r) ?? c, this._$Em = null;
    }
  }
  requestUpdate(e, t, s, r = !1, n) {
    if (e !== void 0) {
      const a = this.constructor;
      if (r === !1 && (n = this[e]), s ??= a.getPropertyOptions(e), !((s.hasChanged ?? lt)(n, t) || s.useDefault && s.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, s)))) return;
      this.C(e, t, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: s, reflect: r, wrapped: n }, a) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), n !== !0 || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || s || (t = void 0), this._$AL.set(e, t)), r === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (t) {
      Promise.reject(t);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [r, n] of this._$Ep) this[r] = n;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [r, n] of s) {
        const { wrapped: a } = n, c = this[r];
        a !== !0 || this._$AL.has(r) || c === void 0 || this.C(r, void 0, n, c);
      }
    }
    let e = !1;
    const t = this._$AL;
    try {
      e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((s) => s.hostUpdate?.()), this.update(t)) : this._$EM();
    } catch (s) {
      throw e = !1, this._$EM(), s;
    }
    e && this._$AE(t);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((t) => t.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    this._$Eq &&= this._$Eq.forEach((t) => this._$ET(t, this[t])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[U("elementProperties")] = /* @__PURE__ */ new Map(), C[U("finalized")] = /* @__PURE__ */ new Map(), Lt?.({ ReactiveElement: C }), (he.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const He = globalThis, We = (i) => i, K = He.trustedTypes, qe = K ? K.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, ct = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, ht = "?" + x, zt = `<${ht}>`, S = document, R = () => S.createComment(""), N = (i) => i === null || typeof i != "object" && typeof i != "function", Ue = Array.isArray, jt = (i) => Ue(i) || typeof i?.[Symbol.iterator] == "function", me = `[ 	
\f\r]`, P = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Je = /-->/g, Ke = />/g, k = RegExp(`>|${me}(?:([^\\s"'>=/]+)(${me}*=${me}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Ve = /'/g, Ye = /"/g, ut = /^(?:script|style|textarea|title)$/i, Ft = (i) => (e, ...t) => ({ _$litType$: i, strings: e, values: t }), o = Ft(1), O = Symbol.for("lit-noChange"), d = Symbol.for("lit-nothing"), Ze = /* @__PURE__ */ new WeakMap(), A = S.createTreeWalker(S, 129);
function pt(i, e) {
  if (!Ue(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return qe !== void 0 ? qe.createHTML(e) : e;
}
const Bt = (i, e) => {
  const t = i.length - 1, s = [];
  let r, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", a = P;
  for (let c = 0; c < t; c++) {
    const l = i[c];
    let h, m, p = -1, y = 0;
    for (; y < l.length && (a.lastIndex = y, m = a.exec(l), m !== null); ) y = a.lastIndex, a === P ? m[1] === "!--" ? a = Je : m[1] !== void 0 ? a = Ke : m[2] !== void 0 ? (ut.test(m[2]) && (r = RegExp("</" + m[2], "g")), a = k) : m[3] !== void 0 && (a = k) : a === k ? m[0] === ">" ? (a = r ?? P, p = -1) : m[1] === void 0 ? p = -2 : (p = a.lastIndex - m[2].length, h = m[1], a = m[3] === void 0 ? k : m[3] === '"' ? Ye : Ve) : a === Ye || a === Ve ? a = k : a === Je || a === Ke ? a = P : (a = k, r = void 0);
    const w = a === k && i[c + 1].startsWith("/>") ? " " : "";
    n += a === P ? l + zt : p >= 0 ? (s.push(h), l.slice(0, p) + ct + l.slice(p) + x + w) : l + x + (p === -2 ? c : w);
  }
  return [pt(i, n + (i[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class L {
  constructor({ strings: e, _$litType$: t }, s) {
    let r;
    this.parts = [];
    let n = 0, a = 0;
    const c = e.length - 1, l = this.parts, [h, m] = Bt(e, t);
    if (this.el = L.createElement(h, s), A.currentNode = this.el.content, t === 2 || t === 3) {
      const p = this.el.content.firstChild;
      p.replaceWith(...p.childNodes);
    }
    for (; (r = A.nextNode()) !== null && l.length < c; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const p of r.getAttributeNames()) if (p.endsWith(ct)) {
          const y = m[a++], w = r.getAttribute(p).split(x), W = /([.?@])?(.*)/.exec(y);
          l.push({ type: 1, index: n, name: W[2], strings: w, ctor: W[1] === "." ? qt : W[1] === "?" ? Jt : W[1] === "@" ? Kt : ue }), r.removeAttribute(p);
        } else p.startsWith(x) && (l.push({ type: 6, index: n }), r.removeAttribute(p));
        if (ut.test(r.tagName)) {
          const p = r.textContent.split(x), y = p.length - 1;
          if (y > 0) {
            r.textContent = K ? K.emptyScript : "";
            for (let w = 0; w < y; w++) r.append(p[w], R()), A.nextNode(), l.push({ type: 2, index: ++n });
            r.append(p[y], R());
          }
        }
      } else if (r.nodeType === 8) if (r.data === ht) l.push({ type: 2, index: n });
      else {
        let p = -1;
        for (; (p = r.data.indexOf(x, p + 1)) !== -1; ) l.push({ type: 7, index: n }), p += x.length - 1;
      }
      n++;
    }
  }
  static createElement(e, t) {
    const s = S.createElement("template");
    return s.innerHTML = e, s;
  }
}
function I(i, e, t = i, s) {
  if (e === O) return e;
  let r = s !== void 0 ? t._$Co?.[s] : t._$Cl;
  const n = N(e) ? void 0 : e._$litDirective$;
  return r?.constructor !== n && (r?._$AO?.(!1), n === void 0 ? r = void 0 : (r = new n(i), r._$AT(i, t, s)), s !== void 0 ? (t._$Co ??= [])[s] = r : t._$Cl = r), r !== void 0 && (e = I(i, r._$AS(i, e.values), r, s)), e;
}
class Wt {
  constructor(e, t) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: t }, parts: s } = this._$AD, r = (e?.creationScope ?? S).importNode(t, !0);
    A.currentNode = r;
    let n = A.nextNode(), a = 0, c = 0, l = s[0];
    for (; l !== void 0; ) {
      if (a === l.index) {
        let h;
        l.type === 2 ? h = new F(n, n.nextSibling, this, e) : l.type === 1 ? h = new l.ctor(n, l.name, l.strings, this, e) : l.type === 6 && (h = new Vt(n, this, e)), this._$AV.push(h), l = s[++c];
      }
      a !== l?.index && (n = A.nextNode(), a++);
    }
    return A.currentNode = S, r;
  }
  p(e) {
    let t = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(e, s, t), t += s.strings.length - 2) : s._$AI(e[t])), t++;
  }
}
class F {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, s, r) {
    this.type = 2, this._$AH = d, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = s, this.options = r, this._$Cv = r?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const t = this._$AM;
    return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, t = this) {
    e = I(this, e, t), N(e) ? e === d || e == null || e === "" ? (this._$AH !== d && this._$AR(), this._$AH = d) : e !== this._$AH && e !== O && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : jt(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== d && N(this._$AH) ? this._$AA.nextSibling.data = e : this.T(S.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: s } = e, r = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = L.createElement(pt(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === r) this._$AH.p(t);
    else {
      const n = new Wt(r, this), a = n.u(this.options);
      n.p(t), this.T(a), this._$AH = n;
    }
  }
  _$AC(e) {
    let t = Ze.get(e.strings);
    return t === void 0 && Ze.set(e.strings, t = new L(e)), t;
  }
  k(e) {
    Ue(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let s, r = 0;
    for (const n of e) r === t.length ? t.push(s = new F(this.O(R()), this.O(R()), this, this.options)) : s = t[r], s._$AI(n), r++;
    r < t.length && (this._$AR(s && s._$AB.nextSibling, r), t.length = r);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const s = We(e).nextSibling;
      We(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class ue {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, s, r, n) {
    this.type = 1, this._$AH = d, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = n, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = d;
  }
  _$AI(e, t = this, s, r) {
    const n = this.strings;
    let a = !1;
    if (n === void 0) e = I(this, e, t, 0), a = !N(e) || e !== this._$AH && e !== O, a && (this._$AH = e);
    else {
      const c = e;
      let l, h;
      for (e = n[0], l = 0; l < n.length - 1; l++) h = I(this, c[s + l], t, l), h === O && (h = this._$AH[l]), a ||= !N(h) || h !== this._$AH[l], h === d ? e = d : e !== d && (e += (h ?? "") + n[l + 1]), this._$AH[l] = h;
    }
    a && !r && this.j(e);
  }
  j(e) {
    e === d ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class qt extends ue {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === d ? void 0 : e;
  }
}
class Jt extends ue {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== d);
  }
}
class Kt extends ue {
  constructor(e, t, s, r, n) {
    super(e, t, s, r, n), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = I(this, e, t, 0) ?? d) === O) return;
    const s = this._$AH, r = e === d && s !== d || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, n = e !== d && (s === d || r);
    r && this.element.removeEventListener(this.name, this, s), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Vt {
  constructor(e, t, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    I(this, e);
  }
}
const Yt = He.litHtmlPolyfillSupport;
Yt?.(L, F), (He.litHtmlVersions ??= []).push("3.3.3");
const Zt = (i, e, t) => {
  const s = t?.renderBefore ?? e;
  let r = s._$litPart$;
  if (r === void 0) {
    const n = t?.renderBefore ?? null;
    s._$litPart$ = r = new F(e.insertBefore(R(), n), n, void 0, t ?? {});
  }
  return r._$AI(i), r;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const De = globalThis;
class g extends C {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Zt(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return O;
  }
}
g._$litElement$ = !0, g.finalized = !0, De.litElementHydrateSupport?.({ LitElement: g });
const Gt = De.litElementPolyfillSupport;
Gt?.({ LitElement: g });
(De.litElementVersions ??= []).push("4.2.2");
const Xt = "chore_nag", mt = "/api/chore_nag/photo";
function ft(i, e = {}) {
  const t = { type: i };
  return e.limit !== void 0 && (t.limit = e.limit), e.before !== void 0 && (t.before = e.before), t;
}
function Qt(i) {
  return i.callWS({ type: "chore_nag/state" });
}
async function Ge(i, e) {
  return (await i.callWS(ft("chore_nag/feed", e))).entries;
}
async function Xe(i, e) {
  return (await i.callWS(ft("chore_nag/skips", e))).entries;
}
async function es(i, e) {
  const t = await i.connection.subscribeMessage(
    () => e(),
    { type: "chore_nag/subscribe" },
    { resubscribe: !1 }
  );
  return () => {
    try {
      Promise.resolve(t()).catch(() => {
      });
    } catch {
    }
  };
}
function b(i, e, t) {
  return i.callService.call(i, Xt, e, t, void 0, !1).then(() => {
  });
}
function ts(i, e) {
  return b(i, "create_chore", { ...e });
}
function ss(i, e, t) {
  return b(i, "update_chore", { chore_id: e, ...t });
}
function is(i, e) {
  return b(i, "delete_chore", { chore_id: e });
}
function rs(i, e, t) {
  const s = { chore_id: e };
  return t && (s.photo_id = t), b(i, "complete", s);
}
function as(i, e, t, s) {
  const r = { chore_id: e, return_after: t };
  return s && s.trim() && (r.reason = s.trim()), b(i, "mark_impossible", r);
}
function ns(i, e) {
  return b(i, "make_due", { chore_id: e });
}
function os(i, e) {
  return b(i, "start_timer", { name: e });
}
function ds(i, e, t) {
  return b(i, "stop_timer", t ? { timer_id: e, ended_at: t.toISOString() } : { timer_id: e });
}
function ls(i, e, t) {
  return b(i, "set_timer_end", { timer_id: e, ended_at: t.toISOString() });
}
function cs(i, e) {
  return b(i, "cancel_timer", { timer_id: e });
}
async function hs(i, e) {
  const t = new FormData();
  t.append("file", e);
  const s = await i.fetchWithAuth(mt, { method: "POST", body: t });
  if (!s.ok)
    throw s.status === 413 ? new Error("The photo is too large. The limit is 10 MB.") : s.status === 415 ? new Error("This photo format is not supported.") : new Error(`Photo upload failed (${s.status}).`);
  return (await s.json()).photo_id;
}
async function us(i, e) {
  return (await i.callWS({ type: "auth/sign_path", path: `${mt}/${e}` })).path;
}
function H(i) {
  return i && typeof i == "object" && "message" in i && typeof i.message == "string" ? i.message : typeof i == "string" ? i : "Something went wrong.";
}
function ps(i) {
  return i.callWS({ type: "chore_nag/debug_info" });
}
function ms(i, e, t) {
  return b(i, "debug_nag_now", { chore_id: e, participant: t });
}
function fs(i, e) {
  return b(i, "debug_undo_completion", { chore_id: e });
}
function gs(i) {
  return b(i, "debug_rollover", {});
}
const bs = new Intl.RelativeTimeFormat("en", { numeric: "auto" }), $s = [
  ["year", 365 * 24 * 3600],
  ["month", 720 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];
function B(i, e) {
  const t = (new Date(i).getTime() - e.getTime()) / 1e3, s = Math.abs(t);
  if (s < 45) return "just now";
  for (const [r, n] of $s)
    if (s >= n * 0.95 || r === "minute") {
      const a = Math.round(t / n);
      return bs.format(a === 0 ? Math.sign(t) : a, r);
    }
  return "just now";
}
function gt(i) {
  const e = Math.round(i * 100) / 100;
  return e === 0 ? 0 : e;
}
function f(i) {
  return String(gt(i));
}
function bt(i) {
  const e = gt(i);
  return e > 0 ? `+${e}` : e < 0 ? `−${Math.abs(e)}` : "0";
}
function _s(i, e) {
  const t = i.scores[e] ?? {};
  return i.participants.map((s) => ({ id: s.id, name: s.name, value: t[s.id] ?? 0 })).sort((s, r) => r.value - s.value || s.name.localeCompare(r.name));
}
const vs = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
function Re(i) {
  const [e, t] = i.split("-").map(Number);
  return !e || !t ? i : vs.format(new Date(Date.UTC(e, t - 1, 1)));
}
function ys(i, e) {
  switch (i) {
    case "1d":
      return "1 day";
    case "3d":
      return "3 days";
    case "1w":
      return "1 week";
    case "after_parent":
      return `After next ${e ?? "parent chore"}`;
  }
}
const $t = {
  hardest_worker: "Hardest Worker",
  most_independent: "Most Independent"
};
function _t(i, e) {
  return i ? e[i] ?? i : "Someone";
}
function vt(i, e) {
  return i.map((t) => _t(t, e)).join(" & ");
}
function V(i) {
  const e = Math.round(i);
  if (e < 60) return `${e} min`;
  const t = Math.floor(e / 60);
  return e % 60 ? `${t} h ${e % 60} min` : `${t} h`;
}
function Y(i) {
  const e = (t, s) => `${f(t)} ${s}${t === 1 ? "" : "s"}`;
  return i >= 168 && i % 168 === 0 ? e(i / 168, "week") : i >= 24 && i % 24 === 0 ? e(i / 24, "day") : i >= 48 ? e(Math.round(i / 24 * 10) / 10, "day") : `${f(Math.round(i * 10) / 10)} h`;
}
function ws(i, e) {
  return i / -Math.log(1 - e);
}
function Qe(i) {
  return i == null || i === "" ? "none" : typeof i == "number" ? f(i) : typeof i == "string" || typeof i == "boolean" ? String(i) : null;
}
function xs(i) {
  if (!i || typeof i != "object") return "";
  const e = [];
  for (const [t, s] of Object.entries(i)) {
    const r = t.replace(/_/g, " ");
    if (t === "leeway" && Array.isArray(s) && s.every((n) => typeof n == "number"))
      e.push(`leeway ${Y(s[0])} → ${Y(s[1])}`);
    else if (Array.isArray(s) && s.length === 2) {
      const n = Qe(s[0]), a = Qe(s[1]);
      e.push(n !== null && a !== null ? `${r} ${n} → ${a}` : r);
    } else
      e.push(r);
  }
  return e.join(", ");
}
function ks(i, e) {
  const t = _t(i.actor, e), s = i.chore_name ?? "a chore", r = i.data ?? {};
  switch (i.kind) {
    case "chore_completed": {
      const n = typeof r.points == "number" ? ` (+${f(r.points)} pts)` : "";
      return `${t} completed ${s}${n}`;
    }
    case "chore_impossible": {
      const n = typeof r.reason == "string" && r.reason ? `: ${r.reason}` : "";
      return `${t} marked ${s} as impossible${n}`;
    }
    case "chore_updated": {
      const n = xs(r.changes);
      return n ? `${t} changed ${s}: ${n}` : `${t} changed ${s}`;
    }
    case "chore_created":
      return `${t} created ${s}`;
    case "chore_deleted":
      return `${t} deleted ${s}`;
    case "skip":
      return `${t} skipped ${s}`;
    case "timed_chore": {
      const n = typeof r.minutes == "number" ? ` for ${V(r.minutes)}` : "", a = typeof r.points == "number" ? ` (+${f(r.points)} pts)` : "";
      return `${t} did ${s}${n}${a}`;
    }
    case "title_awarded": {
      const n = Array.isArray(r.winners) ? r.winners : [], a = $t[String(r.title)] ?? String(r.title), c = typeof r.month == "string" ? ` of ${Re(r.month)}` : "", l = n.length > 1 ? "are" : "is";
      return `${vt(n, e) || "Nobody"} ${l} ${a}${c}`;
    }
    default:
      return `${t}: ${String(i.kind)}`;
  }
}
function Ne(i) {
  const e = {};
  for (const t of i?.participants ?? []) e[t.id] = t.name;
  return e;
}
const Z = (i) => i ? new Date(i).getTime() : Number.POSITIVE_INFINITY;
function pe(i, e) {
  if (!(!i || !e))
    return i.chores.find((t) => t.id === e);
}
function yt(i) {
  return (i?.chores ?? []).filter((e) => e.status === "due").sort((e, t) => Z(e.due_at) - Z(t.due_at));
}
function As(i) {
  return (i?.chores ?? []).filter((e) => e.status === "not_due").sort((e, t) => Z(e.due_at) - Z(t.due_at) || e.name.localeCompare(t.name));
}
function Ss(i) {
  return (i?.chores ?? []).filter((e) => e.status === "impossible").sort((e, t) => e.name.localeCompare(t.name));
}
function Le(i, e) {
  if (!(e.schedule.type !== "triggered" || !e.schedule.parent_id))
    return pe(i, e.schedule.parent_id)?.name;
}
function wt(i) {
  return i.points * (i.status === "not_due" ? i.early_fraction : 1);
}
function Es(i) {
  return `+${Math.round((i?.settings.photo_bonus ?? 0) * 100)}%`;
}
function Ms(i, e) {
  const t = i?.settings.return_options?.length ? i.settings.return_options : ["1d", "3d", "1w", "after_parent"], r = ["1d", "3d", "1w"].filter((n) => t.includes(n));
  return e.schedule.type === "triggered" && e.schedule.parent_id && t.includes("after_parent") && r.push("after_parent"), r;
}
function Cs(i, e) {
  const t = e.schedule;
  if (t.type === "recurring") return `Every ~${f(t.interval_days)} ${t.interval_days === 1 ? "day" : "days"}`;
  if (t.type === "manual") return "No schedule";
  const s = `~${f(t.delay_hours)} ${t.delay_hours === 1 ? "hour" : "hours"}`, r = t.parent_id ? pe(i, t.parent_id)?.name : void 0;
  return r ? `${s} after ${r}` : `${s} after an automation triggers it`;
}
function ge(i, e) {
  return i.due_at ? `due ${B(i.due_at, e)}` : "due";
}
function xt(i, e, t) {
  if (e.due_at) return `due ${B(e.due_at, t)}`;
  if (e.schedule.type === "triggered") {
    const s = Le(i, e);
    return s ? `after next ${s}` : "when an automation triggers it";
  }
  return e.schedule.type === "manual" ? "any time" : "not scheduled";
}
function kt(i, e, t) {
  const s = e.impossible;
  if (!s) return "paused";
  if (s.after_parent) {
    const r = Le(i, e);
    return r ? `after next ${r}` : "after its parent chore";
  }
  return s.resume_at ? `back ${B(s.resume_at, t)}` : "paused";
}
function T(...i) {
  return i.filter(Boolean).join(" · ");
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const At = Symbol.for(""), Ts = (i) => {
  if (i?.r === At) return i?._$litStatic$;
}, Os = (i) => ({ _$litStatic$: i, r: At }), et = /* @__PURE__ */ new Map(), Is = (i) => (e, ...t) => {
  const s = t.length;
  let r, n;
  const a = [], c = [];
  let l, h = 0, m = !1;
  for (; h < s; ) {
    for (l = e[h]; h < s && (n = t[h], (r = Ts(n)) !== void 0); ) l += r + e[++h], m = !0;
    h !== s && c.push(n), a.push(l), h++;
  }
  if (h === s && a.push(e[s]), m) {
    const p = a.join("$$lit$$");
    (e = et.get(p)) === void 0 && (a.raw = a, et.set(p, e = a)), t = c;
  }
  return i(e, ...t);
}, Ps = Is(o), E = (i) => !!customElements.get(i);
function $(i, e) {
  customElements.get(i) || customElements.define(i, e);
}
function u(i, e, t = {}) {
  const s = E("ha-button") ? "ha-button" : E("mwc-button") ? "mwc-button" : "button", r = Os(s), n = ["btn", t.primary ? "primary" : "", t.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return Ps`<${r}
    class=${n}
    data-action=${t.action ?? d}
    data-id=${t.id ?? d}
    aria-label=${t.label ?? d}
    appearance=${s === "ha-button" && !t.primary ? "plain" : d}
    variant=${s === "ha-button" && t.destructive ? "danger" : d}
    ?unelevated=${s === "mwc-button" && t.primary}
    ?disabled=${!!t.disabled}
    type=${s === "button" ? "button" : d}
    @click=${(a) => {
    a.stopPropagation(), t.disabled || e(a);
  }}
  >${i}</${r}>`;
}
function z(i, e, t, s = {}) {
  const r = (a) => {
    a.stopPropagation(), t(a);
  }, n = E("ha-icon") ? o`<ha-icon icon=${i}></ha-icon>` : o`<span class="icon-fallback">${e}</span>`;
  return E("ha-icon-button") ? o`<ha-icon-button
      .label=${e}
      title=${e}
      data-action=${s.action ?? d}
      data-id=${s.id ?? d}
      @click=${r}
      >${n}</ha-icon-button
    >` : o`<button
    type="button"
    class="icon-btn"
    aria-label=${e}
    title=${e}
    data-action=${s.action ?? d}
    data-id=${s.id ?? d}
    @click=${r}
  >
    ${n}
  </button>`;
}
function j(i, e = "error", t) {
  return E("ha-alert") ? o`<ha-alert
      alert-type=${e}
      ?dismissable=${!!t}
      data-error=${e === "error" ? "" : d}
      @alert-dismissed-clicked=${() => t?.()}
      >${i}</ha-alert
    >` : o`<div class="alert ${e}" role=${e === "error" ? "alert" : "status"} data-error=${e === "error" ? "" : d}>
    <span class="alert-text">${i}</span>
    ${t ? z("mdi:close", "Dismiss", () => t()) : d}
  </div>`;
}
const v = _`
  :host {
    color: var(--primary-text-color);
  }

  /* Fallback look for ha-card when HA has not registered it (e.g. tests). */
  ha-card:not(:defined) {
    display: block;
    background: var(--ha-card-background, var(--card-background-color, #fff));
    border-radius: var(--ha-card-border-radius, 12px);
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
    color: var(--primary-text-color);
  }
  ha-card {
    display: block;
    margin-bottom: 16px;
    overflow: hidden;
  }

  .card-header {
    margin: 0;
    padding: 12px 16px 4px;
    font-size: var(--ha-card-header-font-size, var(--ha-font-size-2xl, 24px));
    font-weight: var(--ha-font-weight-normal, 400);
    line-height: 48px;
    letter-spacing: -0.012em;
    color: var(--ha-card-header-color, var(--primary-text-color));
  }
  .card-subheader {
    padding: 0 16px 8px;
    margin-top: -8px;
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-m, 14px);
  }

  /* Settings-list style rows */
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 56px;
    padding: 4px 8px 4px 16px;
    box-sizing: border-box;
    border-top: 1px solid var(--divider-color);
  }
  .row:first-of-type,
  .card-header + .row,
  .card-subheader + .row {
    border-top: none;
  }
  .row.tall {
    min-height: 72px;
  }
  .row-main {
    flex: 1 1 auto;
    min-width: 0;
    padding: 8px 0;
  }
  .row-main.clickable {
    cursor: pointer;
  }
  .row-main.clickable:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .line1 {
    font-size: var(--ha-font-size-m, 14px);
    color: var(--primary-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .line2 {
    font-size: var(--ha-font-size-s, 12px);
    color: var(--secondary-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .wrap {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .meta {
    flex: 0 0 auto;
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-m, 14px);
    white-space: nowrap;
  }
  .empty {
    padding: 16px;
    color: var(--secondary-text-color);
  }
  .card-actions {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 8px;
    padding: 8px;
    border-top: 1px solid var(--divider-color);
  }

  /* Native fallbacks for HA buttons */
  button.btn {
    font: inherit;
    font-size: var(--ha-font-size-m, 14px);
    font-weight: var(--ha-font-weight-medium, 500);
    min-height: 36px;
    padding: 0 12px;
    border: none;
    border-radius: var(--ha-border-radius-md, 4px);
    background: transparent;
    color: var(--primary-color);
    cursor: pointer;
    white-space: nowrap;
  }
  button.btn.primary {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }
  button.btn.destructive {
    color: var(--error-color);
  }
  button.btn.primary.destructive {
    background: var(--error-color);
    color: var(--text-primary-color, #fff);
  }
  button.btn:disabled {
    color: var(--disabled-text-color);
    background: transparent;
    cursor: default;
  }
  button.btn:focus-visible,
  button.icon-btn:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  button.icon-btn {
    font: inherit;
    min-width: 48px;
    min-height: 48px;
    border: none;
    background: transparent;
    color: var(--secondary-text-color);
    cursor: pointer;
    border-radius: 50%;
  }
  ha-button,
  mwc-button {
    flex: 0 0 auto;
  }
  ha-icon-button {
    color: var(--secondary-text-color);
  }

  /* Native alert fallback */
  .alert {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 8px 8px 16px;
    margin-bottom: 16px;
    border-left: 4px solid var(--error-color);
    border-radius: var(--ha-border-radius-sm, 4px);
    background: var(--card-background-color);
    color: var(--primary-text-color);
  }
  .alert.info {
    border-left-color: var(--info-color, var(--primary-color));
  }
  .alert.warning {
    border-left-color: var(--warning-color);
  }
  .alert-text {
    flex: 1;
  }
  ha-alert {
    display: block;
    margin-bottom: 16px;
  }

  /* Native form controls, styled after HA's text fields */
  .field {
    display: block;
    margin: 8px 0 16px;
  }
  .field > .label {
    display: block;
    font-size: var(--ha-font-size-s, 12px);
    color: var(--secondary-text-color);
    margin-bottom: 4px;
  }
  input[type="text"],
  input[type="number"],
  input[type="time"],
  select {
    box-sizing: border-box;
    width: 100%;
    min-height: 48px;
    padding: 0 12px;
    font: inherit;
    font-size: var(--ha-font-size-m, 16px);
    color: var(--primary-text-color);
    background: var(--input-fill-color, var(--secondary-background-color));
    border: none;
    border-bottom: 1px solid var(--input-idle-line-color, var(--secondary-text-color));
    border-radius: var(--ha-border-radius-sm, 4px) var(--ha-border-radius-sm, 4px) 0 0;
  }
  input:focus,
  select:focus {
    outline: none;
    border-bottom: 2px solid var(--primary-color);
  }
  input[type="radio"],
  input[type="checkbox"] {
    accent-color: var(--primary-color);
    width: 20px;
    height: 20px;
    margin: 0;
  }
  .choice {
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 48px;
    cursor: pointer;
  }
  .invalid {
    color: var(--error-color);
    font-size: var(--ha-font-size-s, 12px);
    margin-top: 4px;
  }
`, Hs = 1920;
function Us() {
  return typeof navigator < "u" && typeof navigator.mediaDevices?.getUserMedia == "function";
}
const X = class X extends g {
  constructor() {
    super(), this._stream = null, this._closed = !1, this._error = null, this._ready = !1;
  }
  connectedCallback() {
    super.connectedCallback(), this._closed = !1, this.start();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._closed = !0, this.stop();
  }
  async start() {
    if (!Us()) {
      this._error = window.isSecureContext ? "This browser can't show the camera here. Choose a photo instead." : "The camera only works when Home Assistant is opened over HTTPS. Choose a photo instead, or switch the app's server URL to https://.";
      return;
    }
    try {
      const e = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: !1
      });
      if (this._closed) {
        e.getTracks().forEach((s) => s.stop());
        return;
      }
      this._stream = e, await this.updateComplete;
      const t = this.renderRoot.querySelector("video");
      t && (t.srcObject = e, await t.play().catch(() => {
      })), this._ready = !0;
    } catch (e) {
      const t = e?.name;
      this._error = t === "NotAllowedError" ? "Camera access was denied. Allow it for Home Assistant, or choose a photo instead." : "The camera isn't available here. Choose a photo instead.";
    }
  }
  stop() {
    this._stream?.getTracks().forEach((e) => e.stop()), this._stream = null;
  }
  emit(e, t) {
    this.dispatchEvent(new CustomEvent(e, { detail: t }));
  }
  shoot() {
    const e = this.renderRoot.querySelector("video");
    if (!e || !e.videoWidth) return;
    const t = Math.min(1, Hs / Math.max(e.videoWidth, e.videoHeight)), s = document.createElement("canvas");
    s.width = Math.round(e.videoWidth * t), s.height = Math.round(e.videoHeight * t), s.getContext("2d")?.drawImage(e, 0, 0, s.width, s.height), s.toBlob(
      (r) => {
        if (!r) {
          this._error = "Couldn't take the photo. Choose a photo instead.";
          return;
        }
        this.stop(), this.emit("camera-photo", { file: new File([r], "photo.jpg", { type: "image/jpeg" }) });
      },
      "image/jpeg",
      0.85
    );
  }
  render() {
    return o`
      ${this._error ? o`<p class="status" role="alert">${this._error}</p>` : o`<video playsinline muted autoplay aria-label="Camera preview"></video>
            ${this._ready ? d : o`<p class="status" role="status">Opening camera…</p>`}`}
      <div class="buttons">
        ${u("Cancel", () => this.emit("camera-cancel"), { action: "camera-cancel" })}
        ${u("Choose from gallery", () => this.emit("camera-gallery"), { action: "camera-gallery" })}
        ${this._error ? d : u("Take photo", () => this.shoot(), {
      primary: !0,
      action: "camera-shoot",
      disabled: !this._ready
    })}
      </div>
    `;
  }
};
X.properties = {
  _error: { state: !0 },
  _ready: { state: !0 }
}, X.styles = [
  v,
  _`
      video {
        display: block;
        width: 100%;
        max-height: 60vh;
        border-radius: var(--ha-card-border-radius, 12px);
        background: #000;
        object-fit: contain;
      }
      .buttons {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 12px;
      }
      .status {
        color: var(--secondary-text-color);
        margin: 8px 0;
      }
    `
];
let be = X;
$("chore-nag-camera", be);
const Q = class Q extends g {
  constructor() {
    super(), this.choreId = null, this.now = /* @__PURE__ */ new Date(), this.reset();
  }
  reset() {
    this._mode = "actions", this._returnAfter = null, this._reason = "", this._busy = null, this._completed = null;
  }
  willUpdate(e) {
    e.has("choreId") && this.reset();
  }
  updated() {
    const e = this.renderRoot.querySelector("dialog");
    if (e && !e.open)
      if (typeof e.showModal == "function")
        try {
          e.showModal();
        } catch {
          e.setAttribute("open", "");
        }
      else
        e.setAttribute("open", "");
  }
  close() {
    const e = this.renderRoot.querySelector("dialog");
    e?.open && typeof e.close == "function" && e.close(), this.store?.clearError(), this.dispatchEvent(new CustomEvent("dialog-closed", { bubbles: !0, composed: !0 }));
  }
  async complete(e, t) {
    this._busy = t ? "photo" : e.id;
    const s = await this.store.run(async () => {
      const r = t ? await hs(this.store.hass, t) : void 0;
      await rs(this.store.hass, e.id, r);
    });
    this._busy = null, s && this._mode !== "after" && (this._completed = { id: e.id, name: e.name }, this._mode = "after");
  }
  openOther(e) {
    this.dispatchEvent(new CustomEvent("open-chore", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  async confirmImpossible(e) {
    if (!this._returnAfter) return;
    this._busy = "impossible";
    const t = await this.store.run(
      () => as(this.store.hass, e.id, this._returnAfter, this._reason || void 0)
    );
    this._busy = null, t && this.close();
  }
  onPhoto(e, t) {
    const s = e.target, r = s.files?.[0];
    s.value = "", r && this.complete(t, r);
  }
  /** In-page camera (webviews may ignore `capture`); it explains itself when the camera can't open. */
  choosePhoto() {
    this._mode = "camera";
  }
  pickFile() {
    this.renderRoot.querySelector("input[data-gallery]")?.click();
  }
  renderCamera(e) {
    return o`
      <chore-nag-camera
        @camera-photo=${(t) => {
      this._mode = "actions", this.complete(e, t.detail.file);
    }}
        @camera-gallery=${() => this.pickFile()}
        @camera-cancel=${() => this._mode = "actions"}
      ></chore-nag-camera>
      ${this.fileInputs(e)}
    `;
  }
  fileInputs(e) {
    return o`<input class="hidden-input" type="file" accept="image/*" data-gallery @change=${(s) => {
      this._mode = "actions", this.onPhoto(s, e);
    }} />`;
  }
  renderActions(e) {
    const t = this.store.state, s = e.status === "due" ? ge(e, this.now) : e.status === "impossible" ? `paused, ${kt(t, e, this.now)}` : xt(t, e, this.now), r = wt(e), n = this._busy !== null;
    return o`
      <p class="intro">${T(e.area, s, `${f(r)} pts`)}</p>
      <div class="actions-list">
        ${u(e.status === "not_due" ? `Done early (+${f(r)} pts)` : "Done", () => this.complete(e), {
      primary: !0,
      action: "dialog-done",
      disabled: n
    })}
        ${u(`Done with photo (${Es(t)})`, () => this.choosePhoto(), {
      action: "dialog-photo",
      disabled: n
    })}
        ${e.status === "due" ? u("Mark impossible", () => this._mode = "impossible", {
      action: "dialog-impossible",
      disabled: n
    }) : d}
      </div>
      ${this._busy === "photo" ? o`<p class="status" role="status">Uploading photo…</p>` : d}
    `;
  }
  renderImpossible(e) {
    const t = this.store.state, s = Le(t, e), r = Ms(t, e);
    return o`
      <p class="intro">Nags for this chore stop now. Choose when it comes back.</p>
      <div role="radiogroup" aria-label="Comes back after">
        ${r.map(
      (n) => o`<label class="choice" data-return=${n}>
            <input
              type="radio"
              name="return_after"
              .value=${n}
              .checked=${this._returnAfter === n}
              @change=${(a) => {
        a.target.checked && (this._returnAfter = n);
      }}
            />${ys(n, s)}
          </label>`
    )}
      </div>
      <label class="field">
        <span class="label">Reason (optional)</span>
        <input
          type="text"
          name="reason"
          maxlength="120"
          .value=${this._reason}
          @input=${(n) => this._reason = n.target.value}
        />
      </label>
    `;
  }
  renderAfter() {
    const e = this.store.state, t = yt(e).filter((s) => s.id !== this._completed?.id);
    return o`
      <p class="intro">${this._completed?.name} is done.</p>
      <h3 class="section-title">Also due</h3>
      <div class="also">
        ${t.length === 0 ? o`<p class="status">Nothing else is due.</p>` : t.map(
      (s) => o`<div class="row" data-also-id=${s.id}>
                <div class="row-main">
                  <div class="line1">${s.name}</div>
                  <div class="line2">${T(s.area, ge(s, this.now), `${f(s.points)} pts`)}</div>
                </div>
                ${u("Open", () => this.openOther(s.id), {
        action: "open",
        id: s.id,
        label: `Open: ${s.name}`
      })}
              </div>`
    )}
      </div>
    `;
  }
  renderFooter(e) {
    return this._mode === "impossible" && e ? o`<div class="footer">
        ${u("Back", () => this._mode = "actions", { action: "impossible-back" })}
        ${u("Mark impossible", () => this.confirmImpossible(e), {
      primary: !0,
      action: "confirm-impossible",
      disabled: !this._returnAfter || this._busy !== null
    })}
      </div>` : o`<div class="footer">${u("Close", () => this.close(), { action: "close" })}</div>`;
  }
  render() {
    if (!this.choreId || !this.store) return d;
    const e = pe(this.store.state, this.choreId), t = this._mode === "after" ? "Nice work" : e?.name ?? "Chore";
    let s;
    this._mode === "after" ? s = this.renderAfter() : e ? this._mode === "impossible" ? s = this.renderImpossible(e) : this._mode === "camera" ? s = this.renderCamera(e) : s = this.renderActions(e) : s = o`<p class="intro">This chore no longer exists.</p>`;
    const r = o`
      <div class="dlg-body">
        ${this.store.error ? j(this.store.error, "error") : d} ${s}
      </div>
      ${this.renderFooter(e)}
    `;
    return E("ha-dialog") ? o`<ha-dialog
        open
        .heading=${t}
        @closed=${(n) => {
      n.target === n.currentTarget && this.close();
    }}
        >${r}</ha-dialog
      >` : o`<dialog
      aria-labelledby="dlg-title"
      @cancel=${(n) => {
      n.preventDefault(), this.close();
    }}
    >
      <div class="dlg-header">
        <h2 class="dlg-title" id="dlg-title">${t}</h2>
        ${z("mdi:close", "Close", () => this.close())}
      </div>
      ${r}
    </dialog>`;
  }
};
Q.properties = {
  store: { attribute: !1 },
  choreId: { attribute: !1 },
  now: { attribute: !1 },
  _mode: { state: !0 },
  _returnAfter: { state: !0 },
  _reason: { state: !0 },
  _busy: { state: !0 },
  _completed: { state: !0 }
}, Q.styles = [
  v,
  _`
      dialog {
        box-sizing: border-box;
        width: min(560px, calc(100vw - 32px));
        max-height: calc(100vh - 32px);
        padding: 0;
        border: none;
        border-radius: var(--ha-dialog-border-radius, var(--ha-border-radius-3xl, 24px));
        background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--card-background-color)));
        color: var(--primary-text-color);
      }
      dialog::backdrop {
        background: var(--mdc-dialog-scrim-color, rgba(0, 0, 0, 0.32));
      }
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 8px 0 24px;
      }
      .dlg-title {
        flex: 1;
        margin: 0;
        font-size: var(--ha-font-size-xl, 22px);
        font-weight: var(--ha-font-weight-normal, 400);
        line-height: 1.3;
        overflow-wrap: anywhere;
      }
      .dlg-body {
        padding: 0 24px 8px;
      }
      ha-dialog .dlg-body {
        padding: 0;
      }
      .intro {
        margin: 0 0 16px;
        color: var(--secondary-text-color);
      }
      .actions-list {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        margin-bottom: 8px;
      }
      .footer {
        display: flex;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 16px 16px;
      }
      ha-dialog .footer {
        padding: 8px 0 0;
      }
      .section-title {
        margin: 16px 0 0;
        font-size: var(--ha-font-size-l, 16px);
        font-weight: var(--ha-font-weight-medium, 500);
      }
      .also .row {
        padding-left: 0;
        padding-right: 0;
      }
      .hidden-input {
        display: none;
      }
      .status {
        color: var(--secondary-text-color);
        margin: 8px 0;
      }
    `
];
let $e = Q;
$("chore-nag-actions-dialog", $e);
const Ds = {
  recurring: "Repeats after it was last done",
  triggered: "Follows another chore or an automation",
  manual: "No schedule: log it when you do it"
}, Rs = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], _e = { hours: 1, days: 24, weeks: 168 };
function Ns(i) {
  for (const e of ["weeks", "days"])
    if (i % _e[e] === 0) return { leeway: String(i / _e[e]), leeway_unit: e };
  return { leeway: String(i), leeway_unit: "hours" };
}
const G = (i) => Number(i.leeway) * _e[i.leeway_unit];
function ve() {
  return {
    name: "",
    area: "",
    points: "",
    schedule_type: "recurring",
    interval_days: "",
    delay_hours: "",
    parent_id: "",
    leeway: "1",
    leeway_unit: "days",
    nag_enabled: !1,
    weekdays: [],
    start: "",
    end: ""
  };
}
function Ls(i) {
  const e = ve();
  return e.name = i.name, e.area = i.area ?? "", e.points = String(i.points), Object.assign(e, Ns(i.leeway_hours ?? 24)), e.schedule_type = i.schedule.type, i.schedule.type === "recurring" ? e.interval_days = String(i.schedule.interval_days) : i.schedule.type === "triggered" && (e.delay_hours = String(i.schedule.delay_hours), e.parent_id = i.schedule.parent_id ?? ""), i.nag_window && (e.nag_enabled = !0, e.weekdays = [...i.nag_window.weekdays], e.start = i.nag_window.start, e.end = i.nag_window.end), e;
}
function tt(i) {
  const e = {};
  i.name.trim() || (e.name = "Enter a name.");
  const t = Number(i.points);
  if ((i.points.trim() === "" || !Number.isInteger(t) || t < 1) && (e.points = "Points must be a whole number of at least 1."), i.schedule_type === "recurring") {
    const r = Number(i.interval_days);
    (i.interval_days.trim() === "" || !Number.isFinite(r) || r <= 0) && (e.interval_days = "Must be more than 0.");
  } else if (i.schedule_type === "triggered") {
    const r = Number(i.delay_hours);
    (i.delay_hours.trim() === "" || !Number.isFinite(r) || r <= 0) && (e.delay_hours = "Must be more than 0.");
  }
  const s = Number(i.leeway);
  return (i.leeway.trim() === "" || !Number.isFinite(s) || s <= 0) && (e.leeway = "Must be more than 0."), i.nag_enabled && (i.weekdays.length === 0 && (e.weekdays = "Pick at least one day."), (!/^\d{2}:\d{2}$/.test(i.start) || !/^\d{2}:\d{2}$/.test(i.end)) && (e.times = "Enter a start and end time.")), e;
}
function St(i) {
  return i.nag_enabled ? { weekdays: [...i.weekdays].sort((e, t) => e - t), start: i.start, end: i.end } : null;
}
function zs(i) {
  const e = { name: i.name.trim(), points: Number(i.points), schedule_type: i.schedule_type };
  i.area.trim() && (e.area = i.area.trim()), i.schedule_type === "recurring" ? e.interval_days = Number(i.interval_days) : i.schedule_type === "triggered" && (e.delay_hours = Number(i.delay_hours), i.parent_id && (e.parent_id = i.parent_id)), e.leeway_hours = G(i);
  const t = St(i);
  return t && (e.nag_window = t), e;
}
const js = (i, e) => JSON.stringify(i) === JSON.stringify(e);
function Fs(i, e) {
  const t = {}, s = e.name.trim();
  s !== i.name && (t.name = s);
  const r = e.area.trim() || null;
  r !== (i.area ?? null) && (t.area = r);
  const n = Number(e.points);
  n !== i.points && (t.points = n);
  const a = i.schedule;
  if (e.schedule_type !== a.type)
    t.schedule_type = e.schedule_type, e.schedule_type === "recurring" ? t.interval_days = Number(e.interval_days) : e.schedule_type === "triggered" && (t.delay_hours = Number(e.delay_hours), e.parent_id && (t.parent_id = e.parent_id));
  else if (a.type === "recurring")
    Number(e.interval_days) !== a.interval_days && (t.interval_days = Number(e.interval_days));
  else if (a.type === "triggered") {
    Number(e.delay_hours) !== a.delay_hours && (t.delay_hours = Number(e.delay_hours));
    const h = e.parent_id || null;
    h !== a.parent_id && (t.parent_id = h);
  }
  G(e) !== (i.leeway_hours ?? 24) && (t.leeway_hours = G(e));
  const c = St(e), l = i.nag_window ? { weekdays: [...i.nag_window.weekdays].sort((h, m) => h - m), start: i.nag_window.start, end: i.nag_window.end } : null;
  return js(c, l) || (t.nag_window = c), t;
}
const ee = class ee extends g {
  constructor() {
    super(), this.readOnly = !1, this._editing = null, this._form = ve(), this._errors = {}, this._confirmDelete = null, this._busy = !1;
  }
  startNew() {
    this._editing = "new", this._form = ve(), this._errors = {}, this._confirmDelete = null;
  }
  startEdit(e) {
    this._editing = e.id, this._form = Ls(e), this._errors = {}, this._confirmDelete = null;
  }
  cancel() {
    this._editing = null, this._errors = {};
  }
  set(e, t) {
    this._form = { ...this._form, [e]: t }, Object.keys(this._errors).length && (this._errors = tt(this._form));
  }
  async save() {
    const e = tt(this._form);
    if (this._errors = e, Object.keys(e).length) return;
    const t = this.store;
    let s;
    if (this._editing === "new") {
      const n = zs(this._form);
      s = () => ts(t.hass, n);
    } else {
      const n = t.state?.chores.find((c) => c.id === this._editing);
      if (!n) {
        this._editing = null;
        return;
      }
      const a = Fs(n, this._form);
      if (Object.keys(a).length === 0) {
        this._editing = null;
        return;
      }
      s = () => ss(t.hass, n.id, a);
    }
    this._busy = !0;
    const r = await t.run(s);
    this._busy = !1, r && (this._editing = null);
  }
  async doDelete(e) {
    this._busy = !0, await this.store.run(() => is(this.store.hass, e)), this._busy = !1, this._confirmDelete = null;
  }
  err(e) {
    return this._errors[e] ? o`<div class="invalid">${this._errors[e]}</div>` : d;
  }
  textField(e, t, s = "text", r = {}) {
    const n = e;
    return o`<label class="field">
      <span class="label">${t}</span>
      <input
        type=${s}
        name=${e}
        inputmode=${r.inputmode ?? d}
        min=${r.min ?? d}
        step=${r.step ?? d}
        maxlength=${r.maxlength ?? d}
        .value=${this._form[n]}
        @input=${(a) => this.set(n, a.target.value)}
      />
      ${this.err(e)}
    </label>`;
  }
  renderLeeway(e) {
    const t = this._form, s = G(t), r = Number.isFinite(s) && s > 0;
    return o`<div class="two">
        ${this.textField("leeway", "Leeway", "number", { min: "0", step: "any", inputmode: "decimal" })}
        <label class="field">
          <span class="label">Unit</span>
          <select
            name="leeway_unit"
            @change=${(n) => this.set("leeway_unit", n.target.value)}
          >
            ${["hours", "days", "weeks"].map(
      (n) => o`<option value=${n} ?selected=${t.leeway_unit === n}>${n}</option>`
    )}
          </select>
        </label>
      </div>
      <p class="hint" data-leeway-hint>
        How long after it's due it's still fine.${r ? o` While due, about one nag every ${Y(ws(s, e))}
              (${Math.round(e * 100)}% chance of one within the leeway).` : d}
      </p>`;
  }
  renderForm() {
    const e = this._form, t = this.store.state, s = t.chores.filter((r) => r.id !== this._editing).sort((r, n) => r.name.localeCompare(n.name));
    return o`<ha-card>
      <h2 class="card-header">${this._editing === "new" ? "New chore" : "Edit chore"}</h2>
      <div class="form">
        ${this.textField("name", "Name", "text", { maxlength: "80" })}
        ${this.textField("area", "Area (optional)", "text", { maxlength: "80" })}
        ${this.textField("points", "Points", "number", { min: "1", step: "1", inputmode: "numeric" })}

        <fieldset>
          <legend>Schedule</legend>
          ${["recurring", "triggered", "manual"].map(
      (r) => o`<label class="choice">
              <input
                type="radio"
                name="schedule_type"
                .value=${r}
                value=${r}
                .checked=${e.schedule_type === r}
                @change=${(n) => {
        n.target.checked && this.set("schedule_type", r);
      }}
              />${Ds[r]}
            </label>`
    )}
        </fieldset>

        ${e.schedule_type === "manual" ? o`<p class="hint">Never nagged on its own. Use it as the starting point for other chores, like <em>Load dishwasher</em> before <em>Unload dishwasher</em>.</p>` : e.schedule_type === "recurring" ? this.textField("interval_days", "Every ~N days", "number", { min: "0", step: "any", inputmode: "decimal" }) : o`<div class="two">
              ${this.textField("delay_hours", "~N hours after", "number", { min: "0", step: "any", inputmode: "decimal" })}
              <label class="field">
                <span class="label">After</span>
                <select
                  name="parent_id"
                  @change=${(r) => this.set("parent_id", r.target.value)}
                >
                  <option value="" ?selected=${e.parent_id === ""}>Only via automation</option>
                  ${s.map(
      (r) => o`<option value=${r.id} ?selected=${e.parent_id === r.id}>${r.name}</option>`
    )}
                </select>
              </label>
            </div>`}

        ${this.renderLeeway(t.settings.nag_chance ?? 0.75)}

        <label class="choice">
          <input
            type="checkbox"
            name="nag_enabled"
            .checked=${e.nag_enabled}
            @change=${(r) => this.set("nag_enabled", r.target.checked)}
          />Only nag at certain times
        </label>
        ${e.nag_enabled ? o`<fieldset>
                <legend>Days</legend>
                <div class="days">
                  ${Rs.map(
      (r, n) => o`<label class="choice">
                      <input
                        type="checkbox"
                        name="weekday"
                        value=${String(n)}
                        .checked=${e.weekdays.includes(n)}
                        @change=${(a) => {
        const c = a.target.checked, l = e.weekdays.filter((h) => h !== n);
        this.set("weekdays", c ? [...l, n] : l);
      }}
                      />${r}
                    </label>`
    )}
                </div>
                ${this.err("weekdays")}
              </fieldset>
              <div class="two">
                ${this.textField("start", "From", "time")} ${this.textField("end", "Until", "time")}
              </div>
              ${this.err("times")}` : d}
      </div>
      <div class="card-actions">
        ${u("Cancel", () => this.cancel(), { action: "cancel" })}
        ${u("Save", () => this.save(), { primary: !0, action: "save", disabled: this._busy })}
      </div>
    </ha-card>`;
  }
  renderList() {
    const e = this.store.state, t = [...e.chores].sort((s, r) => s.name.localeCompare(r.name));
    return o`<ha-card>
      <div class="header-row">
        <h2 class="card-header">Chores</h2>
        ${this.readOnly ? d : u("Add chore", () => this.startNew(), { action: "add" })}
      </div>
      ${t.length === 0 ? o`<div class="empty">No chores yet.${this.readOnly ? "" : " Add the first one."}</div>` : t.map(
      (s) => this._confirmDelete === s.id ? o`<div class="confirm" role="alertdialog" aria-label="Confirm delete">
                  <span class="line1">Delete ${s.name}? Its history stays in the feed.</span>
                  ${u("Cancel", () => this._confirmDelete = null, { action: "cancel-delete" })}
                  ${u("Delete", () => this.doDelete(s.id), {
        primary: !0,
        destructive: !0,
        action: "confirm-delete",
        disabled: this._busy
      })}
                </div>` : o`<div class="row" data-chore-id=${s.id}>
                  <div class="row-main">
                    <div class="line1">${s.name}</div>
                    <div class="line2">
                      ${T(
        s.area,
        Cs(e, s),
        `${f(s.points)} pts`,
        `leeway ${Y(s.leeway_hours ?? 24)}`,
        s.nag_window ? "nag window" : null
      )}
                    </div>
                  </div>
                  ${this.readOnly ? d : o`${z("mdi:pencil", `Edit ${s.name}`, () => this.startEdit(s), {
        action: "edit",
        id: s.id
      })}
                      ${z("mdi:delete", `Delete ${s.name}`, () => this._confirmDelete = s.id, {
        action: "delete",
        id: s.id
      })}`}
                </div>`
    )}
    </ha-card>`;
  }
  render() {
    return this.store?.state ? this._editing && !this.readOnly ? this.renderForm() : this.renderList() : d;
  }
};
ee.properties = {
  store: { attribute: !1 },
  readOnly: { type: Boolean },
  _editing: { state: !0 },
  _form: { state: !0 },
  _errors: { state: !0 },
  _confirmDelete: { state: !0 },
  _busy: { state: !0 }
}, ee.styles = [
  v,
  _`
      .form {
        padding: 0 16px 8px;
      }
      .hint {
        margin: 0 0 16px;
        color: var(--secondary-text-color);
      }
      fieldset {
        border: none;
        margin: 0 0 16px;
        padding: 0;
        min-width: 0;
      }
      legend {
        padding: 0;
        margin-bottom: 4px;
        font-size: var(--ha-font-size-s, 12px);
        color: var(--secondary-text-color);
      }
      .two {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 0 16px;
      }
      .days {
        display: flex;
        flex-wrap: wrap;
        gap: 0 16px;
      }
      .days .choice {
        gap: 8px;
      }
      .confirm {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 8px 8px 16px;
        border-top: 1px solid var(--divider-color);
      }
      .confirm .line1 {
        flex: 1 1 160px;
        white-space: normal;
      }
      .header-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-right: 8px;
      }
    `
];
let ye = ee;
$("chore-nag-chore-editor", ye);
const te = class te extends g {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1;
  }
  open(e) {
    this.readOnly || this.dispatchEvent(new CustomEvent("open-chore", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  row(e, t, s, r) {
    const n = !this.readOnly;
    return o`<div class="row" data-due-id=${r === "due" ? e.id : d} data-chore-id=${e.id}>
      <div
        class="row-main ${n ? "clickable" : ""}"
        role=${n ? "button" : d}
        tabindex=${n ? "0" : d}
        @click=${() => this.open(e.id)}
        @keydown=${(a) => {
      (a.key === "Enter" || a.key === " ") && (a.preventDefault(), this.open(e.id));
    }}
      >
        <div class="line1">${e.name}</div>
        <div class="line2">${t}</div>
      </div>
      ${s}
    </div>`;
  }
  render() {
    const e = this.store?.state;
    if (!e) return d;
    if (e.chores.length === 0)
      return o`<ha-card><div class="empty">No chores yet. Add one in the Chores tab.</div></ha-card>`;
    const t = yt(e), s = As(e), r = Ss(e), n = this.readOnly;
    return o`
      <ha-card>
        <h2 class="card-header">Due</h2>
        ${t.length === 0 ? o`<div class="empty">Nothing is due. Enjoy it while it lasts.</div>` : t.map(
      (a) => this.row(
        a,
        T(a.area, ge(a, this.now)),
        o`<span class="meta">${f(a.points)} pts</span>
                  ${n ? d : u("Open", () => this.open(a.id), {
          action: "open",
          id: a.id,
          label: `Open: ${a.name}`
        })}`,
        "due"
      )
    )}
      </ha-card>

      ${s.length ? o`<ha-card>
            <h2 class="card-header">Coming up</h2>
            ${s.map(
      (a) => this.row(
        a,
        T(a.area, xt(e, a, this.now)),
        o`<span class="meta">${n ? f(a.points) : `+${f(wt(a))}`} pts</span>
                  ${n ? d : u("Open", () => this.open(a.id), {
          action: "open",
          id: a.id,
          label: `Open: ${a.name}`
        })}`,
        "upcoming"
      )
    )}
          </ha-card>` : d}

      ${r.length ? o`<ha-card>
            <h2 class="card-header">Paused</h2>
            ${r.map((a) => {
      const c = a.impossible ? e.participants.find((l) => l.id === a.impossible.by)?.name : void 0;
      return this.row(
        a,
        T(
          kt(e, a, this.now),
          c ? `marked by ${c}${a.impossible?.reason ? `: ${a.impossible.reason}` : ""}` : a.impossible?.reason
        ),
        d,
        "paused"
      );
    })}
          </ha-card>` : d}
    `;
  }
};
te.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean }
}, te.styles = v;
let we = te;
$("chore-nag-due-list", we);
const se = class se extends g {
  constructor() {
    super(), this.observer = null, this.requested = !1, this._src = null, this._failed = !1;
  }
  connectedCallback() {
    super.connectedCallback(), typeof IntersectionObserver == "function" ? (this.observer = new IntersectionObserver((e) => {
      e.some((t) => t.isIntersecting) && this.load();
    }), this.observer.observe(this)) : this.load();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.observer?.disconnect(), this.observer = null;
  }
  willUpdate(e) {
    e.has("photoId") && e.get("photoId") !== void 0 && (this.requested = !1, this._src = null, this._failed = !1, this.load());
  }
  async load() {
    if (!(this.requested || !this.hass || !this.photoId)) {
      this.requested = !0, this.observer?.disconnect();
      try {
        this._src = await us(this.hass, this.photoId);
      } catch {
        this._failed = !0;
      }
    }
  }
  render() {
    return this._failed ? o`<span class="expired">Photo expired</span>` : this._src ? o`<a href=${this._src} target="_blank" rel="noopener" aria-label="Open photo">
      <img src=${this._src} alt="Photo proof" loading="lazy" @error=${() => this._failed = !0} />
    </a>` : o`<div class="ph" aria-hidden="true"></div>`;
  }
};
se.properties = {
  hass: { attribute: !1 },
  photoId: { attribute: !1 },
  _src: { state: !0 },
  _failed: { state: !0 }
}, se.styles = _`
    :host {
      display: block;
      flex: 0 0 auto;
    }
    a,
    img,
    .ph {
      display: block;
      width: 56px;
      height: 56px;
    }
    img,
    .ph {
      object-fit: cover;
      border-radius: var(--ha-border-radius-md, 8px);
      background: var(--secondary-background-color);
    }
    .expired {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--secondary-text-color);
      white-space: nowrap;
    }
  `;
let xe = se;
$("chore-nag-photo", xe);
const Et = _`
  .feed-row .row-main {
    padding: 8px 0;
  }
  .feed-row .line1 {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .more {
    display: flex;
    justify-content: center;
    padding: 8px;
    border-top: 1px solid var(--divider-color);
  }
`;
function Mt(i, e, t, s, r = () => d) {
  return i.map((n) => {
    const a = n.kind === "chore_completed" && typeof n.data?.photo_id == "string" ? n.data.photo_id : null;
    return o`<div class="row feed-row" data-kind=${n.kind}>
      <div class="row-main">
        <div class="line1">${ks(n, e)}</div>
        <div class="line2" title=${new Date(n.at).toLocaleString()}>${B(n.at, t)}</div>
      </div>
      ${a ? o`<chore-nag-photo .hass=${s} .photoId=${a}></chore-nag-photo>` : d}
      ${r(n)}
    </div>`;
  });
}
const ie = class ie extends g {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this._loadingMore = !1;
  }
  /** Own timed chores of this month: the end time can still be corrected. */
  editTimer(e) {
    const t = this.store.state, s = e.kind === "timed_chore" ? e.data?.timer_id : void 0;
    return !t || !s || e.actor !== t.me || !t.timers?.some((r) => r.id === s && r.ended_at !== null) ? d : u(
      "Edit end",
      () => this.dispatchEvent(new CustomEvent("open-timer", { detail: { id: s }, bubbles: !0, composed: !0 })),
      { action: "timer-edit", id: s, label: `Edit end time: ${e.chore_name ?? "timed chore"}` }
    );
  }
  async more() {
    this._loadingMore = !0, await this.store.loadMoreFeed(), this._loadingMore = !1;
  }
  render() {
    const e = this.store;
    if (!e?.state) return d;
    const t = Ne(e.state);
    return o`<ha-card>
      <h2 class="card-header">Feed</h2>
      ${e.feed.length === 0 ? o`<div class="empty">Nothing has happened yet.</div>` : Mt(e.feed, t, this.now, e.hass, (s) => this.editTimer(s))}
      ${e.feedHasMore && e.feed.length ? o`<div class="more">
            ${u("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : d}
    </ha-card>`;
  }
};
ie.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, ie.styles = [v, Et];
let ke = ie;
$("chore-nag-feed-view", ke);
const st = ["hardest_worker", "most_independent"], re = class re extends g {
  render() {
    const e = this.store?.state;
    if (!e) return d;
    if (e.hall_of_fame.length === 0)
      return o`<ha-card>
        <h2 class="card-header">Hall of fame</h2>
        <div class="empty">No titles yet. The first ones are awarded on the 1st.</div>
      </ha-card>`;
    const t = Ne(e), s = /* @__PURE__ */ new Map();
    for (const n of e.hall_of_fame)
      s.has(n.month) || s.set(n.month, []), s.get(n.month).push(n);
    return [...s.keys()].sort().reverse().map(
      (n) => o`<ha-card data-month=${n}>
        <h2 class="card-header">${Re(n)}</h2>
        ${s.get(n).sort((a, c) => st.indexOf(a.title) - st.indexOf(c.title)).map(
        (a) => o`<div class="row">
              <div class="row-main">
                <div class="line1 wrap">${vt(a.winners, t)}</div>
                <div class="line2">${$t[a.title] ?? a.title}</div>
              </div>
              <span class="meta"
                >${a.title === "hardest_worker" ? `${f(a.score)} pts` : bt(a.score)}</span
              >
            </div>`
      )}
      </ha-card>`
    );
  }
};
re.properties = { store: { attribute: !1 } }, re.styles = v;
let Ae = re;
$("chore-nag-hall-of-fame", Ae);
const Bs = _`
  .rank {
    flex: 0 0 24px;
    color: var(--secondary-text-color);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .value {
    flex: 0 0 auto;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
  }
  .me .line1,
  .me .value {
    color: var(--primary-color);
    font-weight: var(--ha-font-weight-medium, 500);
  }
`;
function Ws(i, e, t) {
  let s = _s(i, e), r = null, n = 0;
  return s.map((a, c) => {
    const l = a.value === r ? n : c + 1;
    return r = a.value, n = l, o`<div class="row ${a.id === i.me ? "me" : ""}" data-rank-id=${a.id}>
      <span class="rank">${l}</span>
      <div class="row-main"><div class="line1">${a.name}</div></div>
      <span class="value">${e === "points" ? `${f(a.value)} pts` : bt(a.value)}</span>
    </div>`;
  });
}
const ae = class ae extends g {
  card(e, t, s, r) {
    return o`<ha-card data-board=${t}>
      <h2 class="card-header">${s}</h2>
      <div class="card-subheader">${Re(e.scores.month)} · ${r}</div>
      ${e.participants.length === 0 ? o`<div class="empty">No participants yet.</div>` : Ws(e, t)}
    </ha-card>`;
  }
  render() {
    const e = this.store?.state;
    return e ? o`<div class="boards">
      ${this.card(e, "points", "Hardest Worker", "points from completed chores")}
      ${this.card(e, "initiative", "Most Independent", "chores done without being nagged, minus skipped nags")}
    </div>` : d;
  }
};
ae.properties = { store: { attribute: !1 } }, ae.styles = [
  v,
  Bs,
  _`
      .boards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 0 16px;
      }
    `
];
let Se = ae;
$("chore-nag-leaderboard", Se);
const ne = class ne extends g {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this._loadingMore = !1;
  }
  async more() {
    this._loadingMore = !0, await this.store.loadMoreSkips(), this._loadingMore = !1;
  }
  render() {
    const e = this.store;
    return e?.state ? o`<ha-card>
      <h2 class="card-header">Skips</h2>
      <div class="card-subheader">Nags that got no reaction before the next one went out.</div>
      ${e.skips.length === 0 ? o`<div class="empty">No skipped nags.</div>` : Mt(e.skips, Ne(e.state), this.now, e.hass)}
      ${e.skipsHasMore && e.skips.length ? o`<div class="more">
            ${u("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : d}
    </ha-card>` : d;
  }
};
ne.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, ne.styles = [v, Et];
let Ee = ne;
$("chore-nag-skips-view", Ee);
function it(i, e) {
  const t = i.ended_at ? new Date(i.ended_at) : e;
  return Math.max(0, (t.getTime() - new Date(i.started_at).getTime()) / 6e4);
}
function Ct(i, e) {
  return Math.round(e * (i.settings.timer_points_per_minute ?? 0) * 100) / 100;
}
function qs(i) {
  return i?.timers?.find((e) => e.participant === i.me && e.ended_at === null);
}
function Js(i) {
  const e = [
    ...[...i.state?.timers ?? []].reverse().map((t) => t.name),
    ...i.feed.filter((t) => t.kind === "timed_chore" && t.chore_name).map((t) => t.chore_name)
  ];
  return [...new Set(e)].slice(0, 20);
}
const rt = (i) => new Date(i).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), oe = class oe extends g {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1, this.bare = !1, this._name = "", this._busy = !1, this._confirmCancel = !1;
  }
  async start() {
    const e = this._name.trim();
    if (!e || this._busy) return;
    this._busy = !0;
    const t = await this.store.run(() => os(this.store.hass, e));
    this._busy = !1, t && (this._name = "");
  }
  async cancel(e) {
    this._confirmCancel = !1, this._busy = !0, await this.store.run(() => cs(this.store.hass, e.id)), this._busy = !1;
  }
  openTimer(e) {
    this.dispatchEvent(new CustomEvent("open-timer", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  renderMine(e, t) {
    const s = it(t, this.now);
    return o`<div class="row" data-timer-id=${t.id} data-mine>
      <div class="row-main">
        <div class="line1">${t.name}</div>
        <div class="line2">
          started ${rt(t.started_at)} · ${V(s)} · +${f(Ct(e, s))} pts so far
        </div>
      </div>
      <div class="actions">
        ${this._confirmCancel ? o`${u("Discard", () => this.cancel(t), { action: "timer-cancel-confirm", destructive: !0, disabled: this._busy })}
            ${u("Keep", () => this._confirmCancel = !1, { action: "timer-cancel-keep" })}` : o`${u("Cancel", () => this._confirmCancel = !0, { action: "timer-cancel", disabled: this._busy })}
            ${u("Stop", () => this.openTimer(t.id), { action: "timer-stop", id: t.id, primary: !0, disabled: this._busy })}`}
      </div>
    </div>`;
  }
  renderStart() {
    const e = Js(this.store);
    return o`<div class="start">
      <input
        type="text"
        name="timer_name"
        maxlength="80"
        placeholder="What are you doing?"
        aria-label="Timed chore name"
        list="timer-names"
        .value=${this._name}
        @input=${(t) => this._name = t.target.value}
        @keydown=${(t) => {
      t.key === "Enter" && this.start();
    }}
      />
      <datalist id="timer-names">${e.map((t) => o`<option value=${t}></option>`)}</datalist>
      ${u("Start", () => this.start(), {
      action: "timer-start",
      primary: !0,
      disabled: this._busy || !this._name.trim()
    })}
    </div>`;
  }
  render() {
    const e = this.store?.state;
    if (!e) return d;
    const t = Object.fromEntries(e.participants.map((a) => [a.id, a.name])), s = qs(e), r = (e.timers ?? []).filter((a) => a.ended_at === null && a.participant !== e.me);
    if (this.readOnly && r.length === 0) return d;
    const n = o`
      ${this.bare ? o`<div class="section-title">Timed chore</div>` : o`<h2 class="card-header">Timed chore</h2>`}
      ${this.readOnly ? d : s ? this.renderMine(e, s) : this.renderStart()}
      ${r.map(
      (a) => o`<div class="row" data-timer-id=${a.id}>
          <div class="row-main">
            <div class="line1">${t[a.participant] ?? a.participant}: ${a.name}</div>
            <div class="line2">started ${rt(a.started_at)} · ${V(it(a, this.now))}</div>
          </div>
        </div>`
    )}
    `;
    return this.bare ? n : o`<ha-card>${n}</ha-card>`;
  }
};
oe.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean },
  bare: { type: Boolean },
  // inside another card: no ha-card wrapper
  _name: { state: !0 },
  _busy: { state: !0 },
  _confirmCancel: { state: !0 }
}, oe.styles = [
  v,
  _`
      .start {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 0 16px 12px;
      }
      .start input {
        flex: 1;
        min-width: 0;
      }
      .section-title {
        padding: 8px 16px 4px;
        font-size: var(--ha-font-size-s, 12px);
        font-weight: var(--ha-font-weight-medium, 500);
        color: var(--secondary-text-color);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 4px;
      }
    `
];
let Me = oe;
$("chore-nag-timer-card", Me);
const q = (i) => String(i).padStart(2, "0");
function D(i) {
  return `${i.getFullYear()}-${q(i.getMonth() + 1)}-${q(i.getDate())}T${q(i.getHours())}:${q(i.getMinutes())}`;
}
const at = (i, e) => D(i) === D(e), de = class de extends g {
  constructor() {
    super(), this.timerId = null, this._end = "", this._busy = !1;
  }
  get timer() {
    return this.store?.state?.timers?.find((e) => e.id === this.timerId);
  }
  willUpdate(e) {
    if (e.has("timerId")) {
      const t = this.timer;
      this._end = D(t?.ended_at ? new Date(t.ended_at) : /* @__PURE__ */ new Date());
    }
  }
  updated() {
    const e = this.renderRoot.querySelector("dialog");
    if (e && !e.open)
      try {
        e.showModal();
      } catch {
        e.setAttribute("open", "");
      }
  }
  close() {
    const e = this.renderRoot.querySelector("dialog");
    e?.open && typeof e.close == "function" && e.close(), this.store?.clearError(), this.dispatchEvent(new CustomEvent("dialog-closed", { bubbles: !0, composed: !0 }));
  }
  /** The chosen end, clamped to [start, now]; minute precision from the input. */
  chosenEnd(e, t) {
    const s = new Date(e.started_at), r = this._end ? new Date(this._end) : t;
    return Number.isNaN(r.getTime()) || at(r, t) ? t : r < s ? s : r > t ? t : r;
  }
  async save(e) {
    const t = /* @__PURE__ */ new Date(), s = this.chosenEnd(e, t);
    this._busy = !0;
    const r = await this.store.run(
      () => e.ended_at === null ? ds(this.store.hass, e.id, at(s, t) ? void 0 : s) : ls(this.store.hass, e.id, s)
    );
    this._busy = !1, r && this.close();
  }
  render() {
    if (!this.timerId || !this.store) return d;
    const e = this.timer, t = /* @__PURE__ */ new Date(), s = e?.ended_at === null, r = e ? s ? `Stop ${e.name}` : `Change end of ${e.name}` : "Timed chore";
    let n;
    if (!e)
      n = o`<p class="summary">This timed chore can't be changed any more.</p>`;
    else {
      const c = this.chosenEnd(e, t), l = Math.max(0, (c.getTime() - new Date(e.started_at).getTime()) / 6e4);
      n = o`
        <label class="field">
          <span class="label">Finished at</span>
          <input
            type="datetime-local"
            name="ended_at"
            .value=${this._end}
            min=${D(new Date(e.started_at))}
            max=${D(t)}
            @input=${(h) => this._end = h.target.value}
          />
        </label>
        <p class="summary" data-timer-summary>
          Started ${new Date(e.started_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })} ·
          ${V(l)} · +${f(Ct(this.store.state, l))} pts
        </p>
      `;
    }
    const a = o`
      <div class="dlg-body">${this.store.error ? j(this.store.error, "error") : d} ${n}</div>
      <div class="footer">
        ${u("Close", () => this.close(), { action: "close" })}
        ${e ? u(s ? "Stop" : "Save", () => this.save(e), {
      action: "timer-save",
      primary: !0,
      disabled: this._busy
    }) : d}
      </div>
    `;
    return E("ha-dialog") ? o`<ha-dialog
        open
        .heading=${r}
        @closed=${(c) => {
      c.target === c.currentTarget && this.close();
    }}
        >${a}</ha-dialog
      >` : o`<dialog
      aria-labelledby="timer-dlg-title"
      @cancel=${(c) => {
      c.preventDefault(), this.close();
    }}
    >
      <div class="dlg-header">
        <h2 class="dlg-title" id="timer-dlg-title">${r}</h2>
        ${z("mdi:close", "Close", () => this.close())}
      </div>
      ${a}
    </dialog>`;
  }
};
de.properties = {
  store: { attribute: !1 },
  timerId: { attribute: !1 },
  _end: { state: !0 },
  _busy: { state: !0 }
}, de.styles = [
  v,
  _`
      dialog {
        box-sizing: border-box;
        width: min(480px, calc(100vw - 32px));
        padding: 0;
        border: none;
        border-radius: var(--ha-dialog-border-radius, var(--ha-border-radius-3xl, 24px));
        background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--card-background-color)));
        color: var(--primary-text-color);
      }
      dialog::backdrop {
        background: var(--mdc-dialog-scrim-color, rgba(0, 0, 0, 0.32));
      }
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 8px 0 24px;
      }
      .dlg-title {
        flex: 1;
        margin: 0;
        font-size: var(--ha-font-size-xl, 22px);
        font-weight: var(--ha-font-weight-normal, 400);
        overflow-wrap: anywhere;
      }
      .dlg-body {
        padding: 0 24px 8px;
      }
      ha-dialog .dlg-body {
        padding: 0;
      }
      .summary {
        margin: 8px 0 0;
        color: var(--secondary-text-color);
      }
      .footer {
        display: flex;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 16px 16px;
      }
      ha-dialog .footer {
        padding: 8px 0 0;
      }
    `
];
let Ce = de;
$("chore-nag-timer-dialog", Ce);
const le = class le extends g {
  constructor() {
    super(), this._onChange = () => void this.load(), this.now = /* @__PURE__ */ new Date(), this._info = null, this._target = null, this._confirmRollover = !1, this._busy = !1;
  }
  connectedCallback() {
    super.connectedCallback(), this.store?.addEventListener("change", this._onChange), this.load();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.store?.removeEventListener("change", this._onChange);
  }
  async load() {
    if (this.store)
      try {
        this._info = await ps(this.store.hass);
      } catch {
        this._info = null;
      }
  }
  async act(e) {
    this._busy = !0, await this.store.run(e), this._busy = !1, await this.load();
  }
  when(e) {
    return e ? B(e, this.now) : "never";
  }
  render() {
    const e = this._info;
    if (!this.store?.state) return d;
    if (!e) return o`<ha-card><div class="empty">Loading debug info…</div></ha-card>`;
    const s = Object.fromEntries(e.participants.map((a) => [a.id, a.name])), r = this._target ?? e.participants[0]?.id ?? null, n = this.store.hass;
    return o`
      ${j("Debug mode is on. These actions change the game for real: forced nags can be skipped, and the rollover awards titles.", "warning")}

      <ha-card>
        <h2 class="card-header">Who can be nagged now</h2>
        <div class="card-subheader">Next wakeup ${this.when(e.next_wakeup)}</div>
        ${e.participants.map(
      (a) => o`<div class="row" data-debug-participant=${a.id}>
            <div class="row-main">
              <div class="line1">${a.name}</div>
              <div class="line2">${a.eligible ? "Eligible" : a.reasons.join("; ")}</div>
            </div>
            <span class="meta">last nag ${this.when(a.last_nagged_at)}</span>
          </div>`
    )}
      </ha-card>

      <ha-card>
        <h2 class="card-header">Chores</h2>
        <div class="toolbar">
          <label for="target">Nag</label>
          <select
            id="target"
            data-debug-target
            .value=${r ?? ""}
            @change=${(a) => this._target = a.target.value}
          >
            ${e.participants.map((a) => o`<option value=${a.id} ?selected=${a.id === r}>${a.name}</option>`)}
          </select>
        </div>
        ${e.chores.length === 0 ? o`<div class="empty">No chores yet.</div>` : e.chores.map((a) => {
      const c = [a.status === "not_due" ? "not due" : a.status];
      return a.status === "not_due" && a.due_at && c.push(`due ${this.when(a.due_at)}`), a.status === "due" && c.push(`next nag ${a.next_nag_at ? this.when(a.next_nag_at) : "waiting for someone eligible"}`), a.last_recipient && c.push(`last nagged ${s[a.last_recipient] ?? a.last_recipient}${a.last_acted ? "" : " (no reaction yet)"}`), o`<div class="row" data-debug-chore=${a.id}>
                <div class="row-main">
                  <div class="line1">${a.name}</div>
                  <div class="line2">${c.join(" · ")}</div>
                </div>
                <div class="actions">
                  ${r ? u("Nag now", () => this.act(() => ms(n, a.id, r)), {
        action: "debug-nag",
        id: a.id,
        disabled: this._busy
      }) : d}
                  ${a.status !== "due" ? u("Make due", () => this.act(() => ns(n, a.id)), {
        action: "debug-make-due",
        id: a.id,
        disabled: this._busy
      }) : d}
                  ${e.undoable.includes(a.id) ? u("Undo completion", () => this.act(() => fs(n, a.id)), {
        action: "debug-undo",
        id: a.id,
        disabled: this._busy
      }) : d}
                </div>
              </div>`;
    })}
        <div class="card-subheader">Undo is available for the latest completion of a chore made while debug mode was on, until Home Assistant restarts.</div>
      </ha-card>

      <ha-card>
        <h2 class="card-header">Month</h2>
        <div class="pad">
          ${this._confirmRollover ? o`${u("Award titles and reset scores", () => (this._confirmRollover = !1, this.act(() => gs(n))), { action: "debug-rollover-confirm", destructive: !0, disabled: this._busy })}
              ${u("Cancel", () => this._confirmRollover = !1, { action: "debug-rollover-cancel" })}` : u("Run month rollover now", () => this._confirmRollover = !0, { action: "debug-rollover" })}
        </div>
      </ha-card>
    `;
  }
};
le.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _info: { state: !0 },
  _target: { state: !0 },
  _confirmRollover: { state: !0 },
  _busy: { state: !0 }
}, le.styles = [
  v,
  _`
      .toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 16px;
      }
      .toolbar select {
        width: auto;
        min-width: 160px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 4px;
      }
      .pad {
        padding: 0 16px 16px;
      }
    `
];
let Te = le;
$("chore-nag-debug-view", Te);
const M = 50, nt = 200;
class Ks extends EventTarget {
  constructor(e) {
    super(), this.state = null, this.feed = [], this.skips = [], this.error = null, this.loading = !1, this.feedHasMore = !1, this.skipsHasMore = !1, this.unsub = null, this.connected = !1, this.inflight = null, this.again = !1, this.onReady = () => {
      this.resubscribe();
    }, this._hass = e;
  }
  /** The latest hass object (use for API calls). */
  get hass() {
    return this._hass;
  }
  setHass(e) {
    const t = e.connection !== this._hass.connection;
    t && this._hass.connection.removeEventListener("ready", this.onReady), this._hass = e, t && this.connected && e.connection.addEventListener("ready", this.onReady), t && this.connected && this.resubscribe();
  }
  async connect() {
    this.connected || (this.connected = !0, this._hass.connection.addEventListener("ready", this.onReady), await Promise.all([this.refresh(), this.doSubscribe()]));
  }
  disconnect() {
    this.connected = !1, this._hass.connection.removeEventListener("ready", this.onReady), this.unsub?.(), this.unsub = null;
  }
  /** Refetch everything. Concurrent calls coalesce into at most one extra fetch. */
  refresh() {
    return this.inflight ? (this.again = !0, this.inflight) : (this.inflight = (async () => {
      try {
        do
          this.again = !1, await this.fetchAll();
        while (this.again && this.connected);
      } finally {
        this.inflight = null;
      }
    })(), this.inflight);
  }
  async run(e) {
    this.error = null, this.emit();
    let t = !0;
    try {
      await e();
    } catch (s) {
      t = !1, this.error = H(s);
    }
    return await this.refresh(), t || this.emit(), t;
  }
  clearError() {
    this.error = null, this.emit();
  }
  async loadMoreFeed() {
    const e = this.feed.at(-1);
    if (e) {
      try {
        const t = await Ge(this.hass, { limit: M, before: e.at });
        this.feed = [...this.feed, ...t], this.feedHasMore = t.length >= M;
      } catch (t) {
        this.error = H(t);
      }
      this.emit();
    }
  }
  async loadMoreSkips() {
    const e = this.skips.at(-1);
    if (e) {
      try {
        const t = await Xe(this.hass, { limit: M, before: e.at });
        this.skips = [...this.skips, ...t], this.skipsHasMore = t.length >= M;
      } catch (t) {
        this.error = H(t);
      }
      this.emit();
    }
  }
  async fetchAll() {
    const e = this.hass;
    this.loading = !0;
    try {
      const t = await Qt(e), s = Math.min(nt, Math.max(M, this.feed.length)), r = Math.min(nt, Math.max(M, this.skips.length)), [n, a] = await Promise.all([
        Ge(e, { limit: s }),
        t.settings.skips_in_feed ? Promise.resolve([]) : Xe(e, { limit: r })
      ]);
      this.state = t, this.feed = n, this.skips = a, this.feedHasMore = n.length >= s, this.skipsHasMore = a.length >= r;
    } catch (t) {
      this.error = H(t);
    } finally {
      this.loading = !1, this.emit();
    }
  }
  async doSubscribe() {
    try {
      const e = await es(this.hass, () => {
        this.connected && this.refresh();
      });
      if (!this.connected) {
        e();
        return;
      }
      this.unsub = e;
    } catch (e) {
      this.error = H(e), this.emit();
    }
  }
  async resubscribe() {
    this.connected && (this.unsub?.(), this.unsub = null, await Promise.all([this.doSubscribe(), this.refresh()]));
  }
  emit() {
    this.dispatchEvent(new Event("change"));
  }
}
const ot = [
  { id: "due", label: "Due" },
  { id: "feed", label: "Feed" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "chores", label: "Chores" },
  { id: "hall-of-fame", label: "Hall of fame" },
  { id: "skips", label: "Skips" },
  { id: "debug", label: "Debug" }
  // debug mode (temporary)
], Vs = "You're not part of chore-nag. Ask a housemate to add you in the integration options.", ce = class ce extends g {
  constructor() {
    super(), this.store = null, this._hass = null, this.timer = null, this.deepLinkHandled = !1, this.onStoreChange = () => {
      this.handleDeepLink(), this.requestUpdate();
    }, this.onHashChange = () => {
      this._tab = this.tabFromHash();
    }, this.narrow = !1, this._tab = "due", this._dialogId = null, this._timerId = null, this._now = /* @__PURE__ */ new Date();
  }
  get hass() {
    return this._hass;
  }
  /** HA sets hass on every state change; only the first one triggers a render. */
  set hass(e) {
    const t = !this._hass;
    this._hass = e, this.store ? this.store.setHass(e) : (this.store = new Ks(e), this.store.addEventListener("change", this.onStoreChange));
    const s = this.renderRoot?.querySelector("ha-menu-button");
    s && (s.hass = e), t && (this.isConnected && this.store.connect(), this.requestUpdate());
  }
  connectedCallback() {
    super.connectedCallback(), this._tab = this.tabFromHash(), window.addEventListener("hashchange", this.onHashChange), this.timer = setInterval(() => this._now = /* @__PURE__ */ new Date(), 6e4), this.store && this.store.connect();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), window.removeEventListener("hashchange", this.onHashChange), this.timer && clearInterval(this.timer), this.timer = null, this.store?.disconnect();
  }
  updated(e) {
    e.has("narrow") && this.toggleAttribute("narrow", !!this.narrow);
  }
  tabFromHash() {
    const e = window.location.hash.replace(/^#/, "");
    return ot.find((t) => t.id === e)?.id ?? "due";
  }
  visibleTabs() {
    const e = this.store?.state?.settings, t = e?.skips_in_feed ?? !1, s = e?.debug ?? !1;
    return ot.filter((r) => (r.id !== "skips" || !t) && (r.id !== "debug" || s));
  }
  selectTab(e) {
    this._tab = e;
    const { pathname: t, search: s } = window.location;
    history.replaceState(history.state, "", `${t}${s}#${e}`);
  }
  /** `?chore=<id>` / `?timer=<id>` (notification "Open", the card) open that dialog once. */
  handleDeepLink() {
    if (this.deepLinkHandled || !this.store?.state) return;
    this.deepLinkHandled = !0;
    const e = new URLSearchParams(window.location.search), t = e.get("chore"), s = e.get("timer");
    if (!t && !s) return;
    e.delete("chore"), e.delete("timer");
    const r = e.toString(), { pathname: n, hash: a } = window.location;
    history.replaceState(history.state, "", `${n}${r ? `?${r}` : ""}${a}`);
    const c = this.store.state;
    c.me !== null && (t && pe(c, t) ? (this._tab = "due", this._dialogId = t) : s && c.timers?.some((l) => l.id === s && l.participant === c.me) && (this._tab = "due", this._timerId = s));
  }
  renderView(e, t) {
    const s = this.store;
    switch (e) {
      case "due":
        return o`<chore-nag-timer-card .store=${s} .now=${this._now} ?readOnly=${t}></chore-nag-timer-card>
          <chore-nag-due-list
          .store=${s}
          .now=${this._now}
          ?readOnly=${t}
          @open-chore=${(r) => this._dialogId = r.detail.id}
        ></chore-nag-due-list>`;
      case "feed":
        return o`<chore-nag-feed-view .store=${s} .now=${this._now}></chore-nag-feed-view>`;
      case "skips":
        return o`<chore-nag-skips-view .store=${s} .now=${this._now}></chore-nag-skips-view>`;
      case "debug":
        return o`<chore-nag-debug-view .store=${s} .now=${this._now}></chore-nag-debug-view>`;
      case "leaderboard":
        return o`<chore-nag-leaderboard .store=${s}></chore-nag-leaderboard>`;
      case "chores":
        return o`<chore-nag-chore-editor .store=${s} ?readOnly=${t}></chore-nag-chore-editor>`;
      case "hall-of-fame":
        return o`<chore-nag-hall-of-fame .store=${s}></chore-nag-hall-of-fame>`;
      default:
        return d;
    }
  }
  render() {
    const e = this.store, t = e?.state ?? null, s = t ? t.me === null : !0;
    let r = this._tab;
    return this.visibleTabs().some((n) => n.id === r) || (r = "due"), o`
      <div class="header">
        <div class="toolbar">
          ${this.narrow ? o`<ha-menu-button .hass=${this._hass} .narrow=${this.narrow}></ha-menu-button>` : d}
          <div class="main-title">Chores</div>
        </div>
      </div>
      <div class="tabs">
        <div class="tabs-inner" role="tablist" aria-label="Chores views">
          ${this.visibleTabs().map(
      (n) => o`<button
              role="tab"
              aria-selected=${n.id === r ? "true" : "false"}
              tabindex=${n.id === r ? "0" : "-1"}
              @click=${() => this.selectTab(n.id)}
            >
              ${n.label}
            </button>`
    )}
        </div>
      </div>
      <div class="content" @open-timer=${(n) => this._timerId = n.detail.id}>
        ${e?.error ? j(e.error, "error", () => e.clearError()) : d}
        ${t && s ? j(Vs, "info") : d}
        ${t ? this.renderView(r, s) : e?.error ? d : o`<div class="loading">Loading…</div>`}
      </div>
      ${this._dialogId && !s ? o`<chore-nag-actions-dialog
            data-open-id=${this._dialogId}
            .store=${e}
            .now=${this._now}
            .choreId=${this._dialogId}
            @dialog-closed=${() => this._dialogId = null}
            @open-chore=${(n) => this._dialogId = n.detail.id}
          ></chore-nag-actions-dialog>` : d}
      ${this._timerId && !s ? o`<chore-nag-timer-dialog
            data-open-timer=${this._timerId}
            .store=${e}
            .timerId=${this._timerId}
            @dialog-closed=${() => this._timerId = null}
          ></chore-nag-timer-dialog>` : d}
    `;
  }
};
ce.properties = {
  narrow: { type: Boolean },
  route: { attribute: !1 },
  panel: { attribute: !1 },
  _tab: { state: !0 },
  _dialogId: { state: !0 },
  _timerId: { state: !0 },
  _now: { state: !0 }
}, ce.styles = [
  v,
  _`
      :host {
        display: block;
        min-height: 100%;
        background: var(--primary-background-color);
        color: var(--primary-text-color);
      }
      .header {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--app-header-background-color);
        color: var(--app-header-text-color, var(--text-primary-color));
        border-bottom: var(--app-header-border-bottom, none);
      }
      .toolbar {
        display: flex;
        align-items: center;
        height: var(--header-height, 56px);
        padding: 0 16px;
        box-sizing: border-box;
        padding-top: env(safe-area-inset-top);
      }
      :host([narrow]) .toolbar {
        padding-left: 4px;
      }
      .main-title {
        margin-left: 8px;
        flex: 1;
        font-size: var(--ha-font-size-xl, 20px);
        font-weight: var(--ha-font-weight-normal, 400);
        line-height: var(--ha-line-height-normal, 1.5);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tabs {
        display: flex;
        overflow-x: auto;
        scrollbar-width: none;
        background: var(--primary-background-color);
        border-bottom: 1px solid var(--divider-color);
      }
      .tabs::-webkit-scrollbar {
        display: none;
      }
      .tabs-inner {
        display: flex;
        margin: 0 auto;
        padding: 0 8px;
      }
      [role="tab"] {
        flex: 0 0 auto;
        height: 48px;
        padding: 0 16px;
        font: inherit;
        font-size: var(--ha-font-size-m, 14px);
        font-weight: var(--ha-font-weight-medium, 500);
        color: var(--secondary-text-color);
        background: none;
        border: none;
        border-bottom: 2px solid transparent;
        cursor: pointer;
        white-space: nowrap;
      }
      [role="tab"][aria-selected="true"] {
        color: var(--primary-color);
        border-bottom-color: var(--primary-color);
      }
      [role="tab"]:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -2px;
      }
      .content {
        box-sizing: border-box;
        max-width: 1040px;
        margin: 0 auto;
        padding: 16px;
      }
      :host([narrow]) .content {
        padding: 8px;
      }
      .loading {
        padding: 16px;
        color: var(--secondary-text-color);
      }
    `
];
let Oe = ce;
$("chore-nag-panel", Oe);
export {
  Oe as ChoreNagPanel,
  Vs as NOT_PARTICIPANT
};
