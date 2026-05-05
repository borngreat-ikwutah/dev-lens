# DevLens 🔍

> AI-powered code review and explanation platform — built fully on the edge.

DevLens is a full-stack, production-grade capstone project demonstrating strong frontend engineering, backend architecture with Hono, and AI/ML integration via self-hosted inference on Cloudflare Workers AI. No OpenAI. No Anthropic. No third-party AI API keys exposed to the client — ever.

---

## 🧠 What It Does

Users paste a code snippet or upload a file. DevLens runs it through an on-edge LLM and returns:

- **Code Review** — bugs, anti-patterns, security issues, performance notes
- **Explanation** — plain-English breakdown of what the code does, line by line
- **Refactor Suggestions** — cleaner, idiomatic rewrites with explanations
- **Language Detection** — auto-detects the programming language
- **Complexity Score** — Big-O analysis where applicable

Responses stream in real-time via Server-Sent Events (SSE).

---

## 🏗️ Architecture

```
monorepo/
├── apps/
│   ├── web/          # React frontend (Vite + TanStack Router)
│   └── api/          # Hono backend (Cloudflare Workers)
├── packages/
│   └── shared/       # Shared TypeScript types
└── package.json      # Workspace root
```

### Frontend → Backend → AI

```
User (Browser)
    │
    │  POST /api/review  (code payload)
    ▼
Hono API (Cloudflare Workers)
    │  Auth middleware (Better Auth)
    │  Rate limiting (Cloudflare KV)
    │
    ▼
Cloudflare Workers AI
    │  Model: @cf/deepseek-ai/deepseek-r1-distill-qwen-32b
    │  Streaming: ReadableStream → SSE
    │
    ▼
Frontend receives streamed tokens → renders live
```

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React + Vite + TanStack Router | File-based routing, type-safe |
| Styling | Tailwind CSS | Utility-first, fast iteration |
| Backend | **Hono** on Cloudflare Workers | Ultra-fast, edge-native, zero cold starts |
| AI Inference | **Cloudflare Workers AI** | Free tier, no external API key, runs at edge |
| LLM Model | `deepseek-r1-distill-qwen-32b` | Strong code reasoning, free on CF Workers AI |
| Auth | Better Auth | Sessions, OAuth, middleware-friendly |
| Storage | Cloudflare KV | Rate limiting, session caching |
| Database | Cloudflare D1 | Review history, user records (SQLite at edge) |
| Streaming | SSE (Server-Sent Events) | Real-time token streaming from Hono to browser |
| Monorepo | npm workspaces | Simple, no build tool overhead |
| Deployment | Cloudflare Pages (web) + Workers (api) | Single platform, free tier |

---

## 🤖 AI Integration (The Core of the Project)

This project does **not** call OpenAI, Anthropic, or any consumer AI API from the frontend.

All inference happens server-side inside a Cloudflare Worker using the native `@cloudflare/ai` binding:

