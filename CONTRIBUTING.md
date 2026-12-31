# Contributing to IntentBridge AI

A useful contribution starts with a user request that the current tool handles poorly.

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
