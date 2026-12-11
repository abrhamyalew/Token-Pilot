# Token Pilot

![Site Image](Token_Pilot.png)

<p align="center">
  <a href="https://github.com/abrhamyalew/Token-Pilot"><img src="https://img.shields.io/badge/tests-154%20passing-brightgreen?style=flat-square&logo=vitest&logoColor=white" alt="Tests" /></a>
  <a href="https://github.com/abrhamyalew/Token-Pilot"><img src="https://img.shields.io/badge/classification_latency-1.93ms-blue?style=flat-square&logo=speedtest&logoColor=white" alt="Classification Latency" /></a>
  <a href="https://github.com/abrhamyalew/Token-Pilot"><img src="https://img.shields.io/badge/cost_reduction-89.2%25--95.2%25-success?style=flat-square" alt="Cost Reduction" /></a>
  <a href="https://github.com/abrhamyalew/Token-Pilot"><img src="https://img.shields.io/badge/API-OpenAI%20Compatible-412991?style=flat-square&logo=openai&logoColor=white" alt="API" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://nestjs.com/"><img src="https://img.shields.io/badge/NestJS-10-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS" /></a>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js&logoColor=white" alt="Next.js" /></a>
</p>

> **Deterministic Sub-5ms Intelligent Prompt Router & Cost Optimizer for Large Language Models**

Token Pilot is an open-source, drop-in LLM gateway that analyzes prompt complexity in real time and routes requests to the cheapest capable model tier. By evaluating prompts across a 12-signal heuristic vector in **1.93ms average latency** (verified by benchmark, **91.7%** exact tier match), Token Pilot eliminates the latency and API cost of using an LLM to classify another LLM while cutting projected downstream inference bills by **89.2% to 95.2%** (compared against a Claude Fable 5.2 frontier baseline).

---

## Verified Benchmarks & Empirical Test Evidence

Every metric and latency claim in this repository is backed by automated test suites and reproducible benchmark harnesses.

### 1. Classification Latency & Accuracy Benchmark (`npm run eval`)

