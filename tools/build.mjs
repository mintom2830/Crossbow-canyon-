// Bundles src/ into dist/ (index.html + game.js). `--serve` also hosts it on :8080 and rebuilds on change.
import * as esbuild from 'esbuild';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
const html = () => { const f = (w) => fs.readFileSync(path.join(root, `node_modules/@fontsource/fredoka/files/fredoka-latin-${w}-normal.woff2`)).toString('base64'); const css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8'); const fonts = [500, 700].map((w) => `@font-face{font-family:Fredoka;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${f(w)}) format('woff2')}`).join('\n'); fs.writeFileSync(path.join(dist, 'index.html'), fs.readFileSync(path.join(root, 'src/index.html'), 'utf8').replace('/*FONTS*/', fonts).replace('/*CSS*/', css)); };
const opts = { entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'iife', target: 'es2020', outfile: path.join(dist, 'game.js'), minify: true, legalComments: 'none', loader: { '.webp': 'binary' }, logLevel: 'info', plugins: [{ name: 'html', setup(b) { b.onEnd(html); } }] };
if (process.argv.includes('--serve')) {
  const c = await esbuild.context(opts); await c.watch();
  http.createServer((q, s) => { const p = path.join(dist, q.url.split('?')[0] === '/' ? 'index.html' : path.normalize(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); } else { s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); } }); }).listen(8080, () => console.log('http://localhost:8080'));
} else await esbuild.build(opts);
