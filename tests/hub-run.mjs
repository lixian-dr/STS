// Innovista Shule tests: STS as served at /sts/ on innovista-shule.vercel.app.  node tests/hub-run.mjs
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const dir = new URL('.', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');
const html = read('../index.html'), app = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
vm.runInThisContext([read('stub.js'), "location.pathname = '/sts/'; globalThis.innerWidth = 1280; { const ids = {}; document.getElementById = id => ids[id] || null; document.body.appendChild = el => { if (el.id) ids[el.id] = el; }; const mk = document.createElement; document.createElement = () => Object.assign(mk(), { setAttribute(k, v) { this[k] = v; }, appendChild() {} }); }", app, 'READ_ONLY = false;', read('mock-supabase.js'), read('hub-tests.js')].join('\n'), { filename: 'hub-tests.js' });
