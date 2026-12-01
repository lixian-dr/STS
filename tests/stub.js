const els = {};
const mkEl = () => { const cl = new Set(); const e = { innerHTML: '', textContent: '', value: '', style: {}, dataset: { i: 0 }, disabled: false, offsetWidth: 1,
  classList: { add: c => cl.add(c), remove: c => cl.delete(c), toggle: (c, f) => { (f === undefined ? !cl.has(c) : f) ? cl.add(c) : cl.delete(c); }, contains: c => cl.has(c) },
  querySelectorAll: () => [], querySelector: () => null, appendChild() {}, click() {}, remove() {}, select() {}, focus() {} };
  e.previousElementSibling = { classList: { add() {}, remove() {} } }; return e; };
globalThis.document = { querySelector: s => els[s] || (els[s] = mkEl()), querySelectorAll: () => [], createElement: mkEl, body: mkEl(), addEventListener() {}, visibilityState: 'visible', execCommand() {} };
const store = new Map(); globalThis.__store = store;
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.window = globalThis; globalThis.confirm = () => true; window.scrollTo = () => {}; window.open = () => {};
globalThis.addEventListener = () => {}; globalThis.location = { protocol: 'https:', reload() { globalThis.RELOADED = true; } };
globalThis.navigator = {}; globalThis.btoa = s => Buffer.from(s, 'binary').toString('base64'); globalThis.atob = s => Buffer.from(s, 'base64').toString('binary');
const realSetInterval = setInterval; globalThis.setInterval = () => 0;
const LAST = { get html() { return els['#main'].innerHTML; } };
