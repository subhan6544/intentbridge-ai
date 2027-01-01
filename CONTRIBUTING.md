# Contributing to IntentBridge AI

A useful contribution starts with a user request that the current tool handles poorly.

## Good first contributions

- [Recognize a morning time range](#recognize-a-morning-time-range) in an event plan.
- [Preserve accented place names](#preserve-accented-place-names) in research scope checks.
- **Language support.** Review a Spanish or Urdu template in the language module. Provide a natural example, the intended meaning and a test that the selected focus still applies. Check right-to-left display for Urdu.
- **Real-world evaluation.** Compare the same task and acceptance criteria across both workflows. Include the model, totals for both attempts, retries and whether each result met the goal. Failed attempts and extra effort are useful evidence too.

Start with the fixtures in [quality.test.js](test/quality.test.js). Keep the change small, explain the user impact and include one example that would catch a regression. Please avoid duplicate reports and automated bulk edits.

### Recognize a morning time range

Use the event planning example with the context “Ten volunteers and one Saturday morning.” In [the evidence checks](public/evidence.js), the schedule rule looks for a literal phrase. “Saturday from 9 am to noon” currently produces a missing schedule finding.

1. Add a failing test for the schedule finding in [quality.test.js](test/quality.test.js). Use “Schedule 10 volunteers on Saturday from 9 am to noon.”
2. Recognize the explicit morning time range. Check that “Saturday evening” and “Sunday from 9 am to noon” still trigger the finding.
3. Include an ambiguous time range that should require manual review. Keep existing weekday checks passing.

### Preserve accented place names

Use the research comparison example with the context “Use recent public data for São Paulo.” The current location rule fails to extract the city. A comparison about another place can pass without a location finding.

1. Add tests that require “São Paulo” to be preserved in the finding title. Match a reply using the same spelling and case variants.
2. Flag a reply that mentions only Rio de Janeiro. Include a test for “Compare the options for each year” to avoid inventing a location.
3. Explain how the change handles Unicode and ambiguous place names. Limit the change to scope detection and its tests.

### Document downstream use

If you maintain a project that uses the library, see [how to share a real integration](INTEGRATIONS.md#document-real-integrations). Reports are voluntary. One verifiable link to public code is more useful than multiple reports about the same project.

## Report a problem

Include a short, anonymized request, the selected category and focus, the expected result and the actual prompt or finding. For a review error, include the smallest relevant excerpt. Never submit API keys, personal conversations or proprietary work.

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
