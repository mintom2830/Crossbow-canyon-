// Bundles src/boot.js (the game, three.js and the Meshy models in assets/models/) into a single
// self-contained index.html, so the game opens straight from the file with no server or internet needed.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const result = await build({
  entryPoints: ['src/boot.js'],
  loader: { '.glb': 'binary' },
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  legalComments: 'eof',
  write: false,
});
const js = result.outputFiles[0].text;
if (/<\/script|<!--/i.test(js)) throw new Error('Bundle contains text that would break an inline <script>.');

const html = readFileSync('src/template.html', 'utf8').replace('<!--GAME-->', () => `<script>\n${js}</script>`);
writeFileSync('index.html', html);
console.log(`index.html written (${(html.length / 1024).toFixed(0)} KB)`);
