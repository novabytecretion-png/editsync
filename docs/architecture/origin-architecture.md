# ORIGIN Technical Architecture

## 1. Architecture overview

ORIGIN should be built as a set of small, understandable modules instead of one giant application. Each module owns one responsibility and communicates through clear interfaces.

ORIGIN is **not true AGI**. It is designed as a personal autonomous AI agent that can grow over time with reasoning, planning, memory, tool use, self-checking, task decomposition, reflection, proactive behavior, and multimodal features.

### Main components

```text
User
  ↓
Interface layer
  ↓
Agent runtime
  ↓
Model abstraction ── external AI APIs or local models
  ↓
Tool system ── memory, files, terminal, coding, browser, voice, video, YouTube, phone gateway
  ↓
Permission and approval layer
  ↓
Approved local or remote action
```

## 2. Recommended technology stack

The simplest maintainable stack is:

| Area | Recommendation | Why |
| --- | --- | --- |
| Language | TypeScript | Beginner-readable, works in browser and server code, strong editor help. |
| Package manager | npm workspaces | Free, common, and simpler than adding extra tooling at the start. |
| Web UI | React with Vite | Fast local development, minimal setup, and no paid hosting requirement. |
| Local server | Node.js with Fastify or Express | Simple API server for chat, memory, and tool calls. Fastify is structured; Express is more familiar. |
| Database | SQLite | Free local file database, easy backups, no separate server needed. |
| ORM/query helper | Drizzle ORM or plain SQLite queries | Drizzle gives types without much complexity; plain SQL is acceptable for Phase 1. |
| Logging | Pino | Structured JSON logs, low overhead, widely used. |
| Validation | Zod | Validates tool inputs, model settings, and API requests in readable code. |
| Testing | Vitest | Simple TypeScript test runner. |
| Formatting/linting | Prettier and ESLint | Keeps code consistent for humans and AI agents. |

To keep the project at ₹0 initially, Phase 1 can run with a mock model provider. Real AI responses can be enabled later by setting environment variables for an optional provider.

## 3. Proposed directory tree

```text
README.md
apps/
  web/
    src/
      components/
      pages/
      services/
packages/
  agent-runtime/
    src/
      AgentRuntime.ts
      Plan.ts
      TaskState.ts
  models/
    src/
      ModelProvider.ts
      providers/
        MockModelProvider.ts
        OpenAICompatibleProvider.ts
  memory/
    src/
      MemoryStore.ts
      MemoryTypes.ts
  tools/
    src/
      Tool.ts
      ToolRegistry.ts
      permissions.ts
  security/
    src/
      ApprovalService.ts
      PermissionLevel.ts
  shared/
    src/
      Result.ts
      ids.ts
  coding-agent/
    src/
  voice/
    src/
  observer/
    src/
  youtube/
    src/
  phone-gateway/
    src/
local-pc-agent/
  src/
scripts/
docs/
  architecture/
  roadmap/
```

## 4. Component interfaces

### Interface layer

Initial role: provide a web chat UI.

Future role: add microphone input, voice output, mobile interface, notification controls, and memory management screens.

Expected interface:

```ts
interface ChatClient {
  sendMessage(input: ChatInput): Promise<ChatResponse>;
  listTasks(): Promise<TaskSummary[]>;
  requestApproval(approvalId: string, decision: ApprovalDecision): Promise<void>;
}
```

### Agent runtime

The runtime is the coordinator. It should understand requests, create plans, choose tools, inspect results, retry safe failures, ask for clarification, and preserve task state.

```ts
interface AgentRuntime {
  handleUserMessage(message: UserMessage): Promise<AgentResponse>;
  continueTask(taskId: string): Promise<AgentResponse>;
  cancelTask(taskId: string): Promise<void>;
}
```

### Model abstraction

The app must not depend on one AI provider. Providers should be swappable.

```ts
interface ModelProvider {
  id: string;
  displayName: string;
  generateText(request: ModelTextRequest): Promise<ModelTextResponse>;
  streamText?(request: ModelTextRequest): AsyncIterable<ModelTextChunk>;
}
```

Initial providers:

- `MockModelProvider`: free, local, deterministic responses for development.
- `OpenAICompatibleProvider`: optional API-based provider configured through environment variables.

API keys must never be hard-coded.

### Memory subsystem

Memory should be transparent and user-controlled. ORIGIN should not secretly collect sensitive information.

```ts
interface MemoryStore {
  createMemory(input: CreateMemoryInput): Promise<MemoryRecord>;
  searchMemories(query: MemoryQuery): Promise<MemoryRecord[]>;
  updateMemory(id: string, patch: UpdateMemoryInput): Promise<MemoryRecord>;
  deleteMemory(id: string): Promise<void>;
  clearAllMemories(): Promise<void>;
}
```

Memory categories:

- user preferences
- explicit facts
- projects
- goals
- important past events
- habits and patterns
- task history
- conversation summaries

Each memory should include source, category, confidence, creation date, last updated date, and whether the user explicitly approved it.

### Tool system

Every tool should declare what it does, what input it accepts, what output it returns, and what permission level it requires.

