// Writes dist/: the game with its .glb models stored as base64 JSON, for hosts that will not serve .glb.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'dist'); fs.rmSync(out, { recursive: true, force: true });
for (const d of ['css', 'js', 'vendor', 'assets']) fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
for (const f of fs.readdirSync(path.join(out, 'assets')).filter(f => f.endsWith('.glb'))) { const p = path.join(out, 'assets', f); fs.writeFileSync(p.replace(/\.glb$/, '.json'), JSON.stringify({ glb: fs.readFileSync(p).toString('base64') })); fs.rmSync(p); }
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('<html lang="en">', '<html lang="en" data-models="json">'));
