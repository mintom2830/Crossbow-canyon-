// Bundles src/ into dist/index.html + dist/game.js.  --serve watches and serves on :8080
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const at = (...p) => path.join(root, ...p);
export const options = {
  bundle: true, format: 'iife', target: 'es2022', legalComments: 'none', logLevel: 'warning', absWorkingDir: root,
  loader: { '.bin': 'binary', '.webp': 'dataurl', '.woff2': 'dataurl' },
};
export async function html() {
  const font = (f) => fs.readFileSync(at('node_modules', f)).toString('base64');
  const faces = [
    ['Fredoka', '500 600', '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2'],
    ['Figtree', '300 900', '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2'],
  ].map(([n, w, f]) => `@font-face{font-family:${n};font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${font(f)}) format("woff2")}`).join('\n');
  const css = fs.readdirSync(at('src')).filter((f) => f.endsWith('.css')).sort().map((f) => fs.readFileSync(at('src', f), 'utf8')).join('\n');
  return fs.readFileSync(at('src/index.html'), 'utf8').replace('/*FONTS*/', () => faces).replace('/*CSS*/', () => css);
}
/** photographs stay files of their own and load when needed */
export function files() {
  fs.mkdirSync(at('dist/wear'), { recursive: true });
  for (const f of fs.readdirSync(at('assets/wear'))) fs.copyFileSync(at('assets/wear', f), at('dist/wear', f));
  for (const f of ['rack.webp', 'rackh.png', 'goods.webp', 'light.webp', 'posters.webp', 'banner.webp', 'crowd.webp']) fs.copyFileSync(at('assets', f), at('dist', f));
}
export async function build(extra = {}) {
  files();
  await esbuild.build({ ...options, entryPoints: [at('src/main.js')], outfile: at('dist/game.js'), minify: true, ...extra });
  fs.writeFileSync(at('dist/index.html'), await html());
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--serve')) {
    files();
    fs.writeFileSync(at('dist/index.html'), await html());
    const ctx = await esbuild.context({ ...options, entryPoints: [at('src/main.js')], outfile: at('dist/game.js'), sourcemap: 'inline' });
    await ctx.watch();
    const s = await ctx.serve({ servedir: at('dist'), port: 8080 });
    console.log('http://localhost:' + s.port);
  } else {
    await build();
    for (const f of ['index.html', 'game.js']) console.log(f, (fs.statSync(at('dist', f)).size / 1024).toFixed(0) + ' KB');
  }
}
