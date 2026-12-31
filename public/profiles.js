// These are suggestions for the user to select, never facts about their project.
// A focus combines an instruction with a concrete check and its evidence vocabulary.
const focus = (id, name, title, action, check, terms) =>
  ({ id, name, title, action, check, terms: terms.split('|') });

export const profiles = {
  game: {
    label: 'Game development', role: 'gameplay developer',
    detect: /\b(?:games?|gameplay|godot|unity|unreal engine|npc|ragdoll|platformer|hitbox|game engine)\b/i,
    question: 'What part of the game matters most?',
    context: 'Which engine and platform are you using?', hint: 'e.g. Godot 4, 3D, Windows PC',
    options: [
      focus('physics', 'Physics', 'Physical behavior',
        'Check scale, gravity, friction and collision response. Tune the forces that drive motion before changing animation.',
        'Repeat a movement and collision at two frame rates. Compare stopping distance, bounce and any visible clipping.',
        'physics|gravity|friction|collision|momentum|bounce|mass|drag|traction|braking|suspension|stopping distance|forces'),
      focus('visuals', 'Visuals', 'Visual realism',
        'Match light direction, shadow softness, surface roughness and scale to a consistent real-world reference.',
        'Compare the same camera view before and after under two lighting conditions.',
        'lighting|shadows|materials|roughness|reflections|textures|light direction|camera'),
      focus('behavior', 'Characters', 'Character behavior',
        'Give characters perception limits, reaction times and recovery behavior. Connect changes of state to visible cues.',
        'Repeat an encounter with and without line of sight and compare reactions.',
        'npc|characters|reaction|perception|line of sight|behavior|pathfinding'),
      focus('sound', 'Sound', 'Spatial audio',
        'Tie sound to impact strength, surface type, distance and occlusion.',
        'Compare the same event nearby, at a distance and behind a wall.',
        'audio|sound|occlusion|attenuation|footsteps')
    ]
  },
  software: {
    label: 'Software', role: 'software engineer',
    detect: /\b(?:apps?|websites?|apis?|software|code|coding|database|programming|frontend|backend|bugs?|repo|repository|python|javascript|typescript|react|sql|debug|node\.?js|dashboard|web page)\b/i,
    question: 'What should the work focus on?',
    context: 'What stack or existing code should it fit?', hint: 'e.g. React, Node.js, an existing REST API',
    options: [
      focus('features', 'Features', 'User flow',
        'Trace the main user flow from input to output. Handle empty data, invalid input and recovery without losing work.',
        'Show the happy path and one failed request with recovery.', 'input|output|flow|feature|validation|error|empty state|recovery'),
      focus('debug', 'Bug fix', 'Reproduction',
        'Reproduce the reported symptom, isolate its cause and make the smallest change that fixes it.',
        'Provide a regression case that fails before the fix and passes afterward.', 'bug|reproduce|reproduction|root cause|regression|stack trace|fix'),
      focus('performance', 'Speed', 'Performance',
        'Measure a baseline under a repeatable workload, identify the bottleneck and optimize the expensive path.',
        'Compare before and after timings under identical conditions and check output equivalence.', 'latency|performance|timing|benchmark|ms|seconds|bottleneck|profiling'),
      focus('ux', 'Usability', 'Accessible interface',
        'Prioritize the primary action. Account for keyboard access, loading, narrow screens and actionable errors.',
        'Walk through the primary task on mobile and using only a keyboard.', 'keyboard|accessibility|focus|mobile|responsive|loading|usability')
    ]
  },
  creative: {
    label: 'Writing', role: 'writer and editor',
    detect: /\b(?:stories|story|screenplay|essay|emails?|creative|brand|articles?|copywriting|poems?|blog|rewrite|newsletter|caption|letter|proposal|memo|posts?|speech|write|writing|draft|copy)\b/i,
    question: 'Which qualities should the writing have?',
    context: 'Who is this for, and where will it appear?', hint: 'e.g. A welcome email for first-time buyers',
    options: [
      focus('clear', 'Clear', 'Clarity', 'Lead with the main point, use concrete verbs and explain unfamiliar terms.', 'Check that a first-time reader can identify the takeaway.', 'takeaway|clear|plain language|main point|clarity'),
      focus('warm', 'Friendly', 'Warmth', 'Use conversational language and specific details that matter to the reader.', 'Read it aloud and remove forced enthusiasm or generic praise.', 'friendly|warm|thanks|welcome|glad|thank you|hi'),
      focus('formal', 'Professional', 'Professional tone', 'Use precise language and a measured, respectful tone. Preserve the original meaning.', 'Check names, dates, commitments and claims against the source.', 'professional|formal|dear|regards|sincerely'),
      focus('persuade', 'Persuasive', 'Call to action', 'Connect one reader need to a credible benefit, then propose a clear next step.', 'Check that the reader knows what to do next and why.', 'next step|call to action|reply|join|book|start|sign up|register')
    ]
  },
  research: {
    label: 'Research', role: 'research analyst',
    detect: /\b(?:research|studies|study|evidence|paper|scientific|compare|comparison|investigate|literature review|sources|citations)\b/i,
    question: 'What should the research emphasize?',
    context: 'Which scope or sources should it cover?', hint: 'e.g. Pakistan, 2022–2026, public statistics',
    options: [
      focus('sources', 'Sources', 'Source quality', 'Use dated primary sources when available. Link each important claim to the supporting evidence.', 'Verify links and flag any claim that lacks a reliable source.', 'source|citation|evidence|reference|https|doi'),
      focus('comparison', 'Comparison', 'Comparable evidence', 'Compare the same criteria across alternatives, aligning units, populations and time periods.', 'Identify missing observations and avoid treating them as zero.', 'comparison|compare|versus|vs|criteria|alternatives|than'),
      focus('limits', 'Uncertainty', 'Limitations', 'Distinguish observations from inference. Explain uncertainty and plausible competing explanations.', 'Identify a finding that could change the conclusion.', 'uncertainty|limitation|bias|confounding|assumption|caveat')
    ]
  },
  data: {
    label: 'Data analysis', role: 'data analyst',
    detect: /\b(?:datasets?|spreadsheets?|csv|excel|analytics|statistics|charts?|data analysis|analyse|analyze|analysis|visualize|data)\b/i,
    question: 'Which steps should the analysis include?',
    context: 'What data and tools are available?', hint: 'e.g. A CSV of monthly orders, one row per order',
    options: [
      focus('quality', 'Clean data', 'Data quality', 'Inspect column types, units, duplicates and missing values before transforming the data.', 'Report the row count before and after cleaning and explain exclusions.', 'duplicates|missing|cleaning|null|row count|quality'),
      focus('trends', 'Find trends', 'Trends', 'Define the metric and denominator, compare like periods and investigate outliers.', 'Recompute one result from the source and show the calculation.', 'trend|metric|average|median|outlier|denominator|change'),
      focus('chart', 'Visualize', 'Charts', 'Choose a chart that fits the comparison and label axes, units and time span.', 'Reconcile plotted totals with the source table.', 'chart|axis|axes|plot|graph|visualization')
    ]
  },
  design: {
    label: 'Visual design', role: 'visual designer',
    detect: /\b(?:design|logo|poster|illustration|images?|photo|photograph|render|portrait|banner|mockup|artwork|photorealistic|photography|thumbnail)\b/i,
    question: 'What needs the most visual attention?',
    context: 'Where will the design be used?', hint: 'e.g. A square social post viewed on phones',
    options: [
      focus('composition', 'Composition', 'Composition', 'Establish the focal point, visual hierarchy, framing and negative space.', 'Check legibility and cropping at the intended size.', 'focal|framing|composition|hierarchy|layout|crop'),
      focus('light', 'Lighting', 'Light and material', 'Specify light direction, softness, contact shadows and believable surface response.', 'Check that shadows and reflections agree with the light source.', 'light|lighting|shadows|reflection|surface'),
      focus('palette', 'Color', 'Color system', 'Define a compact palette with a distinct role for each color and readable contrast.', 'Check contrast at the smallest intended size.', 'color|colour|palette|contrast|hex')
    ]
  },
  learning: {
    label: 'Learning', role: 'tutor',
    detect: /\b(?:teach|learn|explain|tutor|lesson|quiz|studying|exam|homework|understand|beginner)\b/i,
    question: 'How do you want to learn?',
    context: 'What do you already know?', hint: 'e.g. High-school algebra, new to calculus',
    options: [
      focus('steps', 'Step by step', 'Explanation', 'Introduce one idea at a time, define terms on first use and connect each step to the previous one.', 'Check for a likely misconception before moving on.', 'step|first|then|next|because'),
      focus('examples', 'Examples', 'Worked example', 'Walk through a concrete example and explain why each step works.', 'Change one input to show how the outcome changes.', 'example|suppose|imagine|for instance'),
      focus('practice', 'Practice', 'Practice', 'Give a short practice task with a hint and a separate solution.', 'Include a way for the learner to check the answer independently.', 'practice|exercise|try|quiz|hint|solution')
    ]
  },
  general: {
    label: 'General', role: 'practical assistant',
    question: 'What kind of result do you need?',
    context: 'What are you working on?', hint: 'e.g. A game, a client proposal, a school project',
    options: [
      focus('plan', 'Plan', 'Plan', 'Break the goal into ordered actions, identify dependencies and give a concrete first step.', 'Check each action against the available resources.', 'step|plan|phase|schedule|action'),
      focus('draft', 'Draft', 'Draft', 'Produce a complete first version using the supplied details. Mark essential missing values clearly.', 'Check that the result is usable by its intended audience.', 'draft|version|example|template'),
      focus('advice', 'Comparison', 'Options', 'Compare feasible alternatives using the same criteria and surface the main trade-offs.', 'Explain which assumption would change your recommendation.', 'option|alternative|trade-off|comparison|pros|cons'),
      focus('feedback', 'Feedback', 'Improvements', 'Identify the highest-impact gaps in the supplied work and give a specific fix for each.', 'Demonstrate one improvement with a before and after example.', 'gap|feedback|fix|improve|before|after')
    ]
  }
};

