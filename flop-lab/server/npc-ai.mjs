// Flop Lab's own server: serves the game and answers its people with Claude, so the API key never reaches a browser.
//
//   cd flop-lab/server && npm install
//   ant auth login        # or: export ANTHROPIC_API_KEY=...
//   npm start             # then open http://localhost:8080
//
// The server adds a marker to the page it serves, so the game knows to ask it. The game POSTs what a person knows (who they are, how
// they feel, what's around them, what you said) to /api/npc. The server asks Claude, checks the answer against the
// game's list of allowed actions and sends back only what passed. Nothing here is stored; the key is read by the SDK
// from the environment (ANTHROPIC_API_KEY) or from an `ant auth login` profile.
import Anthropic from '@anthropic-ai/sdk';
import { createServer } from 'node:http';
import { readFileSync, createReadStream, statSync } from 'node:fs';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = normalize(join(HERE, '..'));
const PORT = +(process.env.PORT || 8080);
const HOST = process.env.HOST || '127.0.0.1';
const MODEL = process.env.NPC_MODEL || 'claude-opus-5-5';
const PER_MIN = +(process.env.NPC_PER_MIN || 20);   // questions a minute from one address
const BUSY_MAX = +(process.env.NPC_BUSY_MAX || 8);  // questions answered at once, over everyone
const BODY_MAX = 16 * 1024;

// the same prompt, action list and checks the page uses: read out of the game file itself, so the two never differ
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const block = html.match(/\/\/ <npc-brain>[\s\S]*?\/\/ <\/npc-brain>/);
if (!block) throw new Error('index.html has no <npc-brain> block');
const { NPC_ACTIONS, NPC_EMOTIONS, npcPrompt, npcCheck, npcContext } =
  new Function(block[0] + '\nreturn { NPC_ACTIONS, NPC_EMOTIONS, npcPrompt, npcCheck, npcContext };')();

// what Claude must answer with; npcCheck still checks every field, and drops what isn't on the lists
const nul = t => ({ anyOf: [{ type: t }, { type: 'null' }] });
const SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['say', 'emotion', 'action', 'target', 'remember', 'player_name', 'trust'],
  properties: {
    say: { type: 'string' },
    emotion: { type: 'string', enum: [...NPC_EMOTIONS, 'neutral'] },
    action: { type: 'string', enum: Object.keys(NPC_ACTIONS) },
    target: nul('string'), remember: nul('string'), player_name: nul('string'),
    trust: { type: 'number' },
  },
};

const client = new Anthropic();

async function ask(ctx) {
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    // if a reply is declined, the API runs it again on a fallback model within the same call
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    messages: [{ role: 'user', content: npcPrompt(ctx) }],
  });
  if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') return null;
  const text = res.content.find(b => b.type === 'text');
  if (!text) return null;
  try { return npcCheck(JSON.parse(text.text), ctx); } catch { return null; }
}

// a few questions a minute from each address, and only so many at once
const seen = new Map();
let busy = 0;
function allowed(ip) {
  const now = Date.now(), t = (seen.get(ip) || []).filter(x => now - x < 60000);
  if (t.length >= PER_MIN) { seen.set(ip, t); return false; }
  t.push(now); seen.set(ip, t);
  if (seen.size > 5000) for (const [k, v] of seen) if (!v.some(x => now - x < 60000)) seen.delete(k);
  return true;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const send = (res, code, obj) => { res.writeHead(code, { ...HEAD, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

function readBody(req) {
  return new Promise((ok, no) => {
    let n = 0; const parts = [];
    req.on('data', c => { if (n < 0) return; n += c.length; if (n > BODY_MAX) { n = -1; no(Object.assign(new Error('too big'), { code: 413 })); } else parts.push(c); });
    req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
    req.on('error', no);
  });
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/npc') {
    if (req.method === 'GET') return send(res, 200, { ok: true });
    if (req.method !== 'POST') return send(res, 405, { error: 'method' });
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'json only' });
    // the page and this server share an origin; a request from another site is refused
    const origin = req.headers.origin;
    if (origin && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) return send(res, 403, { error: 'origin' });
    const ip = req.socket.remoteAddress || '?';
    if (!allowed(ip) || busy >= BUSY_MAX) return send(res, 429, { error: 'slow down' });
    let ctx;
    try { ctx = npcContext(JSON.parse(await readBody(req))); }
    catch (e) {
      if (e.code === 413) { res.on('finish', () => req.destroy()); res.setHeader('Connection', 'close'); return send(res, 413, { error: 'too big' }); }
      return send(res, 400, { error: 'bad request' });
    }
    if (!ctx.said) return send(res, 400, { error: 'nothing said' });
    busy++;
    try { return send(res, 200, { reply: await ask(ctx) }); }
    catch (e) {
      if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'slow down' });
      if (e instanceof Anthropic.AuthenticationError) console.error('Claude: no usable credentials. Run `ant auth login`, or set ANTHROPIC_API_KEY');
      else if (e instanceof Anthropic.APIError) console.error(`Claude: error ${e.status}: ${e.message}`);
      else console.error('Claude:', e && e.message);
      return send(res, 502, { error: 'upstream' });
    } finally { busy--; }
  }
  // the game's files, and nothing outside its folder
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method' });
  let rel; try { rel = decodeURIComponent(url.pathname); } catch { return send(res, 400, { error: 'path' }); }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = normalize(join(ROOT, rel));
  if (!file.startsWith(ROOT + sep) || file.startsWith(join(ROOT, 'server') + sep) || file.startsWith(join(ROOT, 'tools') + sep) || !TYPES[extname(file)]) return send(res, 404, { error: 'not found' });
  // the game page, marked so it knows to ask this server
  if (file === join(ROOT, 'index.html')) { const page = Buffer.from(html.replace('<head>', '<head>\n<meta name="npc-server" content="1">'));
    res.writeHead(200, { ...HEAD, 'Content-Type': TYPES['.html'], 'Content-Length': page.length, 'Cache-Control': 'no-cache' }); return res.end(req.method === 'HEAD' ? undefined : page); }
  let st; try { st = statSync(file); } catch { return send(res, 404, { error: 'not found' }); }
  if (!st.isFile()) return send(res, 404, { error: 'not found' });
  res.writeHead(200, { ...HEAD, 'Content-Type': TYPES[extname(file)], 'Content-Length': st.size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}).listen(PORT, HOST, () => console.log(`Flop Lab on http://${HOST}:${PORT} (people answer with ${MODEL})`));
