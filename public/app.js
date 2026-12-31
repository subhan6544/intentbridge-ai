const $ = id => document.getElementById(id);
let questionList = [];
let busy = false;

async function request(action, body) {
  const res = await fetch(`/api/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

function currentInput() {
  return { request: $('request').value, domain: $('domain').value, target: $('target').value, mode: $('mode').value, answers: Object.fromEntries(questionList.map(q => [q.id, $(`answer-${q.id}`)?.value || ''])) };
}

function status(message, error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}

async function run(action, work) {
  if (busy) return;
  busy = true;
  for (const id of ['analyze', 'generate', 'review']) $(id).disabled = true;
  status(action);
  try { await work(); }
  catch (err) { status(err.message, true); }
  finally { busy = false; for (const id of ['analyze', 'generate', 'review']) $(id).disabled = false; }
}

function make(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function resetResults() {
  $('clarification').hidden = true;
  $('initial').hidden = false;
  $('prompt-output').hidden = true;
  $('prompt-output').textContent = '';
  $('copy-prompt').disabled = true;
  $('checklist').hidden = true;
  $('review-result').hidden = true;
  $('questions').replaceChildren();
  questionList = [];
  status('');
}

$('request').addEventListener('input', resetResults);
$('domain').addEventListener('change', resetResults);
$('target').addEventListener('change', () => { $('prompt-output').hidden = true; $('initial').hidden = false; $('copy-prompt').disabled = true; });
$('mode').addEventListener('change', () => {
  resetResults();
  $('mode-note').textContent = $('mode').value === 'claude' ? 'Claude mode sends your request, answers and response to Anthropic when you run an action. API charges may apply. Do not include secrets.' : 'Local mode uses deterministic templates. Your requests stay on this machine.';
});
$('example').addEventListener('click', () => {
  $('request').value = 'I am building a 3D game. Make the movement, collisions and environment feel more realistic, like the real world.';
  $('domain').value = 'auto'; resetResults(); $('request').focus();
});

$('analyze').addEventListener('click', () => run('Understanding your request…', async () => {
  resetResults();
  const result = await request('analyze', currentInput());
  $('interpretation').textContent = result.aiAnalysis || result.interpretation;
  questionList = result.questions;
  const questions = $('questions');
  for (const q of questionList) {
    const wrap = make('div', '', 'question');
    const label = make('label', q.label); label.htmlFor = `answer-${q.id}`;
    const help = make('p', q.question, 'muted');
    const input = make('textarea'); input.id = label.htmlFor; input.rows = 2; input.maxLength = 4000; input.placeholder = 'Optional — leave blank to keep this unresolved';
    wrap.append(label, help, input); questions.append(wrap);
  }
  $('clarification').hidden = false;
  status('Request analyzed. Answer what you know; unanswered fields will stay explicit.');
}));

$('generate').addEventListener('click', () => run('Generating your prompt…', async () => {
  const result = await request('prompt', currentInput());
  $('prompt-output').textContent = result.prompt;
  $('initial').hidden = true; $('prompt-output').hidden = false; $('copy-prompt').disabled = false;
  $('criteria').replaceChildren(...result.criteria.map(c => make('li', c.title)));
  $('checklist').hidden = false;
  status(`Prompt generated using ${result.mode === 'claude' ? 'Claude' : 'local templates'}.`);
}));

$('review').addEventListener('click', () => run('Reviewing the supplied response…', async () => {
  const result = await request('review', { ...currentInput(), response: $('response').value });
  $('limitation').textContent = result.limitation;
  $('findings').replaceChildren(...result.findings.map(f => {
    const row = make('div', '', 'finding');
    const info = make('div'); info.append(make('strong', f.title), make('p', f.evidence.length ? `Terms found: ${f.evidence.join(', ')}` : 'No matching terms in the supplied response.'));
    row.append(info, make('span', f.status === 'mentioned' ? 'Mentioned' : 'Not evidenced', `tag${f.status === 'mentioned' ? '' : ' missing'}`)); return row;
  }));
  $('ai-review').replaceChildren(); $('ai-review').hidden = !result.aiAnalysis;
  if (result.aiAnalysis) $('ai-review').append(make('h3', 'Claude assessment'), make('pre', result.aiAnalysis));
  $('follow-up').textContent = result.followUp;
  $('review-result').hidden = false;
  status('Review completed. Verify actual work and test results independently.');
}));

async function copy(id) {
  const value = $(id).textContent;
  if (!value) return;
  try { await navigator.clipboard.writeText(value); status('Copied to clipboard.'); }
  catch { status('Clipboard access failed. Select the text and copy manually.', true); }
}
$('copy-prompt').addEventListener('click', () => copy('prompt-output'));
$('copy-follow-up').addEventListener('click', () => copy('follow-up'));
fetch('/api/status').then(r => r.json()).then(data => {
  if (data.claudeConfigured) { $('mode').options[1].disabled = false; $('mode').options[1].textContent = 'Claude · API'; }
}).catch(() => status('Could not check server status. Local mode may be unavailable.', true));
