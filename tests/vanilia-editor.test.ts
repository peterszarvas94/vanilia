import { afterEach, beforeAll, describe, expect, test, vi } from "vite-plus/test";

// ---- Minimal DOM + Squire test harness (runs in Node without browser/jsdom) ----

class FakeNode {
  static ELEMENT_NODE = 1;
  static TEXT_NODE = 3;
  static COMMENT_NODE = 8;
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  nodeType: number;
  nodeName = "#node";
  nodeValue: string | null = null;

  constructor(nodeType: number) {
    this.nodeType = nodeType;
  }

  get parentElement(): FakeElement | null {
    return this.parentNode instanceof FakeElement ? this.parentNode : null;
  }

  get isConnected(): boolean {
    if ((this as FakeNode) === fakeDoc.body || (this as FakeNode) === fakeDoc.documentElement) {
      return true;
    }
    let cur = this.parentNode;
    while (cur) {
      if (cur === fakeDoc.body || cur === fakeDoc.documentElement) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  contains(other: unknown): boolean {
    let cur = other instanceof FakeNode ? other : null;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  appendChild<T extends FakeNode>(child: T): T {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  append(...nodes: (FakeNode | string)[]) {
    for (const node of nodes) {
      this.appendChild(typeof node === "string" ? new FakeText(node) : node);
    }
  }

  prepend(...nodes: (FakeNode | string)[]) {
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const n = nodes[i];
      const child = typeof n === "string" ? new FakeText(n) : n;
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.childNodes.unshift(child);
    }
  }

  before(...nodes: (FakeNode | string)[]) {
    if (!this.parentNode) return;
    const idx = this.parentNode.childNodes.indexOf(this);
    if (idx === -1) return;
    const inserted = nodes.map((n) => (typeof n === "string" ? new FakeText(n) : n));
    for (const child of inserted) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this.parentNode;
    }
    this.parentNode.childNodes.splice(idx, 0, ...inserted);
  }

  replaceWith(...nodes: (FakeNode | string)[]) {
    if (!this.parentNode) return;
    const idx = this.parentNode.childNodes.indexOf(this);
    if (idx === -1) return;
    const inserted = nodes.map((n) => (typeof n === "string" ? new FakeText(n) : n));
    for (const child of inserted) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this.parentNode;
    }
    this.parentNode.childNodes.splice(idx, 1, ...inserted);
    this.parentNode = null;
  }

  replaceChildren(...nodes: (FakeNode | string)[]) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    this.append(...nodes);
  }

  removeChild<T extends FakeNode>(child: T): T {
    const idx = this.childNodes.indexOf(child);
    if (idx !== -1) {
      this.childNodes.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }

  remove() {
    this.parentNode?.removeChild(this);
  }

  get textContent(): string {
    return this.childNodes.map((c) => c.textContent).join("");
  }

  set textContent(val: string) {
    this.replaceChildren(val ? new FakeText(val) : new FakeText(""));
    if (!val) this.childNodes = [];
  }
}

class FakeText extends FakeNode {
  constructor(text: string) {
    super(3);
    this.nodeName = "#text";
    this.nodeValue = text;
  }

  override get textContent(): string {
    return this.nodeValue ?? "";
  }

