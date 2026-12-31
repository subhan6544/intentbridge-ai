import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, generatePrompt, reviewResponse } from '../src/engine.js';
import { enhance } from '../src/claude.js';

test('game realism preserves ambiguity and asks domain-specific clarification', () => {
  const spec = analyze({ request: 'Make my 3D game more realistic' });
  assert.equal(spec.domain, 'game');
  assert.ok(spec.questions.some(q => q.id === 'realism'));
  assert.ok(spec.criteria.some(c => c.id === 'physics'));
  assert.match(spec.interpretation, /confirm/i);
});

test('other tasks fall into relevant domain or general fallback', () => {
  assert.equal(analyze({ request: 'Build an API' }).domain, 'software');
  assert.equal(analyze({ request: 'Research current best practices' }).domain, 'research');
  assert.equal(analyze({ request: 'Write an email' }).domain, 'creative');
  assert.equal(analyze({ request: 'Help me with this' }).domain, 'general');
  assert.equal(analyze({ request: 'Build an API', domain: 'general' }).domain, 'general');
});

test('prompt preserves supplied details and makes unresolved requirements explicit', () => {
  const request = 'Make my game more realistic';
  const result = generatePrompt({ request, target: 'Claude', answers: { context: 'Godot 4', goal: 'Credible collision response', realism: 'Physics only' } });
  assert.ok(result.prompt.includes(request));
  assert.match(result.prompt, /Godot 4/);
  assert.match(result.prompt, /Physics only/);
  assert.match(result.prompt, /Not specified/);
  assert.ok(!result.questions.some(q => q.id === 'goal'));
});

test('review flags missing evidence without turning keyword matches into proof', () => {
  const result = reviewResponse({ request: 'Make my game more realistic', response: 'Added lighting and shadows.' });
  assert.equal(result.findings.find(f => f.id === 'visuals').status, 'mentioned');
  assert.equal(result.findings.find(f => f.id === 'physics').status, 'not-evidenced');
  assert.match(result.limitation, /not proof/i);
  assert.match(result.followUp, /Physical behavior/);
});

test('invalid requests and invalid domains are rejected', () => {
  assert.throws(() => analyze({ request: '' }), /required/);
  assert.throws(() => analyze({ request: 'x', domain: '__proto__' }), /Unknown/);
  assert.throws(() => reviewResponse({ request: 'x' }), /required/);
});

test('optional Claude mode validates structured output and preserves local criteria', async () => {
  const env = { ANTHROPIC_API_KEY: 'test-only', ANTHROPIC_MODEL: 'fake-test-model' };
  const fetchImpl = async (url, init) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(init.headers['x-api-key'], 'test-only');
    assert.equal(JSON.parse(init.body).model, 'fake-test-model');
    return new Response(JSON.stringify({ content: [{ type: 'text', text: '{"prompt":"Improved prompt, with physics checks."}' }] }));
  };
  const result = await enhance('prompt', { request: 'Make my game realistic' }, { env, fetchImpl });
  assert.equal(result.mode, 'claude');
  assert.match(result.prompt, /physics/);
  assert.ok(result.criteria.length);
  await assert.rejects(() => enhance('prompt', { request: 'Make my game realistic' }, { env: {}, fetchImpl }), /not configured/);
  await assert.rejects(() => enhance('prompt', { request: 'Make my game realistic' }, { env, fetchImpl: async () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'not JSON' }] })) }), /valid structured JSON/);
});
