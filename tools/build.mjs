// Bundles src/ into dist/index.html + dist/game.js.  --serve watches and serves on :8080
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), at = (...p) => path.join(root, ...p);
export const options = { bundle: true, format: 'iife', target: 'es2022', legalComments: 'none', logLevel: 'warning', loader: { '.webp': 'dataurl' }, absWorkingDir: root, entryPoints: [at('src/main.js')], outfile: at('dist/game.js') };
export function html() {
  const font = (f) => fs.readFileSync(at('node_modules', f)).toString('base64');
  const faces = [['Paytone One', '400', '@fontsource/paytone-one/files/paytone-one-latin-400-normal.woff2'], ['Fredoka', '700', '@fontsource/fredoka/files/fredoka-latin-700-normal.woff2'], ['Nunito', '200 1000', '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2']]
    .map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${font(f)}) format("woff2")}`).join('\n');
  return fs.readFileSync(at('src/index.html'), 'utf8').replace('/*FONTS*/', () => faces).replace('/*CSS*/', () => fs.readFileSync(at('src/style.css'), 'utf8'));
}
/** the animals and pets travel beside the game, one file each */
const animals = () => { for (const k of ['animals', 'pets']) if (fs.existsSync(at('src/' + k))) fs.cpSync(at('src/' + k), at('dist/' + k), { recursive: true }); };
export async function build(extra = {}) { fs.mkdirSync(at('dist'), { recursive: true }); animals(); fs.writeFileSync(at('dist/index.html'), html()); return esbuild.build({ ...options, minify: true, ...extra }); }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--serve')) { fs.mkdirSync(at('dist'), { recursive: true }); animals(); fs.writeFileSync(at('dist/index.html'), html()); const c = await esbuild.context({ ...options, sourcemap: 'inline' }); await c.watch(); const s = await c.serve({ servedir: at('dist'), port: 8080 }); console.log('http://localhost:' + s.port); }
  else { await build(); for (const f of ['index.html', 'game.js']) console.log(f, (fs.statSync(at('dist', f)).size / 1024).toFixed(0) + ' KB'); }
}
