# Implementation Plan — IG Bot

## Phasing Strategy

Built in 8 phases following the data flow: foundation → ingest → process → output → configure → UI → deploy. Each phase is a vertical slice that can be tested independently.

---

## Phase 1: Foundation & Database

Set up project scaffold, PostgreSQL schema, Redis connection, and environment config.

| Task | Description |
|------|-------------|
| 1.1 | Initialize project: `package.json` (ESM), install dependencies, create `.env.example` |
| 1.2 | Create `src/db/index.js` — PostgreSQL pool with connection test |
| 1.3 | Create DB migration script — all 6 tables (posts, reply_rules, conversations, processed_events, events, dm_sent_log) |
| 1.4 | Create `redis.js` — Redis/IORedis connection with error handling |
| 1.5 | Create `index.js` — entry point that boots DB, Redis, and Express |

---

## Phase 2: Webhook Receiver & Incoming Queue

Receive Instagram webhook events, verify signature, push to BullMQ.

| Task | Description |
|------|-------------|
| 2.1 | Create `src/server.js` — Express app with signature verification on raw buffer |
| 2.2 | Add GET `/webhook` — Meta verification handshake |
| 2.3 | Add POST `/webhook` — parse DM, comment, story_reply events; normalize payload |
| 2.4 | Create `src/queues/incoming.queue.js` — BullMQ queue + producer |
| 2.5 | Create `src/db/event.repository.js` — deduplication check + event insert |
| 2.6 | Wire server → dedup check → incoming queue push |

---

## Phase 3: Context Engine & LLM Workers

Enrich events with rules + history, build LLM worker pool.

| Task | Description |
|------|-------------|
| 3.1 | Create `src/db/context.repository.js` — query reply_rules by media_id, query/update conversations |
| 3.2 | Create `src/engines/context.engine.js` — fetch rule + last 6 messages, return enriched job or null |
| 3.3 | Create `src/workers/llm.worker.js` — spawn CLI, build prompt, parse JSON, unwrap Claude envelope |
| 3.4 | Create `src/workers/worker.manager.js` — LLMWorker pool with getFree() |
| 3.5 | Create `src/workers/load.distributor.js` — poll for free worker, assign, release in finally, 30s timeout |
| 3.6 | Add trigger type logic (keyword/any/ai_decide) to llm.worker.js |

---

## Phase 4: Outgoing Pipeline & Services

Dequeue AI replies and send via Graph API.

| Task | Description |
|------|-------------|
| 4.1 | Create `src/queues/outgoing.queue.js` — BullMQ queue with retry (3 attempts, exponential backoff) |
| 4.2 | Create `src/services/dm.service.js` — POST `/{accountId}/messages` |
| 4.3 | Create `src/services/comment.service.js` — POST `/{commentId}/replies` |
| 4.4 | Create `src/services/story.service.js` — delegates to dm.service.js |
| 4.5 | Create `src/services/index.js` — service registry |
| 4.6 | Create `src/workers/outgoing.worker.js` — dequeue, route via registry, update status |
| 4.7 | Wire dm_sent_log anti-spam check in outgoing worker |

---

## Phase 5: Incoming Pipeline Orchestration

Connect all incoming pieces into a single processing pipeline.

| Task | Description |
|------|-------------|
| 5.1 | Create `src/workers/incoming.pipeline.js` — BullMQ worker: dequeue → context.engine → load.distributor → outgoing queue |
| 5.2 | Wire incoming.pipeline as BullMQ processor for incoming queue |
| 5.3 | End-to-end test: simulated webhook → incoming queue → context engine → LLM → outgoing queue → service |

---

## Phase 6: Config Service & Post Fetcher

REST API for rules + cron job to fetch posts.

| Task | Description |
|------|-------------|
| 6.1 | Create `src/config-service/config.service.js` — CRUD for reply_rules |
| 6.2 | Create `src/config-service/config.router.js` — REST routes (GET/POST/DELETE posts + rules) |
| 6.3 | Create `src/config-service/ig.post.fetcher.js` — cron every 10 min, fetch posts, resolve display_image, upsert |
| 6.4 | Mount config router on Express app, start post fetcher cron on boot |

---

## Phase 7: Telegram Bot & React Dashboard

User interfaces for rule management.

| Task | Description |
|------|-------------|
| 7.1 | Create `src/config-service/telegram.bot.js` — `/posts` command, 6-step wizard, session middleware |
| 7.2 | Add 350ms delay between Telegram photo sends (flood limit) |
| 7.3 | Create `frontend/` — React app scaffold (Vite or CRA) |
| 7.4 | Create `frontend/src/PostList.jsx` — fetch and display post grid |
| 7.5 | Create `frontend/src/PostCard.jsx` — post thumbnail, caption, rule status |
| 7.6 | Create `frontend/src/RuleEditor.jsx` — 6-field form, submit/delete rule |
| 7.7 | Create `frontend/src/App.jsx` — routing, layout |

---

## Phase 8: Deployment & Hardening

Production readiness, Railway deploy, monitoring.

| Task | Description |
|------|-------------|
| 8.1 | Create `ecosystem.config.cjs` — PM2 config for ig-pipeline process |
| 8.2 | Add token refresh cron (daily, refresh if >50 days old) |
| 8.3 | Add centralized error handling middleware + structured logging |
| 8.4 | Create Railway deployment config (Procfile or railway.toml) |
| 8.5 | Write deployment guide in `ai/docs/deployment.md` |
| 8.6 | Final security audit: input validation on all endpoints, no secrets in logs, rate limiting |

---

## Dependencies Between Phases

```
Phase 1 (Foundation) → Phase 2 (Webhook) → Phase 3 (LLM Workers)
                                                    ↓
Phase 6 (Config Service) ← Phase 5 (Pipeline) ← Phase 4 (Outgoing)
       ↓
Phase 7 (UI: Telegram + React) → Phase 8 (Deploy)
```

Phases 1-5 are strictly sequential (each builds on the prior).
Phase 6 can start after Phase 1 (DB ready) but integrates with Phase 5.
Phase 7 depends on Phase 6 (Config Service API must exist).
Phase 8 runs last.
