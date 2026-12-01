// Runs all tests against the real index.html:  node tests/run.mjs
// (needs Node.js 20 or newer; no packages to install)
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const dir = new URL('.', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');
const html = read('../index.html'), app = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
vm.runInThisContext([read('stub.js'), app, read('calc-tests.js'), read('security-tests.js')].join('\n;\n'), { filename: 'all-tests.js' });
