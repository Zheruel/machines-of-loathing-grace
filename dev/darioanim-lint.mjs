import { rolldown } from 'rolldown'; import path from 'path'; import os from 'os'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), b = await rolldown({ input: path.join(here, 'darioanim-lint.ts'), logLevel: 'silent', cwd: path.join(here, '..') }), out = path.join(os.tmpdir(), 'darioanim-lint.' + process.pid + '.mjs'); await b.write({ file: out, format: 'esm' });
const [w = '1', ...only] = process.argv.slice(2); (await import(pathToFileURL(out).href)).lint(+w, only); (await import('fs')).unlinkSync(out);
