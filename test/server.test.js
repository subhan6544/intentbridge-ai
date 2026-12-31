import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../src/server.js';

test('HTTP workflow and safe defaults', async t => {
  const server = createAppServer({ env: {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (action, data, extra = {}) => fetch(`${base}/api/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...extra }, body: JSON.stringify(data) });
  assert.equal((await fetch(base)).status, 200);
  assert.equal((await fetch(`${base}/api/status`).then(r => r.json())).claudeConfigured, false);
  const request = 'Make my game realistic';
  assert.equal((await post('analyze', { request }).then(r => r.json())).domain, 'game');
  assert.match((await post('prompt', { request }).then(r => r.json())).prompt, /Physical behavior/);
  assert.ok((await post('review', { request, response: 'I improved lighting' }).then(r => r.json())).gapCount > 0);
  assert.equal((await post('analyze', { request: '' })).status, 400);
  assert.equal((await post('analyze', { request, mode: 'invalid' })).status, 400);
  assert.equal((await post('analyze', { request }, { Origin: 'https://other.example' })).status, 403);
  assert.equal((await fetch(`${base}/missing`)).status, 404);
});
