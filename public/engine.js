import { profiles } from './profiles.js';

export const domains = profiles;
export const targets = ['Any AI assistant', 'Claude', 'ChatGPT', 'Gemini', 'Coding agent'];
export const lengths = ['Concise', 'Balanced', 'Detailed'];
export const fields = {
  goal: 'Desired outcome', context: 'Context', constraints: 'Constraints',
  success: 'Acceptance criteria', realism: 'Realism scope'
};

function clean(value, label, limit, required = false) {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string' || (required && !value.trim())) throw new TypeError(label + ' is required.');
  if (value.length > limit) throw new TypeError(label + ' is too long (maximum ' + limit + ' characters).');
  return value.replace(/\r\n?/g, '\n').trim();
}

export function detect(request, context = '') {
  const classify = text => {
    if (/^(?:please\s+)?(?:teach|explain|help me learn|quiz me)\b/i.test(text)) return 'learning';
    if (/\b(?:email|essay|article|newsletter|blog post|cover letter|speech|story)\b/i.test(text)) return 'creative';
    if (/\b(?:csv|spreadsheet|dataset)\b/i.test(text)) return 'data';
    return ['game','software','design','learning','research','data','creative']
      .find(id => profiles[id].detect.test(text));
  };
  return classify(request) || classify(context) || 'general';
}

const common = {
  game: ['verification', 'Validation scenarios', 'Describe a repeatable playtest and report only measurements you actually observed.', 'test|playtest|benchmark|validation|tested|fps|frame rate'],
  software: ['tests', 'Verification and regression', 'Include a reproducible check and distinguish executed tests from proposed tests.', 'test|tested|regression|verify|assert|checked'],
  creative: ['deliverable', 'Finished copy', 'Return the finished text in the requested format without a preamble.', 'draft|subject|hi|dear|hello|welcome'],
  research: ['synthesis', 'Findings', 'Summarize the findings and explain what the evidence leaves unresolved.', 'findings|conclusion|summary|evidence|results'],
  data: ['method', 'Reproducibility', 'Show the method. If data is unavailable, request it before giving numerical results.', 'method|formula|calculation|query|calculated'],
  design: ['format', 'Output format', 'Specify the output size and medium, preserving any supplied dimensions.', 'px|size|dimension|aspect ratio|resolution|format'],
  learning: ['check', 'Check understanding', 'End with one question that tests understanding of the core idea.', 'question|why|what|how|try'],
  general: ['success', 'Success criteria', 'Give one practical way to check that the result meets the goal.', 'check|verify|measure|criteria|test']
};

const norm = text => text.toLowerCase().replace(/[’]/g, "'").replace(/(\d)(ms|fps|px|kb|mb|gb|hz)\b/g,'$1 $2');
const words = text => norm(text).match(/[\p{L}\p{N}]+(?:\.\d+)?/gu) || [];
const singular = s => s.length > 4 ? s.replace(/ies$/, 'y').replace(/(?<!s)s$/, '') : s;
const phrases = text => ' ' + words(text).map(singular).join(' ') + ' ';
const includesTerm = (tokens, term) => tokens.includes(phrases(term));
const stop = new Set('a an and the use using should must of to are this that in as by have with for be at it my its on from keep only without no do not please needs need all than under over less more within below above'.split(' '));