  override set textContent(val: string) {
    this.nodeValue = val;
  }
}

class FakeComment extends FakeNode {
  constructor(text: string) {
    super(8);
    this.nodeValue = text;
  }
}

class FakeClassList {
  #el: FakeElement;
  constructor(el: FakeElement) {
    this.#el = el;
  }
  #tokens(): string[] {
    return (this.#el.getAttribute("class") || "").split(/\s+/).filter(Boolean);
  }
  #save(tokens: string[]) {
    if (tokens.length) this.#el.setAttribute("class", tokens.join(" "));
    else this.#el.removeAttribute("class");
  }
  contains(token: string): boolean {
    return this.#tokens().includes(token);
  }
  add(...tokens: string[]) {
    const set = new Set(this.#tokens());
    for (const t of tokens) set.add(t);
    this.#save([...set]);
  }
  remove(...tokens: string[]) {
    const set = new Set(this.#tokens());
    for (const t of tokens) set.delete(t);
    this.#save([...set]);
  }
  toggle(token: string, force?: boolean): boolean {
    const has = this.contains(token);
    const next = force ?? !has;
    if (next) this.add(token);
    else this.remove(token);
    return next;
  }
}

type ListenerEntry = {
  fn: EventListenerOrEventListenerObject;
  capture: boolean;
  once: boolean;
};

class FakeElement extends FakeNode {
  tagName: string;
  localName: string;
  #attrs = new Map<string, string>();
  #listeners = new Map<string, ListenerEntry[]>();
  classList: FakeClassList;
  dataset: Record<string, string>;
  style: Record<string, string> & {
    setProperty(name: string, value: string): void;
    removeProperty(name: string): void;
  };
  hidden = false;
  open = false;
  tabIndex = -1;
  files: File[] | null = null;
  scrollLeft = 0;
  scrollTop = 0;
  clientWidth = 600;
  clientHeight = 400;
  scrollWidth = 600;
  scrollHeight = 400;
  #inputValue = "";
  #content: FakeElement | null = null;

  constructor(tag = "div") {
    super(1);
    this.localName = tag.toLowerCase();
    this.tagName = tag.toUpperCase();
    this.nodeName = this.tagName;
    if (this.localName === "template") {
      this.#content = new FakeElement("#fragment");
    }
    this.classList = new FakeClassList(this);
    this.dataset = new Proxy({} as Record<string, string>, {
      get: (_t, prop: string) => {
        const attr = `data-${prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
        return this.#attrs.get(attr);
      },
      set: (_t, prop: string, val: string) => {
        const attr = `data-${prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
        this.setAttribute(attr, String(val));
        return true;
      },
    });
    const styleMap: Record<string, string> = {};
    this.style = Object.assign(styleMap, {
      setProperty(name: string, value: string) {
        styleMap[name] = value;
      },
      removeProperty(name: string) {
        delete styleMap[name];
      },
    });
  }

  get className(): string {
    return this.getAttribute("class") ?? "";
  }
  set className(val: string) {
    this.setAttribute("class", val);
  }

  get type(): string {
    return this.getAttribute("type") ?? "";
  }
  set type(val: string) {
    this.setAttribute("type", val);
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }
  set disabled(val: boolean) {
    this.toggleAttribute("disabled", Boolean(val));
  }

  get value(): string {
    return this.#inputValue;
  }
  set value(val: string) {
    this.#inputValue = String(val ?? "");
  }

  get content(): FakeElement {
    if (!this.#content) this.#content = new FakeElement("#fragment");
    return this.#content;
  }

  get attributes(): { name: string; value: string }[] {
    return [...this.#attrs.entries()].map(([name, value]) => ({ name, value }));
  }

  get firstChild(): FakeNode | null {
    return this.childNodes[0] ?? null;
  }

  get innerHTML(): string {
    const target = this.localName === "template" ? this.content : this;
    return target.childNodes.map(serializeNode).join("");
  }

  set innerHTML(html: string) {
    const target = this.localName === "template" ? this.content : this;
    for (const c of target.childNodes) c.parentNode = null;
    target.childNodes = [];
    if (html) parseHTMLInto(html, target);
  }

  cloneNode(deep = false): FakeElement {
    const copy = new FakeElement(this.localName);
    for (const [k, v] of this.#attrs) copy.#attrs.set(k, v);
    if (deep) {
      for (const child of this.childNodes) {
        copy.appendChild(
          child instanceof FakeElement
            ? child.cloneNode(true)
            : child instanceof FakeText
              ? new FakeText(child.nodeValue ?? "")
              : new FakeComment(child.nodeValue ?? ""),
        );
      }
    }
    return copy;
  }

  getAttribute(name: string): string | null {
    return this.#attrs.get(name.toLowerCase()) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.#attrs.has(name.toLowerCase());
  }

  setAttribute(name: string, value: string) {
    const key = name.toLowerCase();
    const oldVal = this.#attrs.get(key) ?? null;
    const nextVal = String(value);
    this.#attrs.set(key, nextVal);
    if (key === "hidden") this.hidden = true;
    const self = this as unknown as {
      attributeChangedCallback?: (n: string, o: string | null, v: string | null) => void;
    };
    const ctor = this.constructor as unknown as { observedAttributes?: string[] };
    if (
      self.attributeChangedCallback &&
      ctor.observedAttributes?.includes(key) &&
      oldVal !== nextVal
    ) {
      self.attributeChangedCallback(key, oldVal, nextVal);
    }
  }

  removeAttribute(name: string) {
    const key = name.toLowerCase();
    const had = this.#attrs.has(key);
    const oldVal = this.#attrs.get(key) ?? null;
    this.#attrs.delete(key);
    if (key === "hidden") this.hidden = false;
    const self = this as unknown as {
      attributeChangedCallback?: (n: string, o: string | null, v: string | null) => void;
    };
    const ctor = this.constructor as unknown as { observedAttributes?: string[] };
    if (had && self.attributeChangedCallback && ctor.observedAttributes?.includes(key)) {
      self.attributeChangedCallback(key, oldVal, null);
    }
  }

  toggleAttribute(name: string, force?: boolean): boolean {
    const next = force ?? !this.hasAttribute(name);
    if (next) this.setAttribute(name, "");
    else this.removeAttribute(name);
    return next;
  }

  addEventListener(
    type: string,
    fn: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ) {
    const capture = typeof options === "boolean" ? options : Boolean(options?.capture);
    const once = typeof options === "object" && Boolean(options?.once);
    const list = this.#listeners.get(type) ?? [];
    list.push({ fn, capture, once });
    this.#listeners.set(type, list);
  }

  removeEventListener(
    type: string,
    fn: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ) {
    const capture = typeof options === "boolean" ? options : Boolean(options?.capture);
    const list = this.#listeners.get(type);
    if (!list) return;
    this.#listeners.set(
      type,
      list.filter((e) => e.fn !== fn || e.capture !== capture),
    );
  }

  dispatchEvent(event: Event): boolean {
    Object.defineProperty(event, "target", { configurable: true, value: this });
    const chain: FakeElement[] = [this];
    let cur = this.parentNode;
    while (cur) {
      if (cur instanceof FakeElement) chain.push(cur);
      cur = cur.parentNode;
    }
    let stopped = false;
    const origStop = event.stopPropagation.bind(event);
    event.stopPropagation = () => {
      stopped = true;
      origStop();
    };

    // Capture phase (ancestors down to target)
    for (let i = chain.length - 1; i >= 1 && !stopped; i -= 1) {
      chain[i].#invokeListeners(event, true);
    }
    // Target phase
    if (!stopped) {
      this.#invokeListeners(event, true);
      this.#invokeListeners(event, false);
    }
    // Bubble phase
    if (event.bubbles) {
      for (let i = 1; i < chain.length && !stopped; i += 1) {
        chain[i].#invokeListeners(event, false);
      }
    }
    return !event.defaultPrevented;
  }

  #invokeListeners(event: Event, capture: boolean) {
    Object.defineProperty(event, "currentTarget", { configurable: true, value: this });
    const list = [...(this.#listeners.get(event.type) ?? [])];
    for (const entry of list) {
      if (entry.capture !== capture) continue;
      if (entry.once) this.removeEventListener(event.type, entry.fn, capture);
      if (typeof entry.fn === "function") entry.fn.call(this, event);
      else entry.fn.handleEvent(event);
    }
  }

  matches(selector: string): boolean {
    if (selector === ":disabled") return this.hasAttribute("disabled");
    if (selector === ":popover-open") return this.open;
    return matchesSimpleSelector(this, selector);
  }

  closest<T extends FakeElement = FakeElement>(selector: string): T | null {
    if (this.matches(selector)) return this as unknown as T;
    let cur = this.parentElement;
    while (cur) {
      if (cur.matches(selector)) return cur as T;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelector<T extends FakeElement = FakeElement>(selector: string): T | null {
    return this.querySelectorAll<T>(selector)[0] ?? null;
  }

  querySelectorAll<T extends FakeElement = FakeElement>(selector: string): T[] {
    if (selector.startsWith(":scope > ")) {
      const sub = selector.slice(":scope > ".length).trim();
      return this.childNodes.filter(
        (n): n is T => n instanceof FakeElement && matchesSimpleSelector(n, sub),
      );
    }
    const results: T[] = [];
    const walk = (node: FakeNode) => {
      for (const child of node.childNodes) {
        if (child instanceof FakeElement) {
          if (matchesSimpleSelector(child, selector)) results.push(child as T);
          walk(child);
        }
      }
    };
    walk(this);
    return results;
  }

  getBoundingClientRect(): DOMRect {
    return {
      top: 100,
      left: 20,
      right: 520,
      bottom: 130,
      width: 500,
      height: 30,
      x: 20,
      y: 100,
      toJSON: () => ({}),
    };
  }

  getClientRects() {
    return [this.getBoundingClientRect()];
  }

  focus() {
    const prev = fakeDoc.activeElement;
    if (prev === this) return;
    fakeDoc.activeElement = this;
    if (prev instanceof FakeElement) {
      prev.dispatchEvent(new FakeFocusEvent("focusout", { bubbles: true, relatedTarget: this }));
      prev.dispatchEvent(new FakeFocusEvent("blur", { bubbles: false, relatedTarget: this }));
    }
    this.dispatchEvent(new FakeFocusEvent("focusin", { bubbles: true, relatedTarget: prev }));
    this.dispatchEvent(new FakeFocusEvent("focus", { bubbles: false, relatedTarget: prev }));
  }

  blur() {
    if (fakeDoc.activeElement !== this) return;
    fakeDoc.activeElement = fakeDoc.body;
    this.dispatchEvent(
      new FakeFocusEvent("focusout", { bubbles: true, relatedTarget: fakeDoc.body }),
    );
    this.dispatchEvent(new FakeFocusEvent("blur", { bubbles: false, relatedTarget: fakeDoc.body }));
  }

  select() {}
  click() {
    this.dispatchEvent(new Event("click", { bubbles: true, composed: true }));
  }
  showModal() {
    this.open = true;
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event("close"));
  }
  showPopover() {
    this.open = true;
  }
  hidePopover() {
    this.open = false;
  }
  reportValidity(): boolean {
    if (this.hasAttribute("required") && !this.#inputValue.trim()) return false;
    return true;
  }
  checkValidity(): boolean {
    return this.reportValidity();
  }

  attachInternals() {
    let formValue: string | null = null;
    let validityFlags: Partial<Record<keyof ValidityState, boolean>> = {};
    let validationMessage = "";
    const makeValidity = (): ValidityState => ({
      badInput: Boolean(validityFlags.badInput),
      customError: Boolean(validityFlags.customError),
      patternMismatch: Boolean(validityFlags.patternMismatch),
      rangeOverflow: Boolean(validityFlags.rangeOverflow),
      rangeUnderflow: Boolean(validityFlags.rangeUnderflow),
      stepMismatch: Boolean(validityFlags.stepMismatch),
      tooLong: Boolean(validityFlags.tooLong),
      tooShort: Boolean(validityFlags.tooShort),
      typeMismatch: Boolean(validityFlags.typeMismatch),
      valueMissing: Boolean(validityFlags.valueMissing),
      valid: Object.values(validityFlags).every((v) => !v),
    });
    return {
      role: "",
      get form() {
        return null;
      },
      get labels() {
        return [] as unknown as NodeList;
      },
      get willValidate() {
        return !this._disabled;
      },
      _disabled: false,
      get formValue() {
        return formValue;
      },
      setFormValue(val: string | null) {
        formValue = val;
      },
      setValidity(flags: Partial<Record<keyof ValidityState, boolean>>, msg?: string) {
        validityFlags = { ...flags };
        validationMessage = Object.values(flags).some(Boolean) ? (msg ?? "") : "";
      },
      get validity() {
        return makeValidity();
      },
      get validationMessage() {
        return validationMessage;
      },
      checkValidity() {
        return makeValidity().valid;
      },
      reportValidity() {
        return makeValidity().valid;
      },
    };
  }
}

class FakeFocusEvent extends Event {
  relatedTarget: EventTarget | null;
  constructor(type: string, init: { bubbles?: boolean; relatedTarget?: EventTarget | null } = {}) {
    super(type, { bubbles: init.bubbles ?? false, composed: true });
    this.relatedTarget = init.relatedTarget ?? null;
  }
}

function matchesSimpleSelector(el: FakeElement, selector: string): boolean {
  for (const rawPart of selector.split(",")) {
    const part = rawPart.trim();
    if (!part) continue;
    const tokens = part.split(/\s+/);
    const last = tokens[tokens.length - 1];
    if (!matchesSingleToken(el, last)) continue;
    if (tokens.length === 1) return true;
    // Check descendant chain
    let cur = el.parentElement;
    let idx = tokens.length - 2;
    while (cur && idx >= 0) {
      if (matchesSingleToken(cur, tokens[idx])) idx -= 1;
      cur = cur.parentElement;
    }
    if (idx < 0) return true;
  }
  return false;
}

function matchesSingleToken(el: FakeElement, token: string): boolean {
  let rest = token;
  const tagMatch = /^[a-zA-Z0-9-]+/.exec(rest);
  if (tagMatch) {
    if (el.localName !== tagMatch[0].toLowerCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }
  const attrRe = /\[([^\]=^]+)(?:(\^?=)["']?([^"'\]]*)["']?)?\]/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(rest))) {
    const attrName = m[1];
    const op = m[2];
    const expected = m[3];
    if (!op) {
      if (!el.hasAttribute(attrName)) return false;
    } else if (op === "=") {
      if (el.getAttribute(attrName) !== expected) return false;
    } else if (op === "^=") {
      if (!(el.getAttribute(attrName) ?? "").startsWith(expected)) return false;
    }
  }
  rest = rest.replace(attrRe, "");
  const classRe = /\.([a-zA-Z0-9_-]+)/g;
  while ((m = classRe.exec(rest))) {
    if (!el.classList.contains(m[1])) return false;
  }
  return true;
}

const VOID_TAGS = new Set(["input", "br", "hr", "img", "meta", "link", "source"]);

function serializeNode(node: FakeNode): string {
  if (node instanceof FakeText) return node.nodeValue ?? "";
  if (node instanceof FakeComment) return `<!--${node.nodeValue ?? ""}-->`;
  if (node instanceof FakeElement) {
    const attrs = node.attributes
      .map(({ name, value }) => (value === "" ? ` ${name}` : ` ${name}="${value}"`))
      .join("");
    if (VOID_TAGS.has(node.localName)) return `<${node.localName}${attrs}>`;
    return `<${node.localName}${attrs}>${node.childNodes.map(serializeNode).join("")}</${node.localName}>`;
  }
  return "";
}

function parseHTMLInto(html: string, parent: FakeElement) {
  const stack: FakeElement[] = [parent];
  const tokenRe = /<(\/?)([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(html))) {
    const [, closing, tag, attrStr, text] = match;
    const current = stack[stack.length - 1];
    if (text !== undefined) {
      if (text) current.appendChild(new FakeText(text));
      continue;
    }
    const lowerTag = tag.toLowerCase();
    if (closing) {
      for (let i = stack.length - 1; i >= 1; i -= 1) {
        if (stack[i].localName === lowerTag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const el = new FakeElement(lowerTag);
    const selfClosing = attrStr.trimEnd().endsWith("/") || VOID_TAGS.has(lowerTag);
    const attrRe = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`/]+)))?/g;
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(attrStr))) {
      const name = am[1];
      if (name === "/") continue;
      const val = am[2] ?? am[3] ?? am[4] ?? "";
      el.setAttribute(name, val);
    }
    current.appendChild(el);
    if (!selfClosing) stack.push(el);
  }
}

const fakeDoc = {
  readyState: "complete",
  documentElement: new FakeElement("html"),
  body: new FakeElement("body"),
  activeElement: null as FakeElement | null,
  createElement(tag: string) {
    return new FakeElement(tag);
  },
  createComment(text: string) {
    return new FakeComment(text);
  },
  createTextNode(text: string) {
    return new FakeText(text);
  },
  createDocumentFragment() {
    return new FakeElement("#fragment");
  },
  createRange() {
    return {
      setStart() {},
      setEnd() {},
    };
  },
  addEventListener() {},
  removeEventListener() {},
  getSelection() {
    return null;
  },
};
fakeDoc.documentElement.appendChild(fakeDoc.body);
fakeDoc.activeElement = fakeDoc.body;

let mobileMatches = false;
const mediaListeners = new Set<() => void>();

// Fake Squire instance controlled by tests
let lastSquire: FakeSquire | null = null;
class FakeSquire {
  _root: FakeElement;
  _html = "<p><br></p>";
  _formats = new Set<string>();
  _listeners = new Map<string, ((e: Event) => void)[]>();
  _keyHandlers = new Map<string, unknown>();

  constructor(root: FakeElement) {
    this._root = root;
  }

  getRoot() {
    return this._root;
  }

  getHTML() {
    return this._html;
  }

  setHTML(html: string) {
    this._html = html || "<p><br></p>";
    this._root.textContent = html.replace(/<[^>]+>/g, " ").trim();
  }

  bold() {
    this._formats.add("B");
    this._html = this._html.includes("<b>")
      ? this._html
      : this._html.replace(/<p>(.*?)<\/p>/, "<p><b>$1</b></p>");
    // Simulate Squire's MutationObserver microtask firing undoStateChange + input
    queueMicrotask(() => {
      this.fire("undoStateChange", { canUndo: true, canRedo: false });
      this.fire("input");
    });
  }

  hasFormat(tag: string) {
    return this._formats.has(tag.toUpperCase());
  }

  getPath() {
    return "P";
  }

  getSelection() {
    return {
      collapsed: true,
      startContainer: this._root,
      startOffset: 0,
      endContainer: this._root,
      endOffset: 0,
      commonAncestorContainer: this._root,
      cloneRange() {
        return this;
      },
      getClientRects: () => [],
      getBoundingClientRect: () => this._root.getBoundingClientRect(),
    };
  }

  setSelection() {
    return this;
  }

  focus() {
    this._root.focus();
    return this;
  }

  insertPlainText(text: string) {
    this.setHTML(`<p>${text}</p>`);
    queueMicrotask(() => {
      this.fire("undoStateChange", { canUndo: true, canRedo: false });
      this.fire("input");
    });
  }

  insertHTML(html: string) {
    this.setHTML(html);
    queueMicrotask(() => {
      this.fire("undoStateChange", { canUndo: true, canRedo: false });
      this.fire("input");
    });
  }

  insertImage(url: string, attrs?: { alt?: string }) {
    const img = new FakeElement("img");
    img.setAttribute("src", url);
    if (attrs?.alt) img.setAttribute("alt", attrs.alt);
    this._root.appendChild(img);
    this._html = `<p><img src="${url}"></p>`;
    return img;
  }

  saveUndoState() {}

  setKeyHandler(key: string, fn: unknown) {
    this._keyHandlers.set(key, fn);
  }

  addEventListener(type: string, fn: (e: Event) => void) {
    const list = this._listeners.get(type) ?? [];
    list.push(fn);
    this._listeners.set(type, list);
  }

  removeEventListener(type: string, fn: (e: Event) => void) {
    const list = this._listeners.get(type);
    if (!list) return;
    this._listeners.set(
      type,
      list.filter((f) => f !== fn),
    );
  }

  fire(type: string, detail?: unknown) {
    const evt =
      detail !== undefined ? new CustomEvent(type, { detail }) : new Event(type, { bubbles: true });
    for (const fn of this._listeners.get(type) ?? []) fn(evt);
  }

  destroy() {
    this._listeners.clear();
  }
}

vi.mock("squire-rte", () => ({
  default: function MockSquire(root: FakeElement) {
    lastSquire = new FakeSquire(root);
    return lastSquire;
  },
}));

// Install globals before importing VaniliaEditorElement
const registry = new Map<string, CustomElementConstructor>();
Object.assign(globalThis, {
  Node: FakeNode,
  Element: FakeElement,
  HTMLElement: FakeElement,
  document: fakeDoc,
  window: {
    matchMedia: () => ({
      get matches() {
        return mobileMatches;
      },
      addEventListener: (_t: string, fn: () => void) => mediaListeners.add(fn),
      removeEventListener: (_t: string, fn: () => void) => mediaListeners.delete(fn),
    }),
    visualViewport: {
      offsetTop: 0,
      offsetLeft: 0,
      width: 1440,
      height: 900,
      addEventListener() {},
      removeEventListener() {},
    },
    innerWidth: 1440,
    innerHeight: 900,
    addEventListener() {},
    removeEventListener() {},
    getSelection: () => null,
  },
  ResizeObserver: class {
    observe() {}
    disconnect() {}
  },
  requestAnimationFrame: (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  },
  cancelAnimationFrame: () => {},
  customElements: {
    get: (name: string) => registry.get(name),
    define: (name: string, ctor: CustomElementConstructor) => registry.set(name, ctor),
  },
});

let VaniliaEditorElement: typeof import("../src/vanilia-editor.js").VaniliaEditorElement;

beforeAll(async () => {
  ({ VaniliaEditorElement } = await import("../src/vanilia-editor.js"));
});

const flushMicrotasks = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

const mounted: InstanceType<typeof VaniliaEditorElement>[] = [];

function createEditor(attrs: Record<string, string> = {}) {
  const host = new VaniliaEditorElement() as unknown as FakeElement &
    InstanceType<typeof VaniliaEditorElement>;
  host.localName = "vanilia-editor";
  host.tagName = "VANILIA-EDITOR";
  for (const [k, v] of Object.entries(attrs)) host.setAttribute(k, v);
  fakeDoc.body.appendChild(host);
  host.connectedCallback();
  mounted.push(host);
  return host;
}

afterEach(() => {
  while (mounted.length) {
    const el = mounted.pop()!;
    el.disconnectedCallback();
    (el as unknown as FakeElement).remove();
  }
  mobileMatches = false;
  mediaListeners.clear();
  fakeDoc.activeElement = fakeDoc.body;
  lastSquire = null;
});

describe("VaniliaEditorElement contracts", () => {
  test("event boundary isolates internal input/change/beforeinput/submit/invalid events", async () => {
    const editor = createEditor({ value: "<p>Hello world</p>" });
    await flushMicrotasks();

    const received: { type: string; target: EventTarget | null }[] = [];
    for (const type of ["input", "change", "beforeinput", "submit", "invalid"]) {
      editor.addEventListener(type, (e) => received.push({ type: e.type, target: e.target }));
    }

    const root = (editor as unknown as FakeElement).querySelector(".ve-root")!;
    const surface = root.querySelector(".ve-surface")!;
    const findInput = root.querySelector("[data-find-input]")!;
    const hrefInput = root.querySelector('input[name="href"]')!;
    const fileInput = root.querySelector("[data-file-input]")!;
    const dialog = (editor as unknown as FakeElement).querySelector("dialog.ve-fullscreen")!;

    for (const el of [surface, findInput, hrefInput, fileInput]) {
      for (const type of ["input", "change", "beforeinput", "submit", "invalid"]) {
        el.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
      }
    }
    dialog.dispatchEvent(new Event("input", { bubbles: true, composed: true }));

    expect(received).toEqual([]);

    // Vanilia's own normalized input event exits with target === editor
    editor.setHTML("<p>Updated</p>");
    expect(received).toEqual([{ type: "input", target: editor }]);
  });

  test("contains zero nested <form>s or submit buttons and detaches all internal controls", () => {
    const editor = createEditor();
    const el = editor as unknown as FakeElement;
    expect(el.querySelectorAll("form")).toHaveLength(0);
    expect(el.querySelectorAll('button[type="submit"]')).toHaveLength(0);

    const internalControls = [...el.querySelectorAll("input"), ...el.querySelectorAll("button")];
    expect(internalControls.length).toBeGreaterThan(10);
    for (const ctrl of internalControls) {
      expect(ctrl.getAttribute("form")).toBe("ve-no-form");
    }
  });

  test("deduplicates input and ve:update per logical mutation and emits initial state on mount", async () => {
    const editor = new VaniliaEditorElement() as unknown as FakeElement &
      InstanceType<typeof VaniliaEditorElement>;
    editor.localName = "vanilia-editor";
    editor.tagName = "VANILIA-EDITOR";
    editor.setAttribute("value", "<p>One two three</p>");

    const updates: number[] = [];
    let inputs = 0;
    editor.addEventListener("input", () => (inputs += 1));
    editor.addEventListener("ve:update", (e) =>
      updates.push((e as CustomEvent<{ words: number }>).detail.words),
    );

    fakeDoc.body.appendChild(editor);
    editor.connectedCallback();
    mounted.push(editor);
    await flushMicrotasks();

    // Initial mount emits 0 input and 1 ve:update with real word count
    expect(inputs).toBe(0);
    expect(updates).toEqual([3]);

    // exec("bold") fires synchronous update + async Squire MutationObserver input/undoStateChange
    // -> deduplicated to exactly 1 input and 1 ve:update
    editor.exec("bold");
    await flushMicrotasks();
    expect(inputs).toBe(1);
    expect(updates).toHaveLength(2);

    // Idempotent value write fires 0 events
    editor.value = editor.getHTML();
    await flushMicrotasks();
    expect(inputs).toBe(1);
    expect(updates).toHaveLength(2);

    // Silent setHTML fires 0 input and 1 ve:update
    editor.setHTML("<p>Four words right here</p>", { silent: true });
    await flushMicrotasks();
    expect(inputs).toBe(1);
    expect(updates).toEqual([3, 3, 4]);
  });

  test("fires change on blur only when content changed since focus, never on internal focus shifts", async () => {
    const editor = createEditor({ value: "<p>Initial</p>" });
    await flushMicrotasks();

    let changes = 0;
    editor.addEventListener("change", () => (changes += 1));

    const el = editor as unknown as FakeElement;
    const surface = el.querySelector(".ve-surface")!;
    const findInput = el.querySelector("[data-find-input]")!;

    // Focus and blur without editing -> 0 change
    surface.focus();
    surface.blur();
    expect(changes).toBe(0);

    // Focus, edit, move focus to internal find input -> 0 change
    surface.focus();
    editor.insertText("Edited text");
    await flushMicrotasks();
    findInput.focus();
    expect(changes).toBe(0);

    // Blur outside editor -> 1 change
    findInput.blur();
    expect(changes).toBe(1);

    // Focus, edit, revert back to exact value at focus, blur -> 0 change
    surface.focus();
    editor.insertText("Temporary");
    await flushMicrotasks();
    editor.insertText("Edited text");
    await flushMicrotasks();
    surface.blur();
    expect(changes).toBe(1);
  });

  test("preserves pre-upgrade shadowed properties in connectedCallback", async () => {
    const editor = new VaniliaEditorElement() as unknown as FakeElement &
      InstanceType<typeof VaniliaEditorElement>;
    editor.localName = "vanilia-editor";
    editor.tagName = "VANILIA-EDITOR";

    // Simulate JS setting properties before customElements.define() upgraded the element
    Object.defineProperty(editor, "value", {
      value: "<p>Pre-upgrade content</p>",
      writable: true,
      enumerable: true,
      configurable: true,
    });
    Object.defineProperty(editor, "required", {
      value: true,
      writable: true,
      enumerable: true,
      configurable: true,
    });
    Object.defineProperty(editor, "name", {
      value: "notes",
      writable: true,
      enumerable: true,
      configurable: true,
    });

    fakeDoc.body.appendChild(editor);
    editor.connectedCallback();
    mounted.push(editor);
    await flushMicrotasks();

    expect(Object.prototype.hasOwnProperty.call(editor, "value")).toBe(false);
    expect(editor.value).toBe("<p>Pre-upgrade content</p>");
    expect(editor.required).toBe(true);
    expect(editor.name).toBe("notes");
  });

  test("implements standard form-control properties, readOnly, and setCustomValidity", async () => {
    const editor = createEditor({ name: "body", value: "<p>Hello</p>" });
    await flushMicrotasks();

    expect(editor.name).toBe("body");
    expect(editor.type).toBe("vanilia-editor");
    expect(editor.disabled).toBe(false);
    expect(editor.required).toBe(false);
    expect(editor.readOnly).toBe(false);
    expect(editor.willValidate).toBe(true);
    expect(Array.isArray(editor.labels)).toBe(true);

    editor.setCustomValidity("Must include summary");
    expect(editor.checkValidity()).toBe(false);
    expect(editor.validity.customError).toBe(true);
    expect(editor.validationMessage).toBe("Must include summary");

    editor.setCustomValidity("");
    expect(editor.checkValidity()).toBe(true);

    // readOnly disables editing and bars constraint validation while keeping form value
    editor.readOnly = true;
    const surface = (editor as unknown as FakeElement).querySelector(".ve-surface")!;
    expect(surface.getAttribute("contenteditable")).toBe("false");
    expect(surface.getAttribute("aria-readonly")).toBe("true");
    expect(editor.willValidate).toBe(false);
    editor.exec("bold");
    expect(editor.getHTML()).toBe("<p>Hello</p>");

    // Post-mount value attribute updates silently
    let inputs = 0;
    editor.addEventListener("input", () => (inputs += 1));
    editor.setAttribute("value", "<p>Replaced via attr</p>");
    expect(editor.getHTML()).toBe("<p>Replaced via attr</p>");
    expect(inputs).toBe(0);
  });

  test("delegates host click (from <label for>) to focus surface or open mobile-fullscreen", () => {
    const editor = createEditor({ "mobile-fullscreen": "" });
    const el = editor as unknown as FakeElement;
    const surface = el.querySelector(".ve-surface")!;
    const dialog = el.querySelector("dialog.ve-fullscreen")!;

    // Inline mode: host click focuses .ve-surface
    el.click();
    expect(fakeDoc.activeElement).toBe(surface);
    expect(dialog.open).toBe(false);

    // Mobile fullscreen mode: host click opens dialog and keeps it open across landscape rotation
    surface.blur();
    mobileMatches = true;
    el.click();
    expect(dialog.open).toBe(true);
    expect(fakeDoc.activeElement).toBe(surface);

    // Simulate portrait -> landscape media change: already-open dialog stays open
    mobileMatches = false;
    for (const listener of mediaListeners) listener();
    expect(dialog.open).toBe(true);
  });

  test("blocks image paste when image button is omitted from custom toolbar", () => {
    const editor = createEditor({ toolbar: "bold italic | link" });
    const fakeFile = new File(["x"], "shot.png", { type: "image/png" });
    lastSquire!.fire("pasteImage", {
      clipboardData: {
        items: [{ type: "image/png", getAsFile: () => fakeFile }],
      },
    });
    expect(editor.getHTML()).toBe("");
  });
});
