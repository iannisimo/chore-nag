/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const j = globalThis, Z = j.ShadowRoot && (j.ShadyCSS === void 0 || j.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, G = Symbol(), it = /* @__PURE__ */ new WeakMap();
let xt = class {
  constructor(t, e, s) {
    if (this._$cssResult$ = !0, s !== G) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (Z && t === void 0) {
      const s = e !== void 0 && e.length === 1;
      s && (t = it.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), s && it.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Rt = (i) => new xt(typeof i == "string" ? i : i + "", void 0, G), X = (i, ...t) => {
  const e = i.length === 1 ? i[0] : t.reduce((s, r, n) => s + ((o) => {
    if (o._$cssResult$ === !0) return o.cssText;
    if (typeof o == "number") return o;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + o + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + i[n + 1], i[0]);
  return new xt(e, i, G);
}, Nt = (i, t) => {
  if (Z) i.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const s = document.createElement("style"), r = j.litNonce;
    r !== void 0 && s.setAttribute("nonce", r), s.textContent = e.cssText, i.appendChild(s);
  }
}, st = Z ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const s of t.cssRules) e += s.cssText;
  return Rt(e);
})(i) : i;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: jt, defineProperty: It, getOwnPropertyDescriptor: Lt, getOwnPropertyNames: Dt, getOwnPropertySymbols: Bt, getPrototypeOf: Wt } = Object, W = globalThis, rt = W.trustedTypes, Vt = rt ? rt.emptyScript : "", qt = W.reactiveElementPolyfillSupport, P = (i, t) => i, F = { toAttribute(i, t) {
  switch (t) {
    case Boolean:
      i = i ? Vt : null;
      break;
    case Object:
    case Array:
      i = i == null ? i : JSON.stringify(i);
  }
  return i;
}, fromAttribute(i, t) {
  let e = i;
  switch (t) {
    case Boolean:
      e = i !== null;
      break;
    case Number:
      e = i === null ? null : Number(i);
      break;
    case Object:
    case Array:
      try {
        e = JSON.parse(i);
      } catch {
        e = null;
      }
  }
  return e;
} }, wt = (i, t) => !jt(i, t), nt = { attribute: !0, type: String, converter: F, reflect: !1, useDefault: !1, hasChanged: wt };
Symbol.metadata ??= Symbol("metadata"), W.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let x = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = nt) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const s = Symbol(), r = this.getPropertyDescriptor(t, s, e);
      r !== void 0 && It(this.prototype, t, r);
    }
  }
  static getPropertyDescriptor(t, e, s) {
    const { get: r, set: n } = Lt(this.prototype, t) ?? { get() {
      return this[e];
    }, set(o) {
      this[e] = o;
    } };
    return { get: r, set(o) {
      const a = r?.call(this);
      n?.call(this, o), this.requestUpdate(t, a, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? nt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(P("elementProperties"))) return;
    const t = Wt(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(P("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(P("properties"))) {
      const e = this.properties, s = [...Dt(e), ...Bt(e)];
      for (const r of s) this.createProperty(r, e[r]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const e = litPropertyMetadata.get(t);
      if (e !== void 0) for (const [s, r] of e) this.elementProperties.set(s, r);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [e, s] of this.elementProperties) {
      const r = this._$Eu(e, s);
      r !== void 0 && this._$Eh.set(r, e);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const e = [];
    if (Array.isArray(t)) {
      const s = new Set(t.flat(1 / 0).reverse());
      for (const r of s) e.unshift(st(r));
    } else t !== void 0 && e.push(st(t));
    return e;
  }
  static _$Eu(t, e) {
    const s = e.attribute;
    return s === !1 ? void 0 : typeof s == "string" ? s : typeof t == "string" ? t.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t) => this.enableUpdating = t), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t) => t(this));
  }
  addController(t) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t), this.renderRoot !== void 0 && this.isConnected && t.hostConnected?.();
  }
  removeController(t) {
    this._$EO?.delete(t);
  }
  _$E_() {
    const t = /* @__PURE__ */ new Map(), e = this.constructor.elementProperties;
    for (const s of e.keys()) this.hasOwnProperty(s) && (t.set(s, this[s]), delete this[s]);
    t.size > 0 && (this._$Ep = t);
  }
  createRenderRoot() {
    const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Nt(t, this.constructor.elementStyles), t;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t) => t.hostDisconnected?.());
  }
  attributeChangedCallback(t, e, s) {
    this._$AK(t, s);
  }
  _$ET(t, e) {
    const s = this.constructor.elementProperties.get(t), r = this.constructor._$Eu(t, s);
    if (r !== void 0 && s.reflect === !0) {
      const n = (s.converter?.toAttribute !== void 0 ? s.converter : F).toAttribute(e, s.type);
      this._$Em = t, n == null ? this.removeAttribute(r) : this.setAttribute(r, n), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const s = this.constructor, r = s._$Eh.get(t);
    if (r !== void 0 && this._$Em !== r) {
      const n = s.getPropertyOptions(r), o = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : F;
      this._$Em = r;
      const a = o.fromAttribute(e, n.type);
      this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
    }
  }
  requestUpdate(t, e, s, r = !1, n) {
    if (t !== void 0) {
      const o = this.constructor;
      if (r === !1 && (n = this[t]), s ??= o.getPropertyOptions(t), !((s.hasChanged ?? wt)(n, e) || s.useDefault && s.reflect && n === this._$Ej?.get(t) && !this.hasAttribute(o._$Eu(t, s)))) return;
      this.C(t, e, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, e, { useDefault: s, reflect: r, wrapped: n }, o) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, o ?? e ?? this[t]), n !== !0 || o !== void 0) || (this._$AL.has(t) || (this.hasUpdated || s || (e = void 0), this._$AL.set(t, e)), r === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (e) {
      Promise.reject(e);
    }
    const t = this.scheduleUpdate();
    return t != null && await t, !this.isUpdatePending;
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
        const { wrapped: o } = n, a = this[r];
        o !== !0 || this._$AL.has(r) || a === void 0 || this.C(r, void 0, n, a);
      }
    }
    let t = !1;
    const e = this._$AL;
    try {
      t = this.shouldUpdate(e), t ? (this.willUpdate(e), this._$EO?.forEach((s) => s.hostUpdate?.()), this.update(e)) : this._$EM();
    } catch (s) {
      throw t = !1, this._$EM(), s;
    }
    t && this._$AE(e);
  }
  willUpdate(t) {
  }
  _$AE(t) {
    this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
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
  shouldUpdate(t) {
    return !0;
  }
  update(t) {
    this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
  }
  updated(t) {
  }
  firstUpdated(t) {
  }
};
x.elementStyles = [], x.shadowRootOptions = { mode: "open" }, x[P("elementProperties")] = /* @__PURE__ */ new Map(), x[P("finalized")] = /* @__PURE__ */ new Map(), qt?.({ ReactiveElement: x }), (W.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Y = globalThis, ot = (i) => i, I = Y.trustedTypes, at = I ? I.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, At = "$lit$", v = `lit$${Math.random().toFixed(9).slice(2)}$`, Et = "?" + v, Ft = `<${Et}>`, _ = document, O = () => _.createComment(""), H = (i) => i === null || typeof i != "object" && typeof i != "function", Q = Array.isArray, Jt = (i) => Q(i) || typeof i?.[Symbol.iterator] == "function", q = `[ 	
\f\r]`, S = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ct = /-->/g, lt = />/g, b = RegExp(`>|${q}(?:([^\\s"'>=/]+)(${q}*=${q}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ht = /'/g, dt = /"/g, St = /^(?:script|style|textarea|title)$/i, Kt = (i) => (t, ...e) => ({ _$litType$: i, strings: t, values: e }), p = Kt(1), A = Symbol.for("lit-noChange"), h = Symbol.for("lit-nothing"), ut = /* @__PURE__ */ new WeakMap(), g = _.createTreeWalker(_, 129);
function kt(i, t) {
  if (!Q(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return at !== void 0 ? at.createHTML(t) : t;
}
const Zt = (i, t) => {
  const e = i.length - 1, s = [];
  let r, n = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = S;
  for (let a = 0; a < e; a++) {
    const c = i[a];
    let d, u, l = -1, f = 0;
    for (; f < c.length && (o.lastIndex = f, u = o.exec(c), u !== null); ) f = o.lastIndex, o === S ? u[1] === "!--" ? o = ct : u[1] !== void 0 ? o = lt : u[2] !== void 0 ? (St.test(u[2]) && (r = RegExp("</" + u[2], "g")), o = b) : u[3] !== void 0 && (o = b) : o === b ? u[0] === ">" ? (o = r ?? S, l = -1) : u[1] === void 0 ? l = -2 : (l = o.lastIndex - u[2].length, d = u[1], o = u[3] === void 0 ? b : u[3] === '"' ? dt : ht) : o === dt || o === ht ? o = b : o === ct || o === lt ? o = S : (o = b, r = void 0);
    const m = o === b && i[a + 1].startsWith("/>") ? " " : "";
    n += o === S ? c + Ft : l >= 0 ? (s.push(d), c.slice(0, l) + At + c.slice(l) + v + m) : c + v + (l === -2 ? a : m);
  }
  return [kt(i, n + (i[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), s];
};
class U {
  constructor({ strings: t, _$litType$: e }, s) {
    let r;
    this.parts = [];
    let n = 0, o = 0;
    const a = t.length - 1, c = this.parts, [d, u] = Zt(t, e);
    if (this.el = U.createElement(d, s), g.currentNode = this.el.content, e === 2 || e === 3) {
      const l = this.el.content.firstChild;
      l.replaceWith(...l.childNodes);
    }
    for (; (r = g.nextNode()) !== null && c.length < a; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const l of r.getAttributeNames()) if (l.endsWith(At)) {
          const f = u[o++], m = r.getAttribute(l).split(v), N = /([.?@])?(.*)/.exec(f);
          c.push({ type: 1, index: n, name: N[2], strings: m, ctor: N[1] === "." ? Xt : N[1] === "?" ? Yt : N[1] === "@" ? Qt : V }), r.removeAttribute(l);
        } else l.startsWith(v) && (c.push({ type: 6, index: n }), r.removeAttribute(l));
        if (St.test(r.tagName)) {
          const l = r.textContent.split(v), f = l.length - 1;
          if (f > 0) {
            r.textContent = I ? I.emptyScript : "";
            for (let m = 0; m < f; m++) r.append(l[m], O()), g.nextNode(), c.push({ type: 2, index: ++n });
            r.append(l[f], O());
          }
        }
      } else if (r.nodeType === 8) if (r.data === Et) c.push({ type: 2, index: n });
      else {
        let l = -1;
        for (; (l = r.data.indexOf(v, l + 1)) !== -1; ) c.push({ type: 7, index: n }), l += v.length - 1;
      }
      n++;
    }
  }
  static createElement(t, e) {
    const s = _.createElement("template");
    return s.innerHTML = t, s;
  }
}
function E(i, t, e = i, s) {
  if (t === A) return t;
  let r = s !== void 0 ? e._$Co?.[s] : e._$Cl;
  const n = H(t) ? void 0 : t._$litDirective$;
  return r?.constructor !== n && (r?._$AO?.(!1), n === void 0 ? r = void 0 : (r = new n(i), r._$AT(i, e, s)), s !== void 0 ? (e._$Co ??= [])[s] = r : e._$Cl = r), r !== void 0 && (t = E(i, r._$AS(i, t.values), r, s)), t;
}
class Gt {
  constructor(t, e) {
    this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = e;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t) {
    const { el: { content: e }, parts: s } = this._$AD, r = (t?.creationScope ?? _).importNode(e, !0);
    g.currentNode = r;
    let n = g.nextNode(), o = 0, a = 0, c = s[0];
    for (; c !== void 0; ) {
      if (o === c.index) {
        let d;
        c.type === 2 ? d = new R(n, n.nextSibling, this, t) : c.type === 1 ? d = new c.ctor(n, c.name, c.strings, this, t) : c.type === 6 && (d = new te(n, this, t)), this._$AV.push(d), c = s[++a];
      }
      o !== c?.index && (n = g.nextNode(), o++);
    }
    return g.currentNode = _, r;
  }
  p(t) {
    let e = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(t, s, e), e += s.strings.length - 2) : s._$AI(t[e])), e++;
  }
}
class R {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, s, r) {
    this.type = 2, this._$AH = h, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = s, this.options = r, this._$Cv = r?.isConnected ?? !0;
  }
  get parentNode() {
    let t = this._$AA.parentNode;
    const e = this._$AM;
    return e !== void 0 && t?.nodeType === 11 && (t = e.parentNode), t;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t, e = this) {
    t = E(this, t, e), H(t) ? t === h || t == null || t === "" ? (this._$AH !== h && this._$AR(), this._$AH = h) : t !== this._$AH && t !== A && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Jt(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== h && H(this._$AH) ? this._$AA.nextSibling.data = t : this.T(_.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: s } = t, r = typeof s == "number" ? this._$AC(t) : (s.el === void 0 && (s.el = U.createElement(kt(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === r) this._$AH.p(e);
    else {
      const n = new Gt(r, this), o = n.u(this.options);
      n.p(e), this.T(o), this._$AH = n;
    }
  }
  _$AC(t) {
    let e = ut.get(t.strings);
    return e === void 0 && ut.set(t.strings, e = new U(t)), e;
  }
  k(t) {
    Q(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let s, r = 0;
    for (const n of t) r === e.length ? e.push(s = new R(this.O(O()), this.O(O()), this, this.options)) : s = e[r], s._$AI(n), r++;
    r < e.length && (this._$AR(s && s._$AB.nextSibling, r), e.length = r);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    for (this._$AP?.(!1, !0, e); t !== this._$AB; ) {
      const s = ot(t).nextSibling;
      ot(t).remove(), t = s;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class V {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, e, s, r, n) {
    this.type = 1, this._$AH = h, this._$AN = void 0, this.element = t, this.name = e, this._$AM = r, this.options = n, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = h;
  }
  _$AI(t, e = this, s, r) {
    const n = this.strings;
    let o = !1;
    if (n === void 0) t = E(this, t, e, 0), o = !H(t) || t !== this._$AH && t !== A, o && (this._$AH = t);
    else {
      const a = t;
      let c, d;
      for (t = n[0], c = 0; c < n.length - 1; c++) d = E(this, a[s + c], e, c), d === A && (d = this._$AH[c]), o ||= !H(d) || d !== this._$AH[c], d === h ? t = h : t !== h && (t += (d ?? "") + n[c + 1]), this._$AH[c] = d;
    }
    o && !r && this.j(t);
  }
  j(t) {
    t === h ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class Xt extends V {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === h ? void 0 : t;
  }
}
class Yt extends V {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== h);
  }
}
class Qt extends V {
  constructor(t, e, s, r, n) {
    super(t, e, s, r, n), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = E(this, t, e, 0) ?? h) === A) return;
    const s = this._$AH, r = t === h && s !== h || t.capture !== s.capture || t.once !== s.once || t.passive !== s.passive, n = t !== h && (s === h || r);
    r && this.element.removeEventListener(this.name, this, s), n && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class te {
  constructor(t, e, s) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    E(this, t);
  }
}
const ee = Y.litHtmlPolyfillSupport;
ee?.(U, R), (Y.litHtmlVersions ??= []).push("3.3.3");
const ie = (i, t, e) => {
  const s = e?.renderBefore ?? t;
  let r = s._$litPart$;
  if (r === void 0) {
    const n = e?.renderBefore ?? null;
    s._$litPart$ = r = new R(t.insertBefore(O(), n), n, void 0, e ?? {});
  }
  return r._$AI(i), r;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const tt = globalThis;
class w extends x {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = ie(e, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return A;
  }
}
w._$litElement$ = !0, w.finalized = !0, tt.litElementHydrateSupport?.({ LitElement: w });
const se = tt.litElementPolyfillSupport;
se?.({ LitElement: w });
(tt.litElementVersions ??= []).push("4.2.2");
const re = new Intl.RelativeTimeFormat("en", { numeric: "auto" }), ne = [
  ["year", 365 * 24 * 3600],
  ["month", 720 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];
function oe(i, t) {
  const e = (new Date(i).getTime() - t.getTime()) / 1e3, s = Math.abs(e);
  if (s < 45) return "just now";
  for (const [r, n] of ne)
    if (s >= n * 0.95 || r === "minute") {
      const o = Math.round(e / n);
      return re.format(o === 0 ? Math.sign(e) : o, r);
    }
  return "just now";
}
function Ct(i) {
  const t = Math.round(i * 100) / 100;
  return t === 0 ? 0 : t;
}
function T(i) {
  return String(Ct(i));
}
function ae(i) {
  const t = Ct(i);
  return t > 0 ? `+${t}` : t < 0 ? `−${Math.abs(t)}` : "0";
}
function ce(i, t) {
  const e = i.scores[t] ?? {};
  return i.participants.map((s) => ({ id: s.id, name: s.name, value: e[s.id] ?? 0 })).sort((s, r) => r.value - s.value || s.name.localeCompare(r.name));
}
function pt(i) {
  const t = Math.round(i);
  if (t < 60) return `${t} min`;
  const e = Math.floor(t / 60);
  return t % 60 ? `${e} h ${t % 60} min` : `${e} h`;
}
const ft = (i) => i ? new Date(i).getTime() : Number.POSITIVE_INFINITY;
function le(i, t) {
  if (!(!i || !t))
    return i.chores.find((e) => e.id === t);
}
function he(i) {
  return (i?.chores ?? []).filter((t) => t.status === "due").sort((t, e) => ft(t.due_at) - ft(e.due_at));
}
function de(i) {
  return i.points * (i.status === "not_due" ? i.early_fraction : 1);
}
function Mt(i, t) {
  return t.points_per_minute ?? i?.settings.timer_points_per_minute ?? 0;
}
function ue(i, t, e = !1) {
  const s = e ? de(t) : t.points;
  if (!t.timed) return `${T(s)} pts`;
  const r = `${T(Mt(i, t))} pts/min`;
  return s > 0 ? `${r} + ${T(s)}` : r;
}
function pe(i, t) {
  return i.due_at ? `due ${oe(i.due_at, t)}` : "due";
}
function fe(...i) {
  return i.filter(Boolean).join(" · ");
}
const me = "chore_nag";
function Pt(i, t = {}) {
  const e = { type: i };
  return t.limit !== void 0 && (e.limit = t.limit), t.before !== void 0 && (e.before = t.before), e;
}
function $e(i) {
  return i.callWS({ type: "chore_nag/state" });
}
async function mt(i, t) {
  return (await i.callWS(Pt("chore_nag/feed", t))).entries;
}
async function $t(i, t) {
  return (await i.callWS(Pt("chore_nag/skips", t))).entries;
}
async function ve(i, t) {
  const e = await i.connection.subscribeMessage(
    () => t(),
    { type: "chore_nag/subscribe" },
    { resubscribe: !1 }
  );
  return () => {
    try {
      Promise.resolve(e()).catch(() => {
      });
    } catch {
    }
  };
}
function et(i, t, e) {
  return i.callService.call(i, me, t, e, void 0, !1).then(() => {
  });
}
function be(i, t) {
  return et(i, "start_timer", { name: t });
}
function ge(i, t) {
  return et(i, "join_timer", { timer_id: t });
}
function _e(i, t) {
  return et(i, "cancel_timer", { timer_id: t });
}
function k(i) {
  return i && typeof i == "object" && "message" in i && typeof i.message == "string" ? i.message : typeof i == "string" ? i : "Something went wrong.";
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Tt = Symbol.for(""), ye = (i) => {
  if (i?.r === Tt) return i?._$litStatic$;
}, xe = (i) => ({ _$litStatic$: i, r: Tt }), vt = /* @__PURE__ */ new Map(), we = (i) => (t, ...e) => {
  const s = e.length;
  let r, n;
  const o = [], a = [];
  let c, d = 0, u = !1;
  for (; d < s; ) {
    for (c = t[d]; d < s && (n = e[d], (r = ye(n)) !== void 0); ) c += r + t[++d], u = !0;
    d !== s && a.push(n), o.push(c), d++;
  }
  if (d === s && o.push(t[s]), u) {
    const l = o.join("$$lit$$");
    (t = vt.get(l)) === void 0 && (o.raw = o, vt.set(l, t = o)), e = a;
  }
  return i(t, ...e);
}, Ae = we(p), z = (i) => !!customElements.get(i);
function Ot(i, t) {
  customElements.get(i) || customElements.define(i, t);
}
function $(i, t, e = {}) {
  const s = z("ha-button") ? "ha-button" : z("mwc-button") ? "mwc-button" : "button", r = xe(s), n = ["btn", e.primary ? "primary" : "", e.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return Ae`<${r}
    class=${n}
    data-action=${e.action ?? h}
    data-id=${e.id ?? h}
    aria-label=${e.label ?? h}
    appearance=${s === "ha-button" && !e.primary ? "plain" : h}
    variant=${s === "ha-button" && e.destructive ? "danger" : h}
    ?unelevated=${s === "mwc-button" && e.primary}
    ?disabled=${!!e.disabled}
    type=${s === "button" ? "button" : h}
    @click=${(o) => {
    o.stopPropagation(), e.disabled || t(o);
  }}
  >${i}</${r}>`;
}
function Ee(i, t, e, s = {}) {
  const r = (o) => {
    o.stopPropagation(), e(o);
  }, n = z("ha-icon") ? p`<ha-icon icon=${i}></ha-icon>` : p`<span class="icon-fallback">${t}</span>`;
  return z("ha-icon-button") ? p`<ha-icon-button
      .label=${t}
      title=${t}
      data-action=${s.action ?? h}
      data-id=${s.id ?? h}
      @click=${r}
      >${n}</ha-icon-button
    >` : p`<button
    type="button"
    class="icon-btn"
    aria-label=${t}
    title=${t}
    data-action=${s.action ?? h}
    data-id=${s.id ?? h}
    @click=${r}
  >
    ${n}
  </button>`;
}
function Se(i, t = "error", e) {
  return z("ha-alert") ? p`<ha-alert
      alert-type=${t}
      ?dismissable=${!!e}
      data-error=${t === "error" ? "" : h}
      @alert-dismissed-clicked=${() => e?.()}
      >${i}</ha-alert
    >` : p`<div class="alert ${t}" role=${t === "error" ? "alert" : "status"} data-error=${t === "error" ? "" : h}>
    <span class="alert-text">${i}</span>
    ${e ? Ee("mdi:close", "Dismiss", () => e()) : h}
  </div>`;
}
const Ht = X`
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
`, Ut = (i, t) => Math.max(0, (t.getTime() - new Date(i).getTime()) / 6e4);
function bt(i, t) {
  return Ut(i.started_at, i.ended_at ? new Date(i.ended_at) : t);
}
const zt = (i, t) => !!t && i.members.some((e) => e.participant === t);
function ke(i, t, e, s) {
  const r = t.members.find((d) => d.participant === e);
  if (!r) return 0;
  const n = le(i, t.chore_id), o = n ? Mt(i, n) : i.settings.timer_points_per_minute ?? 0, a = n ? n.points / t.members.length : 0, c = n && n.status === "not_due" ? n.early_fraction : 1;
  return Math.round((Ut(r.joined_at, s) * o + a * c) * 100) / 100;
}
function Ce(i) {
  return i?.timers?.find((t) => t.ended_at === null && zt(t, i.me));
}
function Me(i) {
  const t = [
    ...[...i.state?.timers ?? []].reverse().map((e) => e.name),
    ...i.feed.filter((e) => e.kind === "timed_chore" && e.chore_name).map((e) => e.chore_name)
  ];
  return [...new Set(t)].slice(0, 20);
}
const gt = (i) => new Date(i).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), D = class D extends w {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1, this.bare = !1, this._name = "", this._busy = !1, this._confirmCancel = !1;
  }
  async start() {
    const t = this._name.trim();
    if (!t || this._busy) return;
    this._busy = !0;
    const e = await this.store.run(() => be(this.store.hass, t));
    this._busy = !1, e && (this._name = "");
  }
  async join(t) {
    this._busy = !0, await this.store.run(() => ge(this.store.hass, t.id)), this._busy = !1;
  }
  async cancel(t) {
    this._confirmCancel = !1, this._busy = !0, await this.store.run(() => _e(this.store.hass, t.id)), this._busy = !1;
  }
  openTimer(t) {
    this.dispatchEvent(new CustomEvent("open-timer", { detail: { id: t }, bubbles: !0, composed: !0 }));
  }
  renderMine(t, e, s) {
    const r = bt(e, this.now), n = e.members.filter((a) => a.participant !== t.me).map((a) => s[a.participant] ?? a.participant), o = e.members.length > 1;
    return p`<div class="row" data-timer-id=${e.id} data-mine>
      <div class="row-main">
        <div class="line1">${e.name}</div>
        <div class="line2">
          started ${gt(e.started_at)} · ${pt(r)}${n.length ? ` · with ${n.join(" & ")}` : ""} ·
          +${T(ke(t, e, t.me, this.now))} pts so far
        </div>
      </div>
      <div class="actions">
        ${this._confirmCancel ? p`${$(o ? "Leave" : "Discard", () => this.cancel(e), { action: "timer-cancel-confirm", destructive: !0, disabled: this._busy })}
            ${$("Keep", () => this._confirmCancel = !1, { action: "timer-cancel-keep" })}` : p`${$(o ? "Leave" : "Cancel", () => this._confirmCancel = !0, { action: "timer-cancel", disabled: this._busy })}
            ${$("Stop", () => this.openTimer(e.id), { action: "timer-stop", id: e.id, primary: !0, disabled: this._busy })}`}
      </div>
    </div>`;
  }
  renderStart() {
    const t = Me(this.store);
    return p`<div class="start">
      <input
        type="text"
        name="timer_name"
        maxlength="80"
        placeholder="What are you doing?"
        aria-label="Timed chore name"
        list="timer-names"
        .value=${this._name}
        @input=${(e) => this._name = e.target.value}
        @keydown=${(e) => {
      e.key === "Enter" && this.start();
    }}
      />
      <datalist id="timer-names">${t.map((e) => p`<option value=${e}></option>`)}</datalist>
      ${$("Start", () => this.start(), {
      action: "timer-start",
      primary: !0,
      disabled: this._busy || !this._name.trim()
    })}
    </div>`;
  }
  render() {
    const t = this.store?.state;
    if (!t) return h;
    const e = Object.fromEntries(t.participants.map((a) => [a.id, a.name])), s = Ce(t), r = (t.timers ?? []).filter((a) => a.ended_at === null && !zt(a, t.me));
    if (this.readOnly && r.length === 0) return h;
    const n = !this.readOnly && !!t.me && !s, o = p`
      ${this.bare ? p`<div class="section-title">Timed chore</div>` : p`<h2 class="card-header">Timed chore</h2>`}
      ${this.readOnly ? h : s ? this.renderMine(t, s, e) : this.renderStart()}
      ${r.map(
      (a) => p`<div class="row" data-timer-id=${a.id}>
          <div class="row-main">
            <div class="line1">${a.members.map((c) => e[c.participant] ?? c.participant).join(" & ")}: ${a.name}</div>
            <div class="line2">started ${gt(a.started_at)} · ${pt(bt(a, this.now))}</div>
          </div>
          ${n ? $("Join", () => this.join(a), {
        action: "timer-join",
        id: a.id,
        label: `Join: ${a.name}`,
        disabled: this._busy
      }) : h}
        </div>`
    )}
    `;
    return this.bare ? o : p`<ha-card>${o}</ha-card>`;
  }
};
D.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean },
  bare: { type: Boolean },
  // inside another card: no ha-card wrapper
  _name: { state: !0 },
  _busy: { state: !0 },
  _confirmCancel: { state: !0 }
}, D.styles = [
  Ht,
  X`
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
let J = D;
Ot("chore-nag-timer-card", J);
const y = 50, _t = 200;
class Pe extends EventTarget {
  constructor(t) {
    super(), this.state = null, this.feed = [], this.skips = [], this.error = null, this.loading = !1, this.feedHasMore = !1, this.skipsHasMore = !1, this.unsub = null, this.connected = !1, this.inflight = null, this.again = !1, this.onReady = () => {
      this.resubscribe();
    }, this._hass = t;
  }
  /** The latest hass object (use for API calls). */
  get hass() {
    return this._hass;
  }
  setHass(t) {
    const e = t.connection !== this._hass.connection;
    e && this._hass.connection.removeEventListener("ready", this.onReady), this._hass = t, e && this.connected && t.connection.addEventListener("ready", this.onReady), e && this.connected && this.resubscribe();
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
  async run(t) {
    this.error = null, this.emit();
    let e = !0;
    try {
      await t();
    } catch (s) {
      e = !1, this.error = k(s);
    }
    return await this.refresh(), e || this.emit(), e;
  }
  clearError() {
    this.error = null, this.emit();
  }
  async loadMoreFeed() {
    const t = this.feed.at(-1);
    if (t) {
      try {
        const e = await mt(this.hass, { limit: y, before: t.at });
        this.feed = [...this.feed, ...e], this.feedHasMore = e.length >= y;
      } catch (e) {
        this.error = k(e);
      }
      this.emit();
    }
  }
  async loadMoreSkips() {
    const t = this.skips.at(-1);
    if (t) {
      try {
        const e = await $t(this.hass, { limit: y, before: t.at });
        this.skips = [...this.skips, ...e], this.skipsHasMore = e.length >= y;
      } catch (e) {
        this.error = k(e);
      }
      this.emit();
    }
  }
  async fetchAll() {
    const t = this.hass;
    this.loading = !0;
    try {
      const e = await $e(t), s = Math.min(_t, Math.max(y, this.feed.length)), r = Math.min(_t, Math.max(y, this.skips.length)), [n, o] = await Promise.all([
        mt(t, { limit: s }),
        e.settings.skips_in_feed ? Promise.resolve([]) : $t(t, { limit: r })
      ]);
      this.state = e, this.feed = n, this.skips = o, this.feedHasMore = n.length >= s, this.skipsHasMore = o.length >= r;
    } catch (e) {
      this.error = k(e);
    } finally {
      this.loading = !1, this.emit();
    }
  }
  async doSubscribe() {
    try {
      const t = await ve(this.hass, () => {
        this.connected && this.refresh();
      });
      if (!this.connected) {
        t();
        return;
      }
      this.unsub = t;
    } catch (t) {
      this.error = k(t), this.emit();
    }
  }
  async resubscribe() {
    this.connected && (this.unsub?.(), this.unsub = null, await Promise.all([this.doSubscribe(), this.refresh()]));
  }
  emit() {
    this.dispatchEvent(new Event("change"));
  }
}
const C = "/chore-nag";
function M(i) {
  history.pushState(null, "", i), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
}
function yt(i, t) {
  const e = ce(i, t), s = e[0];
  return !s || s.value === 0 ? null : { names: e.filter((r) => r.value === s.value).map((r) => r.name), value: s.value };
}
const B = class B extends w {
  constructor() {
    super(), this.store = null, this._hass = null, this.onChange = () => this.requestUpdate(), this._config = {};
  }
  static getStubConfig() {
    return {};
  }
  setConfig(t) {
    if (!t || typeof t != "object") throw new Error("Invalid configuration");
    if (t.max_due !== void 0 && (!Number.isInteger(t.max_due) || t.max_due < 1))
      throw new Error("max_due must be a whole number of at least 1");
    this._config = { ...t };
  }
  getCardSize() {
    return 3;
  }
  get hass() {
    return this._hass;
  }
  set hass(t) {
    const e = !this._hass;
    this._hass = t, this.store ? this.store.setHass(t) : (this.store = new Pe(t), this.store.addEventListener("change", this.onChange)), e && this.isConnected && this.store.connect();
  }
  connectedCallback() {
    super.connectedCallback(), this.store && this.store.connect();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.store?.disconnect();
  }
  render() {
    const t = this.store, e = t?.state ?? null, s = this._config.title ?? "Chores", r = this._config.max_due ?? 5, n = /* @__PURE__ */ new Date(), o = !e || e.me === null, a = he(e), c = a.slice(0, r), d = e ? yt(e, "points") : null, u = e ? yt(e, "initiative") : null;
    return p`<ha-card>
      <h1 class="card-header">${s}</h1>
      ${t?.error ? p`<div class="alert-wrap">${Se(t.error, "error", () => t.clearError())}</div>` : h}
      ${e ? p`
            <chore-nag-timer-card
              bare
              .store=${t}
              .now=${n}
              ?readOnly=${o}
              @open-timer=${(l) => M(`${C}?timer=${encodeURIComponent(l.detail.id)}`)}
            ></chore-nag-timer-card>
            ${c.length === 0 ? p`<div class="empty">Nothing is due.</div>` : c.map(
      (l) => p`<div class="row" data-due-id=${l.id}>
                    <div
                      class="row-main clickable"
                      role="link"
                      tabindex="0"
                      @click=${() => M(`${C}?chore=${encodeURIComponent(l.id)}`)}
                      @keydown=${(f) => {
        f.key === "Enter" && M(`${C}?chore=${encodeURIComponent(l.id)}`);
      }}
                    >
                      <div class="line1">${l.name}</div>
                      <div class="line2">${fe(l.area, pe(l, n), ue(e, l))}</div>
                    </div>
                    ${o ? h : $("Open", () => M(`${C}?chore=${encodeURIComponent(l.id)}`), {
        action: "open-chore",
        id: l.id,
        label: `Open: ${l.name}`
      })}
                  </div>`
    )}
            ${a.length > c.length ? p`<div class="more-due">${a.length - c.length} more due</div>` : h}
            <div class="section-title">This month</div>
            <div class="row leader">
              <div class="row-main">
                <div class="line1">${d ? d.names.join(" & ") : "Nobody yet"}</div>
                <div class="line2">Hardest Worker</div>
              </div>
              <span class="meta">${d ? `${T(d.value)} pts` : ""}</span>
            </div>
            <div class="row leader">
              <div class="row-main">
                <div class="line1">${u ? u.names.join(" & ") : "Nobody yet"}</div>
                <div class="line2">Most Independent</div>
              </div>
              <span class="meta">${u ? ae(u.value) : ""}</span>
            </div>
          ` : t?.error ? h : p`<div class="empty">Loading…</div>`}
      <div class="card-actions">${$("Open", () => M(C), { action: "open" })}</div>
    </ha-card>`;
  }
};
B.properties = {
  _config: { state: !0 }
}, B.styles = [
  Ht,
  X`
      ha-card {
        margin-bottom: 0;
        height: 100%;
      }
      .section-title {
        padding: 8px 16px 0;
        font-size: var(--ha-font-size-s, 12px);
        font-weight: var(--ha-font-weight-medium, 500);
        color: var(--secondary-text-color);
      }
      .leader .line1 {
        white-space: normal;
      }
      .more-due {
        padding: 0 16px 8px;
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s, 12px);
      }
      .alert-wrap {
        padding: 0 16px;
      }
    `
];
let K = B;
Ot("chore-nag-card", K);
const L = window;
L.customCards = L.customCards || [];
L.customCards.some((i) => i.type === "chore-nag-card") || L.customCards.push({
  type: "chore-nag-card",
  name: "chore-nag",
  description: "Due chores and leaderboard",
  preview: !1
});
export {
  K as ChoreNagCard,
  M as navigate
};
