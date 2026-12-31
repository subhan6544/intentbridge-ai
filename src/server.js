import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { analyze, generatePrompt, reviewResponse } from './engine.js';
import { configured, enhance } from './claude.js';

const assets = {
  '/': ['../public/index.html', 'text/html; charset=utf-8'],
  '/style.css': ['../public/style.css', 'text/css; charset=utf-8'],
  '/app.js': ['../public/app.js', 'text/javascript; charset=utf-8']
};
const actions = { analyze, prompt: generatePrompt, review: reviewResponse };
const headers = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'", 'Cache-Control': 'no-store' };

function json(res, code, data) {
  res.writeHead(code, { ...headers, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  if (!req.headers['content-type']?.toLowerCase().startsWith('application/json')) throw new TypeError('Expected application/json.');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 180000) throw new TypeError('Request body is too large.');
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new TypeError('Invalid JSON.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new TypeError('Expected a JSON object.');
  return body;
}

export function createAppServer({ env = process.env, fetchImpl = fetch } = {}) {
  return createServer(async (req, res) => {
    try {
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host || '')) return json(res, 403, { error: 'Only local connections are allowed.' });
      const base = 'http://127.0.0.1';
      const path = new URL(req.url, base).pathname;
      if (req.method === 'GET' && path === '/api/status') return json(res, 200, { claudeConfigured: configured(env) });
      if (req.method === 'GET' && Object.hasOwn(assets, path)) {
        const [file, type] = assets[path];
        res.writeHead(200, { ...headers, 'Content-Type': type });
        return res.end(await readFile(new URL(file, import.meta.url)));
      }
      const action = path.startsWith('/api/') ? path.slice(5) : '';
      if (req.method === 'POST' && Object.hasOwn(actions, action)) {
        const origin = req.headers.origin;
        if (origin && origin !== `http://${req.headers.host}`) return json(res, 403, { error: 'Cross-origin requests are not allowed.' });
        const body = await readJson(req);
        if (body.mode && !['local', 'claude'].includes(body.mode)) throw new TypeError('Unknown processing mode.');
        const data = body.mode === 'claude' ? await enhance(action, body, { env, fetchImpl }) : actions[action](body);
        return json(res, 200, data);
      }
      return json(res, 404, { error: 'Not found.' });
    } catch (error) {
      if (res.headersSent) return res.end();
      return json(res, error instanceof TypeError ? 400 : 502, { error: error instanceof TypeError ? error.message : 'Processing failed. ' + (error.message?.startsWith('Claude') ? error.message : 'Please retry.') });
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 4173);
  createAppServer().listen(port, '127.0.0.1', () => console.log(`IntentBridge AI: http://127.0.0.1:${port}`));
}
