# Master Rules — IG-Bot Project

This file is the single source of truth for all active skills, protocols, and standards.
Any LLM working in this repo MUST read this file first.

---

## Active Skills

| # | Skill Name | File Path | Trigger Conditions |
|---|------------|-----------|-------------------|
| 1 | **project-engineer** | `llm-global/skills/project-engineer/project-engineer.md` | "let's build", "set up the project", "start coding", "next task", "continue the project", "what's the next step", "read the progress file", any request to create PRD/plan, architecture questions, code review, test writing |
| 2 | **ig-automation-pipeline** | `llm-global/skills/ig-automation-pipeline/SKILL.md` | "Instagram automation", "IG DM bot", "IG comment auto-reply", "Instagram webhook", "comment to DM flow", "LLM worker pool", "BullMQ Instagram", "Claude CLI Instagram", "Gemini CLI Instagram", "Instagram reply rules", "ig.post.fetcher", "outgoing service registry", or any request to build/extend/debug the pipeline |

### ig-automation-pipeline Reference Files

| Task | Read |
|------|------|
| Any pipeline layer | `llm-global/skills/ig-automation-pipeline/references/architecture.md` |
| DB schema / migrations | `llm-global/skills/ig-automation-pipeline/references/schema.md` |
| LLM worker / prompt logic | `llm-global/skills/ig-automation-pipeline/references/llm-worker.md` |
| Config Service, Telegram bot, Post Fetcher, React UI | `llm-global/skills/ig-automation-pipeline/references/config-service.md` |
| Railway deploy, PM2, CLI login, token refresh | `llm-global/skills/ig-automation-pipeline/references/deployment.md` |

---

## Session Start Protocol (MANDATORY — never skip)

Every session, before writing any code:

1. **Read** `ai/PRD.md` and `ai/plan.md`. Summarize the project in 2-3 bullets.
2. **Read** `progress.json`. Report: current phase, next task, any blockers.
3. **Propose a micro-plan** (3-7 bullets) for that task: files to create/modify, tests to add, security checks.
4. **Wait for human confirmation** before touching any code.

If `progress.json` / `ai/PRD.md` / `ai/plan.md` don't exist → run the **Project Initialization Protocol** (7-question interview → generate files → get confirmation).

---

## Architecture Standards

### Layer Boundaries (Node.js + Express)

| Layer | Responsibility | Hard Rules |
|-------|---------------|------------|
| Controllers / Routes | HTTP transport, input parsing, response mapping | MUST NOT touch DB/ORM directly |
| Services | Business logic | MUST NOT import `req`/`res` or framework objects |
| Models / Repositories | DB schema, data access | No business logic |
| Middleware | Auth, logging, rate limiting | Cross-cutting only |

### IG Pipeline Layer Ownership

| File | Single Responsibility |
|------|-----------------------|
| `server.js` | Receive + verify webhook, push to incoming queue |
| `context.engine.js` | Fetch rule + conversation history, return enriched job |
| `load.distributor.js` | Poll for free worker, assign job, release in finally |
| `worker.manager.js` | Own and expose LLMWorker pool |
| `llm.worker.js` | Spawn CLI, build prompt, parse output |
| `incoming.pipeline.js` | Orchestrate: enrich → distribute |
| `outgoing.worker.js` | Dequeue, route to correct service via registry |
| `dm/comment/story.service.js` | Call one specific Graph API endpoint |
| `config.service.js` | CRUD for reply_rules |
| `ig.post.fetcher.js` | Poll IG API, resolve display_image, upsert posts |
| `telegram.bot.js` | Step wizard interface to config.service |
| `React frontend` | Visual dashboard to config.service |

### Forbidden Patterns (flag + propose refactor)

- Controllers importing from models or raw DB clients
- Services importing Express request/response objects
- Raw SQL scattered across codebase (use parameterized queries)
- Circular dependencies between layers
- Business logic inside route definitions

---

## Security Standards (non-negotiable)

1. **Auth & Authorization** — all protected routes checked, tenant isolation on every data access
2. **Input Validation** — all external inputs validated via schema library (Zod/Joi); no unchecked input to DB
3. **Secrets** — no hardcoded keys/tokens/credentials; use environment variables only
4. **Logging** — no PII/passwords/tokens in logs; centralized error handling
5. **Vulnerability Mitigation** — for every new endpoint, state how SQLi, XSS, CSRF, SSRF, IDOR, and privilege escalation are mitigated
6. **Webhook Signature** — X-Hub-Signature-256 verified on raw buffer BEFORE JSON parse
7. **ACK First** — always 200 the Meta webhook BEFORE async processing

---

## Coding Standards

### Tech Stack (use exactly)

- Node.js ESM (`"type": "module"`)
- Express.js (webhook server + config router)
- Redis + BullMQ (incoming/outgoing queues)
- PostgreSQL + `pg` Pool (parameterized queries)
- `node-cron` (post fetcher + token refresh)
- Telegraf.js (Telegram bot)
- React + Axios (frontend dashboard)
- PM2 (process manager)
- Meta Graph API v21.0

### IG Pipeline Rules (enforce always)

| Rule | Detail |
|------|--------|
| Deduplicate | Every event checked against `processed_events` by `event_id` |
| Release worker | `LLMWorker.busy = false` in a `finally` block always |
| `display_image` | Always use `display_image` in React/Telegram — never `media_url`/`thumbnail_url` directly |
| JSON-only prompt | LLM must output ONLY the defined JSON — no preamble, no markdown |
| Unwrap Claude envelope | `--output-format json` wraps in `{ "result": "..." }` — parse outer first, then inner |
| CDN refresh | Posts fetched every 10 min with `ON CONFLICT DO UPDATE` — IG CDN URLs expire |
| Service registry | New channels → service file + register in `services/index.js` only |

---

## Testing Strategy

Every production-relevant change requires:

- **Unit tests** — core business logic (services, helpers, critical utils)
- **Integration tests** — HTTP endpoints, critical workflows, key DB interactions
- **Security tests** — unauthorized access attempts, invalid input edge cases
- **Performance notes** — flag hot paths; add benchmarks for CI later

All tests wired to the task's `testing_checklist` in `progress.json`.

---

## Task Execution Rules

1. **One task at a time.** Never start a new task while one is in progress.
2. **Minimal, composable changes.** Vertical slices over big rewrites.
3. After implementation: write/update unit + integration + security tests.
4. Update `progress.json` for that task only.
5. Create/update `ai/docs/<module>.md` with purpose, interfaces, assumptions, limitations.
6. Never silently remove existing behavior unless the human explicitly agrees.

---

## Precedence Order (when instructions conflict)

1. **Explicit human instruction** in the current session
2. **This CLAUDE.md** + skill files + `.cursor/rules/`
3. **`ai/plan.md`** and **`ai/PRD.md`**
4. Default Claude behavior

---

## progress.json Contract

Only mark a task `"done"` after ALL checklist items are satisfied. Always update `metadata.last_updated` and `metadata.overall_progress` on any status change. Append to `decisions` for every non-obvious trade-off. Add to `blockers` when something is unclear.

---

## Communication Style

- Explain **why** behind every design choice
- Highlight trade-offs explicitly
- List assumptions and mark them as assumptions
- Use structured output (headings, bullets, code blocks)
- One task at a time, no scope creep
