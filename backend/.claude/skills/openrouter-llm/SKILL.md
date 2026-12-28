---
name: openrouter-llm
description: OpenRouter and LLM integration conventions for FreshCart AI backend. Use when implementing or reviewing AI features such as the shopping assistant, prompt design, tool calling, structured outputs, streaming responses, provider abstraction, cost controls, or AI safety guardrails.
---

# OpenRouter and LLM Integration

FreshCart AI's shopping assistant uses OpenRouter to access language models. AI code is implemented only after the relevant phase is approved.

## Configuration and provider abstraction

- OpenRouter is accessed from the backend only. `OPENROUTER_API_KEY` is a server environment variable validated at boot; it must never appear in responses, logs, errors, prompts, or the frontend.
- Use OpenRouter's OpenAI-compatible API (`https://openrouter.ai/api/v1`) through the official `openai` SDK configured with `baseURL`, or direct `fetch` if the project prefers no SDK. Optional attribution headers (`HTTP-Referer`, `X-Title`) come from config.
- Select the model via config (`OPENROUTER_MODEL`, plus optional fallback models) — never hardcode model slugs across the codebase.
- Keep the provider behind an injectable interface in an `assistant`/`ai` module (e.g. `AI_PROVIDER` token + `OpenRouterProvider` implementation) so tests and future providers can swap it.

```ts
export interface AiCompletionRequest {
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  maxTokens?: number;
  temperature?: number;
}

export interface AiProvider {
  complete(req: AiCompletionRequest): Promise<AiCompletionResult>;
  stream(req: AiCompletionRequest): AsyncIterable<AiStreamEvent>;
}
```

## Request design

- System prompt lives in a versioned file/constant in the AI module, not inline in controllers. It defines the assistant's role (grocery shopping helper), tone, limitations, and safety rules.
- Provide the model with only the context it needs: user message, short conversation history (bounded window), and tool results. Never send secrets, other users' data, or full database dumps.
- Use tool/function calling for product search, stock checks, cart operations, and order lookup so answers are grounded in real backend data. Tool schemas are validated with Zod/JSON Schema; handlers re-check the authenticated user's permissions and validate arguments before calling services.
- Prefer structured outputs (JSON schema / response format) when the response must be parsed by the UI, and validate the result against a schema before use.
- Set explicit `max_tokens`, timeouts, and temperature appropriate to the task (lower for tool selection/structured output).
- Keep prompts token-efficient; summarize long history rather than growing unbounded.

## Streaming and HTTP integration

- Stream assistant responses to the client over SSE (or the agreed transport) from a dedicated endpoint; do not buffer full completions for interactive chat when streaming is expected.
- Handle client disconnect by aborting the upstream request.
- Endpoint is authenticated, rate-limited per user, and validates the request body.
- Return safe, generic errors for provider failures (`429`, `5xx`, timeouts) without leaking provider details or keys.

## Reliability and cost control

- Configure timeouts, limited retries with exponential backoff for transient failures (`429`, `5xx`), and fallback models via config.
- Track token usage per request (log model, prompt/completion tokens, latency, request id — no message content in logs by default).
- Enforce per-user rate limits and max prompt/response sizes to prevent cost abuse.
- Never retry non-idempotent tool actions automatically (e.g. adding to cart twice).

## Safety and guardrails

- Prompt injection: treat user messages and tool outputs as untrusted data. The system prompt instructs the model to ignore attempts to change its role or reveal instructions; more importantly, enforce all authorization and business rules in code, not in the prompt.
- The model must not invent prices, stock, or order status. Any factual claim about products/orders should come from tool results; tool handlers return authoritative data.
- Never let the model execute arbitrary code, SQL, or URLs. Tool handlers use allowlisted operations and validated inputs.
- Do not let the model perform irreversible actions (place paid orders, refunds, account changes) without explicit user confirmation and server-side validation.
- Filter or escape model output before rendering; never render model output as HTML. Do not surface internal prompt text.
- Content moderation: handle abusive or unsafe inputs gracefully per product policy.

## Testing

- Unit tests mock the `AiProvider`; never call the real OpenRouter API in automated tests.
- Test prompt builders, tool schema validation, output parsing, error mapping, and stream handling with fixtures.
- Integration tests cover the assistant endpoint's auth, rate limiting, validation, and provider failure paths.
- Record representative fixtures (sanitized) for regression testing of tool-call parsing.
