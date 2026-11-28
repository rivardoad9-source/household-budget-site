// Small helpers for building the pages: an escaping template tag, element lookup, and a toast for confirmations.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

// html`...${value}...` escapes every value unless it is wrapped with raw().
export const raw = (s) => ({ __raw: String(s) });
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => {
    const piece = Array.isArray(v) ? v.map((x) => (x && x.__raw !== undefined ? x.__raw : esc(x))).join('') : v && v.__raw !== undefined ? v.__raw : esc(v);
    out += piece + strings[i + 1];
  });
  return raw(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (el.hidden = true), 2600);
}

// A progress bar whose colour says how close a spending line is to its limit.
export function bar(used, limit) {
  const p = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const tone = used > limit ? 'over' : p >= 85 ? 'near' : 'ok';
  return html`<span class="bar ${tone}" role="img" aria-label="${p}% used"><i style="width:${p}%"></i></span>`;
}
