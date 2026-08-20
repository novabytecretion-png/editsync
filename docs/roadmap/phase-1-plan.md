# Exact Phase 1 Implementation Plan

## Goal

Build the smallest useful ORIGIN prototype: a local web chat that talks to a model abstraction. It should not include memory, PC control, voice, YouTube, or phone control yet.

## Step-by-step plan

1. Create an npm workspace with `apps/web`, `packages/models`, `packages/shared`, and a small server package if needed.
2. Add TypeScript configuration shared by all packages.
3. Add a Vite React web app with one chat page.
4. Add a backend endpoint: `POST /api/chat`.
5. Define shared request and response types:
   - `ChatMessage`
   - `ChatRequest`
   - `ChatResponse`
   - `ModelProviderConfig`
6. Implement `ModelProvider` in `packages/models`.
7. Add `MockModelProvider` so Phase 1 can run at ₹0.
8. Add an optional OpenAI-compatible provider configured only through environment variables:
   - `ORIGIN_MODEL_PROVIDER`
   - `ORIGIN_MODEL_BASE_URL`
   - `ORIGIN_MODEL_NAME`
   - `ORIGIN_MODEL_API_KEY`
9. Add simple structured logs for chat requests and provider selection, with secret redaction.
10. Add tests for provider selection and mock responses.
11. Add a beginner-friendly README section explaining how to run the prototype.

## Non-goals for Phase 1

- No long-term memory.
- No file modification tools.
- No terminal execution tools.
- No PC control.
- No voice input or output.
- No YouTube API integration.
- No phone-to-PC remote commands.
- No proactive observer.

## Acceptance criteria

Phase 1 is complete when:

- The owner can run the app locally.
- A web page shows a chat input and chat history.
- Sending a message returns a response from the mock provider without paid services.
- The model provider is selected through configuration instead of hard-coded business logic.
- No API keys are committed to source code.
- Basic tests pass.

## Beginner explanation

Phase 1 builds the front door and wiring for ORIGIN. The chat screen is the front door. The model interface is the wiring. The mock model is a safe test bulb that proves the wiring works before connecting a powerful AI service.
