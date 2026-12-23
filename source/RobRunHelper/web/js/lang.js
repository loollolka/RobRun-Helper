// The language of the interface. It is read once, before anything else: changing it loads the page again.
export const host = globalThis.window?.chrome?.webview || null;
export const KEY = 'robrun-helper';
/** The saved marks: the window puts them into state.js, a plain browser page keeps them itself. */
export function stored() {
  try { return JSON.parse(host ? window.__STATE__ || 'null' : globalThis.window ? localStorage.getItem(KEY) : 'null'); } catch { return null; }
}
export const LANG = stored()?.lang === 'ru' ? 'ru' : 'en';
/** Both texts stand next to each other in the code: tr('English', 'Russian'). */
export const tr = (en, ru) => LANG === 'ru' ? ru : en;
