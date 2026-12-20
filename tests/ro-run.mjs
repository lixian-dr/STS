// Read-only mode tests (Innovista Shule Phase 4):  node tests/ro-run.mjs
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const dir = new URL('.', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');
const html = read('../index.html'), app = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
vm.runInThisContext([read('stub.js'), app, read('mock-supabase.js'), read('readonly-tests.js')].join('\n'), { filename: 'readonly-tests.js' });
