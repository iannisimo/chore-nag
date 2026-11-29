/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const R = globalThis, G = R.ShadowRoot && (R.ShadyCSS === void 0 || R.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, J = Symbol(), et = /* @__PURE__ */ new WeakMap();
let _t = class {
  constructor(t, e, i) {
    if (this._$cssResult$ = !0, i !== J) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (G && t === void 0) {
      const i = e !== void 0 && e.length === 1;
      i && (t = et.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), i && et.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Ot = (s) => new _t(typeof s == "string" ? s : s + "", void 0, J), X = (s, ...t) => {
  const e = s.length === 1 ? s[0] : t.reduce((i, r, o) => i + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + s[o + 1], s[0]);
  return new _t(e, s, J);
}, Ut = (s, t) => {
  if (G) s.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const i = document.createElement("style"), r = R.litNonce;
    r !== void 0 && i.setAttribute("nonce", r), i.textContent = e.cssText, s.appendChild(i);
  }
}, it = G ? (s) => s : (s) => s instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const i of t.cssRules) e += i.cssText;
  return Ot(e);
})(s) : s;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: zt, defineProperty: Nt, getOwnPropertyDescriptor: Rt, getOwnPropertyNames: It, getOwnPropertySymbols: Lt, getPrototypeOf: jt } = Object, B = globalThis, st = B.trustedTypes, Dt = st ? st.emptyScript : "", Bt = B.reactiveElementPolyfillSupport, P = (s, t) => s, q = { toAttribute(s, t) {
  switch (t) {
    case Boolean:
      s = s ? Dt : null;
      break;
    case Object:
    case Array:
      s = s == null ? s : JSON.stringify(s);
  }
  return s;
}, fromAttribute(s, t) {
  let e = s;
  switch (t) {
    case Boolean:
      e = s !== null;
      break;
    case Number:
      e = s === null ? null : Number(s);
      break;
    case Object:
    case Array:
      try {
        e = JSON.parse(s);
      } catch {
        e = null;
      }
  }
  return e;
} }, xt = (s, t) => !zt(s, t), rt = { attribute: !0, type: String, converter: q, reflect: !1, useDefault: !1, hasChanged: xt };
Symbol.metadata ??= Symbol("metadata"), B.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let x = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = rt) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const i = Symbol(), r = this.getPropertyDescriptor(t, i, e);
      r !== void 0 && Nt(this.prototype, t, r);
    }
  }
  static getPropertyDescriptor(t, e, i) {
    const { get: r, set: o } = Rt(this.prototype, t) ?? { get() {
      return this[e];
    }, set(n) {
      this[e] = n;
    } };
    return { get: r, set(n) {
      const d = r?.call(this);
      o?.call(this, n), this.requestUpdate(t, d, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? rt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(P("elementProperties"))) return;
    const t = jt(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(P("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(P("properties"))) {
      const e = this.properties, i = [...It(e), ...Lt(e)];
      for (const r of i) this.createProperty(r, e[r]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const e = litPropertyMetadata.get(t);
      if (e !== void 0) for (const [i, r] of e) this.elementProperties.set(i, r);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [e, i] of this.elementProperties) {
      const r = this._$Eu(e, i);
      r !== void 0 && this._$Eh.set(r, e);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const e = [];
    if (Array.isArray(t)) {
      const i = new Set(t.flat(1 / 0).reverse());
      for (const r of i) e.unshift(it(r));
    } else t !== void 0 && e.push(it(t));
    return e;
  }
  static _$Eu(t, e) {
    const i = e.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof t == "string" ? t.toLowerCase() : void 0;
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
    for (const i of e.keys()) this.hasOwnProperty(i) && (t.set(i, this[i]), delete this[i]);
    t.size > 0 && (this._$Ep = t);
  }
  createRenderRoot() {
    const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Ut(t, this.constructor.elementStyles), t;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t) => t.hostDisconnected?.());
  }
  attributeChangedCallback(t, e, i) {
    this._$AK(t, i);
  }
  _$ET(t, e) {
    const i = this.constructor.elementProperties.get(t), r = this.constructor._$Eu(t, i);
    if (r !== void 0 && i.reflect === !0) {
      const o = (i.converter?.toAttribute !== void 0 ? i.converter : q).toAttribute(e, i.type);
      this._$Em = t, o == null ? this.removeAttribute(r) : this.setAttribute(r, o), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const i = this.constructor, r = i._$Eh.get(t);
    if (r !== void 0 && this._$Em !== r) {
      const o = i.getPropertyOptions(r), n = typeof o.converter == "function" ? { fromAttribute: o.converter } : o.converter?.fromAttribute !== void 0 ? o.converter : q;
      this._$Em = r;
      const d = n.fromAttribute(e, o.type);
      this[r] = d ?? this._$Ej?.get(r) ?? d, this._$Em = null;
    }
  }
  requestUpdate(t, e, i, r = !1, o) {
    if (t !== void 0) {
      const n = this.constructor;
      if (r === !1 && (o = this[t]), i ??= n.getPropertyOptions(t), !((i.hasChanged ?? xt)(o, e) || i.useDefault && i.reflect && o === this._$Ej?.get(t) && !this.hasAttribute(n._$Eu(t, i)))) return;
      this.C(t, e, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, e, { useDefault: i, reflect: r, wrapped: o }, n) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, n ?? e ?? this[t]), o !== !0 || n !== void 0) || (this._$AL.has(t) || (this.hasUpdated || i || (e = void 0), this._$AL.set(t, e)), r === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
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
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [r, o] of i) {
        const { wrapped: n } = o, d = this[r];
        n !== !0 || this._$AL.has(r) || d === void 0 || this.C(r, void 0, o, d);
      }
    }
    let t = !1;
    const e = this._$AL;
    try {
      t = this.shouldUpdate(e), t ? (this.willUpdate(e), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(e)) : this._$EM();
    } catch (i) {
      throw t = !1, this._$EM(), i;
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
x.elementStyles = [], x.shadowRootOptions = { mode: "open" }, x[P("elementProperties")] = /* @__PURE__ */ new Map(), x[P("finalized")] = /* @__PURE__ */ new Map(), Bt?.({ ReactiveElement: x }), (B.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Y = globalThis, nt = (s) => s, I = Y.trustedTypes, ot = I ? I.createPolicy("lit-html", { createHTML: (s) => s }) : void 0, wt = "$lit$", $ = `lit$${Math.random().toFixed(9).slice(2)}$`, At = "?" + $, Wt = `<${At}>`, y = document, T = () => y.createComment(""), H = (s) => s === null || typeof s != "object" && typeof s != "function", Q = Array.isArray, Vt = (s) => Q(s) || typeof s?.[Symbol.iterator] == "function", V = `[ 	
\f\r]`, S = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, at = /-->/g, ct = />/g, v = RegExp(`>|${V}(?:([^\\s"'>=/]+)(${V}*=${V}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), lt = /'/g, ht = /"/g, Et = /^(?:script|style|textarea|title)$/i, qt = (s) => (t, ...e) => ({ _$litType$: s, strings: t, values: e }), p = qt(1), A = Symbol.for("lit-noChange"), l = Symbol.for("lit-nothing"), dt = /* @__PURE__ */ new WeakMap(), b = y.createTreeWalker(y, 129);
function St(s, t) {
  if (!Q(s) || !s.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return ot !== void 0 ? ot.createHTML(t) : t;
}
const Ft = (s, t) => {
  const e = s.length - 1, i = [];
  let r, o = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", n = S;
  for (let d = 0; d < e; d++) {
    const a = s[d];
    let h, u, c = -1, f = 0;
    for (; f < a.length && (n.lastIndex = f, u = n.exec(a), u !== null); ) f = n.lastIndex, n === S ? u[1] === "!--" ? n = at : u[1] !== void 0 ? n = ct : u[2] !== void 0 ? (Et.test(u[2]) && (r = RegExp("</" + u[2], "g")), n = v) : u[3] !== void 0 && (n = v) : n === v ? u[0] === ">" ? (n = r ?? S, c = -1) : u[1] === void 0 ? c = -2 : (c = n.lastIndex - u[2].length, h = u[1], n = u[3] === void 0 ? v : u[3] === '"' ? ht : lt) : n === ht || n === lt ? n = v : n === at || n === ct ? n = S : (n = v, r = void 0);
    const m = n === v && s[d + 1].startsWith("/>") ? " " : "";
    o += n === S ? a + Wt : c >= 0 ? (i.push(h), a.slice(0, c) + wt + a.slice(c) + $ + m) : a + $ + (c === -2 ? d : m);
  }
  return [St(s, o + (s[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), i];
};
class O {
  constructor({ strings: t, _$litType$: e }, i) {
    let r;
    this.parts = [];
    let o = 0, n = 0;
    const d = t.length - 1, a = this.parts, [h, u] = Ft(t, e);
    if (this.el = O.createElement(h, i), b.currentNode = this.el.content, e === 2 || e === 3) {
      const c = this.el.content.firstChild;
      c.replaceWith(...c.childNodes);
    }
    for (; (r = b.nextNode()) !== null && a.length < d; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const c of r.getAttributeNames()) if (c.endsWith(wt)) {
          const f = u[n++], m = r.getAttribute(c).split($), N = /([.?@])?(.*)/.exec(f);
          a.push({ type: 1, index: o, name: N[2], strings: m, ctor: N[1] === "." ? Zt : N[1] === "?" ? Gt : N[1] === "@" ? Jt : W }), r.removeAttribute(c);
        } else c.startsWith($) && (a.push({ type: 6, index: o }), r.removeAttribute(c));
        if (Et.test(r.tagName)) {
          const c = r.textContent.split($), f = c.length - 1;
          if (f > 0) {
            r.textContent = I ? I.emptyScript : "";
            for (let m = 0; m < f; m++) r.append(c[m], T()), b.nextNode(), a.push({ type: 2, index: ++o });
            r.append(c[f], T());
          }
        }
      } else if (r.nodeType === 8) if (r.data === At) a.push({ type: 2, index: o });
      else {
        let c = -1;
        for (; (c = r.data.indexOf($, c + 1)) !== -1; ) a.push({ type: 7, index: o }), c += $.length - 1;
      }
      o++;
    }
  }
  static createElement(t, e) {
    const i = y.createElement("template");
    return i.innerHTML = t, i;
  }
}
function E(s, t, e = s, i) {
  if (t === A) return t;
  let r = i !== void 0 ? e._$Co?.[i] : e._$Cl;
  const o = H(t) ? void 0 : t._$litDirective$;
  return r?.constructor !== o && (r?._$AO?.(!1), o === void 0 ? r = void 0 : (r = new o(s), r._$AT(s, e, i)), i !== void 0 ? (e._$Co ??= [])[i] = r : e._$Cl = r), r !== void 0 && (t = E(s, r._$AS(s, t.values), r, i)), t;
}
class Kt {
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
    const { el: { content: e }, parts: i } = this._$AD, r = (t?.creationScope ?? y).importNode(e, !0);
    b.currentNode = r;
    let o = b.nextNode(), n = 0, d = 0, a = i[0];
    for (; a !== void 0; ) {
      if (n === a.index) {
        let h;
        a.type === 2 ? h = new z(o, o.nextSibling, this, t) : a.type === 1 ? h = new a.ctor(o, a.name, a.strings, this, t) : a.type === 6 && (h = new Xt(o, this, t)), this._$AV.push(h), a = i[++d];
      }
      n !== a?.index && (o = b.nextNode(), n++);
    }
    return b.currentNode = y, r;
  }
  p(t) {
    let e = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(t, i, e), e += i.strings.length - 2) : i._$AI(t[e])), e++;
  }
}
class z {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, i, r) {
    this.type = 2, this._$AH = l, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = i, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
    t = E(this, t, e), H(t) ? t === l || t == null || t === "" ? (this._$AH !== l && this._$AR(), this._$AH = l) : t !== this._$AH && t !== A && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Vt(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== l && H(this._$AH) ? this._$AA.nextSibling.data = t : this.T(y.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: i } = t, r = typeof i == "number" ? this._$AC(t) : (i.el === void 0 && (i.el = O.createElement(St(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === r) this._$AH.p(e);
    else {
      const o = new Kt(r, this), n = o.u(this.options);
      o.p(e), this.T(n), this._$AH = o;
    }
  }
  _$AC(t) {
    let e = dt.get(t.strings);
    return e === void 0 && dt.set(t.strings, e = new O(t)), e;
  }
  k(t) {
    Q(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let i, r = 0;
    for (const o of t) r === e.length ? e.push(i = new z(this.O(T()), this.O(T()), this, this.options)) : i = e[r], i._$AI(o), r++;
    r < e.length && (this._$AR(i && i._$AB.nextSibling, r), e.length = r);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    for (this._$AP?.(!1, !0, e); t !== this._$AB; ) {
      const i = nt(t).nextSibling;
      nt(t).remove(), t = i;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class W {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, e, i, r, o) {
    this.type = 1, this._$AH = l, this._$AN = void 0, this.element = t, this.name = e, this._$AM = r, this.options = o, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = l;
  }
  _$AI(t, e = this, i, r) {
    const o = this.strings;
    let n = !1;
    if (o === void 0) t = E(this, t, e, 0), n = !H(t) || t !== this._$AH && t !== A, n && (this._$AH = t);
    else {
      const d = t;
      let a, h;
      for (t = o[0], a = 0; a < o.length - 1; a++) h = E(this, d[i + a], e, a), h === A && (h = this._$AH[a]), n ||= !H(h) || h !== this._$AH[a], h === l ? t = l : t !== l && (t += (h ?? "") + o[a + 1]), this._$AH[a] = h;
    }
    n && !r && this.j(t);
  }
  j(t) {
    t === l ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class Zt extends W {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === l ? void 0 : t;
  }
}
class Gt extends W {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== l);
  }
}
class Jt extends W {
  constructor(t, e, i, r, o) {
    super(t, e, i, r, o), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = E(this, t, e, 0) ?? l) === A) return;
    const i = this._$AH, r = t === l && i !== l || t.capture !== i.capture || t.once !== i.once || t.passive !== i.passive, o = t !== l && (i === l || r);
    r && this.element.removeEventListener(this.name, this, i), o && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class Xt {
  constructor(t, e, i) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    E(this, t);
  }
}
const Yt = Y.litHtmlPolyfillSupport;
Yt?.(O, z), (Y.litHtmlVersions ??= []).push("3.3.3");
const Qt = (s, t, e) => {
  const i = e?.renderBefore ?? t;
  let r = i._$litPart$;
  if (r === void 0) {
    const o = e?.renderBefore ?? null;
    i._$litPart$ = r = new z(t.insertBefore(T(), o), o, void 0, e ?? {});
  }
  return r._$AI(s), r;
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
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = Qt(e, this.renderRoot, this.renderOptions);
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
const te = tt.litElementPolyfillSupport;
te?.({ LitElement: w });
(tt.litElementVersions ??= []).push("4.2.2");
const ee = new Intl.RelativeTimeFormat("en", { numeric: "auto" }), ie = [
  ["year", 365 * 24 * 3600],
  ["month", 720 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];
function se(s, t) {
  const e = (new Date(s).getTime() - t.getTime()) / 1e3, i = Math.abs(e);
  if (i < 45) return "just now";
  for (const [r, o] of ie)
    if (i >= o * 0.95 || r === "minute") {
      const n = Math.round(e / o);
      return ee.format(n === 0 ? Math.sign(e) : n, r);
    }
  return "just now";
}
function kt(s) {
  const t = Math.round(s * 100) / 100;
  return t === 0 ? 0 : t;
}
function F(s) {
  return String(kt(s));
}
function re(s) {
  const t = kt(s);
  return t > 0 ? `+${t}` : t < 0 ? `−${Math.abs(t)}` : "0";
}
function ne(s, t) {
  const e = s.scores[t] ?? {};
  return s.participants.map((i) => ({ id: i.id, name: i.name, value: e[i.id] ?? 0 })).sort((i, r) => r.value - i.value || i.name.localeCompare(r.name));
}
function ut(s) {
  const t = Math.round(s);
  if (t < 60) return `${t} min`;
  const e = Math.floor(t / 60);
  return t % 60 ? `${e} h ${t % 60} min` : `${e} h`;
}
const pt = (s) => s ? new Date(s).getTime() : Number.POSITIVE_INFINITY;
function oe(s) {
  return (s?.chores ?? []).filter((t) => t.status === "due").sort((t, e) => pt(t.due_at) - pt(e.due_at));
}
function ae(s, t) {
  return s.due_at ? `due ${se(s.due_at, t)}` : "due";
}
function ce(...s) {
  return s.filter(Boolean).join(" · ");
}
const le = "chore_nag";
function Ct(s, t = {}) {
  const e = { type: s };
  return t.limit !== void 0 && (e.limit = t.limit), t.before !== void 0 && (e.before = t.before), e;
}
function he(s) {
  return s.callWS({ type: "chore_nag/state" });
}
async function ft(s, t) {
  return (await s.callWS(Ct("chore_nag/feed", t))).entries;
}
async function mt(s, t) {
  return (await s.callWS(Ct("chore_nag/skips", t))).entries;
}
async function de(s, t) {
  const e = await s.connection.subscribeMessage(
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
function Mt(s, t, e) {
  return s.callService.call(s, le, t, e, void 0, !1).then(() => {
  });
}
function ue(s, t) {
  return Mt(s, "start_timer", { name: t });
}
function pe(s, t) {
  return Mt(s, "cancel_timer", { timer_id: t });
}
function k(s) {
  return s && typeof s == "object" && "message" in s && typeof s.message == "string" ? s.message : typeof s == "string" ? s : "Something went wrong.";
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Pt = Symbol.for(""), fe = (s) => {
  if (s?.r === Pt) return s?._$litStatic$;
}, me = (s) => ({ _$litStatic$: s, r: Pt }), $t = /* @__PURE__ */ new Map(), $e = (s) => (t, ...e) => {
  const i = e.length;
  let r, o;
  const n = [], d = [];
  let a, h = 0, u = !1;
  for (; h < i; ) {
    for (a = t[h]; h < i && (o = e[h], (r = fe(o)) !== void 0); ) a += r + t[++h], u = !0;
    h !== i && d.push(o), n.push(a), h++;
  }
  if (h === i && n.push(t[i]), u) {
    const c = n.join("$$lit$$");
    (t = $t.get(c)) === void 0 && (n.raw = n, $t.set(c, t = n)), e = d;
  }
  return s(t, ...e);
}, ve = $e(p), U = (s) => !!customElements.get(s);
function Tt(s, t) {
  customElements.get(s) || customElements.define(s, t);
}
function g(s, t, e = {}) {
  const i = U("ha-button") ? "ha-button" : U("mwc-button") ? "mwc-button" : "button", r = me(i), o = ["btn", e.primary ? "primary" : "", e.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return ve`<${r}
    class=${o}
    data-action=${e.action ?? l}
    data-id=${e.id ?? l}
    aria-label=${e.label ?? l}
    appearance=${i === "ha-button" && !e.primary ? "plain" : l}
    variant=${i === "ha-button" && e.destructive ? "danger" : l}
    ?unelevated=${i === "mwc-button" && e.primary}
    ?disabled=${!!e.disabled}
    type=${i === "button" ? "button" : l}
    @click=${(n) => {
    n.stopPropagation(), e.disabled || t(n);
  }}
  >${s}</${r}>`;
}
function ge(s, t, e, i = {}) {
  const r = (n) => {
    n.stopPropagation(), e(n);
  }, o = U("ha-icon") ? p`<ha-icon icon=${s}></ha-icon>` : p`<span class="icon-fallback">${t}</span>`;
  return U("ha-icon-button") ? p`<ha-icon-button
      .label=${t}
      title=${t}
      data-action=${i.action ?? l}
      data-id=${i.id ?? l}
      @click=${r}
      >${o}</ha-icon-button
    >` : p`<button
    type="button"
    class="icon-btn"
    aria-label=${t}
    title=${t}
    data-action=${i.action ?? l}
    data-id=${i.id ?? l}
    @click=${r}
  >
    ${o}
  </button>`;
}
function be(s, t = "error", e) {
  return U("ha-alert") ? p`<ha-alert
      alert-type=${t}
      ?dismissable=${!!e}
      data-error=${t === "error" ? "" : l}
      @alert-dismissed-clicked=${() => e?.()}
      >${s}</ha-alert
    >` : p`<div class="alert ${t}" role=${t === "error" ? "alert" : "status"} data-error=${t === "error" ? "" : l}>
    <span class="alert-text">${s}</span>
    ${e ? ge("mdi:close", "Dismiss", () => e()) : l}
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
`;
function vt(s, t) {
  const e = s.ended_at ? new Date(s.ended_at) : t;
  return Math.max(0, (e.getTime() - new Date(s.started_at).getTime()) / 6e4);
}
function ye(s, t) {
  return Math.round(t * (s.settings.timer_points_per_minute ?? 0) * 100) / 100;
}
function _e(s) {
  return s?.timers?.find((t) => t.participant === s.me && t.ended_at === null);
}
function xe(s) {
  const t = [
    ...[...s.state?.timers ?? []].reverse().map((e) => e.name),
    ...s.feed.filter((e) => e.kind === "timed_chore" && e.chore_name).map((e) => e.chore_name)
  ];
  return [...new Set(t)].slice(0, 20);
}
const gt = (s) => new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), j = class j extends w {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1, this.bare = !1, this._name = "", this._busy = !1, this._confirmCancel = !1;
  }
  async start() {
    const t = this._name.trim();
    if (!t || this._busy) return;
    this._busy = !0;
    const e = await this.store.run(() => ue(this.store.hass, t));
    this._busy = !1, e && (this._name = "");
  }
  async cancel(t) {
    this._confirmCancel = !1, this._busy = !0, await this.store.run(() => pe(this.store.hass, t.id)), this._busy = !1;
  }
  openTimer(t) {
    this.dispatchEvent(new CustomEvent("open-timer", { detail: { id: t }, bubbles: !0, composed: !0 }));
  }
  renderMine(t, e) {
    const i = vt(e, this.now);
    return p`<div class="row" data-timer-id=${e.id} data-mine>
      <div class="row-main">
        <div class="line1">${e.name}</div>
        <div class="line2">
          started ${gt(e.started_at)} · ${ut(i)} · +${F(ye(t, i))} pts so far
        </div>
      </div>
      <div class="actions">
        ${this._confirmCancel ? p`${g("Discard", () => this.cancel(e), { action: "timer-cancel-confirm", destructive: !0, disabled: this._busy })}
            ${g("Keep", () => this._confirmCancel = !1, { action: "timer-cancel-keep" })}` : p`${g("Cancel", () => this._confirmCancel = !0, { action: "timer-cancel", disabled: this._busy })}
            ${g("Stop", () => this.openTimer(e.id), { action: "timer-stop", id: e.id, primary: !0, disabled: this._busy })}`}
      </div>
    </div>`;
  }
  renderStart() {
    const t = xe(this.store);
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
      ${g("Start", () => this.start(), {
      action: "timer-start",
      primary: !0,
      disabled: this._busy || !this._name.trim()
    })}
    </div>`;
  }
  render() {
    const t = this.store?.state;
    if (!t) return l;
    const e = Object.fromEntries(t.participants.map((n) => [n.id, n.name])), i = _e(t), r = (t.timers ?? []).filter((n) => n.ended_at === null && n.participant !== t.me);
    if (this.readOnly && r.length === 0) return l;
    const o = p`
      ${this.bare ? p`<div class="section-title">Timed chore</div>` : p`<h2 class="card-header">Timed chore</h2>`}
      ${this.readOnly ? l : i ? this.renderMine(t, i) : this.renderStart()}
      ${r.map(
      (n) => p`<div class="row" data-timer-id=${n.id}>
          <div class="row-main">
            <div class="line1">${e[n.participant] ?? n.participant}: ${n.name}</div>
            <div class="line2">started ${gt(n.started_at)} · ${ut(vt(n, this.now))}</div>
          </div>
        </div>`
    )}
    `;
    return this.bare ? o : p`<ha-card>${o}</ha-card>`;
  }
};
j.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean },
  bare: { type: Boolean },
  // inside another card: no ha-card wrapper
  _name: { state: !0 },
  _busy: { state: !0 },
  _confirmCancel: { state: !0 }
}, j.styles = [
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
let K = j;
Tt("chore-nag-timer-card", K);
const _ = 50, bt = 200;
class we extends EventTarget {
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
    } catch (i) {
      e = !1, this.error = k(i);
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
        const e = await ft(this.hass, { limit: _, before: t.at });
        this.feed = [...this.feed, ...e], this.feedHasMore = e.length >= _;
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
        const e = await mt(this.hass, { limit: _, before: t.at });
        this.skips = [...this.skips, ...e], this.skipsHasMore = e.length >= _;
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
      const e = await he(t), i = Math.min(bt, Math.max(_, this.feed.length)), r = Math.min(bt, Math.max(_, this.skips.length)), [o, n] = await Promise.all([
        ft(t, { limit: i }),
        e.settings.skips_in_feed ? Promise.resolve([]) : mt(t, { limit: r })
      ]);
      this.state = e, this.feed = o, this.skips = n, this.feedHasMore = o.length >= i, this.skipsHasMore = n.length >= r;
    } catch (e) {
      this.error = k(e);
    } finally {
      this.loading = !1, this.emit();
    }
  }
  async doSubscribe() {
    try {
      const t = await de(this.hass, () => {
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
function M(s) {
  history.pushState(null, "", s), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
}
function yt(s, t) {
  const e = ne(s, t), i = e[0];
  return !i || i.value === 0 ? null : { names: e.filter((r) => r.value === i.value).map((r) => r.name), value: i.value };
}
const D = class D extends w {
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
    this._hass = t, this.store ? this.store.setHass(t) : (this.store = new we(t), this.store.addEventListener("change", this.onChange)), e && this.isConnected && this.store.connect();
  }
  connectedCallback() {
    super.connectedCallback(), this.store && this.store.connect();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.store?.disconnect();
  }
  render() {
    const t = this.store, e = t?.state ?? null, i = this._config.title ?? "Chores", r = this._config.max_due ?? 5, o = /* @__PURE__ */ new Date(), n = !e || e.me === null, d = oe(e), a = d.slice(0, r), h = e ? yt(e, "points") : null, u = e ? yt(e, "initiative") : null;
    return p`<ha-card>
      <h1 class="card-header">${i}</h1>
      ${t?.error ? p`<div class="alert-wrap">${be(t.error, "error", () => t.clearError())}</div>` : l}
      ${e ? p`
            <chore-nag-timer-card
              bare
              .store=${t}
              .now=${o}
              ?readOnly=${n}
              @open-timer=${(c) => M(`${C}?timer=${encodeURIComponent(c.detail.id)}`)}
            ></chore-nag-timer-card>
            ${a.length === 0 ? p`<div class="empty">Nothing is due.</div>` : a.map(
      (c) => p`<div class="row" data-due-id=${c.id}>
                    <div
                      class="row-main clickable"
                      role="link"
                      tabindex="0"
                      @click=${() => M(`${C}?chore=${encodeURIComponent(c.id)}`)}
                      @keydown=${(f) => {
        f.key === "Enter" && M(`${C}?chore=${encodeURIComponent(c.id)}`);
      }}
                    >
                      <div class="line1">${c.name}</div>
                      <div class="line2">${ce(c.area, ae(c, o), `${F(c.points)} pts`)}</div>
                    </div>
                    ${n ? l : g("Open", () => M(`${C}?chore=${encodeURIComponent(c.id)}`), {
        action: "open-chore",
        id: c.id,
        label: `Open: ${c.name}`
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
              <span class="meta">${h ? `${F(h.value)} pts` : ""}</span>
            </div>
            <div class="row leader">
              <div class="row-main">
                <div class="line1">${u ? u.names.join(" & ") : "Nobody yet"}</div>
                <div class="line2">Most Independent</div>
              </div>
              <span class="meta">${u ? re(u.value) : ""}</span>
            </div>
          ` : t?.error ? l : p`<div class="empty">Loading…</div>`}
      <div class="card-actions">${g("Open", () => M(C), { action: "open" })}</div>
    </ha-card>`;
  }
};
D.properties = {
  _config: { state: !0 }
}, D.styles = [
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
let Z = D;
Tt("chore-nag-card", Z);
const L = window;
L.customCards = L.customCards || [];
L.customCards.some((s) => s.type === "chore-nag-card") || L.customCards.push({
  type: "chore-nag-card",
  name: "chore-nag",
  description: "Due chores and leaderboard",
  preview: !1
});
export {
  Z as ChoreNagCard,
  M as navigate
};
