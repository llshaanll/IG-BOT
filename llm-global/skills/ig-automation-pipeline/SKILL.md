---
name: ig-automation-pipeline
description: >
  Build a production-grade Instagram AI Automation Pipeline in Node.js ESM:
  webhook receiver → BullMQ queues → LLM worker pool (Claude/Gemini CLI via
  Pro subscription, no API keys) → Meta Graph API reply sender. Includes Config
  Service with React dashboard + Telegram bot wizard, Instagram Post Fetcher
  cron, PostgreSQL schema, anti-spam deduplication, and PM2/Railway deployment.
  ALWAYS trigger for: "Instagram automation", "IG DM bot", "IG comment auto-reply",
  "Instagram webhook", "comment to DM flow", "LLM worker pool Instagram",
  "BullMQ Instagram", "Claude CLI Instagram", "Gemini CLI Instagram",
  "Instagram reply rules", "ig.post.fetcher", "outgoing service registry",
  or any request to build/extend/debug any layer of this pipeline.
---

# Instagram AI Automation Pipeline Skill

## How to use this skill

1. **Clarify scope first** — ask the user what they want to build or fix:
   - Full project from scratch?
   - A specific layer/module (e.g., only the LLM worker, only the Config Service)?
   - Debugging / extending an existing partial build?

2. **Ask which LLM engine** if not specified: Claude CLI (`claude -p`) or Gemini CLI (`gemini -p`)?

3. **For partial builds** — always ask: "Do you already have any of these files? I'll skip what's done and build only what's missing."

4. **Output format** — match what the user asks:
   - Full codebase → produce all files in sequence
   - Single module → produce that file only with full context
   - Debugging → read their code, diagnose against the reference architecture

5. **Read the reference files** in `/references/` when you need the full
   implementation details for a specific layer:
   - `architecture.md` — master architecture, data flow, file structure
   - `schema.md` — complete PostgreSQL schema
   - `llm-worker.md` — spawn mechanics, prompt format, JSON envelope unwrapping
   - `config-service.md` — Config Service, Post Fetcher, Telegram wizard, React UI
   - `deployment.md` — PM2, Railway, CLI login, token refresh cron

---

## Core Principles (enforce always)

| Rule | Detail |
|------|--------|
| ACK first | Always 200 Meta webhook BEFORE any async processing |
| Verify signature | X-Hub-Signature-256 must be verified on raw buffer, not parsed JSON |
| Deduplicate | Every event checked against `processed_events` table by `event_id` |
| Release worker | `LLMWorker.busy = false` must be in a `finally` block |
| display_image | Always use `display_image` in React/Telegram — never `media_url` or `thumbnail_url` directly |
| JSON only prompt | LLM must be instructed to output ONLY the defined JSON structure — no preamble, no markdown |
| Unwrap Claude envelope | `--output-format json` wraps output in `{ "result": "..." }` — parse outer first, then inner |
| CDN refresh | Posts fetched every 10 min with ON CONFLICT DO UPDATE — Instagram CDN URLs expire |
| Service registry | New channels → create service file + register in `services/index.js` only. Zero other changes |
| Separation of concerns | Each file owns exactly one responsibility. See layer table below |

---

## Layer Responsibilities (quick reference)

| File | Single Responsibility |
|------|-----------------------|
| `server.js` | Receive + verify webhook, push to incoming queue |
| `context.engine.js` | Fetch rule + conversation history from DB, return enriched job |
| `load.distributor.js` | Poll for free LLMWorker, assign job, release in finally |
| `worker.manager.js` | Own and expose the LLMWorker pool |
| `llm.worker.js` | Spawn CLI, build prompt, parse output |
| `incoming.pipeline.js` | Orchestrate: enrich → distribute |
| `outgoing.worker.js` | Dequeue, route to correct service via registry |
| `dm/comment/story.service.js` | Call one specific Graph API endpoint |
| `config.service.js` | CRUD for reply_rules in DB |
| `ig.post.fetcher.js` | Poll IG API, resolve display_image, upsert to posts table |
| `telegram.bot.js` | Step wizard interface to config.service |
| `React frontend` | Visual dashboard interface to config.service |

---

## Tech Stack (use exactly)

- Node.js ESM (`"type": "module"` in package.json)
- Express.js (webhook server + config router)
- Redis + BullMQ (incoming/outgoing queues)
- PostgreSQL + `pg` Pool (rules, conversations, events, posts)
- `node-cron` (post fetcher + token refresh)
- Telegraf.js (Telegram bot with session middleware)
- React + Axios (frontend dashboard)
- PM2 (process manager)
- Meta Graph API v21.0

---

## Environment Variables

```env
VERIFY_TOKEN=any_secret_string
META_APP_SECRET=your_meta_app_secret
IG_ACCESS_TOKEN=EAAxxxxxxxxxxxxxxxx
IG_ACCOUNT_ID=17841400000000000
DATABASE_URL=postgresql://user:pass@host:5432/dbname
REDIS_URL=redis://localhost:6379
AI_ENGINE=claude        # or gemini
WORKER_POOL_SIZE=4
TELEGRAM_BOT_TOKEN=1234567890:ABCxxxxx
PORT=3000
```

---

## File Structure

```
/
├── index.js
├── redis.js
├── .env
├── /src
│   ├── server.js
│   ├── /queues
│   │   ├── incoming.queue.js
│   │   └── outgoing.queue.js
│   ├── /engines
│   │   └── context.engine.js
│   ├── /workers
│   │   ├── incoming.pipeline.js
│   │   ├── worker.manager.js
│   │   ├── llm.worker.js
│   │   ├── load.distributor.js
│   │   └── outgoing.worker.js
│   ├── /services
│   │   ├── index.js
│   │   ├── dm.service.js
│   │   ├── comment.service.js
│   │   └── story.service.js
│   ├── /config-service
│   │   ├── ig.post.fetcher.js
│   │   ├── config.service.js
│   │   ├── config.router.js
│   │   └── telegram.bot.js
│   └── /db
│       ├── index.js
│       ├── context.repository.js
│       └── event.repository.js
└── /frontend/src
    ├── App.jsx
    ├── PostList.jsx
    ├── PostCard.jsx
    └── RuleEditor.jsx
```

---

## When to read reference files

| Task | Read |
|------|------|
| Building any pipeline layer | `references/architecture.md` |
| Writing DB schema or migrations | `references/schema.md` |
| Building `llm.worker.js` or prompt logic | `references/llm-worker.md` |
| Building Config Service, Telegram bot, Post Fetcher, React UI | `references/config-service.md` |
| Railway deploy, PM2 config, CLI login, token refresh | `references/deployment.md` |