# IntentBridge AI

**Describe your idea, decide what matters, then check the answer you get.**

IntentBridge turns a rough request into a prompt you can use with your preferred AI assistant. The builder and response checks run locally in the browser. No sign-in, API key, package install or model download is required for the default experience.

[![Test](https://github.com/subhan6544/intentbridge-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/subhan6544/intentbridge-ai/actions/workflows/ci.yml) · [MIT license](LICENSE) · [Contributing](CONTRIBUTING.md)

**For developers** · [Use the engine in another project](INTEGRATIONS.md) · [Share a public integration](https://github.com/subhan6544/intentbridge-ai/issues/new?template=integration.yml) · [Try a first contribution](CONTRIBUTING.md#good-first-contributions)

## Try it

[Download the latest release](https://github.com/subhan6544/intentbridge-ai/releases/latest) and open the attached HTML file in a browser. The offline experience works without a server. In **Review**, select **Try a sample review** to see a racing-game answer that skips braking. The reviewer asks for wet and dry stopping distances and two frame rates. The demo uses fictional text and requires no API key.

### Embed the engine in another app

Use just [intentbridge.mjs](https://github.com/subhan6544/intentbridge-ai/releases/download/v0.4.2/intentbridge.mjs) to generate prompts and review replies locally in an existing Node.js or browser project. No server or API key is needed. The [integration guide](INTEGRATIONS.md) includes a runnable example, the GitHub package reference and API documentation.

### Build from source

With Node.js 22 or newer installed, download or clone the repository, then run the following in its root.

```sh
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The builder opens with an editable racing-game example. Choose **New prompt** to start clean.

For a portable copy, run `npm run build` and open `dist/IntentBridge-AI.html` directly. That file includes the interface and local engine. It works offline. Local storage and clipboard permissions vary by browser, particularly for files opened from disk. Use **Download Markdown** to keep an independent copy.

## From a vague request to a checkable result

> Make my racing game feel more realistic.

1. **Pick a focus.** Physics, visuals, characters and sound call for different changes. Choose Physics to narrow this example.
2. **Add context.** Enter the engine, platform and anything that must stay unchanged. Put each requirement on its own line.
3. **Check the prompt.** The racing example asks about grip, braking and weight transfer. It suggests comparing stopping distances on wet and dry roads and at two frame rates.
4. **Copy the prompt** to your AI assistant. The target setting affects formatting. Claude uses XML sections, a coding agent gets file and test instructions, and other targets have their own delivery guidance.
5. **Review the answer.** Paste the response into Review. An answer that says “I will change tire grip. I didn't test it.” gets a planning flag and a warning about the test claim. Copy the follow-up to address outstanding items.

When you edit an example's idea, the builder clears untouched sample details. Your own context, requirements and target selection stay in the editor. Switching task categories resets category-specific focus choices.

The **Saved** tab lets you search, reopen, update, copy and delete prompts you explicitly saved. A saved entry includes the prompt, inputs and settings. The app does not save pasted replies with these drafts. Edits to an open saved prompt replace that entry when you press Save again. Use New prompt for a separate draft.

## Capabilities in 0.4.2

| Area | What is included |
| --- | --- |
| Task categories | Game development, software, writing, research, data analysis, visual design, learning and general tasks |
| Prompt builder | Editable examples, optional focus selections, context, constraints, acceptance criteria, three lengths and five target formats |
| Response review | Requirement-by-requirement checks, quoted evidence, line numbers, planned changes, possible negations, missing mentions and a follow-up prompt |
| Portable use | Offline HTML for users, a standalone JavaScript module for developers and Markdown downloads |
| Optional AI | Explicit per-request Claude refinement and response assessment through the local server |
| Guided brief | Choose **Clarify my idea** to focus the task, answer missing questions and apply only your own edits. Optional Claude clarification can identify contradictions and ask up to three targeted questions. |
| Prompt languages | English, Spanish and Urdu, including right-to-left Urdu preview. Your own text is retained verbatim. |
| Usage comparison | Compare recorded seconds, total tokens and replies across two attempts. All values stay in the current tab. |

### Try a multilingual prompt

Select **New prompt**, choose Urdu and enter “میری ریسنگ گیم کو حقیقت پسند بنائیں۔” or choose Spanish and enter “Haz mi juego de carreras más realista.” Open **Clarify my idea**, select Physics and add the engine you use. The generated instructions ask for a braking comparison in the chosen language.

The interface and local evidence checks are English-based. Local mode translates the instruction templates and preserves the original words of your request. For mixed-language input or uncertain auto-detection, select the category and focus yourself.

### Measure a real comparison

1. Use the same task, model, settings and acceptance criteria in two separate chats. Try your original request in one and an IntentBridge prompt in the other.
2. Record elapsed time, total input and output tokens, and reply counts until each attempt meets the same criteria. Include prompt preparation, any provider-assisted clarification and all retries. Leave unavailable measures blank.
3. In **Review**, choose **Compare usage** and enter the paired totals. A positive reduction is shown as saved, an increase as extra. Zero baselines have no percentage. The app does not automatically observe other chats or estimate tokens from text length.

One trial describes only that task. No general time or token reduction has been established.

### How to interpret findings

Local matching uses English-language rules and vocabulary. It cannot establish meaning, inspect files or confirm that code ran. **Mentioned** means related wording was present. **Check wording** highlights a possible negation or exclusion. **Partial match** can mean a number was missing or different. A paraphrase can go undetected. Unselected focus ideas are marked optional and excluded from the gap count.

For “Saturday morning”, the reviewer accepts “Saturday from 9 am to noon” and “Saturday 09:00–12:00”. Use two digits for both hours and minutes on a 24-hour clock. “Saturday 9 to 11” still needs review. For research, a request for “data for La Paz” requires the whole name. A reply that only mentions “Paz” leaves a gap. The reviewer quotes the matching line for names such as “La Paz” and “São Paulo”. Check abbreviations, alternative spellings and multi-location requests yourself.

You can put simple limits such as `under 120 words` or `at most 50 words` in the idea, context or Requirements. The counter evaluates the entire reply, including headings. It counts letter and number groups and treats decimal numbers as one group. A section-specific limit may be interpreted as applying to the whole reply.

For timing checks, prefer a standalone requirement such as `Latency under 200 ms`. Report the metric and value together in one sentence. Check the metric, units and any multiple measurements manually. Racing physics checks look for a wet and dry braking comparison with distances and two FPS values. A count of zero means the rules found no gaps. It cannot establish that measurements are real.

Selected tasks can also flag a missing research location or source, an absent lighting comparison, trend figures, a worked example, or a plan that omits an explicit volunteer count or weekday. These are limited text checks. Confirm the meaning of matches, the quality of citations and any measurements yourself.

## Optional Claude integration

The server reads `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` from the environment. Use your own model ID and keep credentials out of the repository. The example environment file is a reference. The app does not load it automatically.

When both variables are set, restart the server. **Ask Claude to clarify**, **Refine with Claude** and **Ask Claude** ask for confirmation before sending task content to Anthropic. Clarification sends the brief and local questions. It does not send the pasted answer or trial totals. Review includes the pasted answer. Charges may apply. Never provide secrets in a prompt. Changing the brief returns to the local preview.

When a Claude revision is displayed, local review also checks its supported limits. Confirming a Claude review includes that revision in the request. The adapter rejects generated prompts and follow-ups that omit or change recognized word or millisecond bounds. Check the wording yourself for other changes. API clients can supply an optional `acceptedPrompt` of up to 32,000 characters for review. The total HTTP body limit still applies.

The provider tests use mock responses. A configured live account is required to verify real provider behavior. The local HTTP server is designed for a single user on the same computer. Do not expose it as a public API. Saved drafts are stored in the browser without application-level encryption.

## Local API

`GET /api/status` reports whether the server has Claude configuration. Send a JSON object to `POST /api/analyze`, `POST /api/prompt` or `POST /api/review`. Review also requires `response`. Use `mode: "local"` for browser-equivalent logic. Direct API clients that request `mode: "claude"` initiate a provider request without a UI confirmation.

```json
{
  "request": "Make my racing game feel more realistic.",
  "domain": "game",
  "focus": ["physics"],
  "target": "Coding agent",
  "length": "Balanced",
  "answers": {
    "context": "Unity 3D, desktop",
    "constraints": "Keep the existing controls.",
    "success": "Compare stopping distance on wet and dry roads."
  }
}
```

See [profiles](public/profiles.js) for focus IDs. Limits are 8,000 characters for requests, 4,000 per answer, 32 requirement lines, 24,000 characters per response and 180,000 bytes per HTTP body.

Use the optional language field with en (default), es or ur. The analysis endpoint can return targeted questions. Display these to the user and send their answers in a new prompt request. The app never treats inferred answers as confirmed facts.

## Development

- `npm test` runs engine, adapter, HTTP and packaging tests using the built-in Node test runner.
- `npm run check` also checks interface syntax and builds the standalone HTML and JavaScript module.
- `node --test test/consumer.test.js` runs a real integration example in an isolated temporary directory and checks that the module and app return the same results.
- `node src/smoke.js` exercises the desktop and mobile workflows on Linux with an existing `google-chrome` binary. It exits with a clear error if the binary is unavailable. It installs nothing.

The browser and server share [one engine](public/engine.js). The [server](src/server.js) exposes an explicit list of public assets and keeps [provider credentials](src/claude.js) out of the browser. The [offline builder](src/build.js) packages the same local implementation.

## Help improve IntentBridge

- **Found a missed constraint or incorrect warning?** [Report a review error](https://github.com/subhan6544/intentbridge-ai/issues/new?template=review.yml) with a small fictional example.
- **Tried both workflows?** [Run a paired comparison](CONTRIBUTING.md#compare-two-workflows) and share what improved or got worse.
- **Want to contribute code?** Check [open starter issues](https://github.com/subhan6544/intentbridge-ai/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) or [run a review example](CONTRIBUTING.md#reproduce-a-review-locally). No API key or dependency installation is needed.