Evaluated against the 60-prompt multi-domain dataset in [eval/prompts/eval-set.json](file:///d:/Projects/token-pilot/eval/prompts/eval-set.json) across low, medium, and high complexity prompts:

| Metric | Heuristic Rules Engine | LLM Classifier (Qwen 3.8 27B on Groq) | Frontier Baseline (Claude Fable 5.2) | Evidence Source |
|:-------|:-----------------------|:--------------------------------------|:-------------------------------------|:----------------|
| **Classification Latency** | **1.93 ms** (avg) | 2,006.1 ms (avg, live API) | N/A (routes all to max tier) | [eval/results/comparison.json](file:///d:/Projects/token-pilot/eval/results/comparison.json#L8) |
| **Projected Cost Savings** | **95.2%** free tier (**89.2%** paid) | **94.6%** free tier (**87.0%** paid) | 0.0% (baseline) | [eval/results/pareto.svg](file:///d:/Projects/token-pilot/eval/results/pareto.svg) |
| **Alignment Rubric Score** | **4.66 / 5.00** | **4.66 / 5.00** | Reference baseline | [eval/results/scores.json](file:///d:/Projects/token-pilot/eval/results/scores.json#L4) |
| **Classification Cost** | **$0.0000** (Zero API calls) | **$0.0000** (Groq Free Tier; ~$0.00028 paid) | $0.0000 | Pure TypeScript / Groq LPU |
| **Exact Tier Match Rate** | **91.7%** (55/60) | **90.0%** (54/60) | N/A | [eval/results/comparison.json](file:///d:/Projects/token-pilot/eval/results/comparison.json#L7) |

> **Reproduce yourself:**
> ```bash
> npm run eval        # Runs 60 benchmark prompts and computes latency & accuracy
> npm run eval:judge  # Evaluates output quality using LLM-as-a-judge (1-5 scale)
> npm run eval:chart  # Generates the Pareto frontier vector chart in eval/results/pareto.svg
> ```

---

### 2. Unit & Integration Test Suite (`npm test`)

**154 automated tests across 21 test files** verify correctness across feature extraction, scoring bounds, pricing calculators, rate limiters, resilience primitives, and provider adapters:

| Component | Tests | What is Formally Verified | Test File |
|:----------|:------|:--------------------------|:----------|
| **Feature Extractor** | 20 passed | Token approximation ($W \times 1.3$), sentence length, graduated code block scoring (0.0, 0.3, 0.7, 1.0), strong/weak reasoning keywords, 40-char sliding window negation subtraction, and domain term density. | [feature-extractor.spec.ts](file:///d:/Projects/token-pilot/src/classifier/feature-extractor.spec.ts) |
| **Scoring Engine** | 14 passed | Clamped output ranges $[0.0, 1.0]$, low/medium/high/high_alt threshold assignments, formal language multipliers, and boundary confidence formulas. | [scoring-engine.spec.ts](file:///d:/Projects/token-pilot/src/classifier/scoring-engine.spec.ts) |
| **Cost Registry** | 5 passed | Exact dollar formulas, pricing rates per 1k tokens, tier-to-model resolution, and frontier delta calculations. | [registry.spec.ts](file:///d:/Projects/token-pilot/src/shared/cost-registry/registry.spec.ts) |
| **BYOK Validator** | 6 passed | Key prefixes for OpenAI (`sk-`), Anthropic (`sk-ant-`), DeepSeek (`sk-`), Google AI Studio (`AIza`), and Groq (`gsk_`). | [byok-validator.spec.ts](file:///d:/Projects/token-pilot/src/providers/byok-validator.spec.ts) |
| **Router Service** | 11 passed | SSE chunk streaming, non-blocking asynchronous logging, exponential backoff retries, 30s provider timeout, non-retryable error fast-fail, and demo token ceiling (2048). | [router.service.spec.ts](file:///d:/Projects/token-pilot/src/router/router.service.spec.ts) |
| **Circuit Breaker** | 13 passed | CLOSED/OPEN/HALF_OPEN state transitions, timer-based recovery, execute() wrapper, concurrent probe behavior, and force-reset. | [circuit-breaker.spec.ts](file:///d:/Projects/token-pilot/src/providers/circuit-breaker.spec.ts) |
| **Provider Registry** | 11 passed | Adapter resolution, tier mapping, fallback chain activation when primary circuit is OPEN, all-providers-down error, skip-unhealthy fallbacks, and recovery after success. | [provider-registry.service.spec.ts](file:///d:/Projects/token-pilot/src/providers/provider-registry.service.spec.ts) |
| **Validation Pipe** | 17 passed | Message array structures, role validation, temperature limits $[0.0, 2.0]$, and max token enforcement. | [chat-request-validation.pipe.spec.ts](file:///d:/Projects/token-pilot/src/router/chat-request-validation.pipe.spec.ts) |
| **Rate Limiter** | 8 passed | Sliding-window IP tracking, header injection (`X-RateLimit-*`), and 429 status enforcement. | [rate-limiter.service.spec.ts](file:///d:/Projects/token-pilot/src/rate-limiter/rate-limiter.service.spec.ts) |
| **API Key Guard** | 5 passed | Master Bearer authentication and header/query extraction. | [api-key.guard.spec.ts](file:///d:/Projects/token-pilot/src/auth/api-key.guard.spec.ts) |

---

## Pricing Matrix & Cost Registry

Rates are defined in [src/shared/cost-registry/registry.ts](file:///d:/Projects/token-pilot/src/shared/cost-registry/registry.ts) in USD per 1,000 tokens (converted here to USD per 1M tokens for industry standard comparison):

| Tier | Default Model | Provider | Input / 1M Tokens | Output / 1M Tokens | Max Output Tokens | Context Window |
|:-----|:--------------|:---------|:------------------|:-------------------|:------------------|:---------------|
| **LOW** | `qwen/qwen3.8-27b` | Groq | **$0.00** (Free Tier; $0.80 paid) | **$0.00** (Free Tier; $4.00 paid) | 16,384 | 131,072 |
| **LOW (Alt)** | `llama-3.3-70b-versatile` | Groq | **$0.00** (Free Tier; $0.59 paid) | **$0.00** (Free Tier; $0.79 paid) | 32,768 | 128,000 |
| **MEDIUM** | `gemini-3.6-flash` | Google | **$0.00** (Free Tier; $0.75 promo) | **$0.00** (Free Tier; $3.75 promo) | 65,536 | 1,000,000 |
| **MEDIUM (Alt)** | `deepseek-flash` | DeepSeek | **$0.15** (off-peak) | **$0.60** (off-peak) | 384,000 | 1,000,000 |
| **HIGH** | `gpt-6.1-terra` | OpenAI | **$1.00** | **$5.00** | 128,000 | 1,050,000 |
| **HIGH (Opus)** | `claude-opus-5-5` | Anthropic | **$4.00** | **$20.00** | 128,000 | 1,000,000 |
| **HIGH_ALT (Frontier)** | `claude-fable-5-2` | Anthropic | **$8.00** | **$40.00** | 128,000 | 1,000,000 |

### Classifier Modes & Recommended Model

Token Pilot supports two classification modes on `/v1/chat/completions`:

- **Heuristic Rules (`classifier: "rules"`, default)**: Deterministic 12-signal feature vector scoring in ~1.93ms with $0.00 API cost and zero external calls.
- **LLM Classifier (`classifier: "llm"`, recommended: `groq` / `qwen/qwen3.8-27b`)**: Uses structured JSON classification and defaults to **Qwen 3.8 27B on Groq** (`qwen/qwen3.8-27b`). Because Qwen 3.8 27B runs on Groq's free tier ($0.00 classification cost) with fast LPU inference, using it as your LLM classifier eliminates classification fees while keeping accuracy high. You can override `classifier_provider` and `classifier_model` per request or in the Configuration UI.

### Mathematical Cost Calculation

For every request processed by Token Pilot, exact costs and savings are computed using the formula:

$$\text{Actual Cost} = \left(\frac{\text{prompt\_tokens}}{1000} \times \text{InputRate}\right) + \left(\frac{\text{completion\_tokens}}{1000} \times \text{OutputRate}\right)$$

$$\text{Frontier Baseline Cost} = \left(\frac{\text{prompt\_tokens}}{1000} \times 0.008\right) + \left(\frac{\text{completion\_tokens}}{1000} \times 0.040\right)$$

$$\text{Savings} = \text{Frontier Baseline Cost} - \text{Actual Cost}$$

---

## Resilience

Token Pilot implements production-grade fault tolerance across the entire request pipeline:

```mermaid
flowchart LR
    A[Incoming Request] --> B[Request Context\nUUID + X-Request-Id]
    B --> C[Classifier]
    C --> D{Circuit\nBreaker}
    D -->|CLOSED| E[Primary Provider]
    D -->|OPEN| F[Fallback Chain]
    F --> G[Next Healthy Provider]
    E --> H{Success?}
    G --> H
    H -->|Yes| I[Record Success\nClose Circuit]
    H -->|No| J[Retry with Backoff]
    J -->|Retryable| K{Attempts\nLeft?}
    K -->|Yes| E
    K -->|No| L[Record Failure\nMay Open Circuit]
    J -->|Non-retryable| L
    I --> M[Response + Routing Metadata]
```

| Layer | Behavior |
|:------|:---------|
| **Circuit Breaker** | Per-provider 3-state machine (CLOSED / OPEN / HALF_OPEN). Opens after 3 consecutive failures, stays open for 60s, then allows one probe request. |
| **Fallback Chain** | When the primary provider's circuit is open, requests are routed to the next healthy provider in the tier's chain: `low: [groq, google]`, `medium: [google, groq]`, `high: [openai, anthropic, deepseek]`. |
| **Retry + Backoff** | Up to 2 retries (3 total attempts) with exponential backoff (500ms, 1000ms). Only retries transient errors (429, 5xx, network faults). Auth errors (401/403) fail immediately. |
| **Request Timeout** | 30s hard limit on provider calls via `Promise.race`. Streaming requests timeout between chunks. |
| **Structured Logging** | JSON log lines in production, pretty-print in development. Every log entry includes a `requestId` (UUID) propagated via `AsyncLocalStorage` for end-to-end tracing. |
| **Error Boundaries** | Next.js `error.tsx` at root and dashboard levels. `global-error.tsx` catches layout crashes. Dashboard boundary detects gateway offline vs generic errors. |

---

## How Feature Extraction Works (12 Signals)

The feature extractor ([packages/classifier/src/feature-extractor.ts](file:///d:/Projects/token-pilot/packages/classifier/src/feature-extractor.ts)) executes synchronously before any provider call:

1. **Token Count Approximation**: $W \times 1.3$ (word count multiplied by whitespace ratio). Avoids heavy tokenizer dependencies while matching BPE within ~5%.
2. **Average Sentence Length**: Measures grammatical complexity ($\text{tokens} / \text{sentence count}$).
3. **Question Count**: Counts interrogative markers (`?`).
4. **Graduated Code Block Scoring**:
   - `0.0`: No code.
   - `0.3`: Inline backticks (e.g. `` `variable` ``).
   - `0.7`: Single fenced block under 10 lines.
   - `1.0`: Multi-block or code >= 10 lines.
5. **Reasoning Keywords**: Multi-word phrases (*"explain why"*, *"step-by-step"*, *"compare and contrast"*, *"trade-off"*, *"formally prove"*) scored at 1.0 weight; single ambiguous words (*"analyze"*, *"evaluate"*, *"refactor"*) scored at 0.5 weight.
6. **Simplicity Dampeners**: Negative weight (-0.10) for utility terms (*"summarize"*, *"translate"*, *"fix spelling"*, *"tldr"*, *"format"*).
7. **40-Character Negation Window**: Checks the 40 characters preceding a keyword match. If a negation word (*"don't"*, *"no need to"*, *"never"*, *"avoid"*) is present, the hit is decremented.
8. **Constraint Count**: Counts restrictive directives (*"must"*, *"mandatory"*, *"strictly"*, *"limit"*, *"ensure"*).
9. **Structural Depth**: Aggregates Markdown headers (`#`), bullet items (`-`, `*`), numbered steps (`1.`), and XML tags.
10. **Domain Term Density**: Scans a curated vocabulary spanning computer science, cryptography, distributed systems, mathematics, physics, law, and biology.
11. **Formal Language Multiplier**: Detects theoretical keywords (*"formally verify"*, *"safety and liveness"*, *"game-theoretic"*, *"threshold theorem"*). When detected in short, text-only prompts, score is boosted by up to $1.0 + (0.6 \times \text{density})$.
12. **Multi-Turn & System Directives**: Incorporates conversation depth and system message presence.

---

## Getting Started

### Prerequisites

- **Node.js**: `v20.x` or higher
- **npm**: `v10.x` or higher
- **PostgreSQL Database**: Supabase or standard PostgreSQL instance

---

### Installation

```bash
git clone https://github.com/abrhamyalew/Token-Pilot.git
cd Token-Pilot
npm ci
```

---

### Environment Setup

#### Option A: Interactive Setup Wizard (Recommended)

Token Pilot includes an interactive 8-stage terminal wizard that automatically opens provider dashboards in your default browser, captures API keys securely without terminal echo, generates secure gateway tokens, writes `.env`, and syncs database tables:

```bash
npm run wizard
```

The wizard walks you through:
1. **PostgreSQL / Supabase**: Automatically opens your Supabase dashboard and configures `DATABASE_URL`.
2. **Groq API**: Opens Groq Console to grab free-tier API keys for Qwen 3.8 27B (recommended for both LOW-tier routing and $0.00 LLM classification) and Llama models.
3. **Google AI Studio**: Opens AI Studio for Gemini 3.6 Flash configuration.
4. **OpenAI**: Configures GPT-6.1 Terra / GPT-5.5 frontier keys.
5. **Anthropic**: Configures Claude Fable 5.2 / Opus 5.5 / Sonnet 5.5 keys.
6. **DeepSeek (Optional)**: Configures low-cost reasoning keys.
7. **Gateway Master Key**: Automatically generates a cryptographically secure random Bearer token (`API_KEY`) using Node crypto or OpenSSL.
8. **Automated Database Sync**: Prompts to run `drizzle-kit push` immediately so tables are ready.

---

#### Option B: Manual Configuration

If you prefer to configure manually, copy `.env.example` into `.env`:

```bash
cp .env.example .env
```

Populate your `.env` file:

```env
DATABASE_URL=postgresql://postgres:your-password@db.your-project.supabase.co:5432/postgres

# Server-Side Provider Keys
GROQ_API_KEY=gsk_your_groq_key
GOOGLE_API_KEY=AIzayour_google_key
OPENAI_API_KEY=sk-your_openai_key
ANTHROPIC_API_KEY=sk-ant-your_anthropic_key
DEEPSEEK_API_KEY=sk-your_deepseek_key

# Security & Rate Limiting
API_KEY=your_optional_gateway_bearer_token
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW_MS=3600000

# Server Config
PORT=3000
NODE_ENV=development
```

For the Next.js frontend, copy `web/.env.local.example`:

```bash
cp web/.env.local.example web/.env.local
```

```env
GATEWAY_URL=http://localhost:3000
NEXT_PUBLIC_GATEWAY_URL=http://localhost:3000
```

---

### Database Migration

Push schema tables (`request_logs`) using Drizzle ORM:

```bash
npm run db:push
```

To view live telemetry in Drizzle Studio:

```bash
npm run db:studio
```

---

### Running Development Servers

**Terminal 1 (Backend Gateway - Port 3000):**
```bash
npm run dev
```

**Terminal 2 (Web Interface - Port 3001):**
```bash
cd web
npm run dev
```

Visit [http://localhost:3001](http://localhost:3001) in your browser.

---

## Integration Guide

Token Pilot is a drop-in replacement for the OpenAI API.

### 1. Python (`openai` SDK)

```python
from openai import OpenAI

# Point OpenAI client directly to Token Pilot Gateway
client = OpenAI(
    base_url="http://localhost:3000/v1",
    api_key="your_gateway_api_key"
)

response = client.chat.completions.create(
    model="auto",
    messages=[
        {"role": "system", "content": "You are an expert engineer."},
        {"role": "user", "content": "Write a lock-free ring buffer in Rust."}
    ],
    stream=True,
    extra_body={
        # Optional: Bring Your Own Keys directly from the client
        "user_api_keys": {
            "anthropic": "sk-ant-...",
            "openai": "sk-..."
        }
    }
)

for chunk in response:
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)
```

### 2. TypeScript / Node.js (`openai` SDK)

```typescript
import OpenAI from 'openai';

const openai = new OpenAI({
  baseURL: 'http://localhost:3000/v1',
  apiKey: process.env.TOKEN_PILOT_KEY || 'dummy-key',
});

async function main() {
  const completion = await openai.chat.completions.create({
    model: 'auto',
    messages: [
      { role: 'user', content: 'Format this list into JSON: Apple, Banana, Orange' }
    ],
  });

  console.log(completion.choices[0].message.content);
  console.log('Routing Telemetry:', (completion as any).routing);
}

main();
```

### 3. cURL

```bash
curl http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your_gateway_api_key" \
  -d '{
    "model": "auto",
    "messages": [
      { "role": "user", "content": "Explain why distributed transactions require two-phase commit." }
    ],
    "stream": false
  }'
```

**Response Payload (`routing` metadata extension):**

```json
{
  "id": "chatcmpl-a1b2c3d4",
  "object": "chat.completion",
  "created": 1740139200,
  "model": "gemini-3.6-flash",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Two-phase commit (2PC) ensures atomic commitment across multiple distributed nodes..."
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 16,
    "completion_tokens": 184,
    "total_tokens": 200
  },
  "routing": {
    "tier": "medium",
    "classifier": "rules",
    "score": 0.145,
    "confidence": 0.88,
    "model": "gemini-3.6-flash",
    "provider": "google",
    "actual_cost": 0.000000,
    "frontier_cost": 0.033600,
    "savings": 0.033600,
    "latency_ms": 284,
    "classify_latency_ms": 1
  }
}
```

---

## API Reference

### Core Endpoints

| Method | Endpoint | Description |
|:-------|:---------|:------------|
| `POST` | `/v1/chat/completions` | Standard OpenAI chat completion endpoint (supports JSON & SSE streaming). |
| `GET` | `/health` | Gateway health check and upstream provider readiness status. |
| `GET` | `/api/stats/summary` | Aggregate telemetry: total requests, total savings ($), average latency, and tier breakdown. |
| `GET` | `/api/stats/recent?limit=50` | Recent request history log with per-request token usage and routing breakdown. |
| `GET` | `/api/stats/timeseries?days=7` | Daily request volume and accumulated cost delta timeseries. |

---

## Production Deployment (Docker)

```bash
# Build multi-stage container
docker build -t token-pilot .

# Run with environment file
docker run -d \
  -p 3000:3000 \
  --name token-pilot \
  --env-file .env \
  token-pilot
```

---
