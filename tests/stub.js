const els = {};
const mkEl = () => { const cl = new Set(); const e = { innerHTML: '', textContent: '', value: '', style: {}, dataset: { i: 0 }, disabled: false, offsetWidth: 1,
  classList: { add: c => cl.add(c), remove: c => cl.delete(c), toggle: (c, f) => { (f === undefined ? !cl.has(c) : f) ? cl.add(c) : cl.delete(c); }, contains: c => cl.has(c) },
  querySelectorAll: () => [], querySelector: () => null, insertAdjacentHTML(w, h) { this.innerHTML = w === 'afterbegin' ? h + this.innerHTML : this.innerHTML + h; }, appendChild() {}, click() {}, remove() {}, select() {}, focus() {} };
  e.previousElementSibling = { classList: { add() {}, remove() {} } }; return e; };
globalThis.document = { querySelector: s => els[s] || (els[s] = mkEl()), querySelectorAll: () => [], createElement: mkEl, body: mkEl(), addEventListener() {}, visibilityState: 'visible', execCommand() {} };
globalThis.__store = new Map();
globalThis.localStorage = { getItem: k => __store.has(k) ? __store.get(k) : null, setItem: (k, v) => __store.set(k, String(v)), removeItem: k => __store.delete(k) };
globalThis.window = globalThis; globalThis.confirm = () => true; window.scrollTo = () => {}; window.open = () => {};
globalThis.addEventListener = () => {}; globalThis.location = { protocol: 'https:', origin: 'https://sts.test', pathname: '/', search: '', hash: '', reload() { globalThis.RELOADED = true; } }; globalThis.history = { replaceState() { location.hash = ''; } };
globalThis.navigator = {}; globalThis.btoa = s => Buffer.from(s, 'binary').toString('base64'); globalThis.atob = s => Buffer.from(s, 'base64').toString('binary');
const realSetInterval = setInterval; globalThis.setInterval = () => 0;
const LAST = { get html() { return els['#main'].innerHTML; } };
