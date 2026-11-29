// Helpers for poking at nested shadow DOM in tests.

export function deepQueryAll<T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] {
  const out: T[] = [];
  const walk = (node: ParentNode) => {
    out.push(...(Array.from(node.querySelectorAll(selector)) as T[]));
    for (const el of Array.from(node.querySelectorAll("*"))) {
      const sr = (el as Element).shadowRoot;
      if (sr) walk(sr);
    }
  };
  const sr = (root as Element).shadowRoot;
  if (sr) walk(sr);
  walk(root);
  return Array.from(new Set(out));
}

export function deepQuery<T extends Element = HTMLElement>(root: ParentNode, selector: string): T | null {
  return deepQueryAll<T>(root, selector)[0] ?? null;
}

export function deepText(root: Element): string {
  const parts: string[] = [];
  // Adjacent text nodes (Lit splits interpolations) join directly; element boundaries add a space.
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      parts.push(node.textContent ?? "");
      return;
    }
    if (node.nodeType !== 1 && node.nodeType !== 11) return;
    if (node.nodeType === 1 && (node as Element).localName === "style") return;
    parts.push(" ");
    const sr = (node as Element).shadowRoot;
    if (sr) sr.childNodes.forEach(walk);
    node.childNodes.forEach(walk);
    parts.push(" ");
  };
  walk(root);
  return parts.join("").replace(/\s+/g, " ").trim();
}

/** Let promises, timers and Lit updates (including nested elements) settle. */
export async function settle(root: Element, rounds = 6): Promise<void> {
  for (let i = 0; i < rounds; i++) {
    await new Promise((r) => setTimeout(r, 0));
    const lit = deepQueryAll<HTMLElement & { updateComplete?: Promise<unknown> }>(root, "*").filter(
      (e) => e.updateComplete,
    );
    const self = root as HTMLElement & { updateComplete?: Promise<unknown> };
    await Promise.all([self.updateComplete, ...lit.map((e) => e.updateComplete)]);
  }
}

export function click(el: Element | null | undefined): void {
  if (!el) throw new Error("click: element not found");
  (el as HTMLElement).click();
}

export function byText<T extends Element = HTMLElement>(root: Element, selector: string, text: string | RegExp): T | null {
  return (
    deepQueryAll<T>(root, selector).find((e) => {
      const t = deepText(e);
      return typeof text === "string" ? t === text : text.test(t);
    }) ?? null
  );
}

export function setInput(el: Element, selector: string, value: string): void {
  const input = deepQuery<HTMLInputElement | HTMLSelectElement>(el, selector);
  if (!input) throw new Error(`no input ${selector}`);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
