/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const N = globalThis, q = N.ShadowRoot && (N.ShadyCSS === void 0 || N.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, F = Symbol(), K = /* @__PURE__ */ new WeakMap();
let $t = class {
  constructor(t, e, s) {
    if (this._$cssResult$ = !0, s !== F) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (q && t === void 0) {
      const s = e !== void 0 && e.length === 1;
      s && (t = K.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), s && K.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Et = (i) => new $t(typeof i == "string" ? i : i + "", void 0, F), mt = (i, ...t) => {
  const e = i.length === 1 ? i[0] : t.reduce((s, r, o) => s + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + i[o + 1], i[0]);
  return new $t(e, i, F);
}, St = (i, t) => {
  if (q) i.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const s = document.createElement("style"), r = N.litNonce;
    r !== void 0 && s.setAttribute("nonce", r), s.textContent = e.cssText, i.appendChild(s);
  }
}, X = q ? (i) => i : (i) => i instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const s of t.cssRules) e += s.cssText;
  return Et(e);
})(i) : i;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: kt, defineProperty: Ct, getOwnPropertyDescriptor: Pt, getOwnPropertyNames: Mt, getOwnPropertySymbols: Ht, getPrototypeOf: Ut } = Object, I = globalThis, Y = I.trustedTypes, Tt = Y ? Y.emptyScript : "", Nt = I.reactiveElementPolyfillSupport, S = (i, t) => i, W = { toAttribute(i, t) {
  switch (t) {
    case Boolean:
      i = i ? Tt : null;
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
} }, vt = (i, t) => !kt(i, t), Q = { attribute: !0, type: String, converter: W, reflect: !1, useDefault: !1, hasChanged: vt };
Symbol.metadata ??= Symbol("metadata"), I.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let _ = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = Q) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const s = Symbol(), r = this.getPropertyDescriptor(t, s, e);
      r !== void 0 && Ct(this.prototype, t, r);
    }
  }
  static getPropertyDescriptor(t, e, s) {
    const { get: r, set: o } = Pt(this.prototype, t) ?? { get() {
      return this[e];
    }, set(n) {
      this[e] = n;
    } };
    return { get: r, set(n) {
      const d = r?.call(this);
      o?.call(this, n), this.requestUpdate(t, d, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? Q;
  }
  static _$Ei() {
    if (this.hasOwnProperty(S("elementProperties"))) return;
    const t = Ut(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(S("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(S("properties"))) {
      const e = this.properties, s = [...Mt(e), ...Ht(e)];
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
      for (const r of s) e.unshift(X(r));
    } else t !== void 0 && e.push(X(t));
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
    return St(t, this.constructor.elementStyles), t;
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
      const o = (s.converter?.toAttribute !== void 0 ? s.converter : W).toAttribute(e, s.type);
      this._$Em = t, o == null ? this.removeAttribute(r) : this.setAttribute(r, o), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const s = this.constructor, r = s._$Eh.get(t);
    if (r !== void 0 && this._$Em !== r) {
      const o = s.getPropertyOptions(r), n = typeof o.converter == "function" ? { fromAttribute: o.converter } : o.converter?.fromAttribute !== void 0 ? o.converter : W;
      this._$Em = r;
      const d = n.fromAttribute(e, o.type);
      this[r] = d ?? this._$Ej?.get(r) ?? d, this._$Em = null;
    }
  }
  requestUpdate(t, e, s, r = !1, o) {
    if (t !== void 0) {
      const n = this.constructor;
      if (r === !1 && (o = this[t]), s ??= n.getPropertyOptions(t), !((s.hasChanged ?? vt)(o, e) || s.useDefault && s.reflect && o === this._$Ej?.get(t) && !this.hasAttribute(n._$Eu(t, s)))) return;
      this.C(t, e, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, e, { useDefault: s, reflect: r, wrapped: o }, n) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, n ?? e ?? this[t]), o !== !0 || n !== void 0) || (this._$AL.has(t) || (this.hasUpdated || s || (e = void 0), this._$AL.set(t, e)), r === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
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
        for (const [r, o] of this._$Ep) this[r] = o;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [r, o] of s) {
        const { wrapped: n } = o, d = this[r];
        n !== !0 || this._$AL.has(r) || d === void 0 || this.C(r, void 0, o, d);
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
_.elementStyles = [], _.shadowRootOptions = { mode: "open" }, _[S("elementProperties")] = /* @__PURE__ */ new Map(), _[S("finalized")] = /* @__PURE__ */ new Map(), Nt?.({ ReactiveElement: _ }), (I.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Z = globalThis, tt = (i) => i, z = Z.trustedTypes, et = z ? z.createPolicy("lit-html", { createHTML: (i) => i }) : void 0, gt = "$lit$", m = `lit$${Math.random().toFixed(9).slice(2)}$`, bt = "?" + m, zt = `<${bt}>`, b = document, C = () => b.createComment(""), P = (i) => i === null || typeof i != "object" && typeof i != "function", G = Array.isArray, Ot = (i) => G(i) || typeof i?.[Symbol.iterator] == "function", j = `[ 	
\f\r]`, A = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, st = /-->/g, it = />/g, v = RegExp(`>|${j}(?:([^\\s"'>=/]+)(${j}*=${j}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), rt = /'/g, ot = /"/g, yt = /^(?:script|style|textarea|title)$/i, Rt = (i) => (t, ...e) => ({ _$litType$: i, strings: t, values: e }), p = Rt(1), x = Symbol.for("lit-noChange"), l = Symbol.for("lit-nothing"), nt = /* @__PURE__ */ new WeakMap(), g = b.createTreeWalker(b, 129);
function _t(i, t) {
  if (!G(i) || !i.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return et !== void 0 ? et.createHTML(t) : t;
}
const It = (i, t) => {
  const e = i.length - 1, s = [];
  let r, o = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", n = A;
  for (let d = 0; d < e; d++) {
    const a = i[d];
    let h, u, c = -1, f = 0;
    for (; f < a.length && (n.lastIndex = f, u = n.exec(a), u !== null); ) f = n.lastIndex, n === A ? u[1] === "!--" ? n = st : u[1] !== void 0 ? n = it : u[2] !== void 0 ? (yt.test(u[2]) && (r = RegExp("</" + u[2], "g")), n = v) : u[3] !== void 0 && (n = v) : n === v ? u[0] === ">" ? (n = r ?? A, c = -1) : u[1] === void 0 ? c = -2 : (c = n.lastIndex - u[2].length, h = u[1], n = u[3] === void 0 ? v : u[3] === '"' ? ot : rt) : n === ot || n === rt ? n = v : n === st || n === it ? n = A : (n = v, r = void 0);
    const $ = n === v && i[d + 1].startsWith("/>") ? " " : "";
    o += n === A ? a + zt : c >= 0 ? (s.push(h), a.slice(0, c) + gt + a.slice(c) + m + $) : a + m + (c === -2 ? d : $);
  }
  return [_t(i, o + (i[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), s];
};
class M {
  constructor({ strings: t, _$litType$: e }, s) {
    let r;
    this.parts = [];
    let o = 0, n = 0;
    const d = t.length - 1, a = this.parts, [h, u] = It(t, e);
    if (this.el = M.createElement(h, s), g.currentNode = this.el.content, e === 2 || e === 3) {
      const c = this.el.content.firstChild;
      c.replaceWith(...c.childNodes);
    }
    for (; (r = g.nextNode()) !== null && a.length < d; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const c of r.getAttributeNames()) if (c.endsWith(gt)) {
          const f = u[n++], $ = r.getAttribute(c).split(m), T = /([.?@])?(.*)/.exec(f);
          a.push({ type: 1, index: o, name: T[2], strings: $, ctor: T[1] === "." ? jt : T[1] === "?" ? Dt : T[1] === "@" ? Bt : L }), r.removeAttribute(c);
        } else c.startsWith(m) && (a.push({ type: 6, index: o }), r.removeAttribute(c));
        if (yt.test(r.tagName)) {
          const c = r.textContent.split(m), f = c.length - 1;
          if (f > 0) {
            r.textContent = z ? z.emptyScript : "";
            for (let $ = 0; $ < f; $++) r.append(c[$], C()), g.nextNode(), a.push({ type: 2, index: ++o });
            r.append(c[f], C());
          }
        }
      } else if (r.nodeType === 8) if (r.data === bt) a.push({ type: 2, index: o });
      else {
        let c = -1;
        for (; (c = r.data.indexOf(m, c + 1)) !== -1; ) a.push({ type: 7, index: o }), c += m.length - 1;
      }
      o++;
    }
  }
  static createElement(t, e) {
    const s = b.createElement("template");
    return s.innerHTML = t, s;
  }
}
function w(i, t, e = i, s) {
  if (t === x) return t;
  let r = s !== void 0 ? e._$Co?.[s] : e._$Cl;
  const o = P(t) ? void 0 : t._$litDirective$;
  return r?.constructor !== o && (r?._$AO?.(!1), o === void 0 ? r = void 0 : (r = new o(i), r._$AT(i, e, s)), s !== void 0 ? (e._$Co ??= [])[s] = r : e._$Cl = r), r !== void 0 && (t = w(i, r._$AS(i, t.values), r, s)), t;
}
class Lt {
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
    const { el: { content: e }, parts: s } = this._$AD, r = (t?.creationScope ?? b).importNode(e, !0);
    g.currentNode = r;
    let o = g.nextNode(), n = 0, d = 0, a = s[0];
    for (; a !== void 0; ) {
      if (n === a.index) {
        let h;
        a.type === 2 ? h = new U(o, o.nextSibling, this, t) : a.type === 1 ? h = new a.ctor(o, a.name, a.strings, this, t) : a.type === 6 && (h = new Wt(o, this, t)), this._$AV.push(h), a = s[++d];
      }
      n !== a?.index && (o = g.nextNode(), n++);
    }
    return g.currentNode = b, r;
  }
  p(t) {
    let e = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(t, s, e), e += s.strings.length - 2) : s._$AI(t[e])), e++;
  }
}
class U {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, s, r) {
    this.type = 2, this._$AH = l, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = s, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
    t = w(this, t, e), P(t) ? t === l || t == null || t === "" ? (this._$AH !== l && this._$AR(), this._$AH = l) : t !== this._$AH && t !== x && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Ot(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== l && P(this._$AH) ? this._$AA.nextSibling.data = t : this.T(b.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: s } = t, r = typeof s == "number" ? this._$AC(t) : (s.el === void 0 && (s.el = M.createElement(_t(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === r) this._$AH.p(e);
    else {
      const o = new Lt(r, this), n = o.u(this.options);
      o.p(e), this.T(n), this._$AH = o;
    }
  }
  _$AC(t) {
    let e = nt.get(t.strings);
    return e === void 0 && nt.set(t.strings, e = new M(t)), e;
  }
  k(t) {
    G(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let s, r = 0;
    for (const o of t) r === e.length ? e.push(s = new U(this.O(C()), this.O(C()), this, this.options)) : s = e[r], s._$AI(o), r++;
    r < e.length && (this._$AR(s && s._$AB.nextSibling, r), e.length = r);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    for (this._$AP?.(!1, !0, e); t !== this._$AB; ) {
      const s = tt(t).nextSibling;
      tt(t).remove(), t = s;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class L {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, e, s, r, o) {
    this.type = 1, this._$AH = l, this._$AN = void 0, this.element = t, this.name = e, this._$AM = r, this.options = o, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = l;
  }
  _$AI(t, e = this, s, r) {
    const o = this.strings;
    let n = !1;
    if (o === void 0) t = w(this, t, e, 0), n = !P(t) || t !== this._$AH && t !== x, n && (this._$AH = t);
    else {
      const d = t;
      let a, h;
      for (t = o[0], a = 0; a < o.length - 1; a++) h = w(this, d[s + a], e, a), h === x && (h = this._$AH[a]), n ||= !P(h) || h !== this._$AH[a], h === l ? t = l : t !== l && (t += (h ?? "") + o[a + 1]), this._$AH[a] = h;
    }
    n && !r && this.j(t);
  }
  j(t) {
    t === l ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class jt extends L {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === l ? void 0 : t;
  }
}
class Dt extends L {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== l);
  }
}
class Bt extends L {
  constructor(t, e, s, r, o) {
    super(t, e, s, r, o), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = w(this, t, e, 0) ?? l) === x) return;
    const s = this._$AH, r = t === l && s !== l || t.capture !== s.capture || t.once !== s.once || t.passive !== s.passive, o = t !== l && (s === l || r);
    r && this.element.removeEventListener(this.name, this, s), o && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class Wt {
  constructor(t, e, s) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    w(this, t);
  }
}
const Vt = Z.litHtmlPolyfillSupport;
Vt?.(M, U), (Z.litHtmlVersions ??= []).push("3.3.3");
const qt = (i, t, e) => {
  const s = e?.renderBefore ?? t;
  let r = s._$litPart$;
  if (r === void 0) {
    const o = e?.renderBefore ?? null;
    s._$litPart$ = r = new U(t.insertBefore(C(), o), o, void 0, e ?? {});
  }
  return r._$AI(i), r;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const J = globalThis;
class k extends _ {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = qt(e, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return x;
  }
}
k._$litElement$ = !0, k.finalized = !0, J.litElementHydrateSupport?.({ LitElement: k });
const Ft = J.litElementPolyfillSupport;
Ft?.({ LitElement: k });
(J.litElementVersions ??= []).push("4.2.2");
const Zt = "chore_nag";
function xt(i, t = {}) {
  const e = { type: i };
  return t.limit !== void 0 && (e.limit = t.limit), t.before !== void 0 && (e.before = t.before), e;
}
function Gt(i) {
  return i.callWS({ type: "chore_nag/state" });
}
async function at(i, t) {
  return (await i.callWS(xt("chore_nag/feed", t))).entries;
}
async function ct(i, t) {
  return (await i.callWS(xt("chore_nag/skips", t))).entries;
}
async function Jt(i, t) {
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
function Kt(i, t, e) {
  return i.callService.call(i, Zt, t, e, void 0, !1).then(() => {
  });
}
function Xt(i, t, e) {
  return Kt(i, "complete", { chore_id: t });
}
function E(i) {
  return i && typeof i == "object" && "message" in i && typeof i.message == "string" ? i.message : typeof i == "string" ? i : "Something went wrong.";
}
const Yt = new Intl.RelativeTimeFormat("en", { numeric: "auto" }), Qt = [
  ["year", 365 * 24 * 3600],
  ["month", 720 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];
function te(i, t) {
  const e = (new Date(i).getTime() - t.getTime()) / 1e3, s = Math.abs(e);
  if (s < 45) return "just now";
  for (const [r, o] of Qt)
    if (s >= o * 0.95 || r === "minute") {
      const n = Math.round(e / o);
      return Yt.format(n === 0 ? Math.sign(e) : n, r);
    }
  return "just now";
}
function wt(i) {
  const t = Math.round(i * 100) / 100;
  return t === 0 ? 0 : t;
}
function lt(i) {
  return String(wt(i));
}
function ee(i) {
  const t = wt(i);
  return t > 0 ? `+${t}` : t < 0 ? `−${Math.abs(t)}` : "0";
}
function se(i, t) {
  const e = i.scores[t] ?? {};
  return i.participants.map((s) => ({ id: s.id, name: s.name, value: e[s.id] ?? 0 })).sort((s, r) => r.value - s.value || s.name.localeCompare(r.name));
}
const ht = (i) => i ? new Date(i).getTime() : Number.POSITIVE_INFINITY;
function ie(i) {
  return (i?.chores ?? []).filter((t) => t.status === "due").sort((t, e) => ht(t.due_at) - ht(e.due_at));
}
function re(i, t) {
  return i.due_at ? `due ${te(i.due_at, t)}` : "due";
}
function oe(...i) {
  return i.filter(Boolean).join(" · ");
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const At = Symbol.for(""), ne = (i) => {
  if (i?.r === At) return i?._$litStatic$;
}, ae = (i) => ({ _$litStatic$: i, r: At }), dt = /* @__PURE__ */ new Map(), ce = (i) => (t, ...e) => {
  const s = e.length;
  let r, o;
  const n = [], d = [];
  let a, h = 0, u = !1;
  for (; h < s; ) {
    for (a = t[h]; h < s && (o = e[h], (r = ne(o)) !== void 0); ) a += r + t[++h], u = !0;
    h !== s && d.push(o), n.push(a), h++;
  }
  if (h === s && n.push(t[s]), u) {
    const c = n.join("$$lit$$");
    (t = dt.get(c)) === void 0 && (n.raw = n, dt.set(c, t = n)), e = d;
  }
  return i(t, ...e);
}, le = ce(p), H = (i) => !!customElements.get(i);
function he(i, t) {
  customElements.get(i) || customElements.define(i, t);
}
function ut(i, t, e = {}) {
  const s = H("ha-button") ? "ha-button" : H("mwc-button") ? "mwc-button" : "button", r = ae(s), o = ["btn", e.primary ? "primary" : "", e.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return le`<${r}
    class=${o}
    data-action=${e.action ?? l}
    data-id=${e.id ?? l}
    aria-label=${e.label ?? l}
    appearance=${s === "ha-button" && !e.primary ? "plain" : l}
    variant=${s === "ha-button" && e.destructive ? "danger" : l}
    ?unelevated=${s === "mwc-button" && e.primary}
    ?disabled=${!!e.disabled}
    type=${s === "button" ? "button" : l}
    @click=${(n) => {
    n.stopPropagation(), e.disabled || t(n);
  }}
  >${i}</${r}>`;
}
function de(i, t, e, s = {}) {
  const r = (n) => {
    n.stopPropagation(), e(n);
  }, o = H("ha-icon") ? p`<ha-icon icon=${i}></ha-icon>` : p`<span class="icon-fallback">${t}</span>`;
  return H("ha-icon-button") ? p`<ha-icon-button
      .label=${t}
      title=${t}
      data-action=${s.action ?? l}
      data-id=${s.id ?? l}
      @click=${r}
      >${o}</ha-icon-button
    >` : p`<button
    type="button"
    class="icon-btn"
    aria-label=${t}
    title=${t}
    data-action=${s.action ?? l}
    data-id=${s.id ?? l}
    @click=${r}
  >
    ${o}
  </button>`;
}
function ue(i, t = "error", e) {
  return H("ha-alert") ? p`<ha-alert
      alert-type=${t}
      ?dismissable=${!!e}
      data-error=${t === "error" ? "" : l}
      @alert-dismissed-clicked=${() => e?.()}
      >${i}</ha-alert
    >` : p`<div class="alert ${t}" role=${t === "error" ? "alert" : "status"} data-error=${t === "error" ? "" : l}>
    <span class="alert-text">${i}</span>
    ${e ? de("mdi:close", "Dismiss", () => e()) : l}
  </div>`;
}
const y = 50, pt = 200;
class pe extends EventTarget {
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
      e = !1, this.error = E(s);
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
        const e = await at(this.hass, { limit: y, before: t.at });
        this.feed = [...this.feed, ...e], this.feedHasMore = e.length >= y;
      } catch (e) {
        this.error = E(e);
      }
      this.emit();
    }
  }
  async loadMoreSkips() {
    const t = this.skips.at(-1);
    if (t) {
      try {
        const e = await ct(this.hass, { limit: y, before: t.at });
        this.skips = [...this.skips, ...e], this.skipsHasMore = e.length >= y;
      } catch (e) {
        this.error = E(e);
      }
      this.emit();
    }
  }
  async fetchAll() {
    const t = this.hass;
    this.loading = !0;
    try {
      const e = await Gt(t), s = Math.min(pt, Math.max(y, this.feed.length)), r = Math.min(pt, Math.max(y, this.skips.length)), [o, n] = await Promise.all([
        at(t, { limit: s }),
        e.settings.skips_in_feed ? Promise.resolve([]) : ct(t, { limit: r })
      ]);
      this.state = e, this.feed = o, this.skips = n, this.feedHasMore = o.length >= s, this.skipsHasMore = n.length >= r;
    } catch (e) {
      this.error = E(e);
    } finally {
      this.loading = !1, this.emit();
    }
  }
  async doSubscribe() {
    try {
      const t = await Jt(this.hass, () => {
        this.connected && this.refresh();
      });
      if (!this.connected) {
        t();
        return;
      }
      this.unsub = t;
    } catch (t) {
      this.error = E(t), this.emit();
    }
  }
  async resubscribe() {
    this.connected && (this.unsub?.(), this.unsub = null, await Promise.all([this.doSubscribe(), this.refresh()]));
  }
  emit() {
    this.dispatchEvent(new Event("change"));
  }
}
const fe = mt`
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
`, D = "/chore-nag";
function B(i) {
  history.pushState(null, "", i), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
}
function ft(i, t) {
  const e = se(i, t), s = e[0];
  return !s || s.value === 0 ? null : { names: e.filter((r) => r.value === s.value).map((r) => r.name), value: s.value };
}
const R = class R extends k {
  constructor() {
    super(), this.store = null, this._hass = null, this.onChange = () => this.requestUpdate(), this._config = {}, this._busy = null;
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
    this._hass = t, this.store ? this.store.setHass(t) : (this.store = new pe(t), this.store.addEventListener("change", this.onChange)), e && this.isConnected && this.store.connect();
  }
  connectedCallback() {
    super.connectedCallback(), this.store && this.store.connect();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.store?.disconnect();
  }
  async done(t) {
    this.store && (this._busy = t, await this.store.run(() => Xt(this.store.hass, t)), this._busy = null);
  }
  render() {
    const t = this.store, e = t?.state ?? null, s = this._config.title ?? "Chores", r = this._config.max_due ?? 5, o = /* @__PURE__ */ new Date(), n = !e || e.me === null, d = ie(e), a = d.slice(0, r), h = e ? ft(e, "points") : null, u = e ? ft(e, "initiative") : null;
    return p`<ha-card>
      <h1 class="card-header">${s}</h1>
      ${t?.error ? p`<div class="alert-wrap">${ue(t.error, "error", () => t.clearError())}</div>` : l}
      ${e ? p`
            ${a.length === 0 ? p`<div class="empty">Nothing is due.</div>` : a.map(
      (c) => p`<div class="row" data-due-id=${c.id}>
                    <div
                      class="row-main clickable"
                      role="link"
                      tabindex="0"
                      @click=${() => B(`${D}?chore=${encodeURIComponent(c.id)}`)}
                      @keydown=${(f) => {
        f.key === "Enter" && B(`${D}?chore=${encodeURIComponent(c.id)}`);
      }}
                    >
                      <div class="line1">${c.name}</div>
                      <div class="line2">${oe(c.area, re(c, o), `${lt(c.points)} pts`)}</div>
                    </div>
                    ${n ? l : ut("Done", () => this.done(c.id), {
        action: "done",
        id: c.id,
        disabled: this._busy === c.id,
        label: `Done: ${c.name}`
      })}
                  </div>`
    )}
            ${d.length > a.length ? p`<div class="more-due">${d.length - a.length} more due</div>` : l}
            <div class="section-title">This month</div>
            <div class="row leader">
              <div class="row-main">
                <div class="line1">${h ? h.names.join(" & ") : "Nobody yet"}</div>
                <div class="line2">Hardest Worker</div>
              </div>
              <span class="meta">${h ? `${lt(h.value)} pts` : ""}</span>
            </div>
            <div class="row leader">
              <div class="row-main">
                <div class="line1">${u ? u.names.join(" & ") : "Nobody yet"}</div>
                <div class="line2">Most Independent</div>
              </div>
              <span class="meta">${u ? ee(u.value) : ""}</span>
            </div>
          ` : t?.error ? l : p`<div class="empty">Loading…</div>`}
      <div class="card-actions">${ut("Open", () => B(D), { action: "open" })}</div>
    </ha-card>`;
  }
};
R.properties = {
  _config: { state: !0 },
  _busy: { state: !0 }
}, R.styles = [
  fe,
  mt`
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
let V = R;
he("chore-nag-card", V);
const O = window;
O.customCards = O.customCards || [];
O.customCards.some((i) => i.type === "chore-nag-card") || O.customCards.push({
  type: "chore-nag-card",
  name: "chore-nag",
  description: "Due chores and leaderboard",
  preview: !1
});
export {
  V as ChoreNagCard,
  B as navigate
};
