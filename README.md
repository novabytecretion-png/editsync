# ORIGIN — Personal AI Agent

ORIGIN is planned as a private, modular personal AI agent. It is **not AGI**. The goal is to build an increasingly capable assistant with reasoning, planning, memory, tool use, self-checking, and user-controlled automation.

This repository is currently in **Phase 0: architecture and repository setup**. It contains planning documents and empty package folders only. Unfinished capabilities are intentionally documented as future work, not implemented features.

## Start here

- [Technical architecture](docs/architecture/origin-architecture.md)
- [Phase roadmap](docs/roadmap/phased-roadmap.md)
- [Phase 1 implementation plan](docs/roadmap/phase-1-plan.md)

## Proposed workspace layout

```text
apps/web/                  Future web chat interface
packages/agent-runtime/    Future planning and orchestration layer
packages/models/           Future AI model provider abstraction
packages/memory/           Future user-controlled memory subsystem
packages/tools/            Future standardized tool framework
packages/security/         Future permissions, approval, and PIN workflows
packages/shared/           Future shared types and helpers
packages/coding-agent/     Future coding/vibe-coding subsystem
packages/voice/            Future speech-to-text and text-to-speech interfaces
packages/observer/         Future proactive observer subsystem
packages/youtube/          Future YouTube workflow helpers and API integration
packages/phone-gateway/    Future phone-to-PC command gateway
local-pc-agent/            Future explicitly permitted local PC tools
scripts/                   Future developer helper scripts
```

## Cost goal

The initial target is to keep local development at ₹0 by using open-source tooling and optional API keys only when the owner chooses to connect an external model provider.

## Phase 1: running ORIGIN locally

Phase 1 is a small working local app. It includes a web chat, a backend API, a model provider interface, a free MockProvider, optional OpenAI-compatible external provider support, basic in-memory conversation state, structured logs, and tests.

It does **not** include long-term memory, PC control, voice, YouTube upload, phone control, wake-word detection, or proactive monitoring yet.

### 1. Required software

Install these first:

- Node.js 22 or newer.
- npm, which is included with Node.js.
- Git, if you want to clone or update the repository.

### 2. Installation

From the repository folder, install dependencies:

```bash
npm install
```

### 3. Configure ORIGIN

Copy the example environment file:

```bash
cp .env.example .env
```

The default settings use the free local MockProvider:

```env
ORIGIN_MODEL_PROVIDER=mock
ORIGIN_MODEL_NAME=origin-mock-v1
ORIGIN_SERVER_HOST=127.0.0.1
ORIGIN_SERVER_PORT=4317
```

Binding to `127.0.0.1` means the app is available on your own computer only by default.

### 4. Start ORIGIN

Run this quick check first:

```bash
npm run build
```

Then start the local ORIGIN server:

```bash
npm run dev
```

Open this address in your browser:

```text
http://127.0.0.1:4317
```

### 5. Using MockProvider

MockProvider is the default. It costs ₹0 and does not need an API key. It is intentionally simple: it confirms the app pipeline works but it is not a real intelligent model.

### 6. Configuring an external provider

Only do this if you already have an OpenAI-compatible API endpoint and key. Edit `.env`:

```env
ORIGIN_MODEL_PROVIDER=external
ORIGIN_MODEL_BASE_URL=https://api.openai.com/v1
ORIGIN_MODEL_NAME=your-model-name
ORIGIN_MODEL_API_KEY=your-api-key
```

Never commit `.env`. The repository includes `.gitignore` rules to keep local secret files out of Git.

### 7. Run tests and checks

```bash
npm test
npm run lint
npm run format:check
git diff --check
```

### 8. Troubleshooting

- If `npm install` fails, check that Node.js 22 or newer is installed.
- If the browser cannot open ORIGIN, make sure `npm run dev` is still running.
- If port `4317` is busy, change `ORIGIN_SERVER_PORT` in `.env`.
- If external provider mode fails, confirm that `ORIGIN_MODEL_API_KEY`, `ORIGIN_MODEL_BASE_URL`, and `ORIGIN_MODEL_NAME` are correct.
- Do not paste API keys into the web chat. Phase 1 does not need them in the browser.

## Current implemented boundaries

Currently works:

- Local web chat.
- MockProvider with no API key.
- Optional OpenAI-compatible provider path through environment variables.
- Temporary conversation state while the server is running.
- Persistent, manually controlled long-term memory.
- Clear conversation button.
- Memory create, view, filter, edit, disable, delete, and clear-all controls.
- Structured server logs with secret redaction.
- Tests for configuration, providers, conversation handling, memory, provider failure, and API endpoints.

Intentionally not built yet:

- Local PC control.
- Filesystem tools.
- Terminal tools.
- Voice input/output.
- YouTube API integration.
- Phone-to-PC commands.
- Proactive observer.

## Phase 2: long-term memory

ORIGIN now has a simple, persistent, user-controlled long-term memory system.

### What ORIGIN memory is

A memory is a saved note that you intentionally want ORIGIN to remember later. Examples:

- `preference`: “I prefer Hinglish explanations.”
- `project`: “ORIGIN is my personal AI assistant project.”
- `goal`: “I want to finish Phase 2 before adding PC control.”
- `instruction`: “Explain technical choices in beginner-friendly language.”

### Conversation history vs long-term memory

Conversation history is temporary chat context while the server is running. Long-term memory is saved in SQLite and survives restarts.

ORIGIN does **not** silently save every chat message as permanent memory. In Phase 2, memories are created manually through the Memory section or memory API.

### Using the Memory section

The Memory panel lets you:

- View saved memories.
- Filter by category.
- Create a memory.
- Edit a memory.
- Disable or re-enable a memory.
- Delete one memory.
- Clear all memories after typing the required confirmation text.

Disabled memories stay in the database but are not included as context for model calls.

### Memory categories

Allowed categories are:

- `preference`
- `personal_fact`
- `project`
- `goal`
- `important_event`
- `habit`
- `instruction`

### Memory privacy

Do not store API keys, passwords, PINs, session tokens, or authentication secrets as memories. ORIGIN logs memory actions such as create/update/delete, but it does not log memory content.

### SQLite database location

By default, memory is stored here:

```text
./data/origin.sqlite
```

You can change the path in `.env`:

```env
ORIGIN_DATABASE_PATH=./data/origin.sqlite
```

The `data/` folder and SQLite files are ignored by Git so local memories are not committed.

### Reset memory safely

Recommended method: open the Memory section and use **Clear all memories**. You must type:

```text
CLEAR ALL MEMORIES
```

Advanced method: stop ORIGIN, then delete the SQLite file at `ORIGIN_DATABASE_PATH`.
