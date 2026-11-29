/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const F = globalThis, Ae = F.ShadowRoot && (F.ShadyCSS === void 0 || F.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Ee = Symbol(), He = /* @__PURE__ */ new WeakMap();
let Xe = class {
  constructor(e, t, s) {
    if (this._$cssResult$ = !0, s !== Ee) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (Ae && e === void 0) {
      const s = t !== void 0 && t.length === 1;
      s && (e = He.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && He.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const vt = (i) => new Xe(typeof i == "string" ? i : i + "", void 0, Ee), $ = (i, ...e) => {
  const t = i.length === 1 ? i[0] : e.reduce((s, r, a) => s + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + i[a + 1], i[0]);
  return new Xe(t, i, Ee);
}, yt = (i, e) => {
  if (Ae) i.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const s = document.createElement("style"), r = F.litNonce;
    r !== void 0 && s.setAttribute("nonce", r), s.textContent = t.cssText, i.appendChild(s);
  }
}, Ie = Ae ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const s of e.cssRules) t += s.cssText;
  return vt(t);
})(i) : i;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: _t, defineProperty: wt, getOwnPropertyDescriptor: xt, getOwnPropertyNames: kt, getOwnPropertySymbols: At, getPrototypeOf: Et } = Object, ne = globalThis, Ue = ne.trustedTypes, St = Ue ? Ue.emptyScript : "", Ct = ne.reactiveElementPolyfillSupport, U = (i, e) => i, ce = { toAttribute(i, e) {
  switch (e) {
    case Boolean:
      i = i ? St : null;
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
} }, Qe = (i, e) => !_t(i, e), Ne = { attribute: !0, type: String, converter: ce, reflect: !1, useDefault: !1, hasChanged: Qe };
Symbol.metadata ??= Symbol("metadata"), ne.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let C = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Ne) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const s = Symbol(), r = this.getPropertyDescriptor(e, s, t);
      r !== void 0 && wt(this.prototype, e, r);
    }
  }
  static getPropertyDescriptor(e, t, s) {
    const { get: r, set: a } = xt(this.prototype, e) ?? { get() {
      return this[t];
    }, set(n) {
      this[t] = n;
    } };
    return { get: r, set(n) {
      const c = r?.call(this);
      a?.call(this, n), this.requestUpdate(e, c, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? Ne;
  }
  static _$Ei() {
    if (this.hasOwnProperty(U("elementProperties"))) return;
    const e = Et(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(U("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(U("properties"))) {
      const t = this.properties, s = [...kt(t), ...At(t)];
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
      for (const r of s) t.unshift(Ie(r));
    } else e !== void 0 && t.push(Ie(e));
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
    return yt(e, this.constructor.elementStyles), e;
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
      const a = (s.converter?.toAttribute !== void 0 ? s.converter : ce).toAttribute(t, s.type);
      this._$Em = e, a == null ? this.removeAttribute(r) : this.setAttribute(r, a), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const s = this.constructor, r = s._$Eh.get(e);
    if (r !== void 0 && this._$Em !== r) {
      const a = s.getPropertyOptions(r), n = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : ce;
      this._$Em = r;
      const c = n.fromAttribute(t, a.type);
      this[r] = c ?? this._$Ej?.get(r) ?? c, this._$Em = null;
    }
  }
  requestUpdate(e, t, s, r = !1, a) {
    if (e !== void 0) {
      const n = this.constructor;
      if (r === !1 && (a = this[e]), s ??= n.getPropertyOptions(e), !((s.hasChanged ?? Qe)(a, t) || s.useDefault && s.reflect && a === this._$Ej?.get(e) && !this.hasAttribute(n._$Eu(e, s)))) return;
      this.C(e, t, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: s, reflect: r, wrapped: a }, n) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, n ?? t ?? this[e]), a !== !0 || n !== void 0) || (this._$AL.has(e) || (this.hasUpdated || s || (t = void 0), this._$AL.set(e, t)), r === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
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
        for (const [r, a] of this._$Ep) this[r] = a;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [r, a] of s) {
        const { wrapped: n } = a, c = this[r];
        n !== !0 || this._$AL.has(r) || c === void 0 || this.C(r, void 0, a, c);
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
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[U("elementProperties")] = /* @__PURE__ */ new Map(), C[U("finalized")] = /* @__PURE__ */ new Map(), Ct?.({ ReactiveElement: C }), (ne.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Se = globalThis, Re = (i) => i, B = Se.trustedTypes, Le = B ? B.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, et = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, tt = "?" + x, Mt = `<${tt}>`, E = document, N = () => E.createComment(""), R = (i) => i === null || typeof i != "object" && typeof i != "function", Ce = Array.isArray, Ot = (i) => Ce(i) || typeof i?.[Symbol.iterator] == "function", de = `[ 	
\f\r]`, H = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, De = /-->/g, ze = />/g, k = RegExp(`>|${de}(?:([^\\s"'>=/]+)(${de}*=${de}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), je = /'/g, Fe = /"/g, st = /^(?:script|style|textarea|title)$/i, Tt = (i) => (e, ...t) => ({ _$litType$: i, strings: e, values: t }), o = Tt(1), O = Symbol.for("lit-noChange"), l = Symbol.for("lit-nothing"), Be = /* @__PURE__ */ new WeakMap(), A = E.createTreeWalker(E, 129);
function it(i, e) {
  if (!Ce(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Le !== void 0 ? Le.createHTML(e) : e;
}
const Pt = (i, e) => {
  const t = i.length - 1, s = [];
  let r, a = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", n = H;
  for (let c = 0; c < t; c++) {
    const d = i[c];
    let h, f, u = -1, y = 0;
    for (; y < d.length && (n.lastIndex = y, f = n.exec(d), f !== null); ) y = n.lastIndex, n === H ? f[1] === "!--" ? n = De : f[1] !== void 0 ? n = ze : f[2] !== void 0 ? (st.test(f[2]) && (r = RegExp("</" + f[2], "g")), n = k) : f[3] !== void 0 && (n = k) : n === k ? f[0] === ">" ? (n = r ?? H, u = -1) : f[1] === void 0 ? u = -2 : (u = n.lastIndex - f[2].length, h = f[1], n = f[3] === void 0 ? k : f[3] === '"' ? Fe : je) : n === Fe || n === je ? n = k : n === De || n === ze ? n = H : (n = k, r = void 0);
    const w = n === k && i[c + 1].startsWith("/>") ? " " : "";
    a += n === H ? d + Mt : u >= 0 ? (s.push(h), d.slice(0, u) + et + d.slice(u) + x + w) : d + x + (u === -2 ? c : w);
  }
  return [it(i, a + (i[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class L {
  constructor({ strings: e, _$litType$: t }, s) {
    let r;
    this.parts = [];
    let a = 0, n = 0;
    const c = e.length - 1, d = this.parts, [h, f] = Pt(e, t);
    if (this.el = L.createElement(h, s), A.currentNode = this.el.content, t === 2 || t === 3) {
      const u = this.el.content.firstChild;
      u.replaceWith(...u.childNodes);
    }
    for (; (r = A.nextNode()) !== null && d.length < c; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const u of r.getAttributeNames()) if (u.endsWith(et)) {
          const y = f[n++], w = r.getAttribute(u).split(x), j = /([.?@])?(.*)/.exec(y);
          d.push({ type: 1, index: a, name: j[2], strings: w, ctor: j[1] === "." ? It : j[1] === "?" ? Ut : j[1] === "@" ? Nt : oe }), r.removeAttribute(u);
        } else u.startsWith(x) && (d.push({ type: 6, index: a }), r.removeAttribute(u));
        if (st.test(r.tagName)) {
          const u = r.textContent.split(x), y = u.length - 1;
          if (y > 0) {
            r.textContent = B ? B.emptyScript : "";
            for (let w = 0; w < y; w++) r.append(u[w], N()), A.nextNode(), d.push({ type: 2, index: ++a });
            r.append(u[y], N());
          }
        }
      } else if (r.nodeType === 8) if (r.data === tt) d.push({ type: 2, index: a });
      else {
        let u = -1;
        for (; (u = r.data.indexOf(x, u + 1)) !== -1; ) d.push({ type: 7, index: a }), u += x.length - 1;
      }
      a++;
    }
  }
  static createElement(e, t) {
    const s = E.createElement("template");
    return s.innerHTML = e, s;
  }
}
function T(i, e, t = i, s) {
  if (e === O) return e;
  let r = s !== void 0 ? t._$Co?.[s] : t._$Cl;
  const a = R(e) ? void 0 : e._$litDirective$;
  return r?.constructor !== a && (r?._$AO?.(!1), a === void 0 ? r = void 0 : (r = new a(i), r._$AT(i, t, s)), s !== void 0 ? (t._$Co ??= [])[s] = r : t._$Cl = r), r !== void 0 && (e = T(i, r._$AS(i, e.values), r, s)), e;
}
class Ht {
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
    const { el: { content: t }, parts: s } = this._$AD, r = (e?.creationScope ?? E).importNode(t, !0);
    A.currentNode = r;
    let a = A.nextNode(), n = 0, c = 0, d = s[0];
    for (; d !== void 0; ) {
      if (n === d.index) {
        let h;
        d.type === 2 ? h = new D(a, a.nextSibling, this, e) : d.type === 1 ? h = new d.ctor(a, d.name, d.strings, this, e) : d.type === 6 && (h = new Rt(a, this, e)), this._$AV.push(h), d = s[++c];
      }
      n !== d?.index && (a = A.nextNode(), n++);
    }
    return A.currentNode = E, r;
  }
  p(e) {
    let t = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(e, s, t), t += s.strings.length - 2) : s._$AI(e[t])), t++;
  }
}
class D {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, s, r) {
    this.type = 2, this._$AH = l, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = s, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
    e = T(this, e, t), R(e) ? e === l || e == null || e === "" ? (this._$AH !== l && this._$AR(), this._$AH = l) : e !== this._$AH && e !== O && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Ot(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== l && R(this._$AH) ? this._$AA.nextSibling.data = e : this.T(E.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: s } = e, r = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = L.createElement(it(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === r) this._$AH.p(t);
    else {
      const a = new Ht(r, this), n = a.u(this.options);
      a.p(t), this.T(n), this._$AH = a;
    }
  }
  _$AC(e) {
    let t = Be.get(e.strings);
    return t === void 0 && Be.set(e.strings, t = new L(e)), t;
  }
  k(e) {
    Ce(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let s, r = 0;
    for (const a of e) r === t.length ? t.push(s = new D(this.O(N()), this.O(N()), this, this.options)) : s = t[r], s._$AI(a), r++;
    r < t.length && (this._$AR(s && s._$AB.nextSibling, r), t.length = r);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const s = Re(e).nextSibling;
      Re(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class oe {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, s, r, a) {
    this.type = 1, this._$AH = l, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = a, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = l;
  }
  _$AI(e, t = this, s, r) {
    const a = this.strings;
    let n = !1;
    if (a === void 0) e = T(this, e, t, 0), n = !R(e) || e !== this._$AH && e !== O, n && (this._$AH = e);
    else {
      const c = e;
      let d, h;
      for (e = a[0], d = 0; d < a.length - 1; d++) h = T(this, c[s + d], t, d), h === O && (h = this._$AH[d]), n ||= !R(h) || h !== this._$AH[d], h === l ? e = l : e !== l && (e += (h ?? "") + a[d + 1]), this._$AH[d] = h;
    }
    n && !r && this.j(e);
  }
  j(e) {
    e === l ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class It extends oe {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === l ? void 0 : e;
  }
}
class Ut extends oe {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== l);
  }
}
class Nt extends oe {
  constructor(e, t, s, r, a) {
    super(e, t, s, r, a), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = T(this, e, t, 0) ?? l) === O) return;
    const s = this._$AH, r = e === l && s !== l || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, a = e !== l && (s === l || r);
    r && this.element.removeEventListener(this.name, this, s), a && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Rt {
  constructor(e, t, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    T(this, e);
  }
}
const Lt = Se.litHtmlPolyfillSupport;
Lt?.(L, D), (Se.litHtmlVersions ??= []).push("3.3.3");
const Dt = (i, e, t) => {
  const s = t?.renderBefore ?? e;
  let r = s._$litPart$;
  if (r === void 0) {
    const a = t?.renderBefore ?? null;
    s._$litPart$ = r = new D(e.insertBefore(N(), a), a, void 0, t ?? {});
  }
  return r._$AI(i), r;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Me = globalThis;
class m extends C {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Dt(t, this.renderRoot, this.renderOptions);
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
m._$litElement$ = !0, m.finalized = !0, Me.litElementHydrateSupport?.({ LitElement: m });
const zt = Me.litElementPolyfillSupport;
zt?.({ LitElement: m });
(Me.litElementVersions ??= []).push("4.2.2");
const jt = "chore_nag", rt = "/api/chore_nag/photo";
function at(i, e = {}) {
  const t = { type: i };
  return e.limit !== void 0 && (t.limit = e.limit), e.before !== void 0 && (t.before = e.before), t;
}
function Ft(i) {
  return i.callWS({ type: "chore_nag/state" });
}
async function We(i, e) {
  return (await i.callWS(at("chore_nag/feed", e))).entries;
}
async function qe(i, e) {
  return (await i.callWS(at("chore_nag/skips", e))).entries;
}
async function Bt(i, e) {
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
function _(i, e, t) {
  return i.callService.call(i, jt, e, t, void 0, !1).then(() => {
  });
}
function Wt(i, e) {
  return _(i, "create_chore", { ...e });
}
function qt(i, e, t) {
  return _(i, "update_chore", { chore_id: e, ...t });
}
function Jt(i, e) {
  return _(i, "delete_chore", { chore_id: e });
}
function Vt(i, e, t) {
  const s = { chore_id: e };
  return t && (s.photo_id = t), _(i, "complete", s);
}
function Zt(i, e, t, s) {
  const r = { chore_id: e, return_after: t };
  return s && s.trim() && (r.reason = s.trim()), _(i, "mark_impossible", r);
}
function Gt(i, e) {
  return _(i, "make_due", { chore_id: e });
}
async function Kt(i, e) {
  const t = new FormData();
  t.append("file", e);
  const s = await i.fetchWithAuth(rt, { method: "POST", body: t });
  if (!s.ok)
    throw s.status === 413 ? new Error("The photo is too large. The limit is 10 MB.") : s.status === 415 ? new Error("This photo format is not supported.") : new Error(`Photo upload failed (${s.status}).`);
  return (await s.json()).photo_id;
}
async function Yt(i, e) {
  return (await i.callWS({ type: "auth/sign_path", path: `${rt}/${e}` })).path;
}
function I(i) {
  return i && typeof i == "object" && "message" in i && typeof i.message == "string" ? i.message : typeof i == "string" ? i : "Something went wrong.";
}
function Xt(i) {
  return i.callWS({ type: "chore_nag/debug_info" });
}
function Qt(i, e, t) {
  return _(i, "debug_nag_now", { chore_id: e, participant: t });
}
function es(i, e) {
  return _(i, "debug_undo_completion", { chore_id: e });
}
function ts(i) {
  return _(i, "debug_rollover", {});
}
const ss = new Intl.RelativeTimeFormat("en", { numeric: "auto" }), is = [
  ["year", 365 * 24 * 3600],
  ["month", 720 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];
function z(i, e) {
  const t = (new Date(i).getTime() - e.getTime()) / 1e3, s = Math.abs(t);
  if (s < 45) return "just now";
  for (const [r, a] of is)
    if (s >= a * 0.95 || r === "minute") {
      const n = Math.round(t / a);
      return ss.format(n === 0 ? Math.sign(t) : n, r);
    }
  return "just now";
}
function nt(i) {
  const e = Math.round(i * 100) / 100;
  return e === 0 ? 0 : e;
}
function g(i) {
  return String(nt(i));
}
function ot(i) {
  const e = nt(i);
  return e > 0 ? `+${e}` : e < 0 ? `−${Math.abs(e)}` : "0";
}
function rs(i, e) {
  const t = i.scores[e] ?? {};
  return i.participants.map((s) => ({ id: s.id, name: s.name, value: t[s.id] ?? 0 })).sort((s, r) => r.value - s.value || s.name.localeCompare(r.name));
}
const as = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
function Oe(i) {
  const [e, t] = i.split("-").map(Number);
  return !e || !t ? i : as.format(new Date(Date.UTC(e, t - 1, 1)));
}
function ns(i, e) {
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
const lt = {
  hardest_worker: "Hardest Worker",
  most_independent: "Most Independent"
};
function dt(i, e) {
  return i ? e[i] ?? i : "Someone";
}
function ct(i, e) {
  return i.map((t) => dt(t, e)).join(" & ");
}
function W(i) {
  const e = (t, s) => `${g(t)} ${s}${t === 1 ? "" : "s"}`;
  return i >= 168 && i % 168 === 0 ? e(i / 168, "week") : i >= 24 && i % 24 === 0 ? e(i / 24, "day") : i >= 48 ? e(Math.round(i / 24 * 10) / 10, "day") : `${g(Math.round(i * 10) / 10)} h`;
}
function os(i, e) {
  return i / -Math.log(1 - e);
}
function Je(i) {
  return i == null || i === "" ? "none" : typeof i == "number" ? g(i) : typeof i == "string" || typeof i == "boolean" ? String(i) : null;
}
function ls(i) {
  if (!i || typeof i != "object") return "";
  const e = [];
  for (const [t, s] of Object.entries(i)) {
    const r = t.replace(/_/g, " ");
    if (t === "leeway" && Array.isArray(s) && s.every((a) => typeof a == "number"))
      e.push(`leeway ${W(s[0])} → ${W(s[1])}`);
    else if (Array.isArray(s) && s.length === 2) {
      const a = Je(s[0]), n = Je(s[1]);
      e.push(a !== null && n !== null ? `${r} ${a} → ${n}` : r);
    } else
      e.push(r);
  }
  return e.join(", ");
}
function ds(i, e) {
  const t = dt(i.actor, e), s = i.chore_name ?? "a chore", r = i.data ?? {};
  switch (i.kind) {
    case "chore_completed": {
      const a = typeof r.points == "number" ? ` (+${g(r.points)} pts)` : "";
      return `${t} completed ${s}${a}`;
    }
    case "chore_impossible": {
      const a = typeof r.reason == "string" && r.reason ? `: ${r.reason}` : "";
      return `${t} marked ${s} as impossible${a}`;
    }
    case "chore_updated": {
      const a = ls(r.changes);
      return a ? `${t} changed ${s}: ${a}` : `${t} changed ${s}`;
    }
    case "chore_created":
      return `${t} created ${s}`;
    case "chore_deleted":
      return `${t} deleted ${s}`;
    case "skip":
      return `${t} skipped ${s}`;
    case "title_awarded": {
      const a = Array.isArray(r.winners) ? r.winners : [], n = lt[String(r.title)] ?? String(r.title), c = typeof r.month == "string" ? ` of ${Oe(r.month)}` : "", d = a.length > 1 ? "are" : "is";
      return `${ct(a, e) || "Nobody"} ${d} ${n}${c}`;
    }
    default:
      return `${t}: ${String(i.kind)}`;
  }
}
function Te(i) {
  const e = {};
  for (const t of i?.participants ?? []) e[t.id] = t.name;
  return e;
}
const q = (i) => i ? new Date(i).getTime() : Number.POSITIVE_INFINITY;
function le(i, e) {
  if (!(!i || !e))
    return i.chores.find((t) => t.id === e);
}
function ht(i) {
  return (i?.chores ?? []).filter((e) => e.status === "due").sort((e, t) => q(e.due_at) - q(t.due_at));
}
function cs(i) {
  return (i?.chores ?? []).filter((e) => e.status === "not_due").sort((e, t) => q(e.due_at) - q(t.due_at) || e.name.localeCompare(t.name));
}
function hs(i) {
  return (i?.chores ?? []).filter((e) => e.status === "impossible").sort((e, t) => e.name.localeCompare(t.name));
}
function Pe(i, e) {
  if (!(e.schedule.type !== "triggered" || !e.schedule.parent_id))
    return le(i, e.schedule.parent_id)?.name;
}
function ut(i) {
  return i.points * (i.status === "not_due" ? i.early_fraction : 1);
}
function us(i) {
  return `+${Math.round((i?.settings.photo_bonus ?? 0) * 100)}%`;
}
function ps(i, e) {
  const t = i?.settings.return_options?.length ? i.settings.return_options : ["1d", "3d", "1w", "after_parent"], r = ["1d", "3d", "1w"].filter((a) => t.includes(a));
  return e.schedule.type === "triggered" && e.schedule.parent_id && t.includes("after_parent") && r.push("after_parent"), r;
}
function fs(i, e) {
  const t = e.schedule;
  if (t.type === "recurring") return `Every ~${g(t.interval_days)} ${t.interval_days === 1 ? "day" : "days"}`;
  if (t.type === "manual") return "No schedule";
  const s = `~${g(t.delay_hours)} ${t.delay_hours === 1 ? "hour" : "hours"}`, r = t.parent_id ? le(i, t.parent_id)?.name : void 0;
  return r ? `${s} after ${r}` : `${s} after an automation triggers it`;
}
function he(i, e) {
  return i.due_at ? `due ${z(i.due_at, e)}` : "due";
}
function pt(i, e, t) {
  if (e.due_at) return `due ${z(e.due_at, t)}`;
  if (e.schedule.type === "triggered") {
    const s = Pe(i, e);
    return s ? `after next ${s}` : "when an automation triggers it";
  }
  return e.schedule.type === "manual" ? "any time" : "not scheduled";
}
function ft(i, e, t) {
  const s = e.impossible;
  if (!s) return "paused";
  if (s.after_parent) {
    const r = Pe(i, e);
    return r ? `after next ${r}` : "after its parent chore";
  }
  return s.resume_at ? `back ${z(s.resume_at, t)}` : "paused";
}
function M(...i) {
  return i.filter(Boolean).join(" · ");
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const mt = Symbol.for(""), ms = (i) => {
  if (i?.r === mt) return i?._$litStatic$;
}, gs = (i) => ({ _$litStatic$: i, r: mt }), Ve = /* @__PURE__ */ new Map(), bs = (i) => (e, ...t) => {
  const s = t.length;
  let r, a;
  const n = [], c = [];
  let d, h = 0, f = !1;
  for (; h < s; ) {
    for (d = e[h]; h < s && (a = t[h], (r = ms(a)) !== void 0); ) d += r + e[++h], f = !0;
    h !== s && c.push(a), n.push(d), h++;
  }
  if (h === s && n.push(e[s]), f) {
    const u = n.join("$$lit$$");
    (e = Ve.get(u)) === void 0 && (n.raw = n, Ve.set(u, e = n)), t = c;
  }
  return i(e, ...t);
}, $s = bs(o), P = (i) => !!customElements.get(i);
function b(i, e) {
  customElements.get(i) || customElements.define(i, e);
}
function p(i, e, t = {}) {
  const s = P("ha-button") ? "ha-button" : P("mwc-button") ? "mwc-button" : "button", r = gs(s), a = ["btn", t.primary ? "primary" : "", t.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return $s`<${r}
    class=${a}
    data-action=${t.action ?? l}
    data-id=${t.id ?? l}
    aria-label=${t.label ?? l}
    appearance=${s === "ha-button" && !t.primary ? "plain" : l}
    variant=${s === "ha-button" && t.destructive ? "danger" : l}
    ?unelevated=${s === "mwc-button" && t.primary}
    ?disabled=${!!t.disabled}
    type=${s === "button" ? "button" : l}
    @click=${(n) => {
    n.stopPropagation(), t.disabled || e(n);
  }}
  >${i}</${r}>`;
}
function J(i, e, t, s = {}) {
  const r = (n) => {
    n.stopPropagation(), t(n);
  }, a = P("ha-icon") ? o`<ha-icon icon=${i}></ha-icon>` : o`<span class="icon-fallback">${e}</span>`;
  return P("ha-icon-button") ? o`<ha-icon-button
      .label=${e}
      title=${e}
      data-action=${s.action ?? l}
      data-id=${s.id ?? l}
      @click=${r}
      >${a}</ha-icon-button
    >` : o`<button
    type="button"
    class="icon-btn"
    aria-label=${e}
    title=${e}
    data-action=${s.action ?? l}
    data-id=${s.id ?? l}
    @click=${r}
  >
    ${a}
  </button>`;
}
function V(i, e = "error", t) {
  return P("ha-alert") ? o`<ha-alert
      alert-type=${e}
      ?dismissable=${!!t}
      data-error=${e === "error" ? "" : l}
      @alert-dismissed-clicked=${() => t?.()}
      >${i}</ha-alert
    >` : o`<div class="alert ${e}" role=${e === "error" ? "alert" : "status"} data-error=${e === "error" ? "" : l}>
    <span class="alert-text">${i}</span>
    ${t ? J("mdi:close", "Dismiss", () => t()) : l}
  </div>`;
}
const v = $`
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
`, vs = 1920;
function ys() {
  return typeof navigator < "u" && typeof navigator.mediaDevices?.getUserMedia == "function";
}
const G = class G extends m {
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
    if (!ys()) {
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
    const t = Math.min(1, vs / Math.max(e.videoWidth, e.videoHeight)), s = document.createElement("canvas");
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
            ${this._ready ? l : o`<p class="status" role="status">Opening camera…</p>`}`}
      <div class="buttons">
        ${p("Cancel", () => this.emit("camera-cancel"), { action: "camera-cancel" })}
        ${p("Choose from gallery", () => this.emit("camera-gallery"), { action: "camera-gallery" })}
        ${this._error ? l : p("Take photo", () => this.shoot(), {
      primary: !0,
      action: "camera-shoot",
      disabled: !this._ready
    })}
      </div>
    `;
  }
};
G.properties = {
  _error: { state: !0 },
  _ready: { state: !0 }
}, G.styles = [
  v,
  $`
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
let ue = G;
b("chore-nag-camera", ue);
const K = class K extends m {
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
      const r = t ? await Kt(this.store.hass, t) : void 0;
      await Vt(this.store.hass, e.id, r);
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
      () => Zt(this.store.hass, e.id, this._returnAfter, this._reason || void 0)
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
    const t = this.store.state, s = e.status === "due" ? he(e, this.now) : e.status === "impossible" ? `paused, ${ft(t, e, this.now)}` : pt(t, e, this.now), r = ut(e), a = this._busy !== null;
    return o`
      <p class="intro">${M(e.area, s, `${g(r)} pts`)}</p>
      <div class="actions-list">
        ${p(e.status === "not_due" ? `Done early (+${g(r)} pts)` : "Done", () => this.complete(e), {
      primary: !0,
      action: "dialog-done",
      disabled: a
    })}
        ${p(`Done with photo (${us(t)})`, () => this.choosePhoto(), {
      action: "dialog-photo",
      disabled: a
    })}
        ${e.status === "due" ? p("Mark impossible", () => this._mode = "impossible", {
      action: "dialog-impossible",
      disabled: a
    }) : l}
      </div>
      ${this._busy === "photo" ? o`<p class="status" role="status">Uploading photo…</p>` : l}
    `;
  }
  renderImpossible(e) {
    const t = this.store.state, s = Pe(t, e), r = ps(t, e);
    return o`
      <p class="intro">Nags for this chore stop now. Choose when it comes back.</p>
      <div role="radiogroup" aria-label="Comes back after">
        ${r.map(
      (a) => o`<label class="choice" data-return=${a}>
            <input
              type="radio"
              name="return_after"
              .value=${a}
              .checked=${this._returnAfter === a}
              @change=${(n) => {
        n.target.checked && (this._returnAfter = a);
      }}
            />${ns(a, s)}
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
          @input=${(a) => this._reason = a.target.value}
        />
      </label>
    `;
  }
  renderAfter() {
    const e = this.store.state, t = ht(e).filter((s) => s.id !== this._completed?.id);
    return o`
      <p class="intro">${this._completed?.name} is done.</p>
      <h3 class="section-title">Also due</h3>
      <div class="also">
        ${t.length === 0 ? o`<p class="status">Nothing else is due.</p>` : t.map(
      (s) => o`<div class="row" data-also-id=${s.id}>
                <div class="row-main">
                  <div class="line1">${s.name}</div>
                  <div class="line2">${M(s.area, he(s, this.now), `${g(s.points)} pts`)}</div>
                </div>
                ${p("Open", () => this.openOther(s.id), {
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
        ${p("Back", () => this._mode = "actions", { action: "impossible-back" })}
        ${p("Mark impossible", () => this.confirmImpossible(e), {
      primary: !0,
      action: "confirm-impossible",
      disabled: !this._returnAfter || this._busy !== null
    })}
      </div>` : o`<div class="footer">${p("Close", () => this.close(), { action: "close" })}</div>`;
  }
  render() {
    if (!this.choreId || !this.store) return l;
    const e = le(this.store.state, this.choreId), t = this._mode === "after" ? "Nice work" : e?.name ?? "Chore";
    let s;
    this._mode === "after" ? s = this.renderAfter() : e ? this._mode === "impossible" ? s = this.renderImpossible(e) : this._mode === "camera" ? s = this.renderCamera(e) : s = this.renderActions(e) : s = o`<p class="intro">This chore no longer exists.</p>`;
    const r = o`
      <div class="dlg-body">
        ${this.store.error ? V(this.store.error, "error") : l} ${s}
      </div>
      ${this.renderFooter(e)}
    `;
    return P("ha-dialog") ? o`<ha-dialog
        open
        .heading=${t}
        @closed=${(a) => {
      a.target === a.currentTarget && this.close();
    }}
        >${r}</ha-dialog
      >` : o`<dialog
      aria-labelledby="dlg-title"
      @cancel=${(a) => {
      a.preventDefault(), this.close();
    }}
    >
      <div class="dlg-header">
        <h2 class="dlg-title" id="dlg-title">${t}</h2>
        ${J("mdi:close", "Close", () => this.close())}
      </div>
      ${r}
    </dialog>`;
  }
};
K.properties = {
  store: { attribute: !1 },
  choreId: { attribute: !1 },
  now: { attribute: !1 },
  _mode: { state: !0 },
  _returnAfter: { state: !0 },
  _reason: { state: !0 },
  _busy: { state: !0 },
  _completed: { state: !0 }
}, K.styles = [
  v,
  $`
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
let pe = K;
b("chore-nag-actions-dialog", pe);
const _s = {
  recurring: "Repeats after it was last done",
  triggered: "Follows another chore or an automation",
  manual: "No schedule: log it when you do it"
}, ws = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], fe = { hours: 1, days: 24, weeks: 168 };
function xs(i) {
  for (const e of ["weeks", "days"])
    if (i % fe[e] === 0) return { leeway: String(i / fe[e]), leeway_unit: e };
  return { leeway: String(i), leeway_unit: "hours" };
}
const Z = (i) => Number(i.leeway) * fe[i.leeway_unit];
function me() {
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
function ks(i) {
  const e = me();
  return e.name = i.name, e.area = i.area ?? "", e.points = String(i.points), Object.assign(e, xs(i.leeway_hours ?? 24)), e.schedule_type = i.schedule.type, i.schedule.type === "recurring" ? e.interval_days = String(i.schedule.interval_days) : i.schedule.type === "triggered" && (e.delay_hours = String(i.schedule.delay_hours), e.parent_id = i.schedule.parent_id ?? ""), i.nag_window && (e.nag_enabled = !0, e.weekdays = [...i.nag_window.weekdays], e.start = i.nag_window.start, e.end = i.nag_window.end), e;
}
function Ze(i) {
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
function gt(i) {
  return i.nag_enabled ? { weekdays: [...i.weekdays].sort((e, t) => e - t), start: i.start, end: i.end } : null;
}
function As(i) {
  const e = { name: i.name.trim(), points: Number(i.points), schedule_type: i.schedule_type };
  i.area.trim() && (e.area = i.area.trim()), i.schedule_type === "recurring" ? e.interval_days = Number(i.interval_days) : i.schedule_type === "triggered" && (e.delay_hours = Number(i.delay_hours), i.parent_id && (e.parent_id = i.parent_id)), e.leeway_hours = Z(i);
  const t = gt(i);
  return t && (e.nag_window = t), e;
}
const Es = (i, e) => JSON.stringify(i) === JSON.stringify(e);
function Ss(i, e) {
  const t = {}, s = e.name.trim();
  s !== i.name && (t.name = s);
  const r = e.area.trim() || null;
  r !== (i.area ?? null) && (t.area = r);
  const a = Number(e.points);
  a !== i.points && (t.points = a);
  const n = i.schedule;
  if (e.schedule_type !== n.type)
    t.schedule_type = e.schedule_type, e.schedule_type === "recurring" ? t.interval_days = Number(e.interval_days) : e.schedule_type === "triggered" && (t.delay_hours = Number(e.delay_hours), e.parent_id && (t.parent_id = e.parent_id));
  else if (n.type === "recurring")
    Number(e.interval_days) !== n.interval_days && (t.interval_days = Number(e.interval_days));
  else if (n.type === "triggered") {
    Number(e.delay_hours) !== n.delay_hours && (t.delay_hours = Number(e.delay_hours));
    const h = e.parent_id || null;
    h !== n.parent_id && (t.parent_id = h);
  }
  Z(e) !== (i.leeway_hours ?? 24) && (t.leeway_hours = Z(e));
  const c = gt(e), d = i.nag_window ? { weekdays: [...i.nag_window.weekdays].sort((h, f) => h - f), start: i.nag_window.start, end: i.nag_window.end } : null;
  return Es(c, d) || (t.nag_window = c), t;
}
const Y = class Y extends m {
  constructor() {
    super(), this.readOnly = !1, this._editing = null, this._form = me(), this._errors = {}, this._confirmDelete = null, this._busy = !1;
  }
  startNew() {
    this._editing = "new", this._form = me(), this._errors = {}, this._confirmDelete = null;
  }
  startEdit(e) {
    this._editing = e.id, this._form = ks(e), this._errors = {}, this._confirmDelete = null;
  }
  cancel() {
    this._editing = null, this._errors = {};
  }
  set(e, t) {
    this._form = { ...this._form, [e]: t }, Object.keys(this._errors).length && (this._errors = Ze(this._form));
  }
  async save() {
    const e = Ze(this._form);
    if (this._errors = e, Object.keys(e).length) return;
    const t = this.store;
    let s;
    if (this._editing === "new") {
      const a = As(this._form);
      s = () => Wt(t.hass, a);
    } else {
      const a = t.state?.chores.find((c) => c.id === this._editing);
      if (!a) {
        this._editing = null;
        return;
      }
      const n = Ss(a, this._form);
      if (Object.keys(n).length === 0) {
        this._editing = null;
        return;
      }
      s = () => qt(t.hass, a.id, n);
    }
    this._busy = !0;
    const r = await t.run(s);
    this._busy = !1, r && (this._editing = null);
  }
  async doDelete(e) {
    this._busy = !0, await this.store.run(() => Jt(this.store.hass, e)), this._busy = !1, this._confirmDelete = null;
  }
  err(e) {
    return this._errors[e] ? o`<div class="invalid">${this._errors[e]}</div>` : l;
  }
  textField(e, t, s = "text", r = {}) {
    const a = e;
    return o`<label class="field">
      <span class="label">${t}</span>
      <input
        type=${s}
        name=${e}
        inputmode=${r.inputmode ?? l}
        min=${r.min ?? l}
        step=${r.step ?? l}
        maxlength=${r.maxlength ?? l}
        .value=${this._form[a]}
        @input=${(n) => this.set(a, n.target.value)}
      />
      ${this.err(e)}
    </label>`;
  }
  renderLeeway(e) {
    const t = this._form, s = Z(t), r = Number.isFinite(s) && s > 0;
    return o`<div class="two">
        ${this.textField("leeway", "Leeway", "number", { min: "0", step: "any", inputmode: "decimal" })}
        <label class="field">
          <span class="label">Unit</span>
          <select
            name="leeway_unit"
            @change=${(a) => this.set("leeway_unit", a.target.value)}
          >
            ${["hours", "days", "weeks"].map(
      (a) => o`<option value=${a} ?selected=${t.leeway_unit === a}>${a}</option>`
    )}
          </select>
        </label>
      </div>
      <p class="hint" data-leeway-hint>
        How long after it's due it's still fine.${r ? o` While due, about one nag every ${W(os(s, e))}
              (${Math.round(e * 100)}% chance of one within the leeway).` : l}
      </p>`;
  }
  renderForm() {
    const e = this._form, t = this.store.state, s = t.chores.filter((r) => r.id !== this._editing).sort((r, a) => r.name.localeCompare(a.name));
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
                @change=${(a) => {
        a.target.checked && this.set("schedule_type", r);
      }}
              />${_s[r]}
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
                  ${ws.map(
      (r, a) => o`<label class="choice">
                      <input
                        type="checkbox"
                        name="weekday"
                        value=${String(a)}
                        .checked=${e.weekdays.includes(a)}
                        @change=${(n) => {
        const c = n.target.checked, d = e.weekdays.filter((h) => h !== a);
        this.set("weekdays", c ? [...d, a] : d);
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
              ${this.err("times")}` : l}
      </div>
      <div class="card-actions">
        ${p("Cancel", () => this.cancel(), { action: "cancel" })}
        ${p("Save", () => this.save(), { primary: !0, action: "save", disabled: this._busy })}
      </div>
    </ha-card>`;
  }
  renderList() {
    const e = this.store.state, t = [...e.chores].sort((s, r) => s.name.localeCompare(r.name));
    return o`<ha-card>
      <div class="header-row">
        <h2 class="card-header">Chores</h2>
        ${this.readOnly ? l : p("Add chore", () => this.startNew(), { action: "add" })}
      </div>
      ${t.length === 0 ? o`<div class="empty">No chores yet.${this.readOnly ? "" : " Add the first one."}</div>` : t.map(
      (s) => this._confirmDelete === s.id ? o`<div class="confirm" role="alertdialog" aria-label="Confirm delete">
                  <span class="line1">Delete ${s.name}? Its history stays in the feed.</span>
                  ${p("Cancel", () => this._confirmDelete = null, { action: "cancel-delete" })}
                  ${p("Delete", () => this.doDelete(s.id), {
        primary: !0,
        destructive: !0,
        action: "confirm-delete",
        disabled: this._busy
      })}
                </div>` : o`<div class="row" data-chore-id=${s.id}>
                  <div class="row-main">
                    <div class="line1">${s.name}</div>
                    <div class="line2">
                      ${M(
        s.area,
        fs(e, s),
        `${g(s.points)} pts`,
        `leeway ${W(s.leeway_hours ?? 24)}`,
        s.nag_window ? "nag window" : null
      )}
                    </div>
                  </div>
                  ${this.readOnly ? l : o`${J("mdi:pencil", `Edit ${s.name}`, () => this.startEdit(s), {
        action: "edit",
        id: s.id
      })}
                      ${J("mdi:delete", `Delete ${s.name}`, () => this._confirmDelete = s.id, {
        action: "delete",
        id: s.id
      })}`}
                </div>`
    )}
    </ha-card>`;
  }
  render() {
    return this.store?.state ? this._editing && !this.readOnly ? this.renderForm() : this.renderList() : l;
  }
};
Y.properties = {
  store: { attribute: !1 },
  readOnly: { type: Boolean },
  _editing: { state: !0 },
  _form: { state: !0 },
  _errors: { state: !0 },
  _confirmDelete: { state: !0 },
  _busy: { state: !0 }
}, Y.styles = [
  v,
  $`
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
let ge = Y;
b("chore-nag-chore-editor", ge);
const X = class X extends m {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1;
  }
  open(e) {
    this.readOnly || this.dispatchEvent(new CustomEvent("open-chore", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  row(e, t, s, r) {
    const a = !this.readOnly;
    return o`<div class="row" data-due-id=${r === "due" ? e.id : l} data-chore-id=${e.id}>
      <div
        class="row-main ${a ? "clickable" : ""}"
        role=${a ? "button" : l}
        tabindex=${a ? "0" : l}
        @click=${() => this.open(e.id)}
        @keydown=${(n) => {
      (n.key === "Enter" || n.key === " ") && (n.preventDefault(), this.open(e.id));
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
    if (!e) return l;
    if (e.chores.length === 0)
      return o`<ha-card><div class="empty">No chores yet. Add one in the Chores tab.</div></ha-card>`;
    const t = ht(e), s = cs(e), r = hs(e), a = this.readOnly;
    return o`
      <ha-card>
        <h2 class="card-header">Due</h2>
        ${t.length === 0 ? o`<div class="empty">Nothing is due. Enjoy it while it lasts.</div>` : t.map(
      (n) => this.row(
        n,
        M(n.area, he(n, this.now)),
        o`<span class="meta">${g(n.points)} pts</span>
                  ${a ? l : p("Open", () => this.open(n.id), {
          action: "open",
          id: n.id,
          label: `Open: ${n.name}`
        })}`,
        "due"
      )
    )}
      </ha-card>

      ${s.length ? o`<ha-card>
            <h2 class="card-header">Coming up</h2>
            ${s.map(
      (n) => this.row(
        n,
        M(n.area, pt(e, n, this.now)),
        o`<span class="meta">${a ? g(n.points) : `+${g(ut(n))}`} pts</span>
                  ${a ? l : p("Open", () => this.open(n.id), {
          action: "open",
          id: n.id,
          label: `Open: ${n.name}`
        })}`,
        "upcoming"
      )
    )}
          </ha-card>` : l}

      ${r.length ? o`<ha-card>
            <h2 class="card-header">Paused</h2>
            ${r.map((n) => {
      const c = n.impossible ? e.participants.find((d) => d.id === n.impossible.by)?.name : void 0;
      return this.row(
        n,
        M(
          ft(e, n, this.now),
          c ? `marked by ${c}${n.impossible?.reason ? `: ${n.impossible.reason}` : ""}` : n.impossible?.reason
        ),
        l,
        "paused"
      );
    })}
          </ha-card>` : l}
    `;
  }
};
X.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean }
}, X.styles = v;
let be = X;
b("chore-nag-due-list", be);
const Q = class Q extends m {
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
        this._src = await Yt(this.hass, this.photoId);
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
Q.properties = {
  hass: { attribute: !1 },
  photoId: { attribute: !1 },
  _src: { state: !0 },
  _failed: { state: !0 }
}, Q.styles = $`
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
let $e = Q;
b("chore-nag-photo", $e);
const bt = $`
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
function $t(i, e, t, s) {
  return i.map((r) => {
    const a = r.kind === "chore_completed" && typeof r.data?.photo_id == "string" ? r.data.photo_id : null;
    return o`<div class="row feed-row" data-kind=${r.kind}>
      <div class="row-main">
        <div class="line1">${ds(r, e)}</div>
        <div class="line2" title=${new Date(r.at).toLocaleString()}>${z(r.at, t)}</div>
      </div>
      ${a ? o`<chore-nag-photo .hass=${s} .photoId=${a}></chore-nag-photo>` : l}
    </div>`;
  });
}
const ee = class ee extends m {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this._loadingMore = !1;
  }
  async more() {
    this._loadingMore = !0, await this.store.loadMoreFeed(), this._loadingMore = !1;
  }
  render() {
    const e = this.store;
    if (!e?.state) return l;
    const t = Te(e.state);
    return o`<ha-card>
      <h2 class="card-header">Feed</h2>
      ${e.feed.length === 0 ? o`<div class="empty">Nothing has happened yet.</div>` : $t(e.feed, t, this.now, e.hass)}
      ${e.feedHasMore && e.feed.length ? o`<div class="more">
            ${p("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : l}
    </ha-card>`;
  }
};
ee.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, ee.styles = [v, bt];
let ve = ee;
b("chore-nag-feed-view", ve);
const Ge = ["hardest_worker", "most_independent"], te = class te extends m {
  render() {
    const e = this.store?.state;
    if (!e) return l;
    if (e.hall_of_fame.length === 0)
      return o`<ha-card>
        <h2 class="card-header">Hall of fame</h2>
        <div class="empty">No titles yet. The first ones are awarded on the 1st.</div>
      </ha-card>`;
    const t = Te(e), s = /* @__PURE__ */ new Map();
    for (const a of e.hall_of_fame)
      s.has(a.month) || s.set(a.month, []), s.get(a.month).push(a);
    return [...s.keys()].sort().reverse().map(
      (a) => o`<ha-card data-month=${a}>
        <h2 class="card-header">${Oe(a)}</h2>
        ${s.get(a).sort((n, c) => Ge.indexOf(n.title) - Ge.indexOf(c.title)).map(
        (n) => o`<div class="row">
              <div class="row-main">
                <div class="line1 wrap">${ct(n.winners, t)}</div>
                <div class="line2">${lt[n.title] ?? n.title}</div>
              </div>
              <span class="meta"
                >${n.title === "hardest_worker" ? `${g(n.score)} pts` : ot(n.score)}</span
              >
            </div>`
      )}
      </ha-card>`
    );
  }
};
te.properties = { store: { attribute: !1 } }, te.styles = v;
let ye = te;
b("chore-nag-hall-of-fame", ye);
const Cs = $`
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
function Ms(i, e, t) {
  let s = rs(i, e), r = null, a = 0;
  return s.map((n, c) => {
    const d = n.value === r ? a : c + 1;
    return r = n.value, a = d, o`<div class="row ${n.id === i.me ? "me" : ""}" data-rank-id=${n.id}>
      <span class="rank">${d}</span>
      <div class="row-main"><div class="line1">${n.name}</div></div>
      <span class="value">${e === "points" ? `${g(n.value)} pts` : ot(n.value)}</span>
    </div>`;
  });
}
const se = class se extends m {
  card(e, t, s, r) {
    return o`<ha-card data-board=${t}>
      <h2 class="card-header">${s}</h2>
      <div class="card-subheader">${Oe(e.scores.month)} · ${r}</div>
      ${e.participants.length === 0 ? o`<div class="empty">No participants yet.</div>` : Ms(e, t)}
    </ha-card>`;
  }
  render() {
    const e = this.store?.state;
    return e ? o`<div class="boards">
      ${this.card(e, "points", "Hardest Worker", "points from completed chores")}
      ${this.card(e, "initiative", "Most Independent", "chores done without being nagged, minus skipped nags")}
    </div>` : l;
  }
};
se.properties = { store: { attribute: !1 } }, se.styles = [
  v,
  Cs,
  $`
      .boards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 0 16px;
      }
    `
];
let _e = se;
b("chore-nag-leaderboard", _e);
const ie = class ie extends m {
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
      ${e.skips.length === 0 ? o`<div class="empty">No skipped nags.</div>` : $t(e.skips, Te(e.state), this.now, e.hass)}
      ${e.skipsHasMore && e.skips.length ? o`<div class="more">
            ${p("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : l}
    </ha-card>` : l;
  }
};
ie.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, ie.styles = [v, bt];
let we = ie;
b("chore-nag-skips-view", we);
const re = class re extends m {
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
        this._info = await Xt(this.store.hass);
      } catch {
        this._info = null;
      }
  }
  async act(e) {
    this._busy = !0, await this.store.run(e), this._busy = !1, await this.load();
  }
  when(e) {
    return e ? z(e, this.now) : "never";
  }
  render() {
    const e = this._info;
    if (!this.store?.state) return l;
    if (!e) return o`<ha-card><div class="empty">Loading debug info…</div></ha-card>`;
    const s = Object.fromEntries(e.participants.map((n) => [n.id, n.name])), r = this._target ?? e.participants[0]?.id ?? null, a = this.store.hass;
    return o`
      ${V("Debug mode is on. These actions change the game for real: forced nags can be skipped, and the rollover awards titles.", "warning")}

      <ha-card>
        <h2 class="card-header">Who can be nagged now</h2>
        <div class="card-subheader">Next wakeup ${this.when(e.next_wakeup)}</div>
        ${e.participants.map(
      (n) => o`<div class="row" data-debug-participant=${n.id}>
            <div class="row-main">
              <div class="line1">${n.name}</div>
              <div class="line2">${n.eligible ? "Eligible" : n.reasons.join("; ")}</div>
            </div>
            <span class="meta">last nag ${this.when(n.last_nagged_at)}</span>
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
            @change=${(n) => this._target = n.target.value}
          >
            ${e.participants.map((n) => o`<option value=${n.id} ?selected=${n.id === r}>${n.name}</option>`)}
          </select>
        </div>
        ${e.chores.length === 0 ? o`<div class="empty">No chores yet.</div>` : e.chores.map((n) => {
      const c = [n.status === "not_due" ? "not due" : n.status];
      return n.status === "not_due" && n.due_at && c.push(`due ${this.when(n.due_at)}`), n.status === "due" && c.push(`next nag ${n.next_nag_at ? this.when(n.next_nag_at) : "waiting for someone eligible"}`), n.last_recipient && c.push(`last nagged ${s[n.last_recipient] ?? n.last_recipient}${n.last_acted ? "" : " (no reaction yet)"}`), o`<div class="row" data-debug-chore=${n.id}>
                <div class="row-main">
                  <div class="line1">${n.name}</div>
                  <div class="line2">${c.join(" · ")}</div>
                </div>
                <div class="actions">
                  ${r ? p("Nag now", () => this.act(() => Qt(a, n.id, r)), {
        action: "debug-nag",
        id: n.id,
        disabled: this._busy
      }) : l}
                  ${n.status !== "due" ? p("Make due", () => this.act(() => Gt(a, n.id)), {
        action: "debug-make-due",
        id: n.id,
        disabled: this._busy
      }) : l}
                  ${e.undoable.includes(n.id) ? p("Undo completion", () => this.act(() => es(a, n.id)), {
        action: "debug-undo",
        id: n.id,
        disabled: this._busy
      }) : l}
                </div>
              </div>`;
    })}
        <div class="card-subheader">Undo is available for the latest completion of a chore made while debug mode was on, until Home Assistant restarts.</div>
      </ha-card>

      <ha-card>
        <h2 class="card-header">Month</h2>
        <div class="pad">
          ${this._confirmRollover ? o`${p("Award titles and reset scores", () => (this._confirmRollover = !1, this.act(() => ts(a))), { action: "debug-rollover-confirm", destructive: !0, disabled: this._busy })}
              ${p("Cancel", () => this._confirmRollover = !1, { action: "debug-rollover-cancel" })}` : p("Run month rollover now", () => this._confirmRollover = !0, { action: "debug-rollover" })}
        </div>
      </ha-card>
    `;
  }
};
re.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _info: { state: !0 },
  _target: { state: !0 },
  _confirmRollover: { state: !0 },
  _busy: { state: !0 }
}, re.styles = [
  v,
  $`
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
let xe = re;
b("chore-nag-debug-view", xe);
const S = 50, Ke = 200;
class Os extends EventTarget {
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
      t = !1, this.error = I(s);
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
        const t = await We(this.hass, { limit: S, before: e.at });
        this.feed = [...this.feed, ...t], this.feedHasMore = t.length >= S;
      } catch (t) {
        this.error = I(t);
      }
      this.emit();
    }
  }
  async loadMoreSkips() {
    const e = this.skips.at(-1);
    if (e) {
      try {
        const t = await qe(this.hass, { limit: S, before: e.at });
        this.skips = [...this.skips, ...t], this.skipsHasMore = t.length >= S;
      } catch (t) {
        this.error = I(t);
      }
      this.emit();
    }
  }
  async fetchAll() {
    const e = this.hass;
    this.loading = !0;
    try {
      const t = await Ft(e), s = Math.min(Ke, Math.max(S, this.feed.length)), r = Math.min(Ke, Math.max(S, this.skips.length)), [a, n] = await Promise.all([
        We(e, { limit: s }),
        t.settings.skips_in_feed ? Promise.resolve([]) : qe(e, { limit: r })
      ]);
      this.state = t, this.feed = a, this.skips = n, this.feedHasMore = a.length >= s, this.skipsHasMore = n.length >= r;
    } catch (t) {
      this.error = I(t);
    } finally {
      this.loading = !1, this.emit();
    }
  }
  async doSubscribe() {
    try {
      const e = await Bt(this.hass, () => {
        this.connected && this.refresh();
      });
      if (!this.connected) {
        e();
        return;
      }
      this.unsub = e;
    } catch (e) {
      this.error = I(e), this.emit();
    }
  }
  async resubscribe() {
    this.connected && (this.unsub?.(), this.unsub = null, await Promise.all([this.doSubscribe(), this.refresh()]));
  }
  emit() {
    this.dispatchEvent(new Event("change"));
  }
}
const Ye = [
  { id: "due", label: "Due" },
  { id: "feed", label: "Feed" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "chores", label: "Chores" },
  { id: "hall-of-fame", label: "Hall of fame" },
  { id: "skips", label: "Skips" },
  { id: "debug", label: "Debug" }
  // debug mode (temporary)
], Ts = "You're not part of chore-nag. Ask a housemate to add you in the integration options.", ae = class ae extends m {
  constructor() {
    super(), this.store = null, this._hass = null, this.timer = null, this.deepLinkHandled = !1, this.onStoreChange = () => {
      this.handleDeepLink(), this.requestUpdate();
    }, this.onHashChange = () => {
      this._tab = this.tabFromHash();
    }, this.narrow = !1, this._tab = "due", this._dialogId = null, this._now = /* @__PURE__ */ new Date();
  }
  get hass() {
    return this._hass;
  }
  /** HA sets hass on every state change; only the first one triggers a render. */
  set hass(e) {
    const t = !this._hass;
    this._hass = e, this.store ? this.store.setHass(e) : (this.store = new Os(e), this.store.addEventListener("change", this.onStoreChange));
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
    return Ye.find((t) => t.id === e)?.id ?? "due";
  }
  visibleTabs() {
    const e = this.store?.state?.settings, t = e?.skips_in_feed ?? !1, s = e?.debug ?? !1;
    return Ye.filter((r) => (r.id !== "skips" || !t) && (r.id !== "debug" || s));
  }
  selectTab(e) {
    this._tab = e;
    const { pathname: t, search: s } = window.location;
    history.replaceState(history.state, "", `${t}${s}#${e}`);
  }
  /** `?chore=<id>` (notification "Open") opens that chore's dialog once. */
  handleDeepLink() {
    if (this.deepLinkHandled || !this.store?.state) return;
    this.deepLinkHandled = !0;
    const e = new URLSearchParams(window.location.search), t = e.get("chore");
    if (!t) return;
    e.delete("chore");
    const s = e.toString(), { pathname: r, hash: a } = window.location;
    history.replaceState(history.state, "", `${r}${s ? `?${s}` : ""}${a}`), this.store.state.me !== null && le(this.store.state, t) && (this._tab = "due", this._dialogId = t);
  }
  renderView(e, t) {
    const s = this.store;
    switch (e) {
      case "due":
        return o`<chore-nag-due-list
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
        return l;
    }
  }
  render() {
    const e = this.store, t = e?.state ?? null, s = t ? t.me === null : !0;
    let r = this._tab;
    return this.visibleTabs().some((a) => a.id === r) || (r = "due"), o`
      <div class="header">
        <div class="toolbar">
          ${this.narrow ? o`<ha-menu-button .hass=${this._hass} .narrow=${this.narrow}></ha-menu-button>` : l}
          <div class="main-title">Chores</div>
        </div>
      </div>
      <div class="tabs">
        <div class="tabs-inner" role="tablist" aria-label="Chores views">
          ${this.visibleTabs().map(
      (a) => o`<button
              role="tab"
              aria-selected=${a.id === r ? "true" : "false"}
              tabindex=${a.id === r ? "0" : "-1"}
              @click=${() => this.selectTab(a.id)}
            >
              ${a.label}
            </button>`
    )}
        </div>
      </div>
      <div class="content">
        ${e?.error ? V(e.error, "error", () => e.clearError()) : l}
        ${t && s ? V(Ts, "info") : l}
        ${t ? this.renderView(r, s) : e?.error ? l : o`<div class="loading">Loading…</div>`}
      </div>
      ${this._dialogId && !s ? o`<chore-nag-actions-dialog
            data-open-id=${this._dialogId}
            .store=${e}
            .now=${this._now}
            .choreId=${this._dialogId}
            @dialog-closed=${() => this._dialogId = null}
            @open-chore=${(a) => this._dialogId = a.detail.id}
          ></chore-nag-actions-dialog>` : l}
    `;
  }
};
ae.properties = {
  narrow: { type: Boolean },
  route: { attribute: !1 },
  panel: { attribute: !1 },
  _tab: { state: !0 },
  _dialogId: { state: !0 },
  _now: { state: !0 }
}, ae.styles = [
  v,
  $`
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
let ke = ae;
b("chore-nag-panel", ke);
export {
  ke as ChoreNagPanel,
  Ts as NOT_PARTICIPANT
};
