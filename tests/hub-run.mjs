// Innovista Shule tests: STS as served at /sts/ on innovista-shule.vercel.app.  node tests/hub-run.mjs
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const dir = new URL('.', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');
const html = read('../index.html'), app = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
vm.runInThisContext([read('stub.js'), "location.pathname = '/sts/';", app, read('mock-supabase.js'), read('hub-tests.js')].join('\n'), { filename: 'hub-tests.js' });
