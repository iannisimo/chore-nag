/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const V = globalThis, De = V.ShadowRoot && (V.ShadyCSS === void 0 || V.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, ze = Symbol(), qe = /* @__PURE__ */ new WeakMap();
let mt = class {
  constructor(e, t, i) {
    if (this._$cssResult$ = !0, i !== ze) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (De && e === void 0) {
      const i = t !== void 0 && t.length === 1;
      i && (e = qe.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), i && qe.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const jt = (s) => new mt(typeof s == "string" ? s : s + "", void 0, ze), v = (s, ...e) => {
  const t = s.length === 1 ? s[0] : e.reduce((i, r, n) => i + ((a) => {
    if (a._$cssResult$ === !0) return a.cssText;
    if (typeof a == "number") return a;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + a + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + s[n + 1], s[0]);
  return new mt(t, s, ze);
}, Rt = (s, e) => {
  if (De) s.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const i = document.createElement("style"), r = V.litNonce;
    r !== void 0 && i.setAttribute("nonce", r), i.textContent = t.cssText, s.appendChild(i);
  }
}, Je = De ? (s) => s : (s) => s instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const i of e.cssRules) t += i.cssText;
  return jt(t);
})(s) : s;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Ft, defineProperty: Bt, getOwnPropertyDescriptor: Wt, getOwnPropertyNames: qt, getOwnPropertySymbols: Jt, getPrototypeOf: Gt } = Object, pe = globalThis, Ge = pe.trustedTypes, Kt = Ge ? Ge.emptyScript : "", Yt = pe.reactiveElementPolyfillSupport, z = (s, e) => s, be = { toAttribute(s, e) {
  switch (e) {
    case Boolean:
      s = s ? Kt : null;
      break;
    case Object:
    case Array:
      s = s == null ? s : JSON.stringify(s);
  }
  return s;
}, fromAttribute(s, e) {
  let t = s;
  switch (e) {
    case Boolean:
      t = s !== null;
      break;
    case Number:
      t = s === null ? null : Number(s);
      break;
    case Object:
    case Array:
      try {
        t = JSON.parse(s);
      } catch {
        t = null;
      }
  }
  return t;
} }, ft = (s, e) => !Ft(s, e), Ke = { attribute: !0, type: String, converter: be, reflect: !1, useDefault: !1, hasChanged: ft };
Symbol.metadata ??= Symbol("metadata"), pe.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let T = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Ke) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const i = Symbol(), r = this.getPropertyDescriptor(e, i, t);
      r !== void 0 && Bt(this.prototype, e, r);
    }
  }
  static getPropertyDescriptor(e, t, i) {
    const { get: r, set: n } = Wt(this.prototype, e) ?? { get() {
      return this[t];
    }, set(a) {
      this[t] = a;
    } };
    return { get: r, set(a) {
      const l = r?.call(this);
      n?.call(this, a), this.requestUpdate(e, l, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? Ke;
  }
  static _$Ei() {
    if (this.hasOwnProperty(z("elementProperties"))) return;
    const e = Gt(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(z("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(z("properties"))) {
      const t = this.properties, i = [...qt(t), ...Jt(t)];
      for (const r of i) this.createProperty(r, t[r]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [i, r] of t) this.elementProperties.set(i, r);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, i] of this.elementProperties) {
      const r = this._$Eu(t, i);
      r !== void 0 && this._$Eh.set(r, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const i = new Set(e.flat(1 / 0).reverse());
      for (const r of i) t.unshift(Je(r));
    } else e !== void 0 && t.push(Je(e));
    return t;
  }
  static _$Eu(e, t) {
    const i = t.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof e == "string" ? e.toLowerCase() : void 0;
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
    for (const i of t.keys()) this.hasOwnProperty(i) && (e.set(i, this[i]), delete this[i]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Rt(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, i) {
    this._$AK(e, i);
  }
  _$ET(e, t) {
    const i = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, i);
    if (r !== void 0 && i.reflect === !0) {
      const n = (i.converter?.toAttribute !== void 0 ? i.converter : be).toAttribute(t, i.type);
      this._$Em = e, n == null ? this.removeAttribute(r) : this.setAttribute(r, n), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const i = this.constructor, r = i._$Eh.get(e);
    if (r !== void 0 && this._$Em !== r) {
      const n = i.getPropertyOptions(r), a = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : be;
      this._$Em = r;
      const l = a.fromAttribute(t, n.type);
      this[r] = l ?? this._$Ej?.get(r) ?? l, this._$Em = null;
    }
  }
  requestUpdate(e, t, i, r = !1, n) {
    if (e !== void 0) {
      const a = this.constructor;
      if (r === !1 && (n = this[e]), i ??= a.getPropertyOptions(e), !((i.hasChanged ?? ft)(n, t) || i.useDefault && i.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, i)))) return;
      this.C(e, t, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: i, reflect: r, wrapped: n }, a) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), n !== !0 || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || i || (t = void 0), this._$AL.set(e, t)), r === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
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
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [r, n] of i) {
        const { wrapped: a } = n, l = this[r];
        a !== !0 || this._$AL.has(r) || l === void 0 || this.C(r, void 0, n, l);
      }
    }
    let e = !1;
    const t = this._$AL;
    try {
      e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(t)) : this._$EM();
    } catch (i) {
      throw e = !1, this._$EM(), i;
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
T.elementStyles = [], T.shadowRootOptions = { mode: "open" }, T[z("elementProperties")] = /* @__PURE__ */ new Map(), T[z("finalized")] = /* @__PURE__ */ new Map(), Yt?.({ ReactiveElement: T }), (pe.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const He = globalThis, Ye = (s) => s, Z = He.trustedTypes, Ve = Z ? Z.createPolicy("lit-html", { createHTML: (s) => s }) : void 0, gt = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, bt = "?" + x, Vt = `<${bt}>`, S = document, L = () => S.createComment(""), U = (s) => s === null || typeof s != "object" && typeof s != "function", Le = Array.isArray, Zt = (s) => Le(s) || typeof s?.[Symbol.iterator] == "function", ge = `[ 	
\f\r]`, N = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Ze = /-->/g, Xe = />/g, k = RegExp(`>|${ge}(?:([^\\s"'>=/]+)(${ge}*=${ge}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Qe = /'/g, et = /"/g, _t = /^(?:script|style|textarea|title)$/i, Xt = (s) => (e, ...t) => ({ _$litType$: s, strings: e, values: t }), o = Xt(1), C = Symbol.for("lit-noChange"), d = Symbol.for("lit-nothing"), tt = /* @__PURE__ */ new WeakMap(), A = S.createTreeWalker(S, 129);
function $t(s, e) {
  if (!Le(s) || !s.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Ve !== void 0 ? Ve.createHTML(e) : e;
}
const Qt = (s, e) => {
  const t = s.length - 1, i = [];
  let r, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", a = N;
  for (let l = 0; l < t; l++) {
    const c = s[l];
    let h, m, p = -1, y = 0;
    for (; y < c.length && (a.lastIndex = y, m = a.exec(c), m !== null); ) y = a.lastIndex, a === N ? m[1] === "!--" ? a = Ze : m[1] !== void 0 ? a = Xe : m[2] !== void 0 ? (_t.test(m[2]) && (r = RegExp("</" + m[2], "g")), a = k) : m[3] !== void 0 && (a = k) : a === k ? m[0] === ">" ? (a = r ?? N, p = -1) : m[1] === void 0 ? p = -2 : (p = a.lastIndex - m[2].length, h = m[1], a = m[3] === void 0 ? k : m[3] === '"' ? et : Qe) : a === et || a === Qe ? a = k : a === Ze || a === Xe ? a = N : (a = k, r = void 0);
    const g = a === k && s[l + 1].startsWith("/>") ? " " : "";
    n += a === N ? c + Vt : p >= 0 ? (i.push(h), c.slice(0, p) + gt + c.slice(p) + x + g) : c + x + (p === -2 ? l : g);
  }
  return [$t(s, n + (s[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), i];
};
class j {
  constructor({ strings: e, _$litType$: t }, i) {
    let r;
    this.parts = [];
    let n = 0, a = 0;
    const l = e.length - 1, c = this.parts, [h, m] = Qt(e, t);
    if (this.el = j.createElement(h, i), A.currentNode = this.el.content, t === 2 || t === 3) {
      const p = this.el.content.firstChild;
      p.replaceWith(...p.childNodes);
    }
    for (; (r = A.nextNode()) !== null && c.length < l; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const p of r.getAttributeNames()) if (p.endsWith(gt)) {
          const y = m[a++], g = r.getAttribute(p).split(x), K = /([.?@])?(.*)/.exec(y);
          c.push({ type: 1, index: n, name: K[2], strings: g, ctor: K[1] === "." ? ts : K[1] === "?" ? ss : K[1] === "@" ? is : me }), r.removeAttribute(p);
        } else p.startsWith(x) && (c.push({ type: 6, index: n }), r.removeAttribute(p));
        if (_t.test(r.tagName)) {
          const p = r.textContent.split(x), y = p.length - 1;
          if (y > 0) {
            r.textContent = Z ? Z.emptyScript : "";
            for (let g = 0; g < y; g++) r.append(p[g], L()), A.nextNode(), c.push({ type: 2, index: ++n });
            r.append(p[y], L());
          }
        }
      } else if (r.nodeType === 8) if (r.data === bt) c.push({ type: 2, index: n });
      else {
        let p = -1;
        for (; (p = r.data.indexOf(x, p + 1)) !== -1; ) c.push({ type: 7, index: n }), p += x.length - 1;
      }
      n++;
    }
  }
  static createElement(e, t) {
    const i = S.createElement("template");
    return i.innerHTML = e, i;
  }
}
function P(s, e, t = s, i) {
  if (e === C) return e;
  let r = i !== void 0 ? t._$Co?.[i] : t._$Cl;
  const n = U(e) ? void 0 : e._$litDirective$;
  return r?.constructor !== n && (r?._$AO?.(!1), n === void 0 ? r = void 0 : (r = new n(s), r._$AT(s, t, i)), i !== void 0 ? (t._$Co ??= [])[i] = r : t._$Cl = r), r !== void 0 && (e = P(s, r._$AS(s, e.values), r, i)), e;
}
class es {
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
    const { el: { content: t }, parts: i } = this._$AD, r = (e?.creationScope ?? S).importNode(t, !0);
    A.currentNode = r;
    let n = A.nextNode(), a = 0, l = 0, c = i[0];
    for (; c !== void 0; ) {
      if (a === c.index) {
        let h;
        c.type === 2 ? h = new q(n, n.nextSibling, this, e) : c.type === 1 ? h = new c.ctor(n, c.name, c.strings, this, e) : c.type === 6 && (h = new rs(n, this, e)), this._$AV.push(h), c = i[++l];
      }
      a !== c?.index && (n = A.nextNode(), a++);
    }
    return A.currentNode = S, r;
  }
  p(e) {
    let t = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(e, i, t), t += i.strings.length - 2) : i._$AI(e[t])), t++;
  }
}
class q {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, i, r) {
    this.type = 2, this._$AH = d, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = i, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
    e = P(this, e, t), U(e) ? e === d || e == null || e === "" ? (this._$AH !== d && this._$AR(), this._$AH = d) : e !== this._$AH && e !== C && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Zt(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== d && U(this._$AH) ? this._$AA.nextSibling.data = e : this.T(S.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: i } = e, r = typeof i == "number" ? this._$AC(e) : (i.el === void 0 && (i.el = j.createElement($t(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === r) this._$AH.p(t);
    else {
      const n = new es(r, this), a = n.u(this.options);
      n.p(t), this.T(a), this._$AH = n;
    }
  }
  _$AC(e) {
    let t = tt.get(e.strings);
    return t === void 0 && tt.set(e.strings, t = new j(e)), t;
  }
  k(e) {
    Le(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let i, r = 0;
    for (const n of e) r === t.length ? t.push(i = new q(this.O(L()), this.O(L()), this, this.options)) : i = t[r], i._$AI(n), r++;
    r < t.length && (this._$AR(i && i._$AB.nextSibling, r), t.length = r);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const i = Ye(e).nextSibling;
      Ye(e).remove(), e = i;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class me {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, i, r, n) {
    this.type = 1, this._$AH = d, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = n, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = d;
  }
  _$AI(e, t = this, i, r) {
    const n = this.strings;
    let a = !1;
    if (n === void 0) e = P(this, e, t, 0), a = !U(e) || e !== this._$AH && e !== C, a && (this._$AH = e);
    else {
      const l = e;
      let c, h;
      for (e = n[0], c = 0; c < n.length - 1; c++) h = P(this, l[i + c], t, c), h === C && (h = this._$AH[c]), a ||= !U(h) || h !== this._$AH[c], h === d ? e = d : e !== d && (e += (h ?? "") + n[c + 1]), this._$AH[c] = h;
    }
    a && !r && this.j(e);
  }
  j(e) {
    e === d ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class ts extends me {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === d ? void 0 : e;
  }
}
class ss extends me {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== d);
  }
}
class is extends me {
  constructor(e, t, i, r, n) {
    super(e, t, i, r, n), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = P(this, e, t, 0) ?? d) === C) return;
    const i = this._$AH, r = e === d && i !== d || e.capture !== i.capture || e.once !== i.once || e.passive !== i.passive, n = e !== d && (i === d || r);
    r && this.element.removeEventListener(this.name, this, i), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class rs {
  constructor(e, t, i) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    P(this, e);
  }
}
const ns = He.litHtmlPolyfillSupport;
ns?.(j, q), (He.litHtmlVersions ??= []).push("3.3.3");
const as = (s, e, t) => {
  const i = t?.renderBefore ?? e;
  let r = i._$litPart$;
  if (r === void 0) {
    const n = t?.renderBefore ?? null;
    i._$litPart$ = r = new q(e.insertBefore(L(), n), n, void 0, t ?? {});
  }
  return r._$AI(s), r;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ue = globalThis;
class b extends T {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = as(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return C;
  }
}
b._$litElement$ = !0, b.finalized = !0, Ue.litElementHydrateSupport?.({ LitElement: b });
const os = Ue.litElementPolyfillSupport;
os?.({ LitElement: b });
(Ue.litElementVersions ??= []).push("4.2.2");
const ds = "chore_nag", yt = "/api/chore_nag/photo";
function vt(s, e = {}) {
  const t = { type: s };
  return e.limit !== void 0 && (t.limit = e.limit), e.before !== void 0 && (t.before = e.before), t;
}
function ls(s) {
  return s.callWS({ type: "chore_nag/state" });
}
async function st(s, e) {
  return (await s.callWS(vt("chore_nag/feed", e))).entries;
}
async function it(s, e) {
  return (await s.callWS(vt("chore_nag/skips", e))).entries;
}
async function cs(s, e) {
  const t = await s.connection.subscribeMessage(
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
function _(s, e, t) {
  return s.callService.call(s, ds, e, t, void 0, !1).then(() => {
  });
}
function hs(s, e) {
  return _(s, "create_chore", { ...e });
}
function us(s, e, t) {
  return _(s, "update_chore", { chore_id: e, ...t });
}
function ps(s, e) {
  return _(s, "delete_chore", { chore_id: e });
}
function ms(s, e, t) {
  const i = { chore_id: e };
  return t && (i.photo_id = t), _(s, "complete", i);
}
function fs(s, e, t, i) {
  const r = { chore_id: e, return_after: t };
  return i && i.trim() && (r.reason = i.trim()), _(s, "mark_impossible", r);
}
function gs(s, e) {
  return _(s, "make_due", { chore_id: e });
}
function bs(s, e) {
  return _(s, "start_timer", { name: e });
}
function _s(s, e) {
  return _(s, "start_chore", { chore_id: e });
}
function $s(s, e) {
  return _(s, "join_timer", { timer_id: e });
}
function ys(s, e, t, i) {
  const r = { timer_id: e };
  return t && (r.ended_at = t.toISOString()), i && (r.photo_id = i), _(s, "stop_timer", r);
}
function vs(s, e, t) {
  return _(s, "set_timer_end", { timer_id: e, ended_at: t.toISOString() });
}
function ws(s, e) {
  return _(s, "cancel_timer", { timer_id: e });
}
async function wt(s, e) {
  const t = new FormData();
  t.append("file", e);
  const i = await s.fetchWithAuth(yt, { method: "POST", body: t });
  if (!i.ok)
    throw i.status === 413 ? new Error("The photo is too large. The limit is 10 MB.") : i.status === 415 ? new Error("This photo format is not supported.") : new Error(`Photo upload failed (${i.status}).`);
  return (await i.json()).photo_id;
}
async function xs(s, e) {
  return (await s.callWS({ type: "auth/sign_path", path: `${yt}/${e}` })).path;
}
function D(s) {
  return s && typeof s == "object" && "message" in s && typeof s.message == "string" ? s.message : typeof s == "string" ? s : "Something went wrong.";
}
function ks(s) {
  return s.callWS({ type: "chore_nag/debug_info" });
}
function As(s, e, t) {
  return _(s, "debug_nag_now", { chore_id: e, participant: t });
}
function Ss(s, e) {
  return _(s, "debug_undo_completion", { chore_id: e });
}
function Es(s) {
  return _(s, "debug_rollover", {});
}
const Ms = new Intl.RelativeTimeFormat("en", { numeric: "auto" }), Ts = [
  ["year", 365 * 24 * 3600],
  ["month", 720 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60]
];
function J(s, e) {
  const t = (new Date(s).getTime() - e.getTime()) / 1e3, i = Math.abs(t);
  if (i < 45) return "just now";
  for (const [r, n] of Ts)
    if (i >= n * 0.95 || r === "minute") {
      const a = Math.round(t / n);
      return Ms.format(a === 0 ? Math.sign(t) : a, r);
    }
  return "just now";
}
function xt(s) {
  const e = Math.round(s * 100) / 100;
  return e === 0 ? 0 : e;
}
function f(s) {
  return String(xt(s));
}
function kt(s) {
  const e = xt(s);
  return e > 0 ? `+${e}` : e < 0 ? `−${Math.abs(e)}` : "0";
}
function Os(s, e) {
  const t = s.scores[e] ?? {};
  return s.participants.map((i) => ({ id: i.id, name: i.name, value: t[i.id] ?? 0 })).sort((i, r) => r.value - i.value || i.name.localeCompare(r.name));
}
const Is = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
function je(s) {
  const [e, t] = s.split("-").map(Number);
  return !e || !t ? s : Is.format(new Date(Date.UTC(e, t - 1, 1)));
}
function Cs(s, e) {
  switch (s) {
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
const At = {
  hardest_worker: "Hardest Worker",
  most_independent: "Most Independent"
};
function Re(s, e) {
  return s ? e[s] ?? s : "Someone";
}
function Fe(s, e) {
  return s.map((t) => Re(t, e)).join(" & ");
}
function R(s) {
  const e = Math.round(s);
  if (e < 60) return `${e} min`;
  const t = Math.floor(e / 60);
  return e % 60 ? `${t} h ${e % 60} min` : `${t} h`;
}
function X(s) {
  const e = (t, i) => `${f(t)} ${i}${t === 1 ? "" : "s"}`;
  return s >= 168 && s % 168 === 0 ? e(s / 168, "week") : s >= 24 && s % 24 === 0 ? e(s / 24, "day") : s >= 48 ? e(Math.round(s / 24 * 10) / 10, "day") : `${f(Math.round(s * 10) / 10)} h`;
}
function Ps(s, e) {
  return s / -Math.log(1 - e);
}
function rt(s) {
  return s == null || s === "" ? "none" : typeof s == "number" ? f(s) : typeof s == "string" || typeof s == "boolean" ? String(s) : null;
}
function Ns(s) {
  if (!s || typeof s != "object") return "";
  const e = [];
  for (const [t, i] of Object.entries(s)) {
    const r = t.replace(/_/g, " ");
    if (t === "leeway" && Array.isArray(i) && i.every((n) => typeof n == "number"))
      e.push(`leeway ${X(i[0])} → ${X(i[1])}`);
    else if (Array.isArray(i) && i.length === 2) {
      const n = rt(i[0]), a = rt(i[1]);
      e.push(n !== null && a !== null ? `${r} ${n} → ${a}` : r);
    } else
      e.push(r);
  }
  return e.join(", ");
}
function nt(s, e) {
  const t = s.data?.members;
  return t && typeof t == "object" && Object.keys(t).length > 1 ? Fe(Object.keys(t), e) : Re(s.actor, e);
}
function Ds(s, e) {
  const t = Re(s.actor, e), i = s.chore_name ?? "a chore", r = s.data ?? {};
  switch (s.kind) {
    case "chore_completed": {
      const n = typeof r.points == "number" ? ` (+${f(r.points)} pts)` : "", a = typeof r.minutes == "number" ? ` in ${R(r.minutes)}` : "";
      return `${nt(s, e)} completed ${i}${a}${n}`;
    }
    case "chore_impossible": {
      const n = typeof r.reason == "string" && r.reason ? `: ${r.reason}` : "";
      return `${t} marked ${i} as impossible${n}`;
    }
    case "chore_updated": {
      const n = Ns(r.changes);
      return n ? `${t} changed ${i}: ${n}` : `${t} changed ${i}`;
    }
    case "chore_created":
      return `${t} created ${i}`;
    case "chore_deleted":
      return `${t} deleted ${i}`;
    case "skip":
      return `${t} skipped ${i}`;
    case "timed_chore": {
      const n = typeof r.minutes == "number" ? ` for ${R(r.minutes)}` : "", a = typeof r.points == "number" ? ` (+${f(r.points)} pts)` : "";
      return `${nt(s, e)} did ${i}${n}${a}`;
    }
    case "title_awarded": {
      const n = Array.isArray(r.winners) ? r.winners : [], a = At[String(r.title)] ?? String(r.title), l = typeof r.month == "string" ? ` of ${je(r.month)}` : "", c = n.length > 1 ? "are" : "is";
      return `${Fe(n, e) || "Nobody"} ${c} ${a}${l}`;
    }
    default:
      return `${t}: ${String(s.kind)}`;
  }
}
function fe(s) {
  const e = {};
  for (const t of s?.participants ?? []) e[t.id] = t.name;
  return e;
}
const Q = (s) => s ? new Date(s).getTime() : Number.POSITIVE_INFINITY;
function G(s, e) {
  if (!(!s || !e))
    return s.chores.find((t) => t.id === e);
}
function St(s) {
  return (s?.chores ?? []).filter((e) => e.status === "due").sort((e, t) => Q(e.due_at) - Q(t.due_at));
}
function zs(s) {
  return (s?.chores ?? []).filter((e) => e.status === "not_due").sort((e, t) => Q(e.due_at) - Q(t.due_at) || e.name.localeCompare(t.name));
}
function Hs(s) {
  return (s?.chores ?? []).filter((e) => e.status === "impossible").sort((e, t) => e.name.localeCompare(t.name));
}
function Be(s, e) {
  if (!(e.schedule.type !== "triggered" || !e.schedule.parent_id))
    return G(s, e.schedule.parent_id)?.name;
}
function We(s) {
  return s.points * (s.status === "not_due" ? s.early_fraction : 1);
}
function Et(s, e) {
  return e.points_per_minute ?? s?.settings.timer_points_per_minute ?? 0;
}
function F(s, e, t = !1) {
  const i = t ? We(e) : e.points;
  if (!e.timed) return `${f(i)} pts`;
  const r = `${f(Et(s, e))} pts/min`;
  return i > 0 ? `${r} + ${f(i)}` : r;
}
function Mt(s, e) {
  if (e.timer_id)
    return s?.timers?.find((t) => t.id === e.timer_id);
}
function Ls(s, e) {
  return s?.me ? e.pending_nags?.find((t) => t.participant === s.me) : void 0;
}
function Us(s, e = /* @__PURE__ */ new Date()) {
  const t = new Date(s), i = t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return t.toDateString() === e.toDateString() ? i : `${t.toLocaleDateString([], { weekday: "short" })} ${i}`;
}
function _e(s, e, t = /* @__PURE__ */ new Date()) {
  const i = Mt(s, e);
  if (i)
    return `${i.members.map((a) => a.participant === s?.me ? "you" : js(s, a.participant)).join(" & ")} on it`;
  const r = Ls(s, e);
  return r ? `you have until ${Us(r.deadline, t)}` : null;
}
function js(s, e) {
  return s?.participants.find((t) => t.id === e)?.name ?? e;
}
function Tt(s) {
  return `+${Math.round((s?.settings.photo_bonus ?? 0) * 100)}%`;
}
function Rs(s, e) {
  const t = s?.settings.return_options?.length ? s.settings.return_options : ["1d", "3d", "1w", "after_parent"], r = ["1d", "3d", "1w"].filter((n) => t.includes(n));
  return e.schedule.type === "triggered" && e.schedule.parent_id && t.includes("after_parent") && r.push("after_parent"), r;
}
function Fs(s, e) {
  const t = e.schedule;
  if (t.type === "recurring") return `Every ~${f(t.interval_days)} ${t.interval_days === 1 ? "day" : "days"}`;
  if (t.type === "manual") return "No schedule";
  const i = `~${f(t.delay_hours)} ${t.delay_hours === 1 ? "hour" : "hours"}`, r = t.parent_id ? G(s, t.parent_id)?.name : void 0;
  return r ? `${i} after ${r}` : `${i} after an automation triggers it`;
}
function $e(s, e) {
  return s.due_at ? `due ${J(s.due_at, e)}` : "due";
}
function Ot(s, e, t) {
  if (e.due_at) return `due ${J(e.due_at, t)}`;
  if (e.schedule.type === "triggered") {
    const i = Be(s, e);
    return i ? `after next ${i}` : "when an automation triggers it";
  }
  return e.schedule.type === "manual" ? "any time" : "not scheduled";
}
function It(s, e, t) {
  const i = e.impossible;
  if (!i) return "paused";
  if (i.after_parent) {
    const r = Be(s, e);
    return r ? `after next ${r}` : "after its parent chore";
  }
  return i.resume_at ? `back ${J(i.resume_at, t)}` : "paused";
}
function I(...s) {
  return s.filter(Boolean).join(" · ");
}
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ct = Symbol.for(""), Bs = (s) => {
  if (s?.r === Ct) return s?._$litStatic$;
}, Ws = (s) => ({ _$litStatic$: s, r: Ct }), at = /* @__PURE__ */ new Map(), qs = (s) => (e, ...t) => {
  const i = t.length;
  let r, n;
  const a = [], l = [];
  let c, h = 0, m = !1;
  for (; h < i; ) {
    for (c = e[h]; h < i && (n = t[h], (r = Bs(n)) !== void 0); ) c += r + e[++h], m = !0;
    h !== i && l.push(n), a.push(c), h++;
  }
  if (h === i && a.push(e[i]), m) {
    const p = a.join("$$lit$$");
    (e = at.get(p)) === void 0 && (a.raw = a, at.set(p, e = a)), t = l;
  }
  return s(e, ...t);
}, Js = qs(o), E = (s) => !!customElements.get(s);
function $(s, e) {
  customElements.get(s) || customElements.define(s, e);
}
function u(s, e, t = {}) {
  const i = E("ha-button") ? "ha-button" : E("mwc-button") ? "mwc-button" : "button", r = Ws(i), n = ["btn", t.primary ? "primary" : "", t.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return Js`<${r}
    class=${n}
    data-action=${t.action ?? d}
    data-id=${t.id ?? d}
    aria-label=${t.label ?? d}
    appearance=${i === "ha-button" && !t.primary ? "plain" : d}
    variant=${i === "ha-button" && t.destructive ? "danger" : d}
    ?unelevated=${i === "mwc-button" && t.primary}
    ?disabled=${!!t.disabled}
    type=${i === "button" ? "button" : d}
    @click=${(a) => {
    a.stopPropagation(), t.disabled || e(a);
  }}
  >${s}</${r}>`;
}
function B(s, e, t, i = {}) {
  const r = (a) => {
    a.stopPropagation(), t(a);
  }, n = E("ha-icon") ? o`<ha-icon icon=${s}></ha-icon>` : o`<span class="icon-fallback">${e}</span>`;
  return E("ha-icon-button") ? o`<ha-icon-button
      .label=${e}
      title=${e}
      data-action=${i.action ?? d}
      data-id=${i.id ?? d}
      @click=${r}
      >${n}</ha-icon-button
    >` : o`<button
    type="button"
    class="icon-btn"
    aria-label=${e}
    title=${e}
    data-action=${i.action ?? d}
    data-id=${i.id ?? d}
    @click=${r}
  >
    ${n}
  </button>`;
}
function W(s, e = "error", t) {
  return E("ha-alert") ? o`<ha-alert
      alert-type=${e}
      ?dismissable=${!!t}
      data-error=${e === "error" ? "" : d}
      @alert-dismissed-clicked=${() => t?.()}
      >${s}</ha-alert
    >` : o`<div class="alert ${e}" role=${e === "error" ? "alert" : "status"} data-error=${e === "error" ? "" : d}>
    <span class="alert-text">${s}</span>
    ${t ? B("mdi:close", "Dismiss", () => t()) : d}
  </div>`;
}
const w = v`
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
`, Gs = 1280, Ks = 720, Ys = 0.8;
function Vs(s, e) {
  const t = Math.max(s, e), i = Math.min(s, e), r = Math.min(1, Gs / t, Ks / i);
  return { width: Math.max(1, Math.round(s * r)), height: Math.max(1, Math.round(e * r)) };
}
async function Pt(s) {
  if (typeof createImageBitmap != "function") return s;
  let e;
  try {
    e = await createImageBitmap(s, { imageOrientation: "from-image" });
  } catch {
    return s;
  }
  try {
    const { width: t, height: i } = Vs(e.width, e.height), r = document.createElement("canvas");
    r.width = t, r.height = i;
    const n = r.getContext("2d");
    if (!n) return s;
    n.drawImage(e, 0, 0, t, i);
    const a = await new Promise((l) => r.toBlob(l, "image/jpeg", Ys));
    return !a || a.size >= s.size ? s : new File([a], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return s;
  } finally {
    e.close();
  }
}
const Nt = (s, e) => Math.max(0, (e.getTime() - new Date(s).getTime()) / 6e4);
function ot(s, e) {
  return Nt(s.started_at, s.ended_at ? new Date(s.ended_at) : e);
}
const ee = (s, e) => !!e && s.members.some((t) => t.participant === e);
function ye(s, e, t, i) {
  const r = e.members.find((h) => h.participant === t);
  if (!r) return 0;
  const n = G(s, e.chore_id), a = n ? Et(s, n) : s.settings.timer_points_per_minute ?? 0, l = n ? n.points / e.members.length : 0, c = n && n.status === "not_due" ? n.early_fraction : 1;
  return Math.round((Nt(r.joined_at, i) * a + l * c) * 100) / 100;
}
function Dt(s) {
  return s?.timers?.find((e) => e.ended_at === null && ee(e, s.me));
}
function Zs(s) {
  const e = [
    ...[...s.state?.timers ?? []].reverse().map((t) => t.name),
    ...s.feed.filter((t) => t.kind === "timed_chore" && t.chore_name).map((t) => t.chore_name)
  ];
  return [...new Set(e)].slice(0, 20);
}
const dt = (s) => new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), se = class se extends b {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1, this.bare = !1, this._name = "", this._busy = !1, this._confirmCancel = !1;
  }
  async start() {
    const e = this._name.trim();
    if (!e || this._busy) return;
    this._busy = !0;
    const t = await this.store.run(() => bs(this.store.hass, e));
    this._busy = !1, t && (this._name = "");
  }
  async join(e) {
    this._busy = !0, await this.store.run(() => $s(this.store.hass, e.id)), this._busy = !1;
  }
  async cancel(e) {
    this._confirmCancel = !1, this._busy = !0, await this.store.run(() => ws(this.store.hass, e.id)), this._busy = !1;
  }
  openTimer(e) {
    this.dispatchEvent(new CustomEvent("open-timer", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  renderMine(e, t, i) {
    const r = ot(t, this.now), n = t.members.filter((l) => l.participant !== e.me).map((l) => i[l.participant] ?? l.participant), a = t.members.length > 1;
    return o`<div class="row" data-timer-id=${t.id} data-mine>
      <div class="row-main">
        <div class="line1">${t.name}</div>
        <div class="line2">
          started ${dt(t.started_at)} · ${R(r)}${n.length ? ` · with ${n.join(" & ")}` : ""} ·
          +${f(ye(e, t, e.me, this.now))} pts so far
        </div>
      </div>
      <div class="actions">
        ${this._confirmCancel ? o`${u(a ? "Leave" : "Discard", () => this.cancel(t), { action: "timer-cancel-confirm", destructive: !0, disabled: this._busy })}
            ${u("Keep", () => this._confirmCancel = !1, { action: "timer-cancel-keep" })}` : o`${u(a ? "Leave" : "Cancel", () => this._confirmCancel = !0, { action: "timer-cancel", disabled: this._busy })}
            ${u("Stop", () => this.openTimer(t.id), { action: "timer-stop", id: t.id, primary: !0, disabled: this._busy })}`}
      </div>
    </div>`;
  }
  renderStart() {
    const e = Zs(this.store);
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
    const t = Object.fromEntries(e.participants.map((l) => [l.id, l.name])), i = Dt(e), r = (e.timers ?? []).filter((l) => l.ended_at === null && !ee(l, e.me));
    if (this.readOnly && r.length === 0) return d;
    const n = !this.readOnly && !!e.me && !i, a = o`
      ${this.bare ? o`<div class="section-title">Timed chore</div>` : o`<h2 class="card-header">Timed chore</h2>`}
      ${this.readOnly ? d : i ? this.renderMine(e, i, t) : this.renderStart()}
      ${r.map(
      (l) => o`<div class="row" data-timer-id=${l.id}>
          <div class="row-main">
            <div class="line1">${l.members.map((c) => t[c.participant] ?? c.participant).join(" & ")}: ${l.name}</div>
            <div class="line2">started ${dt(l.started_at)} · ${R(ot(l, this.now))}</div>
          </div>
          ${n ? u("Join", () => this.join(l), {
        action: "timer-join",
        id: l.id,
        label: `Join: ${l.name}`,
        disabled: this._busy
      }) : d}
        </div>`
    )}
    `;
    return this.bare ? a : o`<ha-card>${a}</ha-card>`;
  }
};
se.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean },
  bare: { type: Boolean },
  // inside another card: no ha-card wrapper
  _name: { state: !0 },
  _busy: { state: !0 },
  _confirmCancel: { state: !0 }
}, se.styles = [
  w,
  v`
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
let ve = se;
$("chore-nag-timer-card", ve);
const Xs = (s) => s >= 1024 * 1024 ? `${(s / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(s / 1024))} KB`, ie = class ie extends b {
  constructor() {
    super(), this.choreId = null, this.now = /* @__PURE__ */ new Date(), this.reset();
  }
  reset() {
    this._mode = "actions", this._returnAfter = null, this._reason = "", this._busy = null, this._photoSize = null, this._completed = null;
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
    this._busy = t ? "photo-processing" : e.id, this._photoSize = null;
    const i = await this.store.run(async () => {
      let r;
      if (t) {
        const n = await Pt(t);
        this._photoSize = n.size, this._busy = "photo-uploading", r = await wt(this.store.hass, n);
      }
      await ms(this.store.hass, e.id, r);
    });
    this._busy = null, this._photoSize = null, i && this._mode !== "after" && (this._completed = { id: e.id, name: e.name }, this._mode = "after");
  }
  async start(e) {
    this._busy = e.id;
    const t = await this.store.run(() => _s(this.store.hass, e.id));
    this._busy = null, t && this.close();
  }
  openTimer(e) {
    this.dispatchEvent(new CustomEvent("open-timer", { detail: { id: e }, bubbles: !0, composed: !0 })), this.close();
  }
  openOther(e) {
    this.dispatchEvent(new CustomEvent("open-chore", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  async confirmImpossible(e) {
    if (!this._returnAfter) return;
    this._busy = "impossible";
    const t = await this.store.run(
      () => fs(this.store.hass, e.id, this._returnAfter, this._reason || void 0)
    );
    this._busy = null, t && this.close();
  }
  onPhoto(e, t) {
    const i = e.target, r = i.files?.[0];
    i.value = "", r && this.complete(t, r);
  }
  /**
   * Opens the system camera app: `capture` makes the Companion app (2026.11+) and browsers launch the
   * camera directly. Older Companion app versions ignore it and show their file picker.
   */
  choosePhoto() {
    this.renderRoot.querySelector("input[data-photo]")?.click();
  }
  renderActions(e) {
    const t = this.store.state, i = e.status === "due" ? $e(e, this.now) : e.status === "impossible" ? `paused, ${It(t, e, this.now)}` : Ot(t, e, this.now), r = We(e), n = this._busy !== null, a = o`<p class="intro">
      ${I(e.area, i, F(t, e, !0), _e(t, e, this.now))}
    </p>`;
    return e.timed ? o`${a}${this.renderTimedActions(e)}` : o`
      ${a}
      <div class="actions-list">
        ${u(e.status === "not_due" ? `Done early (+${f(r)} pts)` : "Done", () => this.complete(e), {
      primary: !0,
      action: "dialog-done",
      disabled: n
    })}
        ${u(`Done with photo (${Tt(t)})`, () => this.choosePhoto(), {
      action: "dialog-photo",
      disabled: n
    })}
        ${e.status === "due" ? u("Mark impossible", () => this._mode = "impossible", {
      action: "dialog-impossible",
      disabled: n
    }) : d}
      </div>
      <input
        class="hidden-input"
        type="file"
        accept="image/*"
        capture="environment"
        data-photo
        @change=${(l) => this.onPhoto(l, e)}
      />
      ${this._busy === "photo-processing" ? o`<p class="status" role="status" data-photo-status>Processing photo…</p>` : this._busy === "photo-uploading" ? o`<p class="status" role="status" data-photo-status>
              Uploading photo${this._photoSize ? ` (${Xs(this._photoSize)})` : ""}…
            </p>` : d}
    `;
  }
  renderTimedActions(e) {
    const t = this.store.state, i = this._busy !== null, r = Mt(t, e), n = Dt(t);
    let a;
    return r && ee(r, t?.me) ? a = u("Stop", () => this.openTimer(r.id), { primary: !0, action: "dialog-stop", disabled: i }) : r ? a = u("Join", () => this.start(e), {
      primary: !0,
      action: "dialog-join",
      disabled: i || !!n
    }) : a = u(e.status === "not_due" ? "Start early" : "Start", () => this.start(e), {
      primary: !0,
      action: "dialog-start",
      disabled: i || !!n
    }), o`
      <div class="actions-list">
        ${a}
        ${e.status === "due" && !r ? u("Mark impossible", () => this._mode = "impossible", {
      action: "dialog-impossible",
      disabled: i
    }) : d}
      </div>
      ${n && !(r && ee(r, t?.me)) ? o`<p class="status" data-timer-busy>Stop ${n.name} first: you can work on one timed chore at a time.</p>` : d}
    `;
  }
  renderImpossible(e) {
    const t = this.store.state, i = Be(t, e), r = Rs(t, e);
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
            />${Cs(n, i)}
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
    const e = this.store.state, t = St(e).filter((i) => i.id !== this._completed?.id);
    return o`
      <p class="intro">${this._completed?.name} is done.</p>
      <h3 class="section-title">Also due</h3>
      <div class="also">
        ${t.length === 0 ? o`<p class="status">Nothing else is due.</p>` : t.map(
      (i) => o`<div class="row" data-also-id=${i.id}>
                <div class="row-main">
                  <div class="line1">${i.name}</div>
                  <div class="line2">${I(i.area, $e(i, this.now), F(e, i))}</div>
                </div>
                ${u("Open", () => this.openOther(i.id), {
        action: "open",
        id: i.id,
        label: `Open: ${i.name}`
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
    const e = G(this.store.state, this.choreId), t = this._mode === "after" ? "Nice work" : e?.name ?? "Chore";
    let i;
    this._mode === "after" ? i = this.renderAfter() : e ? this._mode === "impossible" ? i = this.renderImpossible(e) : i = this.renderActions(e) : i = o`<p class="intro">This chore no longer exists.</p>`;
    const r = o`
      <div class="dlg-body">
        ${this.store.error ? W(this.store.error, "error") : d} ${i}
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
        ${B("mdi:close", "Close", () => this.close())}
      </div>
      ${r}
    </dialog>`;
  }
};
ie.properties = {
  store: { attribute: !1 },
  choreId: { attribute: !1 },
  now: { attribute: !1 },
  _mode: { state: !0 },
  _returnAfter: { state: !0 },
  _reason: { state: !0 },
  _busy: { state: !0 },
  _photoSize: { state: !0 },
  _completed: { state: !0 }
}, ie.styles = [
  w,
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
let we = ie;
$("chore-nag-actions-dialog", we);
const Qs = {
  recurring: "Repeats after it was last done",
  triggered: "Follows another chore or an automation",
  manual: "No schedule: log it when you do it"
}, ei = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], xe = { hours: 1, days: 24, weeks: 168 };
function ti(s) {
  for (const e of ["weeks", "days"])
    if (s % xe[e] === 0) return { leeway: String(s / xe[e]), leeway_unit: e };
  return { leeway: String(s), leeway_unit: "hours" };
}
const te = (s) => Number(s.leeway) * xe[s.leeway_unit];
function ke() {
  return {
    name: "",
    area: "",
    points: "",
    points_per_minute: "",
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
function si(s) {
  const e = ke();
  return e.name = s.name, e.area = s.area ?? "", e.points = String(s.points), e.points_per_minute = s.points_per_minute === null || s.points_per_minute === void 0 ? "" : String(s.points_per_minute), Object.assign(e, ti(s.leeway_hours ?? 24)), e.schedule_type = s.schedule.type, s.schedule.type === "recurring" ? e.interval_days = String(s.schedule.interval_days) : s.schedule.type === "triggered" && (e.delay_hours = String(s.schedule.delay_hours), e.parent_id = s.schedule.parent_id ?? ""), s.nag_window && (e.nag_enabled = !0, e.weekdays = [...s.nag_window.weekdays], e.start = s.nag_window.start, e.end = s.nag_window.end), e;
}
function lt(s) {
  const e = {};
  s.name.trim() || (e.name = "Enter a name.");
  const t = Number(s.points);
  (s.points.trim() === "" || !Number.isInteger(t) || t < 0) && (e.points = "Must be a whole number, 0 or more.");
  const i = Number(s.points_per_minute);
  if (s.points_per_minute.trim() !== "" && (!Number.isFinite(i) || i < 0) && (e.points_per_minute = "Must be 0 or more, or empty."), s.schedule_type === "recurring") {
    const n = Number(s.interval_days);
    (s.interval_days.trim() === "" || !Number.isFinite(n) || n <= 0) && (e.interval_days = "Must be more than 0.");
  } else if (s.schedule_type === "triggered") {
    const n = Number(s.delay_hours);
    (s.delay_hours.trim() === "" || !Number.isFinite(n) || n <= 0) && (e.delay_hours = "Must be more than 0.");
  }
  const r = Number(s.leeway);
  return (s.leeway.trim() === "" || !Number.isFinite(r) || r <= 0) && (e.leeway = "Must be more than 0."), s.nag_enabled && (s.weekdays.length === 0 && (e.weekdays = "Pick at least one day."), (!/^\d{2}:\d{2}$/.test(s.start) || !/^\d{2}:\d{2}$/.test(s.end)) && (e.times = "Enter a start and end time.")), e;
}
function zt(s) {
  return s.nag_enabled ? { weekdays: [...s.weekdays].sort((e, t) => e - t), start: s.start, end: s.end } : null;
}
function ii(s) {
  const e = { name: s.name.trim(), points: Number(s.points), schedule_type: s.schedule_type };
  s.area.trim() && (e.area = s.area.trim()), s.schedule_type === "recurring" ? e.interval_days = Number(s.interval_days) : s.schedule_type === "triggered" && (e.delay_hours = Number(s.delay_hours), s.parent_id && (e.parent_id = s.parent_id)), e.leeway_hours = te(s);
  const t = Ht(s);
  t !== null && (e.points_per_minute = t);
  const i = zt(s);
  return i && (e.nag_window = i), e;
}
const Ht = (s) => s.points_per_minute.trim() === "" ? null : Number(s.points_per_minute), ri = (s, e) => JSON.stringify(s) === JSON.stringify(e);
function ni(s, e) {
  const t = {}, i = e.name.trim();
  i !== s.name && (t.name = i);
  const r = e.area.trim() || null;
  r !== (s.area ?? null) && (t.area = r);
  const n = Number(e.points);
  n !== s.points && (t.points = n);
  const a = Ht(e);
  a !== (s.points_per_minute ?? null) && (t.points_per_minute = a);
  const l = s.schedule;
  if (e.schedule_type !== l.type)
    t.schedule_type = e.schedule_type, e.schedule_type === "recurring" ? t.interval_days = Number(e.interval_days) : e.schedule_type === "triggered" && (t.delay_hours = Number(e.delay_hours), e.parent_id && (t.parent_id = e.parent_id));
  else if (l.type === "recurring")
    Number(e.interval_days) !== l.interval_days && (t.interval_days = Number(e.interval_days));
  else if (l.type === "triggered") {
    Number(e.delay_hours) !== l.delay_hours && (t.delay_hours = Number(e.delay_hours));
    const m = e.parent_id || null;
    m !== l.parent_id && (t.parent_id = m);
  }
  te(e) !== (s.leeway_hours ?? 24) && (t.leeway_hours = te(e));
  const c = zt(e), h = s.nag_window ? { weekdays: [...s.nag_window.weekdays].sort((m, p) => m - p), start: s.nag_window.start, end: s.nag_window.end } : null;
  return ri(c, h) || (t.nag_window = c), t;
}
const re = class re extends b {
  constructor() {
    super(), this.readOnly = !1, this._editing = null, this._form = ke(), this._errors = {}, this._confirmDelete = null, this._busy = !1;
  }
  startNew() {
    this._editing = "new", this._form = ke(), this._errors = {}, this._confirmDelete = null;
  }
  startEdit(e) {
    this._editing = e.id, this._form = si(e), this._errors = {}, this._confirmDelete = null;
  }
  cancel() {
    this._editing = null, this._errors = {};
  }
  set(e, t) {
    this._form = { ...this._form, [e]: t }, Object.keys(this._errors).length && (this._errors = lt(this._form));
  }
  async save() {
    const e = lt(this._form);
    if (this._errors = e, Object.keys(e).length) return;
    const t = this.store;
    let i;
    if (this._editing === "new") {
      const n = ii(this._form);
      i = () => hs(t.hass, n);
    } else {
      const n = t.state?.chores.find((l) => l.id === this._editing);
      if (!n) {
        this._editing = null;
        return;
      }
      const a = ni(n, this._form);
      if (Object.keys(a).length === 0) {
        this._editing = null;
        return;
      }
      i = () => us(t.hass, n.id, a);
    }
    this._busy = !0;
    const r = await t.run(i);
    this._busy = !1, r && (this._editing = null);
  }
  async doDelete(e) {
    this._busy = !0, await this.store.run(() => ps(this.store.hass, e)), this._busy = !1, this._confirmDelete = null;
  }
  err(e) {
    return this._errors[e] ? o`<div class="invalid">${this._errors[e]}</div>` : d;
  }
  textField(e, t, i = "text", r = {}) {
    const n = e;
    return o`<label class="field">
      <span class="label">${t}</span>
      <input
        type=${i}
        name=${e}
        inputmode=${r.inputmode ?? d}
        min=${r.min ?? d}
        step=${r.step ?? d}
        maxlength=${r.maxlength ?? d}
        placeholder=${r.placeholder ?? d}
        .value=${this._form[n]}
        @input=${(a) => this.set(n, a.target.value)}
      />
      ${this.err(e)}
    </label>`;
  }
  renderLeeway(e) {
    const t = this._form, i = te(t), r = Number.isFinite(i) && i > 0;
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
        How long after it's due it's still fine.${r ? o` While due, about one nag every ${X(Ps(i, e))}
              (${Math.round(e * 100)}% chance of one within the leeway).` : d}
      </p>`;
  }
  renderPoints(e) {
    const t = this._form, i = t.points_per_minute.trim() === "" ? e : Number(t.points_per_minute);
    return o`<div class="two">
        ${this.textField("points_per_minute", "Points per minute", "number", {
      min: "0",
      step: "any",
      inputmode: "decimal",
      placeholder: `default (${f(e)})`
    })}
        ${this.textField("points", "Bonus", "number", { min: "0", step: "1", inputmode: "numeric" })}
      </div>
      <p class="hint" data-points-hint>
        ${Number.isFinite(i) && i > 0 ? o`Timed: start it and stop it when you're done. Everyone on it gets ${f(i)} pts per
              minute they worked; the bonus is split between them. 0 per minute: not timed, just mark it done.` : o`Not timed: just mark it done for the bonus. Leave points per minute empty for the house default.`}
      </p>`;
  }
  renderForm() {
    const e = this._form, t = this.store.state, i = t.chores.filter((r) => r.id !== this._editing).sort((r, n) => r.name.localeCompare(n.name));
    return o`<ha-card>
      <h2 class="card-header">${this._editing === "new" ? "New chore" : "Edit chore"}</h2>
      <div class="form">
        ${this.textField("name", "Name", "text", { maxlength: "80" })}
        ${this.textField("area", "Area (optional)", "text", { maxlength: "80" })}
        ${this.renderPoints(t.settings.timer_points_per_minute ?? 0)}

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
              />${Qs[r]}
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
                  ${i.map(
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
                  ${ei.map(
      (r, n) => o`<label class="choice">
                      <input
                        type="checkbox"
                        name="weekday"
                        value=${String(n)}
                        .checked=${e.weekdays.includes(n)}
                        @change=${(a) => {
        const l = a.target.checked, c = e.weekdays.filter((h) => h !== n);
        this.set("weekdays", l ? [...c, n] : c);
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
    const e = this.store.state, t = [...e.chores].sort((i, r) => i.name.localeCompare(r.name));
    return o`<ha-card>
      <div class="header-row">
        <h2 class="card-header">Chores</h2>
        ${this.readOnly ? d : u("Add chore", () => this.startNew(), { action: "add" })}
      </div>
      ${t.length === 0 ? o`<div class="empty">No chores yet.${this.readOnly ? "" : " Add the first one."}</div>` : t.map(
      (i) => this._confirmDelete === i.id ? o`<div class="confirm" role="alertdialog" aria-label="Confirm delete">
                  <span class="line1">Delete ${i.name}? Its history stays in the feed.</span>
                  ${u("Cancel", () => this._confirmDelete = null, { action: "cancel-delete" })}
                  ${u("Delete", () => this.doDelete(i.id), {
        primary: !0,
        destructive: !0,
        action: "confirm-delete",
        disabled: this._busy
      })}
                </div>` : o`<div class="row" data-chore-id=${i.id}>
                  <div class="row-main">
                    <div class="line1">${i.name}</div>
                    <div class="line2">
                      ${I(
        i.area,
        Fs(e, i),
        F(e, i),
        `leeway ${X(i.leeway_hours ?? 24)}`,
        i.nag_window ? "nag window" : null
      )}
                    </div>
                  </div>
                  ${this.readOnly ? d : o`${B("mdi:pencil", `Edit ${i.name}`, () => this.startEdit(i), {
        action: "edit",
        id: i.id
      })}
                      ${B("mdi:delete", `Delete ${i.name}`, () => this._confirmDelete = i.id, {
        action: "delete",
        id: i.id
      })}`}
                </div>`
    )}
    </ha-card>`;
  }
  render() {
    return this.store?.state ? this._editing && !this.readOnly ? this.renderForm() : this.renderList() : d;
  }
};
re.properties = {
  store: { attribute: !1 },
  readOnly: { type: Boolean },
  _editing: { state: !0 },
  _form: { state: !0 },
  _errors: { state: !0 },
  _confirmDelete: { state: !0 },
  _busy: { state: !0 }
}, re.styles = [
  w,
  v`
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
let Ae = re;
$("chore-nag-chore-editor", Ae);
const ne = class ne extends b {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this.readOnly = !1;
  }
  open(e) {
    this.readOnly || this.dispatchEvent(new CustomEvent("open-chore", { detail: { id: e }, bubbles: !0, composed: !0 }));
  }
  row(e, t, i, r) {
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
      ${i}
    </div>`;
  }
  render() {
    const e = this.store?.state;
    if (!e) return d;
    if (e.chores.length === 0)
      return o`<ha-card><div class="empty">No chores yet. Add one in the Chores tab.</div></ha-card>`;
    const t = St(e), i = zs(e), r = Hs(e), n = this.readOnly;
    return o`
      <ha-card>
        <h2 class="card-header">Due</h2>
        ${t.length === 0 ? o`<div class="empty">Nothing is due. Enjoy it while it lasts.</div>` : t.map(
      (a) => this.row(
        a,
        I(a.area, $e(a, this.now), _e(e, a, this.now)),
        o`<span class="meta">${F(e, a)}</span>
                  ${n ? d : u("Open", () => this.open(a.id), {
          action: "open",
          id: a.id,
          label: `Open: ${a.name}`
        })}`,
        "due"
      )
    )}
      </ha-card>

      ${i.length ? o`<ha-card>
            <h2 class="card-header">Coming up</h2>
            ${i.map(
      (a) => this.row(
        a,
        I(a.area, Ot(e, a, this.now), _e(e, a, this.now)),
        o`<span class="meta">${a.timed ? F(e, a, !n) : `${n ? f(a.points) : `+${f(We(a))}`} pts`}</span>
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
      const l = a.impossible ? e.participants.find((c) => c.id === a.impossible.by)?.name : void 0;
      return this.row(
        a,
        I(
          It(e, a, this.now),
          l ? `marked by ${l}${a.impossible?.reason ? `: ${a.impossible.reason}` : ""}` : a.impossible?.reason
        ),
        d,
        "paused"
      );
    })}
          </ha-card>` : d}
    `;
  }
};
ne.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  readOnly: { type: Boolean }
}, ne.styles = w;
let Se = ne;
$("chore-nag-due-list", Se);
const ae = class ae extends b {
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
        this._src = await xs(this.hass, this.photoId);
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
ae.properties = {
  hass: { attribute: !1 },
  photoId: { attribute: !1 },
  _src: { state: !0 },
  _failed: { state: !0 }
}, ae.styles = v`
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
let Ee = ae;
$("chore-nag-photo", Ee);
const Lt = v`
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
function Ut(s, e, t, i, r = () => d) {
  return s.map((n) => {
    const a = n.kind === "chore_completed" && typeof n.data?.photo_id == "string" ? n.data.photo_id : null;
    return o`<div class="row feed-row" data-kind=${n.kind}>
      <div class="row-main">
        <div class="line1">${Ds(n, e)}</div>
        <div class="line2" title=${new Date(n.at).toLocaleString()}>${J(n.at, t)}</div>
      </div>
      ${a ? o`<chore-nag-photo .hass=${i} .photoId=${a}></chore-nag-photo>` : d}
      ${r(n)}
    </div>`;
  });
}
const oe = class oe extends b {
  constructor() {
    super(), this.now = /* @__PURE__ */ new Date(), this._loadingMore = !1;
  }
  /** Timed chores I was on, this month: the end time can still be corrected. */
  editTimer(e) {
    const t = this.store.state, r = e.kind === "timed_chore" || e.kind === "chore_completed" ? e.data?.timer_id : void 0;
    if (!t || !r || !t.me) return d;
    const n = t.me;
    return t.timers?.some((a) => a.id === r && a.ended_at !== null && a.members.some((l) => l.participant === n)) ? u(
      "Edit end",
      () => this.dispatchEvent(new CustomEvent("open-timer", { detail: { id: r }, bubbles: !0, composed: !0 })),
      { action: "timer-edit", id: r, label: `Edit end time: ${e.chore_name ?? "timed chore"}` }
    ) : d;
  }
  async more() {
    this._loadingMore = !0, await this.store.loadMoreFeed(), this._loadingMore = !1;
  }
  render() {
    const e = this.store;
    if (!e?.state) return d;
    const t = fe(e.state);
    return o`<ha-card>
      <h2 class="card-header">Feed</h2>
      ${e.feed.length === 0 ? o`<div class="empty">Nothing has happened yet.</div>` : Ut(e.feed, t, this.now, e.hass, (i) => this.editTimer(i))}
      ${e.feedHasMore && e.feed.length ? o`<div class="more">
            ${u("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : d}
    </ha-card>`;
  }
};
oe.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, oe.styles = [w, Lt];
let Me = oe;
$("chore-nag-feed-view", Me);
const ct = ["hardest_worker", "most_independent"], de = class de extends b {
  render() {
    const e = this.store?.state;
    if (!e) return d;
    if (e.hall_of_fame.length === 0)
      return o`<ha-card>
        <h2 class="card-header">Hall of fame</h2>
        <div class="empty">No titles yet. The first ones are awarded on the 1st.</div>
      </ha-card>`;
    const t = fe(e), i = /* @__PURE__ */ new Map();
    for (const n of e.hall_of_fame)
      i.has(n.month) || i.set(n.month, []), i.get(n.month).push(n);
    return [...i.keys()].sort().reverse().map(
      (n) => o`<ha-card data-month=${n}>
        <h2 class="card-header">${je(n)}</h2>
        ${i.get(n).sort((a, l) => ct.indexOf(a.title) - ct.indexOf(l.title)).map(
        (a) => o`<div class="row">
              <div class="row-main">
                <div class="line1 wrap">${Fe(a.winners, t)}</div>
                <div class="line2">${At[a.title] ?? a.title}</div>
              </div>
              <span class="meta"
                >${a.title === "hardest_worker" ? `${f(a.score)} pts` : kt(a.score)}</span
              >
            </div>`
      )}
      </ha-card>`
    );
  }
};
de.properties = { store: { attribute: !1 } }, de.styles = w;
let Te = de;
$("chore-nag-hall-of-fame", Te);
const ai = v`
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
function oi(s, e, t) {
  let i = Os(s, e), r = null, n = 0;
  return i.map((a, l) => {
    const c = a.value === r ? n : l + 1;
    return r = a.value, n = c, o`<div class="row ${a.id === s.me ? "me" : ""}" data-rank-id=${a.id}>
      <span class="rank">${c}</span>
      <div class="row-main"><div class="line1">${a.name}</div></div>
      <span class="value">${e === "points" ? `${f(a.value)} pts` : kt(a.value)}</span>
    </div>`;
  });
}
const le = class le extends b {
  card(e, t, i, r) {
    return o`<ha-card data-board=${t}>
      <h2 class="card-header">${i}</h2>
      <div class="card-subheader">${je(e.scores.month)} · ${r}</div>
      ${e.participants.length === 0 ? o`<div class="empty">No participants yet.</div>` : oi(e, t)}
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
le.properties = { store: { attribute: !1 } }, le.styles = [
  w,
  ai,
  v`
      .boards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 0 16px;
      }
    `
];
let Oe = le;
$("chore-nag-leaderboard", Oe);
const ce = class ce extends b {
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
      ${e.skips.length === 0 ? o`<div class="empty">No skipped nags.</div>` : Ut(e.skips, fe(e.state), this.now, e.hass)}
      ${e.skipsHasMore && e.skips.length ? o`<div class="more">
            ${u("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>` : d}
    </ha-card>` : d;
  }
};
ce.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _loadingMore: { state: !0 }
}, ce.styles = [w, Lt];
let Ie = ce;
$("chore-nag-skips-view", Ie);
const Y = (s) => String(s).padStart(2, "0");
function H(s) {
  return `${s.getFullYear()}-${Y(s.getMonth() + 1)}-${Y(s.getDate())}T${Y(s.getHours())}:${Y(s.getMinutes())}`;
}
const ht = (s, e) => H(s) === H(e), O = class O extends b {
  constructor() {
    super(), this.timerId = null, this._end = "", this._busy = !1, this._status = null;
  }
  get timer() {
    return this.store?.state?.timers?.find((e) => e.id === this.timerId);
  }
  willUpdate(e) {
    if (e.has("timerId")) {
      const t = this.timer;
      this._end = H(t?.ended_at ? new Date(t.ended_at) : /* @__PURE__ */ new Date());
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
  /** Earliest allowed end: when the last person joined. */
  static minEnd(e) {
    return new Date(Math.max(new Date(e.started_at).getTime(), ...e.members.map((t) => new Date(t.joined_at).getTime())));
  }
  /** The chosen end, clamped to [last join, now]; minute precision from the input. */
  chosenEnd(e, t) {
    const i = O.minEnd(e), r = this._end ? new Date(this._end) : t;
    return Number.isNaN(r.getTime()) || ht(r, t) ? t : r < i ? i : r > t ? t : r;
  }
  async save(e, t) {
    const i = /* @__PURE__ */ new Date(), r = this.chosenEnd(e, i);
    this._busy = !0;
    const n = await this.store.run(async () => {
      if (e.ended_at !== null) return vs(this.store.hass, e.id, r);
      let a;
      if (t) {
        this._status = "Processing photo…";
        const l = await Pt(t);
        this._status = "Uploading photo…", a = await wt(this.store.hass, l);
      }
      await ys(this.store.hass, e.id, ht(r, i) ? void 0 : r, a);
    });
    this._busy = !1, this._status = null, n && this.close();
  }
  onPhoto(e, t) {
    const i = e.target, r = i.files?.[0];
    i.value = "", r && this.save(t, r);
  }
  render() {
    if (!this.timerId || !this.store) return d;
    const e = this.timer, t = /* @__PURE__ */ new Date(), i = e?.ended_at === null, r = e ? i ? `Stop ${e.name}` : `Change end of ${e.name}` : "Timed chore", n = this.store.state, a = fe(n);
    let l;
    if (!e)
      l = o`<p class="summary">This timed chore can't be changed any more.</p>`;
    else {
      const h = this.chosenEnd(e, t), m = Math.max(0, (h.getTime() - new Date(e.started_at).getTime()) / 6e4), p = e.members.length > 1, y = e.members.map(
        (g) => `${g.participant === n.me ? "you" : a[g.participant] ?? g.participant} +${f(ye(n, e, g.participant, h))}`
      );
      l = o`
        <label class="field">
          <span class="label">Finished at</span>
          <input
            type="datetime-local"
            name="ended_at"
            .value=${this._end}
            min=${H(O.minEnd(e))}
            max=${H(t)}
            @input=${(g) => this._end = g.target.value}
          />
        </label>
        <p class="summary" data-timer-summary>
          Started ${new Date(e.started_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })} ·
          ${R(m)} · ${p ? y.join(", ") : `+${f(ye(n, e, e.members[0]?.participant ?? "", h))}`} pts
        </p>
        ${i && p ? o`<p class="summary">Stops it for everyone.</p>` : d}
        ${this._status ? o`<p class="summary" role="status" data-photo-status>${this._status}</p>` : d}
        <input
          class="hidden-input"
          type="file"
          accept="image/*"
          capture="environment"
          data-photo
          @change=${(g) => this.onPhoto(g, e)}
        />
      `;
    }
    const c = o`
      <div class="dlg-body">${this.store.error ? W(this.store.error, "error") : d} ${l}</div>
      <div class="footer">
        ${u("Close", () => this.close(), { action: "close" })}
        ${e && i && e.chore_id ? u(`Stop with photo (${Tt(n)})`, () => this.renderRoot.querySelector("input[data-photo]")?.click(), {
      action: "timer-photo",
      disabled: this._busy
    }) : d}
        ${e ? u(i ? "Stop" : "Save", () => this.save(e), {
      action: "timer-save",
      primary: !0,
      disabled: this._busy
    }) : d}
      </div>
    `;
    return E("ha-dialog") ? o`<ha-dialog
        open
        .heading=${r}
        @closed=${(h) => {
      h.target === h.currentTarget && this.close();
    }}
        >${c}</ha-dialog
      >` : o`<dialog
      aria-labelledby="timer-dlg-title"
      @cancel=${(h) => {
      h.preventDefault(), this.close();
    }}
    >
      <div class="dlg-header">
        <h2 class="dlg-title" id="timer-dlg-title">${r}</h2>
        ${B("mdi:close", "Close", () => this.close())}
      </div>
      ${c}
    </dialog>`;
  }
};
O.properties = {
  store: { attribute: !1 },
  timerId: { attribute: !1 },
  _end: { state: !0 },
  _busy: { state: !0 },
  _status: { state: !0 }
}, O.styles = [
  w,
  v`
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
      .hidden-input {
        display: none;
      }
    `
];
let Ce = O;
$("chore-nag-timer-dialog", Ce);
const he = class he extends b {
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
        this._info = await ks(this.store.hass);
      } catch {
        this._info = null;
      }
  }
  async act(e) {
    this._busy = !0, await this.store.run(e), this._busy = !1, await this.load();
  }
  when(e) {
    return e ? J(e, this.now) : "never";
  }
  render() {
    const e = this._info;
    if (!this.store?.state) return d;
    if (!e) return o`<ha-card><div class="empty">Loading debug info…</div></ha-card>`;
    const i = Object.fromEntries(e.participants.map((a) => [a.id, a.name])), r = this._target ?? e.participants[0]?.id ?? null, n = this.store.hass;
    return o`
      ${W("Debug mode is on. These actions change the game for real: forced nags can be skipped, and the rollover awards titles.", "warning")}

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
      const l = [a.status === "not_due" ? "not due" : a.status];
      a.status === "not_due" && a.due_at && l.push(`due ${this.when(a.due_at)}`), a.status === "due" && l.push(`next nag ${a.next_nag_at ? this.when(a.next_nag_at) : "waiting for someone eligible"}`), a.last_recipient && l.push(`last nagged ${i[a.last_recipient] ?? a.last_recipient}`);
      for (const c of a.pending ?? [])
        l.push(`${i[c.participant] ?? c.participant} has until ${this.when(c.deadline)}${c.remind_at ? `, reminder ${this.when(c.remind_at)}` : ""}`);
      return o`<div class="row" data-debug-chore=${a.id}>
                <div class="row-main">
                  <div class="line1">${a.name}</div>
                  <div class="line2">${l.join(" · ")}</div>
                </div>
                <div class="actions">
                  ${r ? u("Nag now", () => this.act(() => As(n, a.id, r)), {
        action: "debug-nag",
        id: a.id,
        disabled: this._busy
      }) : d}
                  ${a.status !== "due" ? u("Make due", () => this.act(() => gs(n, a.id)), {
        action: "debug-make-due",
        id: a.id,
        disabled: this._busy
      }) : d}
                  ${e.undoable.includes(a.id) ? u("Undo completion", () => this.act(() => Ss(n, a.id)), {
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
          ${this._confirmRollover ? o`${u("Award titles and reset scores", () => (this._confirmRollover = !1, this.act(() => Es(n))), { action: "debug-rollover-confirm", destructive: !0, disabled: this._busy })}
              ${u("Cancel", () => this._confirmRollover = !1, { action: "debug-rollover-cancel" })}` : u("Run month rollover now", () => this._confirmRollover = !0, { action: "debug-rollover" })}
        </div>
      </ha-card>
    `;
  }
};
he.properties = {
  store: { attribute: !1 },
  now: { attribute: !1 },
  _info: { state: !0 },
  _target: { state: !0 },
  _confirmRollover: { state: !0 },
  _busy: { state: !0 }
}, he.styles = [
  w,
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
let Pe = he;
$("chore-nag-debug-view", Pe);
const M = 50, ut = 200;
class di extends EventTarget {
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
    } catch (i) {
      t = !1, this.error = D(i);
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
        const t = await st(this.hass, { limit: M, before: e.at });
        this.feed = [...this.feed, ...t], this.feedHasMore = t.length >= M;
      } catch (t) {
        this.error = D(t);
      }
      this.emit();
    }
  }
  async loadMoreSkips() {
    const e = this.skips.at(-1);
    if (e) {
      try {
        const t = await it(this.hass, { limit: M, before: e.at });
        this.skips = [...this.skips, ...t], this.skipsHasMore = t.length >= M;
      } catch (t) {
        this.error = D(t);
      }
      this.emit();
    }
  }
  async fetchAll() {
    const e = this.hass;
    this.loading = !0;
    try {
      const t = await ls(e), i = Math.min(ut, Math.max(M, this.feed.length)), r = Math.min(ut, Math.max(M, this.skips.length)), [n, a] = await Promise.all([
        st(e, { limit: i }),
        t.settings.skips_in_feed ? Promise.resolve([]) : it(e, { limit: r })
      ]);
      this.state = t, this.feed = n, this.skips = a, this.feedHasMore = n.length >= i, this.skipsHasMore = a.length >= r;
    } catch (t) {
      this.error = D(t);
    } finally {
      this.loading = !1, this.emit();
    }
  }
  async doSubscribe() {
    try {
      const e = await cs(this.hass, () => {
        this.connected && this.refresh();
      });
      if (!this.connected) {
        e();
        return;
      }
      this.unsub = e;
    } catch (e) {
      this.error = D(e), this.emit();
    }
  }
  async resubscribe() {
    this.connected && (this.unsub?.(), this.unsub = null, await Promise.all([this.doSubscribe(), this.refresh()]));
  }
  emit() {
    this.dispatchEvent(new Event("change"));
  }
}
const pt = [
  { id: "due", label: "Due" },
  { id: "feed", label: "Feed" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "chores", label: "Chores" },
  { id: "hall-of-fame", label: "Hall of fame" },
  { id: "skips", label: "Skips" },
  { id: "debug", label: "Debug" }
  // debug mode (temporary)
], li = "You're not part of chore-nag. Ask a housemate to add you in the integration options.", ue = class ue extends b {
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
    this._hass = e, this.store ? this.store.setHass(e) : (this.store = new di(e), this.store.addEventListener("change", this.onStoreChange));
    const i = this.renderRoot?.querySelector("ha-menu-button");
    i && (i.hass = e), t && (this.isConnected && this.store.connect(), this.requestUpdate());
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
    return pt.find((t) => t.id === e)?.id ?? "due";
  }
  visibleTabs() {
    const e = this.store?.state?.settings, t = e?.skips_in_feed ?? !1, i = e?.debug ?? !1;
    return pt.filter((r) => (r.id !== "skips" || !t) && (r.id !== "debug" || i));
  }
  selectTab(e) {
    this._tab = e;
    const { pathname: t, search: i } = window.location;
    history.replaceState(history.state, "", `${t}${i}#${e}`);
  }
  /** `?chore=<id>` / `?timer=<id>` (notification "Open", the card) open that dialog once. */
  handleDeepLink() {
    if (this.deepLinkHandled || !this.store?.state) return;
    this.deepLinkHandled = !0;
    const e = new URLSearchParams(window.location.search), t = e.get("chore"), i = e.get("timer");
    if (!t && !i) return;
    e.delete("chore"), e.delete("timer");
    const r = e.toString(), { pathname: n, hash: a } = window.location;
    history.replaceState(history.state, "", `${n}${r ? `?${r}` : ""}${a}`);
    const l = this.store.state;
    l.me !== null && (t && G(l, t) ? (this._tab = "due", this._dialogId = t) : i && l.timers?.some((c) => c.id === i && c.members.some((h) => h.participant === l.me)) && (this._tab = "due", this._timerId = i));
  }
  renderView(e, t) {
    const i = this.store;
    switch (e) {
      case "due":
        return o`<chore-nag-timer-card .store=${i} .now=${this._now} ?readOnly=${t}></chore-nag-timer-card>
          <chore-nag-due-list
          .store=${i}
          .now=${this._now}
          ?readOnly=${t}
          @open-chore=${(r) => this._dialogId = r.detail.id}
        ></chore-nag-due-list>`;
      case "feed":
        return o`<chore-nag-feed-view .store=${i} .now=${this._now}></chore-nag-feed-view>`;
      case "skips":
        return o`<chore-nag-skips-view .store=${i} .now=${this._now}></chore-nag-skips-view>`;
      case "debug":
        return o`<chore-nag-debug-view .store=${i} .now=${this._now}></chore-nag-debug-view>`;
      case "leaderboard":
        return o`<chore-nag-leaderboard .store=${i}></chore-nag-leaderboard>`;
      case "chores":
        return o`<chore-nag-chore-editor .store=${i} ?readOnly=${t}></chore-nag-chore-editor>`;
      case "hall-of-fame":
        return o`<chore-nag-hall-of-fame .store=${i}></chore-nag-hall-of-fame>`;
      default:
        return d;
    }
  }
  render() {
    const e = this.store, t = e?.state ?? null, i = t ? t.me === null : !0;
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
        ${e?.error ? W(e.error, "error", () => e.clearError()) : d}
        ${t && i ? W(li, "info") : d}
        ${t ? this.renderView(r, i) : e?.error ? d : o`<div class="loading">Loading…</div>`}
      </div>
      ${this._dialogId && !i ? o`<chore-nag-actions-dialog
            data-open-id=${this._dialogId}
            .store=${e}
            .now=${this._now}
            .choreId=${this._dialogId}
            @dialog-closed=${() => this._dialogId = null}
            @open-chore=${(n) => this._dialogId = n.detail.id}
            @open-timer=${(n) => this._timerId = n.detail.id}
          ></chore-nag-actions-dialog>` : d}
      ${this._timerId && !i ? o`<chore-nag-timer-dialog
            data-open-timer=${this._timerId}
            .store=${e}
            .timerId=${this._timerId}
            @dialog-closed=${() => this._timerId = null}
          ></chore-nag-timer-dialog>` : d}
    `;
  }
};
ue.properties = {
  narrow: { type: Boolean },
  route: { attribute: !1 },
  panel: { attribute: !1 },
  _tab: { state: !0 },
  _dialogId: { state: !0 },
  _timerId: { state: !0 },
  _now: { state: !0 }
}, ue.styles = [
  w,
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
let Ne = ue;
$("chore-nag-panel", Ne);
export {
  Ne as ChoreNagPanel,
  li as NOT_PARTICIPANT
};
