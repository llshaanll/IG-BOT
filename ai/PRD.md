# Product Requirements Document — IG Bot

## Overview

**Project Name:** IG Bot
**One-liner:** Automate Instagram comment and DM replies using terminal-based LLMs (Claude CLI / Gemini CLI) — zero API keys, zero per-token billing.

## Problem Statement

Running AI-powered Instagram automation with traditional LLM APIs is expensive at scale. Every reply costs tokens. IG Bot eliminates this by spawning LLMs via CLI tools authenticated through flat-rate Pro subscriptions. The LLM runs in the terminal — no API key, no per-call billing.

**Primary User:** Instagram account owners (creators, small businesses, brands) who want automated, AI-powered comment replies and DMs without ongoing API costs.

## Core Value Proposition

- **Zero API cost** — LLM inference via CLI (`claude -p` / `gemini -p`) using Pro subscription auth
- **Smart automation** — AI-crafted replies based on configurable rules per post (tone, trigger, destination)
- **Multi-channel** — replies via DM, comment reply, or both
- **Real-time** — webhook-driven pipeline with BullMQ queues for reliability
- **Easy configuration** — Telegram bot wizard + React dashboard for managing reply rules

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js ESM (>=18) |
| HTTP Server | Express.js |
| Queue | Redis + BullMQ |
| Database | PostgreSQL + `pg` Pool |
| LLM Engine | Claude CLI / Gemini CLI (no API keys) |
| Telegram Bot | Telegraf.js |
| Frontend | React + Axios |
| Process Manager | PM2 |
| Deployment | Railway |
| External API | Meta Graph API v21.0 |

## Features & Modules

### 1. Webhook Receiver (`server.js`)
- Receives Instagram webhook events (comments, DMs, story replies)
- Verifies X-Hub-Signature-256 on raw buffer
- ACKs 200 immediately, pushes event to incoming BullMQ queue

### 2. Incoming Pipeline (`incoming.pipeline.js`, `context.engine.js`)
- Enriches events with matching reply rules and conversation history
- Drops events with no matching rule
- Routes enriched jobs to LLM worker pool

### 3. LLM Worker Pool (`worker.manager.js`, `llm.worker.js`, `load.distributor.js`)
- Pool of N workers (configurable via `WORKER_POOL_SIZE`)
- Spawns `claude -p` or `gemini -p` as child process
- Checks trigger type (keyword / any / ai_decide) before firing
- Builds structured prompt, parses JSON-only response
- Unwraps Claude envelope (`--output-format json` wrapper)

### 4. Outgoing Pipeline (`outgoing.worker.js`, service registry)
- Dequeues AI-generated replies from outgoing BullMQ queue
- Routes to correct Graph API service via registry pattern
- Services: `dm.service.js`, `comment.service.js`, `story.service.js`
- Retry: 3 attempts with exponential backoff

### 5. Config Service (`config.service.js`, `config.router.js`)
- REST API for CRUD on reply rules per post
- Endpoints: GET/POST/DELETE on `/api/posts` and `/api/posts/:id/rule`

### 6. Instagram Post Fetcher (`ig.post.fetcher.js`)
- Cron job every 10 minutes
- Fetches posts via Graph API, resolves `display_image`, upserts to DB
- `ON CONFLICT DO UPDATE` to refresh expiring CDN URLs

### 7. Telegram Bot Wizard (`telegram.bot.js`)
- 6-step wizard to create/edit reply rules via Telegram
- Uses Telegraf.js with session middleware
- Shows posts with photos, inline buttons for add/edit rule

### 8. React Dashboard (`frontend/`)
- PostList grid → PostCard with rule status → RuleEditor form
- 6-field form: prompt, tone, resources, destination, trigger type, message template
- Connects to Config Service API

### 9. Anti-Spam & Deduplication
- `processed_events` table: deduplicate by event_id (Meta fires duplicates)
- `dm_sent_log` table: prevent same user receiving same rule's DM twice on same post
- BullMQ limiter on outgoing queue for Graph API rate limits

### 10. Deployment & Operations
- PM2 for process management and auto-restart
- Railway for cloud deployment
- Token refresh cron (IG tokens expire in 60 days)
- One-time CLI login for Claude/Gemini on deploy target

## Non-Negotiable Constraints

1. **No LLM API keys** — all LLM inference via CLI tools with Pro subscription auth only
2. **Must be deployable on Railway** — all services, DB, and Redis via Railway plugins
3. **Webhook reliability** — ACK first, deduplicate always, never lose events

## Database Schema

See `llm-global/skills/ig-automation-pipeline/references/schema.md` for complete PostgreSQL schema (6 tables: posts, reply_rules, conversations, processed_events, events, dm_sent_log).

## Success Criteria

- Webhook receives and processes Instagram events within 5 seconds end-to-end
- LLM worker pool handles concurrent requests without deadlocks
- Rules can be created/edited via both Telegram bot and React dashboard
- Zero API key costs for LLM inference
- Deployable on Railway with a single `git push`
