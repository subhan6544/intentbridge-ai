# Contributing to IntentBridge AI

A useful contribution starts with a user request that the current tool handles poorly.

## Good first contributions

- [Support 24-hour time ranges](#support-24-hour-time-ranges) in event plans.
- [Handle short place names](#handle-short-place-names) in research scope checks.
- **Language support.** Review a Spanish or Urdu template in the language module. Provide a natural example, the intended meaning and a test that the selected focus still applies. Check right-to-left display for Urdu.
- **Real-world evaluation.** Compare the same task and acceptance criteria across both workflows. Include the model, totals for both attempts, retries and whether each result met the goal. Failed attempts and extra effort are useful evidence too.

Start with the fixtures in [quality.test.js](test/quality.test.js). Keep the change small, explain the user impact and include one example that would catch a regression. Please avoid duplicate reports and automated bulk edits.

### Support 24-hour time ranges

Use the event planning example with the context “Ten volunteers and one Saturday morning.” The [evidence checks](public/evidence.js) recognize “Saturday from 9 am to noon”. They still flag “Saturday 09:00–12:00” for review.

1. Add a failing test in [quality.test.js](test/quality.test.js) for “Schedule 10 volunteers on Saturday 09:00–12:00.”
2. Check the end time. “Saturday 09:00–13:00” runs into the afternoon and “Sunday 09:00–12:00” is on the wrong day.
3. Keep “Saturday 9 to 11” ambiguous and preserve the evidence line number for clear matches.

### Handle short place names

The location rule handles “São Paulo” and “Rio de Janeiro”. Each capitalized word currently needs at least three letters, so the research example with “Use recent public data for La Paz.” has no location check.

1. Add a test that preserves “La Paz” as a single place in the finding title and accepts a reply containing “LA PAZ”.
2. Flag a reply that mentions only “Paz”. Keep “Compare the options for each year” free of location findings.
3. Explain how you distinguish short words in place names from ordinary instructions. Keep the existing accent and case tests passing.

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