```ts
interface OriginTool<TInput, TOutput> {
  name: string;
  description: string;
  inputSchema: unknown;
  outputSchema: unknown;
  permissionLevel: PermissionLevel;
  run(input: TInput, context: ToolExecutionContext): Promise<ToolResult<TOutput>>;
}
```

Permission levels:

- `LOW_RISK`: read approved files, search project files, generate text or code drafts.
- `MEDIUM_RISK`: modify approved files, run development commands, install dependencies.
- `HIGH_RISK`: delete many files, change system settings, publish content, perform external account actions, restart or shut down the PC.

High-risk operations require explicit confirmation.

### Coding-agent subsystem

The coding agent should be separate from normal conversation. Its workflow should be:

1. Inspect the project.
2. Explain the architecture.
3. Create a plan.
4. Edit files.
5. Run tests.
6. Inspect failures.
7. Fix errors.
8. Re-run tests.
9. Report exactly what changed.

### Observer subsystem

The future Observer should monitor only explicitly permitted context. It should support proactive mode on/off, quiet hours, notification priority, and allowed monitoring categories.

It should say when it is making an inference instead of claiming certainty.

### Local PC agent

The local PC agent should expose only approved tools. It must not expose an unrestricted public control port.

Future allowed operations can include listing directories, reading files, creating files, modifying files, moving files, launching approved applications, executing approved commands, inspecting application output, and shutdown/restart after confirmation.

### YouTube subsystem

The YouTube subsystem is a placeholder until official API integration begins. Future features can include research, scripts, titles, descriptions, chapters, captions, analytics, thumbnail workflow, and upload or scheduling through official APIs and OAuth.

Do not fake YouTube API functionality. OAuth secrets must not be stored in source code.

### Phone-to-PC subsystem

Future command path:

```text
Phone
  ↓ authenticated communication
ORIGIN gateway
  ↓
Local PC agent
  ↓
Approved tool
  ↓
Result
```

Remote commands must distinguish harmless commands, commands requiring confirmation, and high-risk commands.

## 5. Local components vs APIs

| Component | Local first? | External API optional? | Notes |
| --- | --- | --- | --- |
| Web UI | Yes | No | Runs locally during early development. |
| Agent runtime | Yes | No | Core logic should remain owned by ORIGIN. |
| Memory database | Yes | No | SQLite keeps private data local. |
| Model inference | Optional | Yes | Mock provider is free; real models may use paid APIs or local models later. |
| Speech-to-text | Later | Yes | Can support local engines and external APIs through the same interface. |
| Text-to-speech | Later | Yes | Provider abstraction prevents lock-in. |
| YouTube upload | No | Yes | Must use official YouTube APIs and OAuth. |
| Phone gateway | Yes | Maybe | Avoid public unrestricted ports; consider secure relay only when needed. |
| PC control | Yes | No | Must run locally with explicit permissions. |

## 6. Data and memory design

Suggested SQLite tables:

- `memories`: user-controlled long-term memories.
- `memory_events`: audit history for memory creation, edits, deletion, and user approval.
- `conversations`: high-level conversation records.
- `conversation_messages`: messages, with optional redaction for sensitive content.
- `tasks`: active and past agent tasks.
- `task_events`: planning steps, tool calls, failures, retries, approvals, and completion.
- `approvals`: pending and completed permission requests.
- `settings`: user preferences such as language, proactive mode, and memory enabled/disabled.

Privacy rules:

- Do not store API keys in the database.
- Do not log secrets, passwords, OAuth tokens, or unnecessary private data.
- Let the user inspect, correct, delete, disable, and clear memory.
- Mark whether a memory was explicitly approved by the user.

## 7. Security risks and controls

| Risk | Control |
| --- | --- |
| Accidental destructive file changes | Require approval for medium/high-risk tools and keep backups where practical. |
| Unwanted external account actions | Treat publishing, upload, scheduling, and OAuth actions as high risk. |
| API key leakage | Use environment variables and redact secrets from logs. |
| Remote command abuse | Authenticate phone commands and never expose unrestricted local ports. |
| Prompt injection through files/web pages | Treat external content as untrusted and require approval before risky actions. |
| Overactive proactive notifications | Add quiet hours, categories, and priority thresholds. |
| False sense of authentication certainty | Use PIN/confirmation flows; do not claim biometric certainty. |
| Crash causing duplicate work | Persist task state and make resumed tasks idempotent where possible. |

## 8. What can realistically remain ₹0

Likely ₹0:

- Repository setup.
- Web UI development.
- Mock model provider.
- SQLite memory storage.
- Local logs.
- Tool framework.
- Basic coding-agent scaffolding.
- Local-only development and tests.

May cost money later:

- External AI model API calls.
- Cloud hosting.
- Speech-to-text or text-to-speech APIs.
- Remote relay infrastructure for phone-to-PC commands.
- YouTube API usage is generally free within quotas, but related services or hosting may cost money.

## 9. First milestone in beginner-friendly language

The first useful milestone is a tiny local web chat that proves ORIGIN's foundation works. It should show a chat screen, send a message to the backend, pass that message through the model interface, and return a response from a free mock model.

This is like building the empty electrical wiring in a house before buying expensive appliances. The mock model is not smart, but it lets us confirm the app shape is correct before connecting real AI services.