```typescript
// apps/api/src/routes/review.ts
import { Hono } from 'hono'
import { stream } from 'hono/streaming'

const app = new Hono<{ Bindings: CloudflareBindings }>()

app.post('/review', authMiddleware, rateLimitMiddleware, async (c) => {
  const { code, language } = await c.req.json()

  const ai = c.env.AI

  return stream(c, async (stream) => {
    const response = await ai.run(
      '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b',
      {
        stream: true,
        messages: [
          {
            role: 'system',
            content: REVIEW_SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: `Language: ${language}\n\nCode:\n\`\`\`\n${code}\n\`\`\``,
          },
        ],
      }
    )

    for await (const chunk of response) {
      await stream.write(`data: ${JSON.stringify(chunk)}\n\n`)
    }

    await stream.write('data: [DONE]\n\n')
  })
})
```

The frontend consumes this with a custom `useStream` hook using the native `EventSource` API — no SDK, no wrapper, clean.

---

## 🔐 Auth Flow

Better Auth handles authentication with the following providers:

- Email + Password (credentials)
- GitHub OAuth

Sessions are stored in Cloudflare KV for fast edge lookups. Every `/api/*` route goes through an auth middleware that validates the session before hitting the AI layer.

---

## ⚡ Rate Limiting

To prevent abuse of the free Workers AI tier, per-user rate limiting is enforced via Cloudflare KV:

- **Unauthenticated**: 3 reviews / hour
- **Authenticated users**: 50 reviews / hour
- Rate limit headers returned on every response (`X-RateLimit-Remaining`, `X-RateLimit-Reset`)

---

## 📦 Models Available

DevLens supports switching between models via a UI dropdown:

| Model | Strength | Speed |
|---|---|---|
| `@cf/deepseek-ai/deepseek-r1-distill-qwen-32b` | Deep reasoning, best for complex review | Moderate |
| `@cf/meta/llama-3.1-8b-instruct` | Fast explanations, good for simple code | Fast |
| `@cf/microsoft/phi-2` | Lightweight, quick summaries | Very fast |

Model selection is passed as part of the request payload and forwarded to Workers AI.

---

## 🗂️ Database Schema (D1)

```sql
-- Users
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  created_at INTEGER NOT NULL
);

-- Review history
CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  language TEXT NOT NULL,
  code_snippet TEXT NOT NULL,
  model_used TEXT NOT NULL,
  result TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- A Cloudflare account (free tier is sufficient)
- Wrangler CLI: `npm install -g wrangler`

### 1. Clone and Install

```bash
git clone https://github.com/yourusername/devlens.git
cd devlens
npm install
```

### 2. Configure Environment

```bash
# apps/api/.dev.vars
BETTER_AUTH_SECRET=your_secret_here
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
```

```toml
# apps/api/wrangler.toml
name = "devlens-api"
main = "src/index.ts"
compatibility_date = "2024-11-01"

[ai]
binding = "AI"

[[kv_namespaces]]
binding = "RATE_LIMIT_KV"
id = "your_kv_namespace_id"

[[d1_databases]]
binding = "DB"
database_name = "devlens-db"
database_id = "your_d1_database_id"
```

### 3. Create D1 Database and KV Namespace

```bash
wrangler d1 create devlens-db
wrangler kv:namespace create RATE_LIMIT_KV

# Run migrations
wrangler d1 execute devlens-db --file=./schema.sql
```

### 4. Run Locally

```bash
# Terminal 1 — API
cd apps/api
wrangler dev

# Terminal 2 — Web
cd apps/web
npm run dev
```

### 5. Deploy

```bash
# Deploy API
cd apps/api
wrangler deploy

# Deploy Web (Cloudflare Pages)
cd apps/web
npm run build
wrangler pages deploy dist
```

---

## 📁 Project Structure (Detailed)

```
devlens/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── index.ts              # Hono app entry
│   │   │   ├── middleware/
│   │   │   │   ├── auth.ts           # Better Auth session validation
│   │   │   │   └── rateLimit.ts      # KV-based rate limiting
│   │   │   ├── routes/
│   │   │   │   ├── review.ts         # POST /review — core AI route
│   │   │   │   ├── history.ts        # GET /history — user review history
│   │   │   │   └── auth.ts           # Auth routes (login, logout, OAuth)
│   │   │   ├── prompts/
│   │   │   │   └── review.ts         # System prompt engineering
│   │   │   └── lib/
│   │   │       ├── db.ts             # D1 query helpers
│   │   │       └── detectLanguage.ts # Lightweight language detection
│   │   ├── schema.sql
│   │   └── wrangler.toml
│   │
│   └── web/
│       ├── src/
│       │   ├── main.tsx
│       │   ├── router.tsx            # TanStack Router setup
│       │   ├── routes/
│       │   │   ├── index.tsx         # Landing / editor page
│       │   │   ├── history.tsx       # Review history
│       │   │   └── auth/
│       │   │       ├── login.tsx
│       │   │       └── callback.tsx
│       │   ├── components/
│       │   │   ├── CodeEditor.tsx    # CodeMirror integration
│       │   │   ├── ReviewPanel.tsx   # Streaming result display
│       │   │   ├── ModelSelector.tsx # Model dropdown
│       │   │   └── HistoryList.tsx
│       │   └── lib/
│       │       ├── api.ts            # fetch wrapper pointing to Workers API
│       │       └── useStream.ts      # SSE hook for streaming responses
│       └── vite.config.ts
│
├── packages/
│   └── shared/
│       └── src/
│           └── types.ts              # Shared request/response types
│
├── package.json                      # npm workspaces root
└── README.md
```

---

## 🧪 What This Project Demonstrates

| Skill | How It's Shown |
|---|---|
| **Frontend Engineering** | React, TanStack Router, SSE streaming hook, CodeMirror editor integration |
| **Backend Engineering** | Hono middleware chain, streaming responses, auth, rate limiting, D1 queries |
| **ML / AI Integration** | Direct Workers AI binding, prompt engineering, multi-model support |
| **Edge Computing** | Everything runs at Cloudflare's edge — zero traditional servers |
| **Security** | Auth middleware, no API keys on client, rate limiting, input validation |
| **DevEx** | Monorepo, shared types, local dev with Wrangler, one-command deploy |

---

## 📸 Features Checklist

- [ ] Code paste + file upload (.js, .ts, .py, .rs, .go, .sol)
- [ ] Auto language detection
- [ ] Streaming AI review output (SSE)
- [ ] Model selector (DeepSeek / Llama / Phi)
- [ ] Review history per user
- [ ] GitHub OAuth login
- [ ] Rate limiting with visual feedback
- [ ] Copy result to clipboard
- [ ] Dark / light mode

---

## 📄 License

MIT
