/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const F = globalThis, _e = F.ShadowRoot && (F.ShadyCSS === void 0 || F.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, ye = Symbol(), Me = /* @__PURE__ */ new WeakMap();
let Ve = class {
  constructor(e, t, s) {
    if (this._$cssResult$ = !0, s !== ye) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (_e && e === void 0) {
      const s = t !== void 0 && t.length === 1;
      s && (e = Me.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && Me.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const ft = (i) => new Ve(typeof i == "string" ? i : i + "", void 0, ye), v = (i, ...e) => {
  const t = i.length === 1 ? i[0] : e.reduce((s, r, n) => s + ((a) => {
    if (a._$cssResult$ === !0) return a.cssText;
    if (typeof a == "number") return a;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + a + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + i[n + 1], i[0]);
  return new Ve(t, i, ye);
}, mt = (i, e) => {
  if (_e) i.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const s = document.createElement("style"), r = F.litNonce;
    r !== void 0 && s.setAttribute("nonce", r), s.textContent = t.cssText, i.appendChild(s);
  }
}, Ce = _e ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const s of e.cssRules) t += s.cssText;
  return ft(t);
})(i) : i;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: gt, defineProperty: bt, getOwnPropertyDescriptor: $t, getOwnPropertyNames: vt, getOwnPropertySymbols: _t, getPrototypeOf: yt } = Object, ie = globalThis, Oe = ie.trustedTypes, wt = Oe ? Oe.emptyScript : "", xt = ie.reactiveElementPolyfillSupport, N = (i, e) => i, oe = { toAttribute(i, e) {
  switch (e) {
    case Boolean:
      i = i ? wt : null;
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
} }, Ze = (i, e) => !gt(i, e), Pe = { attribute: !0, type: String, converter: oe, reflect: !1, useDefault: !1, hasChanged: Ze };
Symbol.metadata ??= Symbol("metadata"), ie.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let M = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Pe) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const s = Symbol(), r = this.getPropertyDescriptor(e, s, t);
      r !== void 0 && bt(this.prototype, e, r);
    }
  }
  static getPropertyDescriptor(e, t, s) {
    const { get: r, set: n } = $t(this.prototype, e) ?? { get() {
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
    return this.elementProperties.get(e) ?? Pe;
  }
  static _$Ei() {
    if (this.hasOwnProperty(N("elementProperties"))) return;
    const e = yt(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(N("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(N("properties"))) {
      const t = this.properties, s = [...vt(t), ..._t(t)];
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
      for (const r of s) t.unshift(Ce(r));
    } else e !== void 0 && t.push(Ce(e));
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
    return mt(e, this.constructor.elementStyles), e;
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
      const n = (s.converter?.toAttribute !== void 0 ? s.converter : oe).toAttribute(t, s.type);
      this._$Em = e, n == null ? this.removeAttribute(r) : this.setAttribute(r, n), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const s = this.constructor, r = s._$Eh.get(e);
    if (r !== void 0 && this._$Em !== r) {
      const n = s.getPropertyOptions(r), a = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : oe;
      this._$Em = r;
      const c = a.fromAttribute(t, n.type);
      this[r] = c ?? this._$Ej?.get(r) ?? c, this._$Em = null;
    }
  }
  requestUpdate(e, t, s, r = !1, n) {
    if (e !== void 0) {
      const a = this.constructor;
      if (r === !1 && (n = this[e]), s ??= a.getPropertyOptions(e), !((s.hasChanged ?? Ze)(n, t) || s.useDefault && s.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, s)))) return;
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
M.elementStyles = [], M.shadowRootOptions = { mode: "open" }, M[N("elementProperties")] = /* @__PURE__ */ new Map(), M[N("finalized")] = /* @__PURE__ */ new Map(), xt?.({ ReactiveElement: M }), (ie.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const we = globalThis, Te = (i) => i, B = we.trustedTypes, Ie = B ? B.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, Ke = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, Ye = "?" + x, kt = `<${Ye}>`, E = document, R = () => E.createComment(""), U = (i) => i === null || typeof i != "object" && typeof i != "function", xe = Array.isArray, At = (i) => xe(i) || typeof i?.[Symbol.iterator] == "function", ne = `[ 	
\f\r]`, I = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, He = /-->/g, Ne = />/g, k = RegExp(`>|${ne}(?:([^\\s"'>=/]+)(${ne}*=${ne}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Re = /'/g, Ue = /"/g, Ge = /^(?:script|style|textarea|title)$/i, Et = (i) => (e, ...t) => ({ _$litType$: i, strings: e, values: t }), o = Et(1), O = Symbol.for("lit-noChange"), l = Symbol.for("lit-nothing"), ze = /* @__PURE__ */ new WeakMap(), A = E.createTreeWalker(E, 129);
function Xe(i, e) {
  if (!xe(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Ie !== void 0 ? Ie.createHTML(e) : e;
}
const St = (i, e) => {
  const t = i.length - 1, s = [];
  let r, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", a = I;
  for (let c = 0; c < t; c++) {
    const d = i[c];
    let h, f, u = -1, $ = 0;
    for (; $ < d.length && (a.lastIndex = $, f = a.exec(d), f !== null); ) $ = a.lastIndex, a === I ? f[1] === "!--" ? a = He : f[1] !== void 0 ? a = Ne : f[2] !== void 0 ? (Ge.test(f[2]) && (r = RegExp("</" + f[2], "g")), a = k) : f[3] !== void 0 && (a = k) : a === k ? f[0] === ">" ? (a = r ?? I, u = -1) : f[1] === void 0 ? u = -2 : (u = a.lastIndex - f[2].length, h = f[1], a = f[3] === void 0 ? k : f[3] === '"' ? Ue : Re) : a === Ue || a === Re ? a = k : a === He || a === Ne ? a = I : (a = k, r = void 0);
    const w = a === k && i[c + 1].startsWith("/>") ? " " : "";
    n += a === I ? d + kt : u >= 0 ? (s.push(h), d.slice(0, u) + Ke + d.slice(u) + x + w) : d + x + (u === -2 ? c : w);
  }
  return [Xe(i, n + (i[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class z {
  constructor({ strings: e, _$litType$: t }, s) {
    let r;
    this.parts = [];
    let n = 0, a = 0;
    const c = e.length - 1, d = this.parts, [h, f] = St(e, t);
    if (this.el = z.createElement(h, s), A.currentNode = this.el.content, t === 2 || t === 3) {
      const u = this.el.content.firstChild;
      u.replaceWith(...u.childNodes);
    }
    for (; (r = A.nextNode()) !== null && d.length < c; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const u of r.getAttributeNames()) if (u.endsWith(Ke)) {
          const $ = f[a++], w = r.getAttribute(u).split(x), j = /([.?@])?(.*)/.exec($);
          d.push({ type: 1, index: n, name: j[2], strings: w, ctor: j[1] === "." ? Ct : j[1] === "?" ? Ot : j[1] === "@" ? Pt : re }), r.removeAttribute(u);
        } else u.startsWith(x) && (d.push({ type: 6, index: n }), r.removeAttribute(u));
        if (Ge.test(r.tagName)) {
          const u = r.textContent.split(x), $ = u.length - 1;
          if ($ > 0) {
            r.textContent = B ? B.emptyScript : "";
            for (let w = 0; w < $; w++) r.append(u[w], R()), A.nextNode(), d.push({ type: 2, index: ++n });
            r.append(u[$], R());
          }
        }
      } else if (r.nodeType === 8) if (r.data === Ye) d.push({ type: 2, index: n });
      else {
        let u = -1;
        for (; (u = r.data.indexOf(x, u + 1)) !== -1; ) d.push({ type: 7, index: n }), u += x.length - 1;
      }
      n++;
    }
  }
  static createElement(e, t) {
    const s = E.createElement("template");
    return s.innerHTML = e, s;
  }
}
function P(i, e, t = i, s) {
  if (e === O) return e;
  let r = s !== void 0 ? t._$Co?.[s] : t._$Cl;
  const n = U(e) ? void 0 : e._$litDirective$;
  return r?.constructor !== n && (r?._$AO?.(!1), n === void 0 ? r = void 0 : (r = new n(i), r._$AT(i, t, s)), s !== void 0 ? (t._$Co ??= [])[s] = r : t._$Cl = r), r !== void 0 && (e = P(i, r._$AS(i, e.values), r, s)), e;
}
class Mt {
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
    let n = A.nextNode(), a = 0, c = 0, d = s[0];
    for (; d !== void 0; ) {
      if (a === d.index) {
        let h;
        d.type === 2 ? h = new D(n, n.nextSibling, this, e) : d.type === 1 ? h = new d.ctor(n, d.name, d.strings, this, e) : d.type === 6 && (h = new Tt(n, this, e)), this._$AV.push(h), d = s[++c];
      }
      a !== d?.index && (n = A.nextNode(), a++);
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
    e = P(this, e, t), U(e) ? e === l || e == null || e === "" ? (this._$AH !== l && this._$AR(), this._$AH = l) : e !== this._$AH && e !== O && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : At(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== l && U(this._$AH) ? this._$AA.nextSibling.data = e : this.T(E.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: s } = e, r = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = z.createElement(Xe(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === r) this._$AH.p(t);
    else {
      const n = new Mt(r, this), a = n.u(this.options);
      n.p(t), this.T(a), this._$AH = n;
    }
  }
  _$AC(e) {
    let t = ze.get(e.strings);
    return t === void 0 && ze.set(e.strings, t = new z(e)), t;
  }
  k(e) {
    xe(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let s, r = 0;
    for (const n of e) r === t.length ? t.push(s = new D(this.O(R()), this.O(R()), this, this.options)) : s = t[r], s._$AI(n), r++;
    r < t.length && (this._$AR(s && s._$AB.nextSibling, r), t.length = r);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const s = Te(e).nextSibling;
      Te(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class re {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, s, r, n) {
    this.type = 1, this._$AH = l, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = n, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = l;
  }
  _$AI(e, t = this, s, r) {
    const n = this.strings;
    let a = !1;
    if (n === void 0) e = P(this, e, t, 0), a = !U(e) || e !== this._$AH && e !== O, a && (this._$AH = e);
    else {
      const c = e;
      let d, h;
      for (e = n[0], d = 0; d < n.length - 1; d++) h = P(this, c[s + d], t, d), h === O && (h = this._$AH[d]), a ||= !U(h) || h !== this._$AH[d], h === l ? e = l : e !== l && (e += (h ?? "") + n[d + 1]), this._$AH[d] = h;
    }
    a && !r && this.j(e);
  }
  j(e) {
    e === l ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class Ct extends re {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === l ? void 0 : e;
  }
}
class Ot extends re {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== l);
  }
}
class Pt extends re {
  constructor(e, t, s, r, n) {
    super(e, t, s, r, n), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = P(this, e, t, 0) ?? l) === O) return;
    const s = this._$AH, r = e === l && s !== l || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, n = e !== l && (s === l || r);
    r && this.element.removeEventListener(this.name, this, s), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Tt {
  constructor(e, t, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    P(this, e);
  }
}
const It = we.litHtmlPolyfillSupport;
It?.(z, D), (we.litHtmlVersions ??= []).push("3.3.3");
const Ht = (i, e, t) => {
  const s = t?.renderBefore ?? e;
  let r = s._$litPart$;
  if (r === void 0) {
    const n = t?.renderBefore ?? null;
    s._$litPart$ = r = new D(e.insertBefore(R(), n), n, void 0, t ?? {});
  }
  return r._$AI(i), r;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ke = globalThis;
class m extends M {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Ht(t, this.renderRoot, this.renderOptions);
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
m._$litElement$ = !0, m.finalized = !0, ke.litElementHydrateSupport?.({ LitElement: m });
const Nt = ke.litElementPolyfillSupport;
Nt?.({ LitElement: m });
(ke.litElementVersions ??= []).push("4.2.2");
const Rt = "chore_nag", Qe = "/api/chore_nag/photo";
function et(i, e = {}) {
  const t = { type: i };
  return e.limit !== void 0 && (t.limit = e.limit), e.before !== void 0 && (t.before = e.before), t;
}
function Ut(i) {
  return i.callWS({ type: "chore_nag/state" });
}
async function De(i, e) {
  return (await i.callWS(et("chore_nag/feed", e))).entries;
}
async function Le(i, e) {
  return (await i.callWS(et("chore_nag/skips", e))).entries;
}
async function zt(i, e) {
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
  return i.callService.call(i, Rt, e, t, void 0, !1).then(() => {
  });
}
function Dt(i, e) {
  return _(i, "create_chore", { ...e });
}
function Lt(i, e, t) {
  return _(i, "update_chore", { chore_id: e, ...t });
}
function jt(i, e) {
  return _(i, "delete_chore", { chore_id: e });
}
function Ft(i, e, t) {
  const s = { chore_id: e };
  return t && (s.photo_id = t), _(i, "complete", s);
}
function Bt(i, e, t, s) {
  const r = { chore_id: e, return_after: t };
  return s && s.trim() && (r.reason = s.trim()), _(i, "mark_impossible", r);
}
function Wt(i, e) {
  return _(i, "make_due", { chore_id: e });
}
async function qt(i, e) {
  const t = new FormData();
  t.append("file", e);
  const s = await i.fetchWithAuth(Qe, { method: "POST", body: t });
  if (!s.ok)
    throw s.status === 413 ? new Error("The photo is too large. The limit is 10 MB.") : s.status === 415 ? new Error("This photo format is not supported.") : new Error(`Photo upload failed (${s.status}).`);
  return (await s.json()).photo_id;
}
async function Jt(i, e) {
  return (await i.callWS({ type: "auth/sign_path", path: `${Qe}/${e}` })).path;
}
function H(i) {
  return i && typeof i == "object" && "message" in i && typeof i.message == "string" ? i.message : typeof i == "string" ? i : "Something went wrong.";
}
function Vt(i) {
  return i.callWS({ type: "chore_nag/debug_info" });
}
function Zt(i, e, t) {
  return _(i, "debug_nag_now", { chore_id: e, participant: t });
}
function Kt(i, e) {
  return _(i, "debug_undo_completion", { chore_id: e });
}
function Yt(i) {
  return _(i, "debug_rollover", {});
}
const Gt = new Intl.RelativeTimeFormat("en", { numeric: "auto" }), Xt = [
  ["year", 365 * 24 * 3600],
  ["month", 720 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];
function L(i, e) {
  const t = (new Date(i).getTime() - e.getTime()) / 1e3, s = Math.abs(t);
  if (s < 45) return "just now";
  for (const [r, n] of Xt)
    if (s >= n * 0.95 || r === "minute") {
      const a = Math.round(t / n);
      return Gt.format(a === 0 ? Math.sign(t) : a, r);
    }
  return "just now";
}
function tt(i) {
  const e = Math.round(i * 100) / 100;
  return e === 0 ? 0 : e;
}
function g(i) {
  return String(tt(i));
}
function st(i) {
  const e = tt(i);
  return e > 0 ? `+${e}` : e < 0 ? `−${Math.abs(e)}` : "0";
}
function Qt(i, e) {
  const t = i.scores[e] ?? {};
  return i.participants.map((s) => ({ id: s.id, name: s.name, value: t[s.id] ?? 0 })).sort((s, r) => r.value - s.value || s.name.localeCompare(r.name));
}
const es = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
function Ae(i) {
  const [e, t] = i.split("-").map(Number);
  return !e || !t ? i : es.format(new Date(Date.UTC(e, t - 1, 1)));
}
function ts(i, e) {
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
const it = {
  hardest_worker: "Hardest Worker",
  most_independent: "Most Independent"
};
function rt(i, e) {
  return i ? e[i] ?? i : "Someone";
}
function at(i, e) {
  return i.map((t) => rt(t, e)).join(" & ");
}
function je(i) {
  return i == null || i === "" ? "none" : typeof i == "number" ? g(i) : typeof i == "string" || typeof i == "boolean" ? String(i) : null;
}
function ss(i) {
  if (!i || typeof i != "object") return "";
  const e = [];
  for (const [t, s] of Object.entries(i)) {
    const r = t.replace(/_/g, " ");
    if (Array.isArray(s) && s.length === 2) {
      const n = je(s[0]), a = je(s[1]);
      e.push(n !== null && a !== null ? `${r} ${n} → ${a}` : r);
    } else
      e.push(r);
  }
  return e.join(", ");
}
function is(i, e) {
  const t = rt(i.actor, e), s = i.chore_name ?? "a chore", r = i.data ?? {};
  switch (i.kind) {
    case "chore_completed": {
      const n = typeof r.points == "number" ? ` (+${g(r.points)} pts)` : "";
      return `${t} completed ${s}${n}`;
    }
    case "chore_impossible": {
      const n = typeof r.reason == "string" && r.reason ? `: ${r.reason}` : "";
      return `${t} marked ${s} as impossible${n}`;
    }
    case "chore_updated": {
      const n = ss(r.changes);
      return n ? `${t} changed ${s}: ${n}` : `${t} changed ${s}`;
    }
    case "chore_created":
      return `${t} created ${s}`;
    case "chore_deleted":
      return `${t} deleted ${s}`;
    case "skip":
      return `${t} skipped ${s}`;
    case "title_awarded": {
      const n = Array.isArray(r.winners) ? r.winners : [], a = it[String(r.title)] ?? String(r.title), c = typeof r.month == "string" ? ` of ${Ae(r.month)}` : "", d = n.length > 1 ? "are" : "is";
      return `${at(n, e) || "Nobody"} ${d} ${a}${c}`;
    }
    default:
      return `${t}: ${String(i.kind)}`;
  }
}
function Ee(i) {
  const e = {};
  for (const t of i?.participants ?? []) e[t.id] = t.name;
  return e;
}
const W = (i) => i ? new Date(i).getTime() : Number.POSITIVE_INFINITY;
function ae(i, e) {
  if (!(!i || !e))
    return i.chores.find((t) => t.id === e);
}
function nt(i) {
  return (i?.chores ?? []).filter((e) => e.status === "due").sort((e, t) => W(e.due_at) - W(t.due_at));
}
function rs(i) {
  return (i?.chores ?? []).filter((e) => e.status === "not_due").sort((e, t) => W(e.due_at) - W(t.due_at) || e.name.localeCompare(t.name));
}
function as(i) {
  return (i?.chores ?? []).filter((e) => e.status === "impossible").sort((e, t) => e.name.localeCompare(t.name));
}
function Se(i, e) {
  if (!(e.schedule.type !== "triggered" || !e.schedule.parent_id))
    return ae(i, e.schedule.parent_id)?.name;
}
function ot(i) {
  return i.points * (i.status === "not_due" ? i.early_fraction : 1);
}
function ns(i) {
  return `+${Math.round((i?.settings.photo_bonus ?? 0) * 100)}%`;
}
function os(i, e) {
  const t = i?.settings.return_options?.length ? i.settings.return_options : ["1d", "3d", "1w", "after_parent"], r = ["1d", "3d", "1w"].filter((n) => t.includes(n));
  return e.schedule.type === "triggered" && e.schedule.parent_id && t.includes("after_parent") && r.push("after_parent"), r;
}
function ls(i, e) {
  const t = e.schedule;
  if (t.type === "recurring") return `Every ~${g(t.interval_days)} ${t.interval_days === 1 ? "day" : "days"}`;
  const s = `~${g(t.delay_hours)} ${t.delay_hours === 1 ? "hour" : "hours"}`, r = t.parent_id ? ae(i, t.parent_id)?.name : void 0;
  return r ? `${s} after ${r}` : `${s} after an automation triggers it`;
}
function le(i, e) {
  return i.due_at ? `due ${L(i.due_at, e)}` : "due";
}
function lt(i, e, t) {
  if (e.due_at) return `due ${L(e.due_at, t)}`;
  if (e.schedule.type === "triggered") {
    const s = Se(i, e);
    return s ? `after next ${s}` : "when an automation triggers it";
  }
  return "not scheduled";
}
function dt(i, e, t) {
  const s = e.impossible;
  if (!s) return "paused";
  if (s.after_parent) {
    const r = Se(i, e);
    return r ? `after next ${r}` : "after its parent chore";
  }
  return s.resume_at ? `back ${L(s.resume_at, t)}` : "paused";
}
function C(...i) {
  return i.filter(Boolean).join(" · ");
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ct = Symbol.for(""), ds = (i) => {
  if (i?.r === ct) return i?._$litStatic$;
}, cs = (i) => ({ _$litStatic$: i, r: ct }), Fe = /* @__PURE__ */ new Map(), hs = (i) => (e, ...t) => {
  const s = t.length;
  let r, n;
  const a = [], c = [];
  let d, h = 0, f = !1;
  for (; h < s; ) {
    for (d = e[h]; h < s && (n = t[h], (r = ds(n)) !== void 0); ) d += r + e[++h], f = !0;
    h !== s && c.push(n), a.push(d), h++;
  }
  if (h === s && a.push(e[s]), f) {
    const u = a.join("$$lit$$");
    (e = Fe.get(u)) === void 0 && (a.raw = a, Fe.set(u, e = a)), t = c;
  }
  return i(e, ...t);
}, us = hs(o), T = (i) => !!customElements.get(i);
function b(i, e) {
  customElements.get(i) || customElements.define(i, e);
}
function p(i, e, t = {}) {
  const s = T("ha-button") ? "ha-button" : T("mwc-button") ? "mwc-button" : "button", r = cs(s), n = ["btn", t.primary ? "primary" : "", t.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return us`<${r}
    class=${n}
    data-action=${t.action ?? l}
    data-id=${t.id ?? l}
    aria-label=${t.label ?? l}
    appearance=${s === "ha-button" && !t.primary ? "plain" : l}
    variant=${s === "ha-button" && t.destructive ? "danger" : l}
    ?unelevated=${s === "mwc-button" && t.primary}
    ?disabled=${!!t.disabled}
    type=${s === "button" ? "button" : l}
    @click=${(a) => {
    a.stopPropagation(), t.disabled || e(a);
  }}
  >${i}</${r}>`;
}
function q(i, e, t, s = {}) {
  const r = (a) => {
    a.stopPropagation(), t(a);
  }, n = T("ha-icon") ? o`<ha-icon icon=${i}></ha-icon>` : o`<span class="icon-fallback">${e}</span>`;
  return T("ha-icon-button") ? o`<ha-icon-button
      .label=${e}
      title=${e}
      data-action=${s.action ?? l}
      data-id=${s.id ?? l}
      @click=${r}
      >${n}</ha-icon-button
    >` : o`<button
    type="button"
    class="icon-btn"
    aria-label=${e}
    title=${e}
    data-action=${s.action ?? l}
    data-id=${s.id ?? l}
    @click=${r}
  >
    ${n}
  </button>`;
}
function J(i, e = "error", t) {
  return T("ha-alert") ? o`<ha-alert
      alert-type=${e}
      ?dismissable=${!!t}
      data-error=${e === "error" ? "" : l}
      @alert-dismissed-clicked=${() => t?.()}
      >${i}</ha-alert
    >` : o`<div class="alert ${e}" role=${e === "error" ? "alert" : "status"} data-error=${e === "error" ? "" : l}>
    <span class="alert-text">${i}</span>
    ${t ? q("mdi:close", "Dismiss", () => t()) : l}
  </div>`;
}
const y = v`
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
`, V = class V extends m {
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
      const r = t ? await qt(this.store.hass, t) : void 0;
      await Ft(this.store.hass, e.id, r);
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
      () => Bt(this.store.hass, e.id, this._returnAfter, this._reason || void 0)
    );
    this._busy = null, t && this.close();
  }
  onPhoto(e, t) {
    const s = e.target, r = s.files?.[0];
    s.value = "", r && this.complete(t, r);
  }
  choosePhoto() {
    this.renderRoot.querySelector("input[type=file]")?.click();
  }
  renderActions(e) {
    const t = this.store.state, s = e.status === "due" ? le(e, this.now) : e.status === "impossible" ? `paused, ${dt(t, e, this.now)}` : lt(t, e, this.now), r = ot(e), n = this._busy !== null;
    return o`
      <p class="intro">${C(e.area, s, `${g(r)} pts`)}</p>
      <div class="actions-list">
        ${p(e.status === "not_due" ? `Done early (+${g(r)} pts)` : "Done", () => this.complete(e), {
      primary: !0,
      action: "dialog-done",
      disabled: n
    })}
        ${p(`Done with photo (${ns(t)})`, () => this.choosePhoto(), {
      action: "dialog-photo",
      disabled: n
    })}
        ${e.status === "due" ? p("Mark impossible", () => this._mode = "impossible", {
      action: "dialog-impossible",
      disabled: n
    }) : l}
      </div>
      <input
        class="hidden-input"
        type="file"
        accept="image/*"
        capture="environment"
        @change=${(a) => this.onPhoto(a, e)}
      />
      ${this._busy === "photo" ? o`<p class="status" role="status">Uploading photo…</p>` : l}
    `;
  }
  renderImpossible(e) {
    const t = this.store.state, s = Se(t, e), r = os(t, e);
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
            />${ts(n, s)}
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
    const e = this.store.state, t = nt(e).filter((s) => s.id !== this._completed?.id);
    return o`
      <p class="intro">${this._completed?.name} is done.</p>
      <h3 class="section-title">Also due</h3>
      <div class="also">
        ${t.length === 0 ? o`<p class="status">Nothing else is due.</p>` : t.map(
      (s) => o`<div class="row" data-also-id=${s.id}>
                <div class="row-main">
                  <div class="line1">${s.name}</div>
                  <div class="line2">${C(s.area, le(s, this.now), `${g(s.points)} pts`)}</div>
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
    const e = ae(this.store.state, this.choreId), t = this._mode === "after" ? "Nice work" : e?.name ?? "Chore";
    let s;
    this._mode === "after" ? s = this.renderAfter() : e ? this._mode === "impossible" ? s = this.renderImpossible(e) : s = this.renderActions(e) : s = o`<p class="intro">This chore no longer exists.</p>`;
    const r = o`
      <div class="dlg-body">
        ${this.store.error ? J(this.store.error, "error") : l} ${s}
      </div>
      ${this.renderFooter(e)}
    `;
    return T("ha-dialog") ? o`<ha-dialog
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
        ${q("mdi:close", "Close", () => this.close())}
      </div>
      ${r}
    </dialog>`;
  }
};
V.properties = {
  store: { attribute: !1 },
  choreId: { attribute: !1 },
  now: { attribute: !1 },
  _mode: { state: !0 },
  _returnAfter: { state: !0 },
  _reason: { state: !0 },
  _busy: { state: !0 },
  _completed: { state: !0 }
}, V.styles = [
  y,
  v`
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
let de = V;
b("chore-nag-actions-dialog", de);
const ps = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function ce() {
  return {
    name: "",
    area: "",
    points: "",
    schedule_type: "recurring",
    interval_days: "",
    delay_hours: "",
    parent_id: "",
    nag_enabled: !1,
    weekdays: [],
    start: "",
    end: ""
  };
}
function fs(i) {
  const e = ce();
  return e.name = i.name, e.area = i.area ?? "", e.points = String(i.points), e.schedule_type = i.schedule.type, i.schedule.type === "recurring" ? e.interval_days = String(i.schedule.interval_days) : (e.delay_hours = String(i.schedule.delay_hours), e.parent_id = i.schedule.parent_id ?? ""), i.nag_window && (e.nag_enabled = !0, e.weekdays = [...i.nag_window.weekdays], e.start = i.nag_window.start, e.end = i.nag_window.end), e;
}
function Be(i) {
  const e = {};
  i.name.trim() || (e.name = "Enter a name.");
  const t = Number(i.points);
  if ((i.points.trim() === "" || !Number.isInteger(t) || t < 1) && (e.points = "Points must be a whole number of at least 1."), i.schedule_type === "recurring") {
    const s = Number(i.interval_days);
    (i.interval_days.trim() === "" || !Number.isFinite(s) || s <= 0) && (e.interval_days = "Must be more than 0.");
  } else {
    const s = Number(i.delay_hours);
    (i.delay_hours.trim() === "" || !Number.isFinite(s) || s <= 0) && (e.delay_hours = "Must be more than 0.");
  }
  return i.nag_enabled && (i.weekdays.length === 0 && (e.weekdays = "Pick at least one day."), (!/^\d{2}:\d{2}$/.test(i.start) || !/^\d{2}:\d{2}$/.test(i.end)) && (e.times = "Enter a start and end time.")), e;
}
function ht(i) {
  return i.nag_enabled ? { weekdays: [...i.weekdays].sort((e, t) => e - t), start: i.start, end: i.end } : null;
}
function ms(i) {
  const e = { name: i.name.trim(), points: Number(i.points), schedule_type: i.schedule_type };
  i.area.trim() && (e.area = i.area.trim()), i.schedule_type === "recurring" ? e.interval_days = Number(i.interval_days) : (e.delay_hours = Number(i.delay_hours), i.parent_id && (e.parent_id = i.parent_id));
  const t = ht(i);
  return t && (e.nag_window = t), e;
}
const gs = (i, e) => JSON.stringify(i) === JSON.stringify(e);
function bs(i, e) {
  const t = {}, s = e.name.trim();
  s !== i.name && (t.name = s);
  const r = e.area.trim() || null;
  r !== (i.area ?? null) && (t.area = r);
  const n = Number(e.points);
  n !== i.points && (t.points = n);
  const a = i.schedule;
  if (e.schedule_type !== a.type)
    t.schedule_type = e.schedule_type, e.schedule_type === "recurring" ? t.interval_days = Number(e.interval_days) : (t.delay_hours = Number(e.delay_hours), e.parent_id && (t.parent_id = e.parent_id));
  else if (a.type === "recurring")
    Number(e.interval_days) !== a.interval_days && (t.interval_days = Number(e.interval_days));
  else {
    Number(e.delay_hours) !== a.delay_hours && (t.delay_hours = Number(e.delay_hours));
    const h = e.parent_id || null;
    h !== a.parent_id && (t.parent_id = h);
  }
  const c = ht(e), d = i.nag_window ? { weekdays: [...i.nag_window.weekdays].sort((h, f) => h - f), start: i.nag_window.start, end: i.nag_window.end } : null;
  return gs(c, d) || (t.nag_window = c), t;
}
const Z = class Z extends m {
  constructor() {
    super(), this.readOnly = !1, this._editing = null, this._form = ce(), this._errors = {}, this._confirmDelete = null, this._busy = !1;
  }
  startNew() {
    this._editing = "new", this._form = ce(), this._errors = {}, this._confirmDelete = null;
  }
  startEdit(e) {
    this._editing = e.id, this._form = fs(e), this._errors = {}, this._confirmDelete = null;
  }
  cancel() {
    this._editing = null, this._errors = {};
  }
  set(e, t) {
    this._form = { ...this._form, [e]: t }, Object.keys(this._errors).length && (this._errors = Be(this._form));
  }
  async save() {
    const e = Be(this._form);
    if (this._errors = e, Object.keys(e).length) return;
    const t = this.store;
    let s;
    if (this._editing === "new") {
      const n = ms(this._form);
      s = () => Dt(t.hass, n);
    } else {
      const n = t.state?.chores.find((c) => c.id === this._editing);
      if (!n) {
        this._editing = null;
        return;
      }
      const a = bs(n, this._form);
      if (Object.keys(a).length === 0) {
        this._editing = null;
        return;
      }
      s = () => Lt(t.hass, n.id, a);
    }
    this._busy = !0;
    const r = await t.run(s);
    this._busy = !1, r && (this._editing = null);
  }
  async doDelete(e) {
    this._busy = !0, await this.store.run(() => jt(this.store.hass, e)), this._busy = !1, this._confirmDelete = null;
  }
  err(e) {
    return this._errors[e] ? o`<div class="invalid">${this._errors[e]}</div>` : l;
  }
  textField(e, t, s = "text", r = {}) {
    const n = e;
    return o`<label class="field">
      <span class="label">${t}</span>
      <input
        type=${s}
        name=${e}
        inputmode=${r.inputmode ?? l}
        min=${r.min ?? l}
        step=${r.step ?? l}
        maxlength=${r.maxlength ?? l}
        .value=${this._form[n]}
        @input=${(a) => this.set(n, a.target.value)}
      />
      ${this.err(e)}
    </label>`;
  }
  renderForm() {
    const e = this._form, s = this.store.state.chores.filter((r) => r.id !== this._editing).sort((r, n) => r.name.localeCompare(n.name));
    return o`<ha-card>
      <h2 class="card-header">${this._editing === "new" ? "New chore" : "Edit chore"}</h2>
      <div class="form">
        ${this.textField("name", "Name", "text", { maxlength: "80" })}
        ${this.textField("area", "Area (optional)", "text", { maxlength: "80" })}
        ${this.textField("points", "Points", "number", { min: "1", step: "1", inputmode: "numeric" })}

        <fieldset>
          <legend>Schedule</legend>
          ${["recurring", "triggered"].map(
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
              />${r === "recurring" ? "Repeats after it was last done" : "Follows another chore or an automation"}
            </label>`
    )}
        </fieldset>

        ${e.schedule_type === "recurring" ? this.textField("interval_days", "Every ~N days", "number", { min: "0", step: "any", inputmode: "decimal" }) : o`<div class="two">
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
                  ${ps.map(
      (r, n) => o`<label class="choice">
                      <input
                        type="checkbox"
                        name="weekday"
                        value=${String(n)}
                        .checked=${e.weekdays.includes(n)}
                        @change=${(a) => {
        const c = a.target.checked, d = e.weekdays.filter((h) => h !== n);
        this.set("weekdays", c ? [...d, n] : d);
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
                      ${C(s.area, ls(e, s), `${g(s.points)} pts`, s.nag_window ? "nag window" : null)}
                    </div>
                  </div>
                  ${this.readOnly ? l : o`${q("mdi:pencil", `Edit ${s.name}`, () => this.startEdit(s), {
        action: "edit",
        id: s.id
      })}
                      ${q("mdi:delete", `Delete ${s.name}`, () => this._confirmDelete = s.id, {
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
Z.properties = {
  store: { attribute: !1 },
  readOnly: { type: Boolean },
  _editing: { state: !0 },
  _form: { state: !0 },
  _errors: { state: !0 },
  _confirmDelete: { state: !0 },
  _busy: { state: !0 }
}, Z.styles = [
  y,
  v`
      .form {
        padding: 0 16px 8px;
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
let he = Z;
b("chore-nag-chore-editor", he);
const K = class K extends m {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1;
  }
  open(e) {
    this.readOnly || this.dispatchEvent(new CustomEvent("open-chore", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  row(e, t, s, r) {
    const n = !this.readOnly;
    return o`<div class="row" data-due-id=${r === "due" ? e.id : l} data-chore-id=${e.id}>
      <div
        class="row-main ${n ? "clickable" : ""}"
        role=${n ? "button" : l}
        tabindex=${n ? "0" : l}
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
    if (!e) return l;
    if (e.chores.length === 0)
      return o`<ha-card><div class="empty">No chores yet. Add one in the Chores tab.</div></ha-card>`;
    const t = nt(e), s = rs(e), r = as(e), n = this.readOnly;
    return o`
      <ha-card>
        <h2 class="card-header">Due</h2>
        ${t.length === 0 ? o`<div class="empty">Nothing is due. Enjoy it while it lasts.</div>` : t.map(
      (a) => this.row(
        a,
        C(a.area, le(a, this.now)),
        o`<span class="meta">${g(a.points)} pts</span>
                  ${n ? l : p("Open", () => this.open(a.id), {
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
        C(a.area, lt(e, a, this.now)),
        o`<span class="meta">${n ? g(a.points) : `+${g(ot(a))}`} pts</span>
                  ${n ? l : p("Open", () => this.open(a.id), {
          action: "open",
          id: a.id,
          label: `Open: ${a.name}`
        })}`,
        "upcoming"
      )
    )}
          </ha-card>` : l}

      ${r.length ? o`<ha-card>
            <h2 class="card-header">Paused</h2>
            ${r.map((a) => {
      const c = a.impossible ? e.participants.find((d) => d.id === a.impossible.by)?.name : void 0;
      return this.row(
        a,
        C(
          dt(e, a, this.now),
          c ? `marked by ${c}${a.impossible?.reason ? `: ${a.impossible.reason}` : ""}` : a.impossible?.reason
        ),
        l,
        "paused"
      );
    })}
          </ha-card>` : l}
    `;
  }
};
K.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean }
}, K.styles = y;
let ue = K;
b("chore-nag-due-list", ue);
const Y = class Y extends m {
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
        this._src = await Jt(this.hass, this.photoId);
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
Y.properties = {
  hass: { attribute: !1 },
  photoId: { attribute: !1 },
  _src: { state: !0 },
  _failed: { state: !0 }
}, Y.styles = v`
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
let pe = Y;
b("chore-nag-photo", pe);
const ut = v`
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
function pt(i, e, t, s) {
  return i.map((r) => {
    const n = r.kind === "chore_completed" && typeof r.data?.photo_id == "string" ? r.data.photo_id : null;
    return o`<div class="row feed-row" data-kind=${r.kind}>
      <div class="row-main">
        <div class="line1">${is(r, e)}</div>
        <div class="line2" title=${new Date(r.at).toLocaleString()}>${L(r.at, t)}</div>
      </div>
      ${n ? o`<chore-nag-photo .hass=${s} .photoId=${n}></chore-nag-photo>` : l}
    </div>`;
  });
}
const G = class G extends m {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this._loadingMore = !1;
  }
  async more() {
    this._loadingMore = !0, await this.store.loadMoreFeed(), this._loadingMore = !1;
  }
  render() {
    const e = this.store;
    if (!e?.state) return l;
    const t = Ee(e.state);
    return o`<ha-card>
      <h2 class="card-header">Feed</h2>
      ${e.feed.length === 0 ? o`<div class="empty">Nothing has happened yet.</div>` : pt(e.feed, t, this.now, e.hass)}
      ${e.feedHasMore && e.feed.length ? o`<div class="more">
            ${p("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : l}
    </ha-card>`;
  }
};
G.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, G.styles = [y, ut];
let fe = G;
b("chore-nag-feed-view", fe);
const We = ["hardest_worker", "most_independent"], X = class X extends m {
  render() {
    const e = this.store?.state;
    if (!e) return l;
    if (e.hall_of_fame.length === 0)
      return o`<ha-card>
        <h2 class="card-header">Hall of fame</h2>
        <div class="empty">No titles yet. The first ones are awarded on the 1st.</div>
      </ha-card>`;
    const t = Ee(e), s = /* @__PURE__ */ new Map();
    for (const n of e.hall_of_fame)
      s.has(n.month) || s.set(n.month, []), s.get(n.month).push(n);
    return [...s.keys()].sort().reverse().map(
      (n) => o`<ha-card data-month=${n}>
        <h2 class="card-header">${Ae(n)}</h2>
        ${s.get(n).sort((a, c) => We.indexOf(a.title) - We.indexOf(c.title)).map(
        (a) => o`<div class="row">
              <div class="row-main">
                <div class="line1 wrap">${at(a.winners, t)}</div>
                <div class="line2">${it[a.title] ?? a.title}</div>
              </div>
              <span class="meta"
                >${a.title === "hardest_worker" ? `${g(a.score)} pts` : st(a.score)}</span
              >
            </div>`
      )}
      </ha-card>`
    );
  }
};
X.properties = { store: { attribute: !1 } }, X.styles = y;
let me = X;
b("chore-nag-hall-of-fame", me);
const $s = v`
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
function vs(i, e, t) {
  let s = Qt(i, e), r = null, n = 0;
  return s.map((a, c) => {
    const d = a.value === r ? n : c + 1;
    return r = a.value, n = d, o`<div class="row ${a.id === i.me ? "me" : ""}" data-rank-id=${a.id}>
      <span class="rank">${d}</span>
      <div class="row-main"><div class="line1">${a.name}</div></div>
      <span class="value">${e === "points" ? `${g(a.value)} pts` : st(a.value)}</span>
    </div>`;
  });
}
const Q = class Q extends m {
  card(e, t, s, r) {
    return o`<ha-card data-board=${t}>
      <h2 class="card-header">${s}</h2>
      <div class="card-subheader">${Ae(e.scores.month)} · ${r}</div>
      ${e.participants.length === 0 ? o`<div class="empty">No participants yet.</div>` : vs(e, t)}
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
Q.properties = { store: { attribute: !1 } }, Q.styles = [
  y,
  $s,
  v`
      .boards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 0 16px;
      }
    `
];
let ge = Q;
b("chore-nag-leaderboard", ge);
const ee = class ee extends m {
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
      ${e.skips.length === 0 ? o`<div class="empty">No skipped nags.</div>` : pt(e.skips, Ee(e.state), this.now, e.hass)}
      ${e.skipsHasMore && e.skips.length ? o`<div class="more">
            ${p("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : l}
    </ha-card>` : l;
  }
};
ee.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, ee.styles = [y, ut];
let be = ee;
b("chore-nag-skips-view", be);
const te = class te extends m {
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
        this._info = await Vt(this.store.hass);
      } catch {
        this._info = null;
      }
  }
  async act(e) {
    this._busy = !0, await this.store.run(e), this._busy = !1, await this.load();
  }
  when(e) {
    return e ? L(e, this.now) : "never";
  }
  render() {
    const e = this._info;
    if (!this.store?.state) return l;
    if (!e) return o`<ha-card><div class="empty">Loading debug info…</div></ha-card>`;
    const s = Object.fromEntries(e.participants.map((a) => [a.id, a.name])), r = this._target ?? e.participants[0]?.id ?? null, n = this.store.hass;
    return o`
      ${J("Debug mode is on. These actions change the game for real: forced nags can be skipped, and the rollover awards titles.", "warning")}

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
                  ${r ? p("Nag now", () => this.act(() => Zt(n, a.id, r)), {
        action: "debug-nag",
        id: a.id,
        disabled: this._busy
      }) : l}
                  ${a.status !== "due" ? p("Make due", () => this.act(() => Wt(n, a.id)), {
        action: "debug-make-due",
        id: a.id,
        disabled: this._busy
      }) : l}
                  ${e.undoable.includes(a.id) ? p("Undo completion", () => this.act(() => Kt(n, a.id)), {
        action: "debug-undo",
        id: a.id,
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
          ${this._confirmRollover ? o`${p("Award titles and reset scores", () => (this._confirmRollover = !1, this.act(() => Yt(n))), { action: "debug-rollover-confirm", destructive: !0, disabled: this._busy })}
              ${p("Cancel", () => this._confirmRollover = !1, { action: "debug-rollover-cancel" })}` : p("Run month rollover now", () => this._confirmRollover = !0, { action: "debug-rollover" })}
        </div>
      </ha-card>
    `;
  }
};
te.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _info: { state: !0 },
  _target: { state: !0 },
  _confirmRollover: { state: !0 },
  _busy: { state: !0 }
}, te.styles = [
  y,
  v`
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
let $e = te;
b("chore-nag-debug-view", $e);
const S = 50, qe = 200;
class _s extends EventTarget {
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
        const t = await De(this.hass, { limit: S, before: e.at });
        this.feed = [...this.feed, ...t], this.feedHasMore = t.length >= S;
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
        const t = await Le(this.hass, { limit: S, before: e.at });
        this.skips = [...this.skips, ...t], this.skipsHasMore = t.length >= S;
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
      const t = await Ut(e), s = Math.min(qe, Math.max(S, this.feed.length)), r = Math.min(qe, Math.max(S, this.skips.length)), [n, a] = await Promise.all([
        De(e, { limit: s }),
        t.settings.skips_in_feed ? Promise.resolve([]) : Le(e, { limit: r })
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
      const e = await zt(this.hass, () => {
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
const Je = [
  { id: "due", label: "Due" },
  { id: "feed", label: "Feed" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "chores", label: "Chores" },
  { id: "hall-of-fame", label: "Hall of fame" },
  { id: "skips", label: "Skips" },
  { id: "debug", label: "Debug" }
  // debug mode (temporary)
], ys = "You're not part of chore-nag. Ask a housemate to add you in the integration options.", se = class se extends m {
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
    this._hass = e, this.store ? this.store.setHass(e) : (this.store = new _s(e), this.store.addEventListener("change", this.onStoreChange));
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
    return Je.find((t) => t.id === e)?.id ?? "due";
  }
  visibleTabs() {
    const e = this.store?.state?.settings, t = e?.skips_in_feed ?? !1, s = e?.debug ?? !1;
    return Je.filter((r) => (r.id !== "skips" || !t) && (r.id !== "debug" || s));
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
    const s = e.toString(), { pathname: r, hash: n } = window.location;
    history.replaceState(history.state, "", `${r}${s ? `?${s}` : ""}${n}`), this.store.state.me !== null && ae(this.store.state, t) && (this._tab = "due", this._dialogId = t);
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
    return this.visibleTabs().some((n) => n.id === r) || (r = "due"), o`
      <div class="header">
        <div class="toolbar">
          ${this.narrow ? o`<ha-menu-button .hass=${this._hass} .narrow=${this.narrow}></ha-menu-button>` : l}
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
      <div class="content">
        ${e?.error ? J(e.error, "error", () => e.clearError()) : l}
        ${t && s ? J(ys, "info") : l}
        ${t ? this.renderView(r, s) : e?.error ? l : o`<div class="loading">Loading…</div>`}
      </div>
      ${this._dialogId && !s ? o`<chore-nag-actions-dialog
            data-open-id=${this._dialogId}
            .store=${e}
            .now=${this._now}
            .choreId=${this._dialogId}
            @dialog-closed=${() => this._dialogId = null}
            @open-chore=${(n) => this._dialogId = n.detail.id}
          ></chore-nag-actions-dialog>` : l}
    `;
  }
};
se.properties = {
  narrow: { type: Boolean },
  route: { attribute: !1 },
  panel: { attribute: !1 },
  _tab: { state: !0 },
  _dialogId: { state: !0 },
  _now: { state: !0 }
}, se.styles = [
  y,
  v`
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
let ve = se;
b("chore-nag-panel", ve);
export {
  ve as ChoreNagPanel,
  ys as NOT_PARTICIPANT
};