function inferFocus(options, text) {
  const positive = text.split(/[,;.!?\n]|\bbut\b/i)
    .filter(s => !/\b(?:avoid|without|no|exclude|ignore|except|do not|don't|unchanged)\b/i.test(s)).join(' ');
  const tokens = phrases(positive);
  return options.filter(o => [o.name, ...o.terms].some(t => includesTerm(tokens, t))).map(o => o.id);
}

function requirements(answers) {
  const rows = ['goal','constraints','success','realism'].flatMap(key =>
    answers[key].split(/\n/).map(line => line.replace(/^\s*[-*•]\s+/, '').trim()).filter(Boolean));
  const unique = [...new Set(rows)];
  if (unique.length > 32) throw new TypeError('Use up to 32 separate requirement lines.');
  return unique;
}

function getChecks(key, selected, answers, request) {
  const profile = profiles[key];
  let options = profile.options.filter(o => selected.includes(o.id));
  const driving = key === 'game' && /\b(?:driving|racing|car|vehicle|drift|truck)\b/i.test(request + ' ' + answers.context);
  if (driving) options = options.map(o => o.id !== 'physics' ? o : {
    ...o, terms:[...o.terms,'tire grip','tyre grip','weight transfer','brake','road surface'],
    action: 'Tune tire grip, braking and weight transfer against a real car reference. Account for mass, speed and road surface when resolving collisions.',
    check: 'Brake from the same speed on dry and wet roads. Compare stopping distance, then repeat at two frame rates to check consistency.'
  });
  const items = options.map(o => ({ id:o.id, title:o.title, instruction:o.action, check:o.check, terms:o.terms }));
  const [id,title,instruction,terms] = common[key];
  items.push({id,title,instruction,terms:terms.split('|')});
  return [...requirements(answers).map((line,i) => ({
    id:'requirement-' + i, title:line, instruction:line, explicit:true,
    terms:[...new Set(words(line).filter(w => !stop.has(w)))]
  })), ...items];
}

export function analyze(input = {}) {
  const request = clean(input.request, 'Request', 8000, true);
  const raw = input.answers ?? {};
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Expected named answers.');
  const answers = Object.fromEntries(Object.entries(fields).map(([id,label]) =>
    [id, clean(raw[id],label,4000)]));
  const key = !input.domain || input.domain === 'auto' ? detect(request,answers.context) : input.domain;
  if (typeof key !== 'string' || !Object.hasOwn(profiles,key)) throw new TypeError('Unknown task category.');
  const profile = profiles[key];
  const target = input.target ?? targets[0];
  const length = input.length ?? 'Balanced';
  if (!targets.includes(target) || !lengths.includes(length)) throw new TypeError('Unknown target or detail level.');
  const realism = key === 'game' && /\b(?:realis\w+|real[ -](?:world|life)|lifelike|believable)\b/i.test(request);
  const inferred = inferFocus(profile.options, answers.realism || request);
  const focus = input.focus ?? inferred;
  if (!Array.isArray(focus) || focus.some(id => !profile.options.some(o => o.id === id))) {
    throw new TypeError('Select a focus from this task category.');
  }
  const selected = [...new Set(focus)];
  const questions = [];
  const ask = (id,question) => questions.push({id, question, label:fields[id] || 'Focus'});
  if (!selected.length && !answers.realism) ask(realism ? 'realism' : 'focus', realism ? 'What should feel more realistic?' : profile.question);
  if (!answers.context) ask('context',profile.context);
  if (!answers.goal && (key === 'general' || request.length < 16)) ask('goal','What should the finished result look like?');
  if (!answers.constraints && (length === 'Detailed' || answers.realism)) ask('constraints','What should stay unchanged or remain within a limit?');
  if (!answers.success && !selected.length) ask('success','How will you decide the result is ready?');
  const suggested = !selected.length && !answers.realism;
  // API clients without a selection receive candidate checks. The UI starts with a choice.
  const candidates = suggested ? profile.options.map(o => o.id) : selected;
  const criteria = getChecks(key, candidates, answers, request).map(c =>
    suggested && c.check ? {...c, optional:true} : c);
  const names = profile.options.filter(o => selected.includes(o.id)).map(o => o.name);
  return { request, domain:key, label:profile.label, answers, focus:selected, target, length, questions, criteria,
    interpretation: names.length ? 'Focus on ' + names.join(', ') + '.' :
      'Confirm the intended outcome before choosing an approach. ' + (questions[0]?.question || ''),
    mode:'local' };
}

const escapeXML = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const bullets = items => items.map(i => '- ' + i).join('\n');
export function generatePrompt(input) {
  const spec = analyze(input);
  const { request, domain, answers, target, length, criteria, questions } = spec;
  const concise = length === 'Concise';
  const detailed = length === 'Detailed';
  const sections = [];
  const add = (heading, text) => { if (text) sections.push({heading,text}); };
  add('Task', request);
  const details = Object.entries(fields).filter(([id]) => answers[id])
    .map(([id,label]) => label + ': ' + answers[id]);
  add('Requirements',details.join('\n'));
  const options = criteria.filter(c => c.check && !c.optional);
  if (options.length) add('Approach',bullets(options.map(c => c.instruction)));
  const open = questions.filter(q => (detailed || (answers.realism && q.id === 'constraints') || ['focus','realism','goal'].includes(q.id) ||
    (!concise && !answers.context && !options.length && q.id === 'context')));
  if (open.length) {
    const list = open.slice(0, concise ? 1 : 3).map(q =>
      ['focus','realism'].includes(q.id) ? q.question + ' Options include ' +
        criteria.filter(c => c.optional).map(c => c.title).join(', ') + '.' : q.question);
    add('Clarify first', 'Not specified. Ask only if the answer would change the result.\n' + bullets(list));
  }
  const checks = options.map(c => c.check);
  const commonCheck = criteria.find(c => !c.explicit && !c.check);
  if (!concise || !checks.length) checks.push(commonCheck.instruction);
  if (detailed && (answers.success || answers.constraints)) checks.push('Check each stated constraint against the result and identify anything you could not verify.');
  add(domain === 'creative' ? 'Final edit' : 'Quality checks', bullets(checks));
  const guidance = {
    Claude: 'Keep the deliverable separate from any assumptions or open questions.',
    ChatGPT: 'Lead with the requested result. Use short headings only where they improve readability.',
    Gemini: 'Use the supplied context first. Identify any missing source material before relying on it.',
    'Coding agent': 'Inspect the existing project first. Apply a focused patch, run relevant checks and report changed files and actual results.'
  };
  const output = [guidance[target]];
  if (detailed) output.push('Work as a ' + profiles[domain].role + '. Explain important trade-offs and make any remaining decisions explicit.');
  add('Delivery', output.filter(Boolean).join(' '));
  const prompt = sections.map(({heading,text}) => {
    const tag = heading.toLowerCase().replaceAll(' ','_');
    if (target === 'Claude') return '<' + tag + '>\n' + escapeXML(text) + '\n</' + tag + '>';
    return (concise ? heading + ': ' : '## ' + heading + '\n') + text;
  }).join('\n\n');
  return { ...spec, prompt, sections };
}

const negative = /\b(?:no|never|cannot|can't|couldn't|didn't|doesn't|wasn't|weren't|haven't|unable|without|not(?! only)|missing|unverified|untested|failed|omitted|skipped|todo|pending|not yet|won't|unimplemented)\b/i;
const planned = /\b(?:will|would|could|should|plan(?:ned)?|propose|intend|later|next|might|to do|needs? to|going to)\b/i;
function assess(criterion, lines, wordCount) {
  const cap = criterion.explicit && criterion.title.match(/^(?:under|fewer than|less than|max(?:imum)?(?: of)?|at most|no more than)\s+(\d+)\s+words?\.?$/i);
  if (cap) {
    const strict = /^(under|fewer|less)/i.test(cap[0]);
    const fits = strict ? wordCount < Number(cap[1]) : wordCount <= Number(cap[1]);
    return { ...criterion, status:fits ? 'within-limit' : 'over-limit', evidence:[],
      excerpt:wordCount + ' words counted in the entire pasted reply.' };
  }
  const required = criterion.terms;
  const numbers = required.filter(w => /^\d/.test(w));
  const matches = [];
  for (const line of lines) {
    const evidence = required.filter(term => criterion.explicit ?
      line.words.has(singular(term)) : includesTerm(line.tokens,term));
    if (!evidence.length) continue;
    if (criterion.explicit && !evidence.some(w => !/^\d/.test(w)) && required.some(w => !/^\d/.test(w))) continue;
    const partial = criterion.explicit && (evidence.length < Math.ceil(required.length * 0.6) ||
      numbers.some(n => !evidence.includes(n)));
    const negated = negative.test(norm(line.text));
    const forbidden = criterion.explicit && negative.test(norm(criterion.title));
    const status = forbidden || negated ? 'check-context' : planned.test(line.text) ? 'planned' : partial ? 'partial' : 'mentioned';
    matches.push({ status, evidence, excerpt:line.text, line:line.number });
  }
  // Keep a negative statement visible even if a later sentence claims completion.
  const best = matches.find(m => m.status === 'check-context') ||
    matches.find(m => m.status === 'mentioned') || matches[0];
  return { ...criterion, ...(best || {status:'not-evidenced',evidence:[],excerpt:''}) };
}

export function reviewResponse(input) {
  const spec = analyze(input);
  const response = clean(input.response,'AI response',24000,true);
  const lines = response.split('\n').flatMap((line,i) =>
    line.split(/(?<=[.!?;])\s+|,\s+(?=but\b)|\s+(?=but\b)/i).map(text => ({
      number:i+1, text:text.trim(), tokens:phrases(text), words:new Set(words(text).map(singular))
    }))).filter(l => l.tokens.trim());
  const wordCount = words(response).length;
  const findings = spec.criteria.map(c => assess(c,lines,wordCount));
  const gaps = findings.filter(f => !['mentioned','within-limit'].includes(f.status) && !f.optional);
  const instructions = gaps.map(f => {
    const reason = {planned:'only proposed', partial:'incomplete match', 'check-context':'check for a conflict', 'over-limit':f.excerpt,
      'not-evidenced':'no clear evidence'}[f.status];
    return f.title + ' (' + reason + ')' + (f.explicit ? '.' : '. ' + (f.check || f.instruction));
  });
  const missingFocus = spec.criteria.filter(c => c.optional).map(c => c.title);
  const followUp = [
    'Revise your previous response to this request:\n' + spec.request,
    ...Object.entries(fields).filter(([key]) => spec.answers[key]).map(([k,label]) => label + ': ' + spec.answers[k]),
    spec.focus.length ? 'Keep the selected focus: ' + spec.criteria.filter(c => c.check && !c.optional).map(c => c.title).join(', ') + '.' :
      missingFocus.length ? 'Before changing scope, clarify which of these possibilities matter: ' + missingFocus.join(', ') + '.' : '',
    instructions.length ? 'Address these specific gaps:\n' + bullets(instructions) :
      'Check each claim against the actual deliverable. Point to evidence for any claimed completion.',
    'Preserve what already works. Correct genuine gaps and distinguish completed work from proposals. State what you cannot verify.'
  ].filter(Boolean).join('\n\n');
  return { findings, gapCount:gaps.length, followUp, mode:'local',
    limitation:'Text matches are not proof of completion. Check the quoted evidence against the actual result.' };
}
