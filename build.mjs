// Bundles src/boot.js (the game, three.js and the Meshy models in assets/models/) into a single
// self-contained index.html, so the game opens straight from the file with no server or internet needed.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

// the sound renderer's worker thread (src/synthworker.js), carried inside the game as a string
const worker = await build({ entryPoints: ['src/synthworker.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false });
const result = await build({
  entryPoints: ['src/boot.js'],
  define: { __SYNTH_WORKER__: JSON.stringify(worker.outputFiles[0].text) },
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

// the two fonts (Fredoka and Gaegu, SIL Open Font License), carried inside the page too: no font server to reach,
// so the text looks right offline and appears at once
const FONTS = [['Fredoka', 500, '@fontsource/fredoka/files/fredoka-latin-500-normal.woff2'], ['Fredoka', 600, '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2'],
  ['Fredoka', 700, '@fontsource/fredoka/files/fredoka-latin-700-normal.woff2'], ['Gaegu', 700, '@fontsource/gaegu/files/gaegu-latin-700-normal.woff2']];
const fontCss = "/* Fredoka and Gaegu: SIL Open Font License 1.1 */\n" + FONTS.map(([family, weight, file]) => `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;`
  + `src:url(data:font/woff2;base64,${readFileSync('node_modules/' + file).toString('base64')}) format("woff2")}`).join('\n');

const html = readFileSync('src/template.html', 'utf8')
  .replace('<!--FONTS-->', () => `<style id="fonts">\n${fontCss}\n</style>`)
  .replace('<!--GAME-->', () => `<script>\n${js}</script>`);
if (/https?:\/\/fonts\./.test(html)) throw new Error('The page still loads fonts from the internet.');
writeFileSync('index.html', html);
console.log(`index.html written (${(html.length / 1024).toFixed(0)} KB)`);
