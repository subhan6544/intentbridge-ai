// Public, local-only API. Keep UI, server and provider configuration out of consumer projects.
export { analyze, detect, generatePrompt, reviewResponse, domains, targets, lengths } from './public/engine.js';
export { languages } from './public/languages.js';
export { compareUsage } from './public/evidence.js';
