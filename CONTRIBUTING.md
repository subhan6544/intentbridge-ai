# Contributing to IntentBridge AI

A useful contribution starts with a user request that the current tool handles poorly.

## Good first contributions

- [Recognize afternoon schedules](#recognize-afternoon-schedules) in event plans.
- [Handle punctuation in place names](#handle-punctuation-in-place-names) in research scope checks.
- **Language support.** Review a Spanish or Urdu template in the language module. Provide a natural example, the intended meaning and a test that the selected focus still applies. Check right-to-left display for Urdu.
- **Real-world evaluation.** Compare the same task and acceptance criteria across both workflows. Include the model, totals for both attempts, retries and whether each result met the goal. Failed attempts and extra effort are useful evidence too.

Start with the fixtures in [quality.test.js](test/quality.test.js). Keep the change small, explain the user impact and include one example that would catch a regression. Please avoid duplicate reports and automated bulk edits.

### Reproduce a review locally

From the repository root, start `node` with Node.js 22 or newer and paste this example. It runs the same local review logic as the browser.

```js
const { reviewResponse } = await import('./index.js');
const plan = {
  request: 'Help me organize a neighborhood cleanup.',
  focus: ['plan'],
  answers: { context: 'Ten volunteers and one Saturday morning.' }
};
for (const when of ['Saturday from 9 am to noon', 'Saturday 09:00–12:00', 'Sunday 09:00–12:00']) {
  const response = 'Schedule 10 volunteers on ' + when + '.';
  const review = reviewResponse({ ...plan, response });
  console.log(when, review.findings.find(item => item.id === 'schedule')?.status);
}
```

In v0.4.2 the results are `mentioned`, `mentioned`, `not-evidenced`. The first two schedules fit Saturday morning. The third is on the wrong day. To submit a fix, fork the project, add your test on a branch and open a pull request against `main`. Include the before and after results.

### Recognize afternoon schedules

Change the context in the example to “Ten volunteers and one Saturday afternoon.” The [evidence checks](public/evidence.js) recognize “Saturday afternoon” but flag “Saturday 14:00–16:00” as missing.

1. Reproduce the missed range in [quality.test.js](test/quality.test.js) and explain which hours count as afternoon.
2. Accept “Saturday 14:00–16:00” and quote the original line. Keep the wrong day, reversed times and “Saturday 09:00–11:00” flagged.
3. Keep all morning examples passing, including the noon boundary and ambiguous “Saturday 9 to 11”.

### Handle punctuation in place names

Set the research context to “Use recent public data for St. John’s.” and review “The survey covers Halifax.” The reviewer currently skips the location check.

1. Preserve the full name in the finding title. Match straight and curly apostrophes, quoting the exact line from the reply.
2. Flag replies that mention only Halifax or only John’s. Treat the period in “St.” literally.
3. Avoid treating ordinary instructions as places. Keep the La Paz, São Paulo and Rio de Janeiro tests passing.

### Document downstream use

If you maintain a project that uses the library, see [how to share a real integration](INTEGRATIONS.md#document-real-integrations). Reports are voluntary. One verifiable link to public code is more useful than multiple reports about the same project.

### Compare two workflows

1. Choose a non-sensitive task and write down the success criteria first. For a racing game, one criterion could be a measured difference in stopping distance on wet and dry roads.
2. Use two fresh conversations with the same model, tools, input files and settings. Try the original request in one and the IntentBridge prompt in the other. Alternate the order if you repeat the test.
3. Check the actual result against each criterion. A reply that mentions braking does not establish that anyone ran the test.
4. Count the entire attempt, including prompt preparation, review, corrections and retries. Compare only measurements available for both trials. Use provider-reported tokens and leave unavailable values blank.
5. [Share the comparison](https://github.com/subhan6544/intentbridge-ai/issues/new?template=comparison.yml) with its limitations, including any extra work or failed trials. A single example only describes that task.

## Report a problem

Use the [review error form](https://github.com/subhan6544/intentbridge-ai/issues/new?template=review.yml) or [open a different issue](https://github.com/subhan6544/intentbridge-ai/issues/new/choose). Include a short fictional request, the selected category and focus, the expected result and the actual finding. Never submit API keys, personal conversations or proprietary work.

## Work locally

Use Node.js 22 or newer. Run `npm start` and open [the local workspace](http://127.0.0.1:4173). There is no dependency installation step.

1. Create a focused branch. For a bug, add a failing regression case before the fix.
2. Keep the local engine deterministic and usable without any provider.
3. In `public/profiles.js`, pair each domain suggestion with a concrete way to check the result. Test that unrelated focus areas stay out of scope.
4. Test ambiguity, negation and paraphrases. A keyword match alone should never be presented as proof.
5. Run `npm run check`. Open the standalone build to verify behavior without a server. The optional CI browser test uses the existing Chrome binary on Ubuntu.
6. Describe the behavior change, checks performed and known gaps in your pull request. Distinguish mock tests from live API calls.

The offline packager expects named function or constant exports, single-line relative imports and dependency order in `src/build.js`. Update the build and package tests together when adding a browser module.

## Privacy

Render untrusted content as plain text. Keep pasted responses out of saved drafts. A new provider integration should explain what leaves the browser, require an explicit action, validate the response and work with mocked credentials in tests.

Contributions are licensed under the [MIT license](LICENSE).
