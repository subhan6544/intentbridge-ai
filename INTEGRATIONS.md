# Use IntentBridge in another project

The offline engine runs in JavaScript modules. A writing tool can check a reply before displaying it, a game editor can ask for the intended kind of realism, and a test suite can check limits on generated text. The module has no UI, network calls, package dependencies, analytics or model credentials.

## Check a reply in under a minute

Download [intentbridge.mjs from v0.4.0](https://github.com/subhan6544/intentbridge-ai/releases/download/v0.4.0/intentbridge.mjs) into your project. Save the following as `example.mjs` in the same directory. This is the example exercised by the consumer test.

```js
import { generatePrompt, reviewResponse } from './intentbridge.mjs';

const brief = {
  request: 'Write a welcome email in under 5 words.',
  focus: ['warm']
};

export const { prompt } = generatePrompt(brief);
const reply = 'Welcome to our new community!';
const review = reviewResponse({ ...brief, response: reply });

export const issues = review.findings
  .filter(item => !item.optional && !['mentioned', 'within-limit'].includes(item.status))
  .map(item => item.status);

console.log(issues);
```

Run `node example.mjs` with Node.js 22 or newer. You should see one `over-limit` finding. Change the reply to “Welcome to the club!” and run it again. The four-word reply has no outstanding checks. Fewer than five words excludes five itself.

For a browser application, serve the module as JavaScript from your own origin and import it from a module script. Insert prompts and findings with `textContent`. Use a human review step for ambiguous findings. A phrase in a reply cannot establish whether someone actually tested a product.

## Use a versioned dependency

Projects that already use a package manager can reference the tagged GitHub source in their dependency manifest. This optional integration uses the same interface as the standalone module.

```json
{
  "dependencies": {
    "intentbridge-ai": "github:subhan6544/intentbridge-ai#v0.4.0"
  }
}
```

Use `import { generatePrompt, reviewResponse } from 'intentbridge-ai'` in your existing ESM project. Follow your project's dependency review and lockfile process. The package is private to prevent accidental registry publication. The MIT-licensed source is public. Keep the license notice when redistributing the module.

## API reference

| Export | Purpose |
| --- | --- |
| `detect(request, context)` | Suggest a category. Pass an explicit domain when you know it. |
| `analyze(brief)` | Return focus, unresolved questions and candidate criteria for a form. |
| `generatePrompt(brief)` | Return the prompt, structured sections and interpreted brief. |
| `reviewResponse({ ...brief, response })` | Return findings, gap count, evidence excerpts, limitations and a follow-up. |
| `compareUsage(before, after)` | Compare paired integer totals for tokens, seconds or turns. Negative savings mean additional usage. |
| `domains`, `targets`, `lengths`, `languages` | Read supported settings and focus choices. Treat these shared objects as read-only. |

A brief requires a nonempty `request`. Optional fields include `domain`, `focus` (an array of option IDs), `target`, `length`, `language` and `answers`. Use `answers.context`, `answers.goal`, `answers.constraints` and `answers.success` for confirmed details. See [examples and option IDs](public/profiles.js). Invalid input can throw a `TypeError`. Retain the user’s text and show a useful validation message.

The local evaluator uses English rules. Inspect `status`, `optional`, `excerpt` and `line` before asking a user to retry. A missing mention, negative phrase or paraphrase may need human interpretation. Keep raw replies and evidence excerpts out of public logs.

## Build and verify locally

From this repository, run `npm run check` to build both files under `dist/`. Run `node --test test/consumer.test.js` to verify the isolated consumer, the documented example and parity across all eight sample tasks in all three languages. These are software checks. They provide no measure of third-party usage.

## Document real integrations

If your open-source project uses IntentBridge and you choose to make the integration public, [share a public integration](https://github.com/subhan6544/intentbridge-ai/issues/new?title=Integration%20report&body=Public%20project%20URL%3A%20%0APermanent%20link%20to%20the%20integration%20or%20merged%20PR%3A%20%0AIntentBridge%20version%3A%20%0AFeature%20using%20the%20engine%3A%20%0AOutcome%20or%20limitation%3A%20%0AOK%20to%20list%20this%20project%20publicly%3A%20). Exclude private data, user prompts and API keys. No reporting is required to use the software.

Maintainers should verify a public import, dependency or active use before listing an integration. Link the exact revision and describe the feature using it. Keep independent projects separate from this repository’s examples, tests, mirrors and unpublished experiments. Record reported outcomes with their scope and limitations.
