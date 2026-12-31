const criterion = (id, title, instruction, terms) => ({ id, title, instruction, terms });

export const domains = {
  game: {
    label: 'Game development', match: /\b(game|unity|unreal|godot|player|gameplay|level|npc|physics|collision|ragdoll|frame rate|3d)\b/i,
    criteria: [
      criterion('physics', 'Physical behavior', 'Describe relevant real-world forces, scale, gravity, mass, momentum, collisions, friction and material interactions. Identify which simplifications are appropriate.', ['physics', 'gravity', 'collision', 'friction', 'momentum']),
      criterion('visuals', 'Visual realism', 'Where visual realism is requested, specify physically plausible lighting, material response, shadows, camera perspective, animation and scale rather than merely adding effects.', ['lighting', 'material', 'shadow', 'animation', 'camera']),
      criterion('playability', 'Performance and gameplay', 'Preserve the intended gameplay; specify platform, frame-time budget, accessibility and performance trade-offs.', ['performance', 'fps', 'frame time', 'gameplay', 'platform']),
      criterion('verification', 'Validation scenarios', 'Define reproducible playtests and concrete validation cases for physics, visuals and performance. Never claim unexecuted tests passed.', ['test', 'benchmark', 'validation', 'playtest'])
    ]
  },
  software: {
    label: 'Software and coding', match: /\b(app|website|api|software|code|coding|database|programming|frontend|backend|bug|repo|repository|python|javascript)\b/i,
    criteria: [
      criterion('requirements','Functional scope','Specify user flows, inputs, outputs, error handling, interfaces and measurable acceptance criteria.', ['input', 'output', 'requirement', 'acceptance']),
      criterion('architecture','Implementation constraints','Respect the existing stack and repository; identify integration points and avoid speculative rewrites.', ['architecture', 'integration', 'stack', 'repository']),
      criterion('security','Security and privacy','Consider authentication, permissions, untrusted input, sensitive information and safe defaults.', ['security', 'privacy', 'validation', 'authentication']),
      criterion('tests','Verification and regression','Implement or request relevant unit, integration and failure-path tests with evidence.', ['test', 'regression', 'verify', 'assert'])
    ]
  },
  research: {
    label: 'Research and analysis', match: /\b(research|study|evidence|paper|scientific|analyze|analysis|compare|statistics|investigate)\b/i,
    criteria: [
      criterion('question','Research scope','State the research question, population, period and terms of comparison.', ['scope', 'question', 'population', 'period']),
      criterion('sources','Evidence quality','Use credible sources, identify dates and distinguish supported facts from inference.', ['source', 'citation', 'evidence', 'reference']),
      criterion('method','Methodology','Explain methods, assumptions and limitations; avoid unsupported causal conclusions.', ['method', 'assumption', 'limitation', 'uncertainty']),
      criterion('synthesis','Actionable synthesis','Summarize findings, trade-offs and unanswered questions in the requested format.', ['finding', 'summary', 'trade-off', 'conclusion'])
    ]
  },
  creative: {
    label: 'Writing and creative work', match: /\b(write|story|script|essay|email|creative|design|brand|article|copy|poem)\b/i,
    criteria: [
      criterion('audience','Audience and purpose','Identify the intended audience, purpose, voice and desired effect.', ['audience', 'purpose', 'tone', 'voice']),
      criterion('structure','Structure and format','Specify length, format, key beats and mandatory content.', ['structure', 'format', 'length', 'section']),
      criterion('originality','Originality and constraints','Respect source material, originality, factual accuracy and the user’s explicit constraints.', ['original', 'constraint', 'fact', 'source']),
      criterion('revision','Revision criteria','Evaluate the draft against tone, clarity, consistency and completeness.', ['clarity', 'revision', 'consistent', 'review'])
    ]
  },
  general: {
    label: 'General task', match: /$^/,
    criteria: [
      criterion('scope','Goal and scope','Restate the desired outcome, required deliverables and what is out of scope.', ['goal', 'scope', 'deliverable', 'outcome']),
      criterion('constraints','Constraints and assumptions','Preserve explicit constraints and surface consequential assumptions rather than inventing them.', ['constraint', 'assumption', 'requirement', 'limit']),
      criterion('execution','Execution steps','Produce concrete, feasible steps appropriate to the user’s context.', ['step', 'implement', 'process', 'action']),
      criterion('success','Success criteria','Include observable checks for completeness, correctness and quality.', ['check', 'test', 'verify', 'criteria'])
    ]
  }
};

export const questions = [
  { id: 'goal', label: 'Desired outcome', question: 'What exactly should the final output achieve or look like?' },
  { id: 'context', label: 'Existing context', question: 'What are you starting with (tools, files, code, audience, current state)?' },
  { id: 'constraints', label: 'Requirements and constraints', question: 'Which constraints or limitations must be respected?' },
  { id: 'success', label: 'Acceptance criteria', question: 'How will you know the result is correct and complete?' }
];

