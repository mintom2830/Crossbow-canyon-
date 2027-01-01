// Opens the game in a real browser for the tests that play it. Used by smoke.mjs and weapons.mjs, which both take [folder]
// Needs Playwright with Chromium. Time is stepped by hand so the result does not depend on how fast this machine renders.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
export const part = process.argv[3]; process.argv[3] = process.argv[2] ?? '.'; process.argv[2] = '0'; export const { server } = await import('../serve.mjs'); await new Promise(r => server.listening ? r() : server.once('listening', r));
export const errors = [], results = []; export const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? '  ' + extra : ''}`); };
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
export const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('requestfailed', r => errors.push('failed ' + r.url())); p.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.status() + ' ' + r.url()); });
await p.addInitScript(() => { const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => window.__hold ? (window.__f = f) : f(t)); });
await p.goto(`http://127.0.0.1:${server.address().port}/index.html`); await p.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 60000 });
await p.evaluate(() => { window.__hold = true; __game.noAdapt = true; __game.setQuality('low'); window.adv = s => { for (let i = 0; i < Math.round(s * 60); i++) __game.tick(1 / 60); __game.draw(); }; }); await p.waitForTimeout(1200);
export const adv = s => p.evaluate(s => adv(s), s), G = f => p.evaluate(f), until = (f, max = 60) => p.evaluate(([f, max]) => { const g = new Function('return ' + f); let t = 0; while (!g() && t < max * 60) { __game.tick(1 / 60); t++; } __game.draw(); return !!g(); }, [f, max]);
export const press = n => p.getByRole('button', { name: n, exact: true }).click(), state = s => p.waitForFunction(s => __game.state === s, s, { polling: 100, timeout: 60000 });
/** a finger-print of the picture, and how bright it is */
export const look = () => p.evaluate(() => { const r = __game.r, g = r.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, d = new Uint8Array(w * h * 4); __game.draw(); __game.draw(); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d); let s = 0, l = 0; for (let k = 0; k < d.length; k += 4) { l += d[k] + d[k + 1] + d[k + 2]; s = (s * 31 + d[k] + d[k + 1] * 3 + d[k + 2] * 7) % 1000000007; } return { s, light: l / (d.length / 4 * 3) }; });
export async function finish() { check('no page, shader or network errors', errors.length === 0, errors.slice(0, 5).join(' | ').slice(0, 900)); await b.close(); server.close(); console.log(`${results.filter(Boolean).length}/${results.length} passed`); process.exit(results.every(Boolean) ? 0 : 1); }
