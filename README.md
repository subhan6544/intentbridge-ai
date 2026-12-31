# IntentBridge AI

An open-source intent-understanding, prompt-generation and response-review toolkit designed to make working with AI more accessible. Instead of assuming that users already know how to write precise prompts, IntentBridge helps them articulate the outcome, preserve requirements and verify what an AI actually returned.

**Status: initial MVP (0.1.0).** This is an early implementation, not a mature or independently evaluated product. Contributions and feedback are welcome.

## What it does

1. Accepts informal or ambiguous instructions in plain language.
2. Identifies a likely task domain and asks clarification questions.
3. Creates a structured prompt with the user's confirmed requirements, open questions, domain-specific quality checks and evidence requirements.
4. Screens a supplied AI response for potential coverage gaps and prepares a corrective prompt.

The local baseline supports game development, software, research, writing, and general tasks. Optional Claude API processing adds model-based interpretation, prompt improvement and review. No external model is required to use the local mode.

### Example

Input: “Make my game more realistic.”

Instead of silently assuming this means better graphics, the tool asks whether realism concerns physics, visuals, character behavior, or simulation fidelity. It includes relevant checks such as collisions, gravity, friction, materials, animation, performance, and validation scenarios. In the review stage, a response that only mentions lighting is flagged as not providing evidence of physical behavior.

## Quick start

Requirements: Node.js 22 or newer. No third-party runtime packages are required.

```sh
npm start
```

Open <http://127.0.0.1:4173> in your browser. Enter a request, answer clarification questions, generate a prompt, and optionally paste the target AI's response to review it.

```sh
npm test
```

### Optional Claude mode

Set both variables in your own shell:

```powershell
$env:ANTHROPIC_API_KEY = 'your-key'
$env:ANTHROPIC_MODEL = 'your-available-model-id'
npm start
```

On macOS/Linux use `export ANTHROPIC_API_KEY=...` and `export ANTHROPIC_MODEL=...`.
Select Claude in the interface only if you want to send that request to Anthropic. The API is separate from Claude's consumer subscription; verify pricing and available model IDs in Anthropic's documentation. Never paste API keys or sensitive data into the application's text fields. Keys are read from the server environment, not from browser JavaScript.

## How it works

```text
User's request -> intent analysis -> clarifying questions
    -> structured requirements -> generated prompt
    -> user's AI response -> evidence screening -> corrective prompt
```

- `src/engine.js`: deterministic domain profiles, clarifications, prompt construction and coverage screening.
- `src/claude.js`: optional server-side Claude Messages API integration; checked JSON output and explicit model errors.
- `src/server.js`: loopback-only HTTP API and static application.
- `public/`: interactive web interface.
- `test/`: automated engine and HTTP integration tests, including mocked provider responses.

## Honest limitations and privacy

- Local mode uses rules and keyword coverage; it does not understand every task like a language model. A matched term is not proof that a requirement was satisfied. Model-based review is also fallible.
- The tool cannot independently confirm files, execution, tests or results merely from a pasted response. It identifies checks for human or tool-assisted verification.
- Local mode does not transmit prompts over the network. The application does not persist request history. Claude mode transmits user-provided content to Anthropic and may incur API charges; provider policies apply.
- This MVP is intended for local use, not public server deployment. Authentication, rate limiting, persistent storage and multi-user access are not implemented.
- The Claude adapter has mock coverage; live provider behavior requires a configured account and model.

## Roadmap

- Better intent classification and domain packs with test fixtures.
- Semantic requirement tracking and structured acceptance criteria.
- Model-agnostic provider adapters and evaluation benchmarks.
- Multilingual input and accessibility testing.
- Optional project context integrations and evidence-based reviews of real artifacts.
- Privacy-respecting usage studies and contributor documentation.

See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute and [LICENSE](LICENSE) for the MIT license.