const trim = (value) => typeof value === 'string' ? value.trim() : '';
const ensureText = (value, name, max = 12000) => {
  const result = trim(value);
  if (!result) throw new TypeError(`${name} is required.`);
  if (result.length > max) throw new TypeError(`${name} is too long (maximum ${max} characters).`);
  return result;
};
const getDomain = (text, requested) => {
  if (requested && requested !== 'auto') {
    if (!Object.hasOwn(domains, requested)) throw new TypeError('Unknown task category.');
    return requested;
  }
  return Object.entries(domains).find(([id, domain]) => id !== 'general' && domain.match.test(text))?.[0] ?? 'general';
};

export function analyze({ request, domain = 'auto', answers = {} } = {}) {
  request = ensureText(request, 'Request', 8000);
  const key = getDomain(request, domain);
  const profile = domains[key];
  const cleanAnswers = Object.fromEntries(questions.map(q => [q.id, trim(answers?.[q.id]).slice(0, 4000)]));
  const realistic = key === 'game' && /\b(realistic|real world|real-world|real life|lifelike)\b/i.test(request);
  const extra = realistic ? [{ id: 'realism', label: 'Realism scope', question: 'Should realism focus on physics, visuals, character behavior, simulation fidelity, or a combination? Which trade-offs are acceptable?' }] : [];
  if (realistic) cleanAnswers.realism = trim(answers?.realism).slice(0, 4000);
  return {
    request, domain: key, label: profile.label, answers: cleanAnswers,
    interpretation: realistic
      ? 'Likely intent: increase real-world plausibility. Physical, visual and behavioral realism are different goals; confirm which matter before implementing.'
      : `Likely task category: ${profile.label}. The original request is preserved; clarify missing specifics before treating an assumption as a requirement.`,
    questions: [...questions, ...extra].filter(q => !cleanAnswers[q.id]),
    criteria: profile.criteria.map(({ id, title, instruction }) => ({ id, title, instruction })),
    mode: 'local'
  };
}

const known = (spec, field) => spec.answers[field] || '[Not specified — ask if this affects the outcome; otherwise state a reversible assumption.]';

export function generatePrompt(input) {
  const spec = analyze(input);
  const target = trim(input.target).slice(0, 80) || 'the target AI assistant';
  const sections = [
    `# Task for ${target}\nAct as a careful ${spec.label.toLowerCase()} specialist. Execute the user's task within the available tools and explicitly distinguish implementation from advice.`,
    `## Original user request\n${spec.request}`,
    `## Confirmed requirements\n- Desired outcome: ${known(spec, 'goal')}\n- Existing context: ${known(spec, 'context')}\n- Requirements and constraints: ${known(spec, 'constraints')}\n- Acceptance criteria: ${known(spec, 'success')}${Object.hasOwn(spec.answers, 'realism') ? `\n- Realism scope: ${known(spec, 'realism')}` : ''}`,
    `## Domain-specific quality checks\n${spec.criteria.map(c => `- **${c.title}:** ${c.instruction}`).join('\n')}`,
    spec.questions.length ? `## Unresolved questions\n${spec.questions.map(q => `- ${q.question}`).join('\n')}\nAsk the user only when an unknown blocks correct work; label all assumptions.` : '## Unresolved questions\nNo known fields are unanswered. Check for contradictions before execution.',
    '## Execution and evidence\n1. Confirm the intended outcome and distinguish facts from assumptions.\n2. Inspect relevant existing material before altering it.\n3. Implement in small, verifiable increments when implementation is requested.\n4. Check each stated acceptance criterion with evidence or explain why verification is unavailable.\n5. Report changed artifacts, actual results, limitations and remaining work. Do not fabricate results or silently change the requested scope.'
  ];
  return { ...spec, prompt: sections.join('\n\n'), mode: 'local' };
}

export function reviewResponse(input) {
  const spec = analyze(input);
  const response = ensureText(input.response, 'AI response', 24000);
  const normalized = response.toLowerCase();
  const findings = domains[spec.domain].criteria.map(c => {
    const terms = c.terms.filter(term => normalized.includes(term));
    return { id: c.id, title: c.title, status: terms.length ? 'mentioned' : 'not-evidenced', evidence: terms, instruction: c.instruction };
  });
  const gaps = findings.filter(f => f.status === 'not-evidenced');
  const followUp = [
    '## Review and correct the previous response',
    `Original request: ${spec.request}`,
    'Compare your prior response with the original request and confirmed requirements below. Do not introduce new scope.',
    ...Object.entries(spec.answers).filter(([, v]) => v).map(([k, v]) => `- ${k}: ${v}`),
    'Address these verification checks, citing concrete implementation or evidence where available:',
    ...findings.map(f => `- ${f.title} (${f.status === 'mentioned' ? 'mentioned; verify actual completion' : 'not evidenced in supplied text'}): ${f.instruction}`),
    'For each check, state what has actually been completed, what remains, and what cannot be verified. Correct demonstrated gaps without claiming unperformed work.'
  ].join('\n');
  return { findings, gapCount: gaps.length, followUp, mode: 'local', limitation: 'Keyword coverage is a screening signal only. A mention is not proof of correctness, implementation, or successful tests.' };
}
