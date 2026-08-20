# ORIGIN Phased Roadmap

## Phase 0 — Architecture and repository setup

Goal: create the project plan, directory structure, interfaces, technology choices, and security model.

Deliverables:

- Architecture document.
- Roadmap document.
- Placeholder directories for future modules.
- Phase 1 implementation plan.

## Phase 1 — Basic web interface and model abstraction

Goal: build a local web chat connected to a model provider interface.

Deliverables:

- Vite React web app.
- Node.js API server.
- Shared TypeScript types.
- Mock model provider.
- Optional OpenAI-compatible provider using environment variables.
- Basic structured logging.
- Basic tests for model provider selection.

## Phase 2 — Memory

Goal: add transparent, user-controlled memory.

Deliverables:

- SQLite database.
- Memory categories.
- Memory create/search/update/delete APIs.
- Memory inspection UI.
- Memory disable and clear-all settings.

## Phase 3 — Agent runtime and tool framework

Goal: add planning, task state, standardized tools, and permission levels.

Deliverables:

- Agent runtime package.
- Tool registry.
- Tool schemas.
- Approval records.
- Task event logs.

## Phase 4 — Local PC agent

Goal: add explicitly permitted local operations.

Deliverables:

- Local tool host.
- Approved-folder configuration.
- Safe file read/list/create/edit tools.
- Approved command runner.

## Phase 5 — Vibe-coding agent

Goal: add a coding workflow separate from normal conversation.

Deliverables:

- Project inspection workflow.
- Implementation planning workflow.
- File editing workflow.
- Test and fix loop.
- Final change report.

## Phase 6 — Voice

Goal: add provider-neutral speech interfaces.

Deliverables:

- Speech-to-text interface.
- Text-to-speech interface.
- Optional local or API providers.
- Voice settings.

## Phase 7 — Video and YouTube subsystem

Goal: add YouTube workflow assistance without faking external API behavior.

Deliverables:

- Research/script/metadata helpers.
- Thumbnail workflow placeholder.
- Captions workflow.
- Official YouTube API integration plan.
- OAuth storage design.

## Phase 8 — Phone-to-PC communication

Goal: securely relay approved commands from phone to PC.

Deliverables:

- Authenticated command gateway.
- Risk classification.
- Confirmation flow.
- No unrestricted public local control port.

## Phase 9 — Proactive Observer

Goal: add configurable proactive behavior.

Deliverables:

- Observer settings.
- Quiet hours.
- Allowed monitoring categories.
- Notification priority rules.

## Phase 10 — Security hardening, startup, recovery, testing, and polish

Goal: make ORIGIN safer and more reliable for regular use.

Deliverables:

- Windows startup plan.
- Safe task recovery.
- Duplicate execution prevention.
- More tests.
- Log redaction review.
- Security review.
