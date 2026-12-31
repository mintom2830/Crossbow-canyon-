// Tiny static server for local play: node serve.mjs [port] [folder]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, process.argv[3] ?? '.'), port = +(process.argv[2] ?? 8080), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
export const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)), p = f.endsWith(path.sep) ? f + 'index.html' : f;
  if (p !== root && !p.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
  fs.readFile(p, (e, d) => e ? r.writeHead(404).end('Not found') : r.writeHead(200, { 'content-type': T[path.extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(d));
}).listen(port, '127.0.0.1', () => console.log(`Final Bell: http://127.0.0.1:${server.address().port}/`));
