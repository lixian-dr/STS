// Runs all tests against the real index.html:  node tests/run.mjs   (Node.js 20+, nothing to install)
// Uses a stand-in Supabase server (tests/mock-supabase.js) with the same rules as the real database.
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const dir = new URL('.', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');
const html = read('../index.html'), app = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
const inline = f => read(f).replace(/^\(async \(\) => \{$/m, 'await (async () => {').replace(/^\}\)\(\)\.catch\(e => \{ console\.log\('SEC ERROR', e\); process\.exit\(1\); \}\);$/m, '})();');
vm.runInThisContext([read('stub.js'), app, 'READ_ONLY = false;', read('mock-supabase.js'), read('calc-tests.js'), ';(async () => {', inline('security-tests.js'), inline('cloud-tests.js'), '})();'].join('\n'), { filename: 'all-tests.js' });