export const examples = [
  { name: 'Game realism', request: 'Make my racing game feel more realistic.', focus: ['physics'], answers: { context: 'Unity 3D, desktop', constraints: 'Keep the existing controls and camera.' } },
  { name: 'Slow dashboard', request: 'Speed up the dashboard when I change filters.', focus: ['performance'], answers: { context: 'React dashboard with 10,000 records', success: 'Filter updates take under 200 ms.' } },
  { name: 'Welcome email', request: 'Write a welcome email for new members of our book club.', focus: ['warm','clear'], answers: { constraints: 'Under 120 words.\nNo sales language.', success: 'Invite members to reply with a book suggestion.' } },
  { name: 'Research comparison', request: 'Compare solar and wind energy for a school report.', focus: ['comparison','sources'], answers: { context: 'Use recent public data for Pakistan.' } },
  { name: 'Order data', request: 'Analyze monthly orders to see why revenue fell.', focus: ['quality','trends'], answers: { context: 'CSV with price, quantity, date and returns.' } },
  { name: 'Product image', request: 'Make my product photo look more natural.', focus: ['light'], answers: { context: 'Ceramic mug on a wooden table in morning light.' } },
  { name: 'Learn a concept', request: 'Teach me how compound interest works.', focus: ['examples','practice'], answers: { context: 'I know percentages but I am new to exponents.' } },
  { name: 'Event planning', request: 'Help me organize a neighborhood cleanup.', focus: ['plan'], answers: { context: 'Ten volunteers and one Saturday morning.' } }
];
