# IntentBridge AI

**Describe your idea, decide what matters, then check the answer you get.**

IntentBridge turns a rough request into a prompt you can use with your preferred AI assistant. The builder and response checks run locally in the browser. No sign-in, API key, package install or model download is required for the default experience.

[![Test](https://github.com/subhan6544/intentbridge-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/subhan6544/intentbridge-ai/actions/workflows/ci.yml) · [MIT license](LICENSE) · [Contributing](CONTRIBUTING.md)

## Try it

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

## Capabilities in 0.2.0

| Area | What is included |
| --- | --- |
| Task categories | Game development, software, writing, research, data analysis, visual design, learning and general tasks |
| Prompt builder | Editable examples, optional focus selections, context, constraints, acceptance criteria, three lengths and five target formats |
| Response review | Requirement-by-requirement checks, quoted evidence, line numbers, planned changes, possible negations, missing mentions and a follow-up prompt |
| Portable use | Browser-based local engine, Markdown downloads and a dependency-free single-file build |
| Optional AI | Explicit per-request Claude refinement and response assessment through the local server |

### How to interpret findings

Local matching uses English-language rules and vocabulary. It cannot establish meaning, inspect files or confirm that code ran. **Mentioned** means related wording was present. **Check wording** highlights a possible negation or exclusion. **Partial match** can mean a number was missing or different. A paraphrase can go undetected. Unselected focus ideas are marked optional and excluded from the gap count.

You can put simple limits such as `under 120 words` or `at most 50 words` in the idea, context or Requirements. The counter evaluates the entire reply, including headings. It counts letter and number groups and treats decimal numbers as one group. A section-specific limit may be interpreted as applying to the whole reply.

For timing checks, prefer a standalone requirement such as `Latency under 200 ms`. Report the metric and value together in one sentence. Check the metric, units and any multiple measurements manually. Racing physics checks look for a wet and dry braking comparison with distances and two FPS values. A count of zero means the rules found no gaps. It cannot establish that measurements are real.

## Optional Claude integration

The server reads `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` from the environment. Use your own model ID and keep credentials out of the repository. The example environment file is a reference. The app does not load it automatically.

When both variables are set, restart the server. **Refine with Claude** and **Ask Claude** ask for confirmation before sending task content to Anthropic. The review also sends the pasted answer. Charges may apply. Never provide secrets in a prompt. Changing the brief returns to the local preview.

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

## Development

- `npm test` runs engine, adapter, HTTP and packaging tests using the built-in Node test runner.
- `npm run check` also checks interface syntax and builds the standalone file.
- `node src/smoke.js` exercises the desktop and mobile workflows on Linux with an existing `google-chrome` binary. It exits with a clear error if the binary is unavailable. It installs nothing.

The browser and server share [one engine](public/engine.js). The [server](src/server.js) exposes an explicit list of public assets and keeps [provider credentials](src/claude.js) out of the browser. The [offline builder](src/build.js) packages the same local implementation.

Feedback is welcome, particularly real examples of ambiguous prompts, missed constraints and false positives. Please remove private data before posting an [issue](https://github.com/subhan6544/intentbridge-ai/issues).
