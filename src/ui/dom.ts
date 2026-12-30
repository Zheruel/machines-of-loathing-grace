/** tiny DOM helpers: create, and write only when a value changes */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: Element | null, html?: string) {
  const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; parent?.appendChild(e); return e;
}
const memo = new WeakMap<Element, Record<string, unknown>>();
function changed(e: Element, k: string, v: unknown) { let m = memo.get(e); if (!m) memo.set(e, m = {}); if (m[k] === v) return false; m[k] = v; return true; }
export const text = (e: Element, v: string) => { if (changed(e, 'text', v)) e.textContent = v; };
export const style = (e: HTMLElement | SVGElement, k: string, v: string) => { if (changed(e, 's' + k, v)) e.style.setProperty(k, v); };
export const attr = (e: Element, k: string, v: string) => { if (changed(e, 'a' + k, v)) e.setAttribute(k, v); };
export const toggle = (e: Element, c: string, v: boolean) => { if (changed(e, 'c' + c, v)) e.classList.toggle(c, v); };
/** restart a CSS animation class */
export const replay = (e: Element, c: string) => { e.classList.remove(c); void (e as HTMLElement).offsetWidth; e.classList.add(c); };
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
