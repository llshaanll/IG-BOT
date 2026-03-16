# Build an Instagram AI Auto-Reply System in 30 Minutes
## Using Claude Code or Gemini CLI (No API Key Required)

> **The core innovation:** Claude Code CLI (`claude -p`) and Gemini CLI (`gemini -p`) are spawned as child processes from Node.js. Prompt goes in through `stdin`. Reply comes out through `stdout`. No per-token billing — just your existing Pro subscription.

---

## Table of Contents

1. [Prerequisites & Local Setup](#section-1--prerequisites--local-setup-3-min)
2. [Meta App Setup](#section-2--meta-app-setup-5-min)
3. [Project Overview Before Coding](#section-3--project-overview-before-coding-2-min)
4. [Project Scaffolding via Claude Code](#section-4--project-scaffolding-via-claude-code-5-min)
5. [PostgreSQL Schema Explained](#section-5--postgresql-schema-explained-2-min)
6. [Environment Variables](#section-6--environment-variables-2-min)
7. [Claude Code / Gemini CLI Setup](#section-7--claude-code--gemini-cli-setup-3-min)
8. [How Terminal LLM Processing Works](#section-8--how-terminal-llm-processing-works-3-min)
9. [Local Testing with ngrok](#section-9--local-testing-with-ngrok-3-min)
10. [React Dashboard Setup](#section-10--react-dashboard-setup-2-min)
11. [Telegram Bot Setup](#section-11--telegram-bot-setup-2-min)
12. [Instagram Post Fetcher](#section-12--instagram-post-fetcher-2-min)
13. [End-to-End Workflow](#section-13--end-to-end-workflow-3-min)
14. [Delivery Services](#section-14--delivery-services-2-min)
15. [Railway Deployment](#section-15--railway-deployment-5-min)
16. [First Production Test](#section-16--first-production-test-2-min)
17. [Troubleshooting](#section-17--troubleshooting-4-min)
18. [What You Just Built](#section-18--what-you-just-built)

---

## Section 1 — Prerequisites & Local Setup [3 min]

### What You Need

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | >= 18 | Runtime |
| npm | >= 9 | Package manager |
| Git | any | Version control |
| ngrok | any | Expose local server for webhook testing |
| Claude Code CLI or Gemini CLI | latest | AI inference engine |
| Instagram Professional/Business account | — | Required for Graph API access |
| Meta Developer account | — | Webhook & API access |

### Why Instagram Must Be Professional/Business

Instagram's Graph API only works with Professional (Creator) or Business accounts. Personal accounts cannot:
- Receive webhook events
- Use the Messaging API
- Access `me/media` for post fetching
- Send automated replies

**To switch:** Instagram → Settings → Account type → Switch to Professional account.

### Install Prerequisites

```bash
# Node.js (if not installed)
# Download from https://nodejs.org/ (LTS version)

# Verify
node --version   # >= 18
npm --version    # >= 9

# Install ngrok
# Download from https://ngrok.com/download or:
npm install -g ngrok

# Install Claude Code CLI
npm install -g @anthropic-ai/claude-code

# OR Install Gemini CLI
npm install -g @google/gemini-cli
```

### Authenticate Claude Code

```bash
claude
# Browser opens → log in with your Claude Pro account
# Once authenticated, test it:
echo "Say hello in one word" | claude -p --output-format json
```

You should see a JSON response with a `result` field. This confirms the CLI works.

> **Why this works:** Claude Code CLI uses your existing Pro subscription's OAuth session. The token is stored at `~/.claude/.credentials.json`. No API key, no per-token billing.

---

## Section 2 — Meta App Setup [5 min]

### Step 1: Create a Meta App

1. Go to [developers.facebook.com](https://developers.facebook.com/)
2. Click **My Apps** → **Create App**
3. Select **Other** as the use case
4. Select **Business** as the app type
5. Name it (e.g., "IG Bot") and click **Create**

### Step 2: Add the Instagram Product

1. In your app dashboard, click **Add Product**
2. Find **Instagram** and click **Set Up**
3. Under Instagram → **API Setup with Instagram Login**, click **Get Started** (if prompted)

### Step 3: Copy App Credentials

Go to **App Settings → Basic**:

| Field | Where It Goes |
|-------|--------------|
| **App ID** | Reference only |
| **App Secret** | `.env` → `META_APP_SECRET` |

> **Important:** The App Secret is used to verify webhook signatures. Every POST from Meta includes an `X-Hub-Signature-256` header that your server validates using HMAC SHA-256 with this secret.

### Step 4: Connect Instagram Account

1. Go to **Instagram → API Setup**
2. Click **Add Instagram Account** or **Generate Token**
3. Connect your Instagram Professional/Business account
4. When prompted, also connect the associated **Facebook Page** (required for messaging permissions)

### Step 5: Generate Access Token

1. In the API setup, click **Generate Token** for your connected account
2. Select these permissions:
   - `instagram_manage_messages` — Send and receive DMs
   - `instagram_manage_comments` — Read and reply to comments
   - `pages_messaging` — Required for DM delivery through the Page
3. Copy the token

| Field | Where It Goes |
|-------|--------------|
| **Access Token** | `.env` → `IG_ACCESS_TOKEN` |

### Step 6: Convert to Long-Lived Token

Short-lived tokens expire in 1 hour. Convert it:

```
GET https://graph.instagram.com/access_token
  ?grant_type=ig_exchange_token
  &client_secret=YOUR_APP_SECRET
  &access_token=YOUR_SHORT_LIVED_TOKEN
```

The response gives you a token valid for 60 days. Our system includes a daily cron job that refreshes it automatically.

### Step 7: Get Instagram Account ID

```
GET https://graph.instagram.com/v21.0/me?access_token=YOUR_TOKEN
```

The `id` field in the response is your Instagram Account ID.

| Field | Where It Goes |
|-------|--------------|
| **Account ID** | `.env` → `IG_ACCOUNT_ID` |

### Step 8: Set Up Webhooks

1. Go to **Instagram → Webhooks** (or the Webhooks product section)
2. Click **Subscribe** or **Configure**
3. Enter:
   - **Callback URL:** Your ngrok URL + `/webhook` (e.g., `https://abc123.ngrok.io/webhook`)
   - **Verify Token:** Any string you choose (e.g., `ig_bot_verify_2026`)
4. Subscribe to these fields:
   - `messages` — DMs and story replies
   - `comments` — Post comments
   - `messaging_postbacks` — (optional) button callbacks

| Field | Where It Goes |
|-------|--------------|
| **Verify Token** | `.env` → `VERIFY_TOKEN` |

### Permissions Explained

| Permission | Purpose |
|-----------|---------|
| `instagram_manage_messages` | Receive DM webhooks, send DM replies |
| `instagram_manage_comments` | Receive comment webhooks, post comment replies |
| `pages_messaging` | Required by Meta for any messaging through a Page |

### Development Mode vs Live Mode

- **Development mode:** Webhooks only fire for accounts listed as testers/admins of your app
- **Live mode:** Webhooks fire for ANY user interacting with your account

For testing, add your second Instagram account as a tester:
App Roles → Roles → Add Instagram Tester → Enter username → Accept from the other account.

> **When to go Live:** Once you want the bot to respond to ALL users, not just testers. Requires App Review for `instagram_manage_messages`.

### Common Meta Setup Mistakes

- **Wrong App Secret:** Using App ID instead of App Secret for `META_APP_SECRET`
- **Short-lived token:** Forgetting to exchange for a long-lived token
- **Missing Page connection:** Instagram messaging requires a linked Facebook Page
- **Development mode confusion:** Wondering why strangers' DMs don't trigger webhooks
- **Wrong webhook fields:** Subscribing to `feed` instead of `messages` and `comments`

> **Why this works:** Meta's webhook system pushes events to your server in real-time. Your server validates the HMAC signature to ensure the request genuinely came from Meta, then processes the event through the queue pipeline.

---

## Section 3 — Project Overview Before Coding [2 min]

Before writing any code, understand the architecture:

```
                          ┌──────────────────┐
                          │   Instagram User  │
                          │  comments / DMs   │
                          └────────┬─────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────┐
│                    META WEBHOOK SYSTEM                        │
│              (pushes events to your server)                   │
└──────────────────────────┬───────────────────────────────────┘
                           │ POST /webhook
                           ▼
┌──────────────────────────────────────────────────────────────┐
│                     server.js                                │
│  • Verify HMAC signature                                     │
│  • Parse events (DM / comment / story reply)                 │
│  • Skip echoes & read receipts                               │
│  • Deduplicate                                               │
│  • Push to incoming queue                                    │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│              INCOMING QUEUE (Redis + BullMQ)                 │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│               INCOMING WORKER (BullMQ)                       │
│                                                              │
│  1. Context Engine ──────────────────────────┐               │
│     • Fetch rule from PostgreSQL             │               │
│     • Fetch conversation history             │               │
│     • If no rule → drop event                │               │
│                                              │               │
│  2. Load Distributor ────────────────────┐   │               │
│     • Poll for free LLM worker (200ms)   │   │               │
│     • 30s timeout                        │   │               │
│                                          ▼   │               │
│  3. LLM Worker Pool ────────────────────────┐│               │
│     │ Worker 0 │ Worker 1 │ Worker 2 │ ... ││               │
│     │  busy?   │  free ✓  │  busy?   │     ││               │
│     │          │          │          │     ││               │
│     │    spawn("claude", ["-p"])     │     ││               │
│     │    stdin  ← prompt             │     ││               │
│     │    stdout → JSON reply         │     ││               │
│     └────────────────────────────────┘│               │
│                                              │               │
│  4. Push reply to outgoing queue             │               │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│              OUTGOING QUEUE (Redis + BullMQ)                 │
│              • 3 retries, exponential backoff                │
└──────────────────────────┬───────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│               OUTGOING WORKER (BullMQ)                       │
│  • Anti-spam check (dm_sent_log)                             │
│  • Route to service by destination:                          │
│    ┌─────────────┬─────────────────┬──────────────────┐      │
│    │ dm.service   │ comment.service │ story.service    │      │
│    │ POST /msgs   │ POST /replies   │ → dm.service     │      │
│    └─────────────┴─────────────────┴──────────────────┘      │
│  • Update event status (delivered / failed / skipped)        │
└──────────────────────────────────────────────────────────────┘
                           │
                           ▼
                  ┌─────────────────┐
                  │  Instagram User  │
                  │  receives reply  │
                  └─────────────────┘

        ─── SIDE SYSTEMS ───

┌───────────────────┐  ┌───────────────────┐  ┌────────────────┐
│  React Dashboard  │  │  Telegram Bot     │  │  Post Fetcher  │
│  • View posts     │  │  • /posts command  │  │  • Cron 10 min │
│  • Add/edit rules │  │  • 6-step wizard  │  │  • Sync posts  │
│  • Per-post config│  │  • Rule CRUD      │  │  • Store images│
└───────────────────┘  └───────────────────┘  └────────────────┘
         │                      │                      │
         └──────────────────────┴──────────────────────┘
                    All write to PostgreSQL
                    (reply_rules + posts tables)
```

### Why Separation of Concerns Matters

- **Webhook → Queue:** The webhook ACKs Meta immediately (200 OK). Processing happens asynchronously. Meta won't retry if your LLM takes 5 seconds.
- **Incoming Queue → Workers:** Decouples event reception from AI inference. Events buffer in Redis if all workers are busy.
- **Worker Pool:** Multiple LLM processes can run in parallel. A pool of 4 workers handles 4 simultaneous conversations.
- **Outgoing Queue → Services:** Retry logic and anti-spam are separate from delivery. If the Instagram API is temporarily down, BullMQ retries automatically.

### Why Each Technology

| Tech | Why |
|------|-----|
| **Redis** | BullMQ requires Redis for its job queue. Fast, in-memory, handles the pub/sub that BullMQ workers need. |
| **PostgreSQL** | Stores rules, posts, conversations, event logs. Relational data with JSONB for flexible history storage. |
| **BullMQ** | Production-grade job queue with retries, backoff, concurrency control, and dead-letter handling. |
| **Railway** | One-click deploy with managed PostgreSQL and Redis add-ons. Free tier available. |
| **ngrok** | Meta webhooks require HTTPS. ngrok tunnels your local `localhost:3000` to a public HTTPS URL for testing. |

---

## Section 4 — Project Scaffolding via Claude Code [5 min]

Open your terminal, create a project directory, and use Claude Code to scaffold everything.

```bash
mkdir ig-bot && cd ig-bot
git init
```

### Prompt A — Backend Scaffold

Give this to Claude Code:

```
Create a Node.js ESM project ("type": "module") for an Instagram AI auto-reply
bot. Create this exact file structure:

/
├── index.js              (entry point: boots DB, Redis, Express, workers, crons)
├── boot.js               (Railway startup: writes Claude credentials, imports index.js)
├── redis.js              (IORedis connection factory with createConnection(label))
├── .env.example          (all env vars with comments)
├── railway.json          (Nixpacks build + deploy config)
├── package.json          (ESM, Node>=18, all deps listed below)
└── /src
    ├── server.js                     (Express: webhook verify, parse events, skip echoes, serve frontend)
    ├── /queues
    │   ├── incoming.queue.js         (BullMQ Queue 'incoming')
    │   └── outgoing.queue.js         (BullMQ Queue 'outgoing' with 3 retries, exponential backoff)
    ├── /engines
    │   └── context.engine.js         (enrich: fetch rule by mediaId or default DM rule, get history)
    ├── /workers
    │   ├── incoming.pipeline.js      (BullMQ Worker: enrich → distribute → outgoing)
    │   ├── worker.manager.js         (pool of LLMWorker instances, getFree())
    │   ├── llm.worker.js             (LLMWorker class: shouldFire, buildPrompt, spawn CLI, parse JSON)
    │   ├── load.distributor.js       (poll 200ms for free worker, 30s timeout)
    │   └── outgoing.worker.js        (BullMQ Worker: anti-spam, route to service, update status)
    ├── /services
    │   ├── index.js                  (service registry: { dm, comment, story_reply })
    │   ├── dm.service.js             (POST /{accountId}/messages)
    │   ├── comment.service.js        (POST /{commentId}/replies)
    │   └── story.service.js          (delegates to dm.service)
    ├── /config-service
    │   ├── ig.post.fetcher.js        (cron every 10 min, GET /me/media, upsert posts)
    │   ├── config.service.js         (CRUD for reply_rules)
    │   ├── config.router.js          (REST: GET /posts, GET /posts/:id, POST /posts/:id/rule, DELETE)
    │   └── telegram.bot.js           (Telegraf 6-step wizard for rule creation)
    ├── /db
    │   ├── index.js                  (pg Pool from DATABASE_URL, testConnection)
    │   ├── migrate.js                (CREATE TABLE IF NOT EXISTS for all 6 tables)
    │   ├── context.repository.js     (getRuleByMediaId, getDefaultDmRule, getConversationHistory, appendToConversation)
    │   ├── event.repository.js       (isDuplicate, markProcessed, insertEvent)
    │   └── seed-default-dm.js        (seed default DM rule for plain DMs)
    ├── /middleware
    │   └── error-handler.js          (403 for signature errors, 500 for others)
    └── token-refresh.js              (daily cron to refresh IG access token)

Install these dependencies:
- express, bullmq, ioredis, pg, axios, node-cron, telegraf, dotenv, zod,
  @anthropic-ai/claude-code

Key requirements:
- BullMQ Queues and Workers MUST use separate Redis connections (createConnection factory)
- Webhook must verify X-Hub-Signature-256 via HMAC SHA-256
- Webhook must skip is_echo messages and read receipts
- LLM worker must spawn CLI with shell:true and prepend node_modules/.bin to PATH
- LLM worker must handle Claude's JSON envelope (outer.result) and markdown fences
- Context engine must fall back to default DM rule (media_id='__default_dm__') for plain DMs
- Anti-spam must skip default DM conversations (ongoing chat, not one-shot)
- All imports must use .js extensions (ESM)
```

### Prompt B — Database Schema

```
Create src/db/migrate.js that creates these 6 tables (IF NOT EXISTS):

1. posts — media_id (PK), media_type, caption, media_url, thumbnail_url,
   display_image, permalink, posted_at (TIMESTAMPTZ), has_rule (BOOLEAN),
   fetched_at (TIMESTAMPTZ)

2. reply_rules — id (SERIAL PK), media_id (UNIQUE), media_label, prompt,
   tone (default 'friendly'), resources (JSONB), destination (default 'dm'),
   trigger_type (default 'keyword'), keywords (TEXT[]), message_template,
   use_ai (BOOLEAN), ai_context, active (BOOLEAN default true), created_at

3. conversations — thread_key (PK), account_id, history (JSONB default '[]'),
   updated_at

4. processed_events — event_id (PK), processed_at

5. events — id (SERIAL PK), event_id (UNIQUE), type, media_id, thread_key,
   from_user, incoming, ai_message, destination, confidence (FLOAT),
   status (default 'queued'), created_at

6. dm_sent_log — media_id + user_id + rule_id (composite PK), sent_at

Run with: node src/db/migrate.js
```

### Prompt C — React Frontend

```
Create a React frontend in /frontend using Vite + Tailwind CSS v4 (dark theme).

Pages:
- PostList (/) — grid of PostCards showing image, caption, rule status badge
- RuleEditor (/post/:mediaId) — form to create/edit rule for a post
  Fields: prompt, tone, destination, resources, trigger_type, keywords,
  use_ai toggle, message_template, ai_context
- PrivacyPolicy (/privacy) — static privacy policy page
- TermsConditions (/terms) — static terms page

Components:
- App.jsx with Navbar, Footer, react-router-dom Routes
- PostCard.jsx with hover effects, aspect-square images, rule status badges

Config:
- vite.config.js: proxy /api to localhost:3000
- Tailwind CSS v4 with @import "tailwindcss" in index.css
- Build output to frontend/dist/
```

### Prompt D — Audit Prompt

After scaffolding, run this audit:

```
Audit the IG Bot project for Railway deployment readiness:

1. Verify claude CLI is installed as a local dependency (not just global)
2. Verify llm.worker.js spawns with shell:true and prepends node_modules/.bin to PATH
3. Verify llm.worker.js uses -p flag and --output-format json for Claude
4. Verify boot.js reads CLAUDE_CREDENTIALS env var and writes to ~/.claude/.credentials.json
5. Verify railway.json uses "node boot.js" as startCommand
6. Verify redis.js exports createConnection factory (not a single shared connection)
7. Verify all BullMQ Queues and Workers use separate Redis connections
8. Verify server.js skips is_echo and read receipt messages
9. Verify context.engine.js falls back to default DM rule for plain DMs
10. Verify no interactive login is required anywhere in the pipeline
```

---

## Section 5 — PostgreSQL Schema Explained [2 min]

### Complete Schema

```sql
-- Stores Instagram posts synced every 10 minutes
CREATE TABLE IF NOT EXISTS posts (
  media_id      TEXT PRIMARY KEY,       -- Instagram media ID
  media_type    TEXT,                   -- IMAGE, VIDEO, CAROUSEL_ALBUM
  caption       TEXT,                   -- Post caption
  media_url     TEXT,                   -- Direct media URL (expires!)
  thumbnail_url TEXT,                   -- Video thumbnail URL
  display_image TEXT,                   -- Resolved display image for UI
  permalink     TEXT,                   -- instagram.com/p/... link
  posted_at     TIMESTAMPTZ,           -- When the post was published
  has_rule      BOOLEAN DEFAULT false,  -- Quick check: does this post have a rule?
  fetched_at    TIMESTAMPTZ DEFAULT now()
);

-- Per-post automation rules (one rule per post)
CREATE TABLE IF NOT EXISTS reply_rules (
  id                SERIAL PRIMARY KEY,
  media_id          TEXT UNIQUE NOT NULL, -- Links to posts.media_id
  media_label       TEXT,                -- Human-friendly label
  prompt            TEXT,                -- System prompt for the LLM
  tone              TEXT DEFAULT 'friendly',
  resources         JSONB DEFAULT '[]',  -- [{label, url}] links to share
  destination       TEXT DEFAULT 'dm',   -- dm, comment, or both
  trigger_type      TEXT DEFAULT 'keyword', -- keyword, any, ai_decide
  keywords          TEXT[] DEFAULT '{}', -- Trigger keywords
  message_template  TEXT,                -- Static template (if not using AI)
  use_ai            BOOLEAN DEFAULT false,
  ai_context        TEXT,                -- Extra context for the LLM
  active            BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT now()
);

-- Conversation history per thread (last 6 messages kept)
CREATE TABLE IF NOT EXISTS conversations (
  thread_key  TEXT PRIMARY KEY,         -- "dm:{senderId}" or "comment:{mediaId}"
  account_id  TEXT NOT NULL,
  history     JSONB DEFAULT '[]',       -- [{role, text, ts}, ...]
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Deduplication: skip already-processed webhook events
CREATE TABLE IF NOT EXISTS processed_events (
  event_id     TEXT PRIMARY KEY,
  processed_at TIMESTAMPTZ DEFAULT now()
);

-- Audit log: every event and its processing result
CREATE TABLE IF NOT EXISTS events (
  id          SERIAL PRIMARY KEY,
  event_id    TEXT UNIQUE,
  type        TEXT,                     -- dm, comment, story_reply
  media_id    TEXT,
  thread_key  TEXT,
  from_user   TEXT,
  incoming    TEXT,                     -- Original message text
  ai_message  TEXT,                     -- AI-generated reply
  destination TEXT,
  confidence  FLOAT,
  status      TEXT DEFAULT 'queued',    -- queued → delivered / failed / skipped
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Anti-spam: one DM per (post, user, rule) combination
CREATE TABLE IF NOT EXISTS dm_sent_log (
  media_id  TEXT,
  user_id   TEXT,
  rule_id   INT,
  sent_at   TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (media_id, user_id, rule_id)
);
```

### How Tables Relate to the Workflow

| Table | Role in Pipeline |
|-------|-----------------|
| **posts** | Source of truth for Instagram content. Post fetcher syncs these. React and Telegram display them. |
| **reply_rules** | The brain — tells the system HOW to reply for each post. Context engine reads these. |
| **conversations** | Memory — gives the LLM conversation context so replies are coherent across messages. |
| **processed_events** | Deduplication gate — Meta sometimes sends the same event twice. This prevents double-processing. |
| **events** | Audit trail — every incoming event is logged with its processing status. |
| **dm_sent_log** | Anti-spam — ensures a user only gets ONE DM per post per rule. Prevents flooding. |

---

## Section 6 — Environment Variables [2 min]

### Complete `.env.example`

```env
# ─── Meta / Instagram ───────────────────────────────
VERIFY_TOKEN=ig_bot_verify_2026          # Any string — must match Meta webhook config
META_APP_SECRET=your_meta_app_secret     # App Settings → Basic → App Secret
IG_ACCESS_TOKEN=your_long_lived_token    # Generated in Meta API setup
IG_ACCOUNT_ID=your_instagram_account_id  # From GET /me endpoint

# ─── Database ────────────────────────────────────────
DATABASE_URL=postgresql://user:pass@host:5432/dbname  # PostgreSQL connection string
REDIS_URL=redis://default:pass@host:6379              # Redis connection string

# ─── AI Engine ───────────────────────────────────────
AI_ENGINE=claude                         # "claude" or "gemini"
WORKER_POOL_SIZE=4                       # Number of parallel LLM workers

# ─── Optional: Telegram Bot ──────────────────────────
TELEGRAM_BOT_TOKEN=your_bot_token        # From @BotFather

# ─── Server ──────────────────────────────────────────
PORT=3000                                # Express server port

# ─── Railway Only ────────────────────────────────────
CLAUDE_CREDENTIALS={"claudeAiOauth":{...}}  # Contents of ~/.claude/.credentials.json
```

### Variable Reference

| Variable | Where to Get It | Used By | Local | Railway |
|----------|----------------|---------|-------|---------|
| `VERIFY_TOKEN` | You choose it | `server.js` (webhook verify) | Yes | Yes |
| `META_APP_SECRET` | Meta App → Settings → Basic | `server.js` (HMAC check) | Yes | Yes |
| `IG_ACCESS_TOKEN` | Meta API Setup → Generate Token | All IG API calls | Yes | Yes |
| `IG_ACCOUNT_ID` | `GET /me` response | DM service, post fetcher | Yes | Yes |
| `DATABASE_URL` | Railway PostgreSQL or local | `src/db/index.js` | Yes | Yes |
| `REDIS_URL` | Railway Redis or local | `redis.js` | Yes | Yes |
| `AI_ENGINE` | Your choice | `llm.worker.js` | Yes | Yes |
| `WORKER_POOL_SIZE` | Your choice (2-8) | `worker.manager.js` | Yes | Yes |
| `TELEGRAM_BOT_TOKEN` | @BotFather on Telegram | `telegram.bot.js` | Yes | Yes |
| `PORT` | Default 3000 | `index.js` | Yes | Auto |
| `CLAUDE_CREDENTIALS` | `~/.claude/.credentials.json` | `boot.js` | No | Yes |

### Common Mistakes

- **Stale IG token:** Access tokens expire. The system refreshes daily, but if your initial token is already expired, nothing works. Generate a fresh long-lived token.
- **Wrong Account ID:** Using the Facebook Page ID instead of the Instagram Account ID. They're different.
- **Missing VERIFY_TOKEN match:** The token you set in `.env` MUST exactly match what you entered in Meta's webhook configuration.
- **Missing META_APP_SECRET:** Without this, all webhook POST requests fail signature verification (403 error).

---

## Section 7 — Claude Code / Gemini CLI Setup [3 min]

### Claude Code Mode

#### Install

```bash
npm install -g @anthropic-ai/claude-code
```

#### Authenticate

```bash
claude
# Browser opens → log in with your Claude Pro account
# Close after "authenticated" message
```

#### Test

```bash
echo "Say hello in one word" | claude -p --output-format json
```

Expected output:
```json
{"type":"result","subtype":"success","result":"Hello!","duration_ms":1234,...}
```

#### How It Works on Railway

Railway containers have no browser. You cannot run `claude` interactively. Instead:

1. Authenticate locally (browser login)
2. Copy your credentials:
   ```bash
   cat ~/.claude/.credentials.json
   ```
3. Set the entire JSON as the `CLAUDE_CREDENTIALS` environment variable in Railway
4. `boot.js` writes this to `~/.claude/.credentials.json` at container startup
5. The `claude` CLI finds the credentials and works in headless mode

#### Get Your OAuth Token

```bash
# On your local machine after authenticating:
cat ~/.claude/.credentials.json
```

This contains:
- `accessToken` — Short-lived, auto-refreshed using the refresh token
- `refreshToken` — Long-lived, used to get new access tokens
- `expiresAt` — Timestamp when the access token expires

> **Important:** If the refresh token stops working, re-authenticate locally with `claude` and update the `CLAUDE_CREDENTIALS` env var in Railway.

### Gemini Mode

#### Install

```bash
npm install -g @google/gemini-cli
```

#### Authenticate

```bash
gemini
# Follow the authentication prompts
```

#### Switch Engine

In your `.env`:
```env
AI_ENGINE=gemini
```

That's it. The worker layer is engine-agnostic:

```js
// llm.worker.js — same spawn logic for both
const args = engine === 'claude'
  ? ['-p', '--output-format', 'json']
  : ['-p'];

const proc = spawn(engine, args, { shell: true });
```

Both CLIs accept input on `stdin` and return output on `stdout`. The only difference is Claude wraps output in a JSON envelope (`{result: "..."}`) which the parser unwraps.

> **Why this works:** Both CLIs use your existing Pro subscription. No API key. No per-token billing. The worker doesn't care which engine generates the reply — it just reads structured output from stdout.

---

## Section 8 — How Terminal LLM Processing Works [3 min]

This is the core innovation of the system. Instead of calling an HTTP API, we spawn a CLI process.

### The Flow

```
┌───────────────┐     stdin      ┌────────────────┐     stdout     ┌──────────────┐
│  Node.js      │ ──────────────▶│  claude -p      │ ──────────────▶│  Node.js     │
│  LLM Worker   │   (prompt)     │  (child process)│   (JSON reply) │  Parser      │
└───────────────┘                └────────────────┘                └──────────────┘
```

### Simplified Code

```js
import { spawn } from 'node:child_process';

function askCLI(prompt, engine) {
  const args = engine === 'claude'
    ? ['-p', '--output-format', 'json']
    : ['-p'];

  return new Promise((resolve, reject) => {
    const proc = spawn(engine, args, { shell: true });
    let stdout = '';

    // Write prompt to stdin, then close it
    proc.stdin.write(prompt);
    proc.stdin.end();  // ← This tells the CLI "input is done, generate now"

    // Buffer stdout chunks
    proc.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    // When process exits, resolve with the full output
    proc.on('close', (code) => {
      if (code !== 0) reject(new Error(`Exit code ${code}`));
      else resolve(stdout);
    });
  });
}

// Usage in a worker:
const reply = await askCLI(prompt, 'claude');
// Worker "pauses" here (awaits), but Node.js is NOT blocked
// Other workers can process other messages simultaneously
```

### Key Concepts

**Why does the worker "pause"?**
`await` suspends only this async function. Node.js continues running other workers, handling HTTP requests, and processing queue jobs. The event loop is never blocked.

**Why is `stdin.end()` critical?**
The CLI waits for all input before generating a response. Without `stdin.end()`, the process hangs forever waiting for more input.

**Why `spawn` not `exec`?**
`exec` buffers all output in memory and has a size limit. `spawn` streams data via events, handling any output size.

**Why `shell: true`?**
On Windows and some Linux environments, `spawn('claude', ...)` can't find the binary. `shell: true` runs the command through the system shell, which resolves PATH correctly.

### Sequence Diagram

```
Worker          stdin           Claude CLI        stdout          Parser
  │                                │                                │
  │──── write(prompt) ────────────▶│                                │
  │──── end() ───────────────────▶│                                │
  │                                │ (thinking...)                  │
  │                                │                                │
  │                                │──── data chunk 1 ────────────▶│
  │                                │──── data chunk 2 ────────────▶│
  │                                │──── close (code 0) ──────────▶│
  │                                                                 │
  │◀────────────────── resolved Promise (full stdout) ──────────────│
  │                                                                 │
  │──── JSON.parse(stdout) ──────────────────────────────────────▶  │
  │──── push to outgoing queue ──────────────────────────────────▶  │
```

> **Why this works:** Child processes run independently from Node.js. The worker awaits the Promise while Node.js handles other tasks. When the CLI finishes (typically 2-6 seconds), the Promise resolves and the pipeline continues. No extra queue is needed between the LLM output and parsing — it all happens inside the same worker function.

---

## Section 9 — Local Testing with ngrok [3 min]

### Start Your Server

```bash
# Terminal 1: Run the app
node index.js
```

Expected output:
```
[WorkerManager] Pool created with 4 workers
[Incoming] Worker started, polling incoming queue
[Outgoing] Worker started, polling outgoing queue
[Redis] IncomingQueue connected
[Redis] OutgoingQueue connected
[Redis] IncomingWorker connected
[Redis] OutgoingWorker connected
[DB] PostgreSQL connected
[Server] Listening on port 3000
[Boot] All systems online
```

### Start ngrok

```bash
# Terminal 2: Expose port 3000
ngrok http 3000
```

ngrok gives you a public URL like:
```
Forwarding   https://a1b2c3d4.ngrok-free.app → http://localhost:3000
```

### Configure Meta Webhook

1. Go to Meta Developer Console → Instagram → Webhooks
2. Set **Callback URL:** `https://a1b2c3d4.ngrok-free.app/webhook`
3. Set **Verify Token:** Same as your `.env` `VERIFY_TOKEN`
4. Click **Verify and Save**

Your terminal should show:
```
[Webhook] Incoming: ""
```
(This is the GET verification handshake — Meta sends `hub.challenge`)

### Test the Full Flow

1. **Set up a rule first** — Either via React dashboard (`localhost:3000`) or run the seed:
   ```bash
   npm run seed:dm   # Seeds the default DM rule
   ```

2. **Send a DM** from another Instagram account to your bot account

3. **Watch the logs:**
   ```
   [Webhook] Incoming: "Hey there"
   [Webhook] Received 1 events
   [Webhook] Queued dm from 123456: mid.xxxxx
   [Enrich] Processing event: type=dm, mediaId=null
   [Enrich] Default DM rule: found (id=1)
   [LLM] Raw stdout (first 200 chars): {"type":"result"...
   [Incoming] Processed mid.xxxxx → outgoing (dm)
   [Outgoing] Sending dm to 123456: mid.xxxxx
   [Outgoing] Delivered dm to 123456: mid.xxxxx
   [Webhook] Skipping echo message: mid.yyyyy    ← Bot's own reply echoed back
   ```

4. **Check the other account** — you should see the AI reply in the DM thread.

### Inspect Traffic

Open `http://localhost:4040` in your browser to see ngrok's web inspector. It shows every request Meta sends to your webhook — useful for debugging payload structure.

### Common Issues

- **ngrok URL expired:** Free ngrok URLs change on restart. Update Meta webhook callback URL each time.
- **No events arriving:** Check Meta app is in Development mode AND the sender account is added as a tester.
- **403 on webhook verify:** `VERIFY_TOKEN` in `.env` doesn't match what you entered in Meta console.

---

## Section 10 — React Dashboard Setup [2 min]

### How It Works

The dashboard is a React SPA served by Express in production. During development, Vite proxies API calls to your backend.

### Post List View (`/`)

- Fetches `GET /api/posts` on load
- Displays a responsive grid of post cards (1-4 columns based on screen size)
- Each card shows:
  - Post image via `display_image` (resolved from media type)
  - Caption (truncated)
  - Media type badge (IMAGE / VIDEO / CAROUSEL)
  - Rule status: green "Rule Active" or gray "No Rule"
  - Posted date
- Shows total posts count and active rules count in the header

### Rule Editor (`/post/:mediaId`)

When you click a post card, the editor loads with:

| Field | Description |
|-------|-------------|
| **System Prompt** | The instructions the LLM follows when generating a reply |
| **Tone** | `friendly`, `professional`, `witty`, `urgent`, `casual` |
| **Destination** | `dm` (send DM), `comment` (reply to comment), `both` |
| **Resources** | URLs to share (one per line). Stored as JSONB `[{label, url}]` |
| **Trigger Type** | `keyword` (match specific words), `any` (all messages), `ai_decide` (LLM chooses) |
| **Keywords** | Comma-separated trigger words (only shown if trigger = keyword) |
| **Use AI** | Toggle: AI-generated reply vs static message template |
| **Message Template** | Static reply text. Supports `{{username}}` placeholder. Only if Use AI is off. |
| **AI Context** | Extra background info for the LLM (e.g., "This post is about our summer sale") |

### Why `display_image` Exists

Instagram returns different URL fields per media type:
- **IMAGE** → `media_url` is the image
- **VIDEO / REEL** → `media_url` is the video, `thumbnail_url` is the preview image
- **CAROUSEL_ALBUM** → `media_url` is null, first child's `media_url` is the image

`display_image` resolves the correct preview image for all types, so the React cards and Telegram bot always show a working thumbnail.

> **CDN URLs expire!** Instagram media URLs are temporary (usually a few hours). The post fetcher runs every 10 minutes to refresh them.

### Development

```bash
# Terminal 1: Backend
node index.js

# Terminal 2: Frontend dev server (hot reload)
cd frontend && npm run dev
# Opens at http://localhost:5173 (proxies /api to :3000)
```

### Production

The frontend is built into `frontend/dist/` and served by Express:
```bash
npm run build   # Builds frontend
# Express serves frontend/dist/ for all non-API routes
```

---

## Section 11 — Telegram Bot Setup [2 min]

### Create the Bot

1. Open Telegram, search for **@BotFather**
2. Send `/newbot`
3. Choose a name (e.g., "IG Bot Manager")
4. Choose a username (e.g., `ig_bot_manager_bot`)
5. Copy the token

Add to `.env`:
```env
TELEGRAM_BOT_TOKEN=7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Start

The bot starts automatically when the app boots (if `TELEGRAM_BOT_TOKEN` is set):
```
[Telegram] Bot started
```

### Wizard Flow

Send `/posts` to your bot. It lists your Instagram posts with buttons:

```
📷 Your Recent Posts

[Summer Sale Reel]          [Add Rule ➕]
[Product Launch]            [Edit Rule ✏️]
[Behind the Scenes]         [Add Rule ➕]
```

Click **Add Rule** and the 6-step wizard begins:

| Step | Prompt | Example Input |
|------|--------|---------------|
| 1 | "Enter the prompt for the LLM" | "You're a friendly sales assistant for our summer collection" |
| 2 | "Choose a tone" | Buttons: friendly / professional / witty / urgent / casual |
| 3 | "Enter resource URLs (one per line) or 'skip'" | `https://shop.com/summer\nhttps://shop.com/contact` |
| 4 | "Choose destination" | Buttons: dm / comment / both |
| 5 | "Choose trigger type" | Buttons: any / keyword / ai_decide |
| 5.5 | "Enter keywords (comma-separated)" | `link, price, buy, order` (only if keyword selected) |
| 6 | "Enter message template or 'skip' for AI" | `skip` (to use AI) or a static message |

After step 6, the rule is saved and a summary is displayed:

```
✅ Rule saved!

📋 Summary:
• Prompt: You're a friendly sales assistant...
• Tone: friendly
• Destination: dm
• Trigger: keyword (link, price, buy, order)
• AI Mode: On
```

### How React and Telegram Coexist

Both write to the exact same `reply_rules` table in PostgreSQL. A rule created in Telegram appears in the React dashboard and vice versa. There's no sync needed — they share the same database.

---

## Section 12 — Instagram Post Fetcher [2 min]

### What It Does

A cron job runs every 10 minutes, fetching your latest posts from the Instagram Graph API and upserting them into PostgreSQL.

### API Call

```
GET https://graph.instagram.com/v21.0/me/media
  ?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{media_url}
  &limit=50
  &access_token=YOUR_TOKEN
```

### Display Image Resolution

```js
function resolveDisplayImage(post) {
  if (post.media_type === 'IMAGE') return post.media_url;
  if (post.media_type === 'VIDEO') return post.thumbnail_url;
  if (post.media_type === 'CAROUSEL_ALBUM') {
    return post.children?.data?.[0]?.media_url ?? post.media_url;
  }
  return post.media_url;
}
```

| Media Type | Display Image Source |
|-----------|---------------------|
| IMAGE | `media_url` (the image itself) |
| VIDEO / REEL | `thumbnail_url` (video preview frame) |
| CAROUSEL_ALBUM | First child's `media_url` |

### Why Periodic Refresh Is Necessary

Instagram CDN URLs are **temporary**. They expire after a few hours. If you store a `media_url` once and never refresh it, your React dashboard and Telegram bot will show broken images.

The fetcher upserts with `ON CONFLICT DO UPDATE`, refreshing `media_url`, `thumbnail_url`, `display_image`, and `fetched_at` every 10 minutes.

### Database Upsert

```sql
INSERT INTO posts (media_id, media_type, caption, media_url, thumbnail_url,
                   display_image, permalink, posted_at, fetched_at)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
ON CONFLICT (media_id) DO UPDATE SET
  media_url = EXCLUDED.media_url,
  thumbnail_url = EXCLUDED.thumbnail_url,
  display_image = EXCLUDED.display_image,
  fetched_at = now()
```

> **Note:** Reposted content (reels you didn't originally create) may not appear in the `/me/media` response. This is a known Instagram API limitation.

---

## Section 13 — End-to-End Workflow [3 min]

### Workflow A — Comment → DM

```
User comments "link" on your Reel
         │
         ▼
Meta sends POST /webhook
  { entry: [{ changes: [{ field: "comments", value: { text: "link", media: { id: "123" } } }] }] }
         │
         ▼
server.js parses → type: "comment", mediaId: "123", text: "link"
         │
         ▼
Incoming Queue → Incoming Worker
         │
         ▼
Context Engine: getRuleByMediaId("123")
  → Found! trigger_type: "keyword", keywords: ["link"]
         │
         ▼
Load Distributor → assigns Worker #2 (free)
         │
         ▼
LLM Worker:
  shouldFire("keyword", ["link"], "link") → TRUE
  buildPrompt(rule, history, "link", "comment", "username")
  spawn("claude", ["-p", "--output-format", "json"])
  stdin ← prompt
  stdout → { "message": "Hey! Here's the link: ...", "destination": "dm" }
         │
         ▼
Outgoing Queue → Outgoing Worker
  Anti-spam check: isDmAlreadySent("123", userId, ruleId) → false
  Route: services["dm"].send({ recipientId, message })
         │
         ▼
POST https://graph.instagram.com/v21.0/{accountId}/messages
  { recipient: { id: userId }, message: { text: "Hey! Here's the link: ..." } }
         │
         ▼
User receives DM ✓
```

### Workflow B — Comment → Comment Reply

Same as above, but:
- Rule has `destination: "comment"`
- Outgoing worker routes to `services["comment"]`
- API call: `POST /{commentId}/replies` with `message=text`

### Workflow C — Story Reply

```
User replies to your Story with "love this!"
         │
         ▼
Meta sends POST /webhook
  { entry: [{ messaging: [{ message: { text: "love this!" }, referral: { source: { type: "STORY", id: "456" } } }] }] }
         │
         ▼
server.js parses → type: "story_reply", mediaId: "456"
         │
         ▼
Context Engine: getRuleByMediaId("456") → rule found
... (same pipeline) ...
         │
         ▼
Outgoing: services["story_reply"].send() → delegates to dm.service
User receives DM reply ✓
```

### Workflow D — Plain DM (No Post Context)

```
User sends "hey what services do you offer?"
         │
         ▼
server.js parses → type: "dm", mediaId: null
         │
         ▼
Context Engine:
  mediaId is null → skip getRuleByMediaId
  type is "dm" → getDefaultDmRule()
  → Found! (media_id = "__default_dm__")
         │
         ▼
... (same LLM pipeline) ...
         │
         ▼
Outgoing: anti-spam SKIPPED (isDefaultDm = true, ongoing conversation)
User receives personalized DM reply ✓
```

### Workflow E — Rule Creation (React)

```
User opens dashboard → clicks post → fills rule form → Save
         │
         ▼
POST /api/posts/:mediaId/rule
  { prompt, tone, destination, trigger_type, keywords, use_ai, ... }
         │
         ▼
config.service.upsertRule() → INSERT INTO reply_rules ON CONFLICT UPDATE
                            → UPDATE posts SET has_rule = true
         │
         ▼
Next webhook event for this post will match the new rule ✓
```

### Workflow F — Rule Creation (Telegram)

```
User sends /posts to Telegram bot
         │
         ▼
Bot fetches posts from DB, displays with buttons
User clicks "Add Rule" → 6-step wizard
         │
         ▼
After step 6: config.service.upsertRule() → same DB write as React
```

---

## Section 14 — Delivery Services [2 min]

### Service Architecture

The outgoing worker doesn't know HOW to deliver messages. It reads the `destination` field and delegates to the appropriate service:

```js
// src/services/index.js — Service Registry
import dmService from './dm.service.js';
import commentService from './comment.service.js';
import storyService from './story.service.js';

export const services = {
  dm: dmService,
  comment: commentService,
  story_reply: storyService,
};
```

### DM Service

```js
// POST https://graph.instagram.com/v21.0/{accountId}/messages
await axios.post(`${GRAPH_API}/${accountId}/messages`, {
  recipient: { id: recipientId },
  message: { text: message },
}, {
  headers: { Authorization: `Bearer ${IG_ACCESS_TOKEN}` },
});
```

### Comment Service

```js
// POST https://graph.instagram.com/v21.0/{commentId}/replies
await axios.post(`${GRAPH_API}/${commentId}/replies`, {
  message: message,
}, {
  params: { access_token: IG_ACCESS_TOKEN },
});
```

### Story Service

```js
// Story replies are DMs — delegate to dm.service
async send(payload) {
  return dmService.send(payload);
}
```

### Adding a New Service

Want to add WhatsApp, email, or Slack? Three steps:

```js
// 1. Create src/services/whatsapp.service.js
const whatsappService = {
  async send({ recipientId, message }) {
    // Your WhatsApp API call here
  }
};
export default whatsappService;

// 2. Register in src/services/index.js
import whatsappService from './whatsapp.service.js';
export const services = {
  dm: dmService,
  comment: commentService,
  story_reply: storyService,
  whatsapp: whatsappService,  // ← New
};

// 3. Set destination: "whatsapp" in a reply_rule
// No pipeline changes needed!
```

This is the **service registry pattern** — the outgoing worker calls `services[destination].send()` without knowing the implementation. Adding a new delivery channel never requires changing the queue, worker, or LLM layer.

---

## Section 15 — Railway Deployment [5 min]

### Step 1: Create Railway Project

1. Go to [railway.app](https://railway.app/) and sign in
2. Click **New Project**
3. Choose **Deploy from GitHub Repo**
4. Select your `IG-Bot` repository

### Step 2: Add PostgreSQL

1. In your Railway project, click **+ New**
2. Select **Database → PostgreSQL**
3. Railway auto-creates the database and sets `DATABASE_URL`

### Step 3: Add Redis

1. Click **+ New** again
2. Select **Database → Redis**
3. Railway auto-creates Redis and sets `REDIS_URL`

### Step 4: Set Environment Variables

In your app service (not the databases), go to **Variables** and add:

| Variable | Value |
|----------|-------|
| `VERIFY_TOKEN` | Your webhook verify token |
| `META_APP_SECRET` | Your Meta app secret |
| `IG_ACCESS_TOKEN` | Your long-lived Instagram token |
| `IG_ACCOUNT_ID` | Your Instagram account ID |
| `AI_ENGINE` | `claude` |
| `WORKER_POOL_SIZE` | `2` (Railway has limited CPU — start small) |
| `CLAUDE_CREDENTIALS` | Full JSON from `~/.claude/.credentials.json` |
| `TELEGRAM_BOT_TOKEN` | Your Telegram bot token (optional) |

> `DATABASE_URL` and `REDIS_URL` are auto-injected by Railway from the add-ons. You don't need to set them manually — but you can reference them as shared variables.

### Step 5: Run Database Migration

In Railway, open the app service's **Shell** tab:

```bash
node src/db/migrate.js
```

Then seed the default DM rule:
```bash
node src/db/seed-default-dm.js
```

### Step 6: Deploy

Railway auto-deploys on every `git push`. The build process:

1. **Build phase** (`railway.json`):
   ```
   npm install && npm run build
   ```
   - Installs backend deps (including `@anthropic-ai/claude-code`)
   - Builds React frontend into `frontend/dist/`

2. **Start phase**:
   ```
   node boot.js
   ```
   - `boot.js` writes `CLAUDE_CREDENTIALS` → `~/.claude/.credentials.json`
   - Then imports `index.js` which boots everything

### Step 7: Get Your Public URL

1. In Railway, go to your app service → **Settings → Networking**
2. Click **Generate Domain**
3. Copy the URL (e.g., `ig-bot-production.up.railway.app`)

### Step 8: Update Meta Webhook

1. Go to Meta Developer Console → Instagram → Webhooks
2. Update the **Callback URL** to:
   ```
   https://ig-bot-production.up.railway.app/webhook
   ```
3. Keep the same Verify Token
4. Click **Verify and Save**

### Step 9: Verify Workers Are Running

Check Railway logs. You should see:

```
[Boot] Claude CLI credentials written to /root/.claude/.credentials.json
[WorkerManager] Pool created with 2 workers
[Incoming] Worker started, polling incoming queue
[Outgoing] Worker started, polling outgoing queue
[Redis] IncomingQueue connected
[Redis] OutgoingQueue connected
[Redis] IncomingWorker connected
[Redis] OutgoingWorker connected
[DB] PostgreSQL connected
[Server] Listening on port 3000
[Boot] All systems online
```

### How Claude CLI Works on Railway

```
Railway Container Boot Sequence:
─────────────────────────────────
1. node boot.js
   │
   ├── Read CLAUDE_CREDENTIALS env var
   ├── Write to ~/.claude/.credentials.json
   └── import('./index.js')
       │
       ├── Boot DB, Redis, Express, Workers
       └── Workers spawn: claude -p --output-format json
           │
           ├── claude CLI finds ~/.claude/.credentials.json ✓
           ├── Uses OAuth token for inference ✓
           └── Auto-refreshes token if expired ✓
```

The `@anthropic-ai/claude-code` package is installed as a local dependency. The LLM worker prepends `node_modules/.bin/` to PATH so the `claude` binary is found.

> **Why this works:** The Claude CLI doesn't need a browser for inference — only for initial authentication. By injecting the credentials file at startup, we bypass the browser requirement entirely. The refresh token allows the CLI to auto-renew access tokens without human interaction.

---

## Section 16 — First Production Test [2 min]

### Test 1: Default DM Reply

1. From a different Instagram account, send a DM to your bot account: **"Hey, what do you do?"**
2. Watch Railway logs:
   ```
   [Webhook] Incoming: "Hey, what do you do?"
   [Enrich] Default DM rule: found (id=1)
   [Incoming] Processed ... → outgoing (dm)
   [Outgoing] Delivered dm to ...
   ```
3. Check the other account — AI reply should appear

### Test 2: Post-Specific Comment → DM

1. Open the dashboard: `https://your-railway-url.up.railway.app`
2. Click on a post
3. Create a rule:
   - **Prompt:** "You're a helpful assistant for our brand. Share the link when asked."
   - **Tone:** friendly
   - **Destination:** dm
   - **Trigger type:** keyword
   - **Keywords:** `link, price, info, details`
   - **Use AI:** On
   - **Resources:** `https://yoursite.com`
4. Save
5. From another account, comment **"link"** on that post
6. Watch logs → confirm DM is sent to the commenter

### Test 3: Comment Reply

1. Edit the rule, change **Destination** to `comment`
2. Comment **"price"** from another account
3. Watch logs → confirm a reply appears under the comment

### Test 4: Hinglish Reply

1. DM from another account: **"kya bhai, kaise ho?"**
2. Bot should reply in Hinglish: **"Arrey bhai, mast! Bol kya help chahiye?"**

---

## Section 17 — Troubleshooting [4 min]

### Webhook Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| Webhook verification returns 403 | `VERIFY_TOKEN` mismatch | Ensure `.env` value matches Meta console exactly |
| POST webhook returns 403 | Invalid signature | Check `META_APP_SECRET` is the App Secret (not App ID) |
| No events reaching server | Meta app in Development mode | Add sender as tester, or switch to Live mode |
| Events stop after ngrok restart | ngrok URL changed | Update callback URL in Meta console |

### Claude CLI Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| `spawn claude ENOENT` | CLI not in PATH | Add `shell: true` to spawn options. Install as local dep. |
| `claude: not found` (Railway) | Global install lost | Install `@anthropic-ai/claude-code` as project dependency. Prepend `node_modules/.bin` to PATH. |
| `claude exited with code 127` | Binary not found in container | Check `@anthropic-ai/claude-code` is in `package.json` dependencies |
| Claude asks for login on Railway | Missing credentials file | Set `CLAUDE_CREDENTIALS` env var. Verify `boot.js` runs first. |
| `stdin is not a TTY` | Interactive mode attempted | Always use `-p` flag for non-interactive/pipe mode |
| Auth token expired on Railway | Refresh token failed | Re-authenticate locally, copy new `~/.claude/.credentials.json`, update env var |

### LLM Response Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| Parse error / invalid JSON | LLM returned markdown fences | Parser strips `` ```json `` fences. If still failing, check for extra text before/after JSON. |
| `--output-format json` returns wrong format | Claude envelope wrapping | Parser unwraps `{result: "..."}` envelope. Already handled. |
| LLM returns plain text instead of JSON | Prompt not strict enough | Parser falls back to plain text as message. Working as designed. |
| Wrong destination in reply | LLM ignored destination field | Parser uses `fallbackDestination` from rule if JSON parse fails |

### Pipeline Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| "No matching rule" in logs | No rule for that post/mediaId | Create a rule via dashboard or Telegram bot |
| Plain DMs dropped | No default DM rule | Run `npm run seed:dm` |
| "Trigger did not fire" | Keyword not in message text | Check keywords match (case-insensitive). Use `any` trigger for testing. |
| Worker stuck busy forever | CLI process hung | Reduce `WORKER_POOL_SIZE`, check CLI auth. Workers release in `finally` block. |
| "Worker timeout: no free worker" | All workers busy for 30s+ | Increase `WORKER_POOL_SIZE` or check for hung processes |
| Duplicate DMs sent | Anti-spam bypass | Check `dm_sent_log` table. Default DM rule skips anti-spam by design (for ongoing conversations). |
| Duplicate webhook events | Meta sent same event twice | `processed_events` table prevents re-processing. Check if `eventId` is being extracted. |
| Echo loop (bot replies to itself) | `is_echo` not filtered | `server.js` skips `msg.message.is_echo === true`. Verify this code is deployed. |

### Database & Connection Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| `ECONNREFUSED` PostgreSQL | Wrong DATABASE_URL | Check connection string, ensure Railway PostgreSQL is running |
| `ECONNREFUSED` Redis | Wrong REDIS_URL | Check connection string, ensure Railway Redis is running |
| BullMQ workers not picking up jobs | Shared Redis connection | Each Queue and Worker must use separate connections via `createConnection()` |
| Jobs stuck in queue | Worker crashed silently | Check Railway logs for errors. Restart deploy. |

### Instagram API Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| DM not sending | Token missing messaging permission | Re-generate token with `instagram_manage_messages` |
| Comment reply fails | Wrong comment ID | Ensure `commentId` is the comment's ID, not the media ID |
| Post fetcher returns 0 posts | Stale access token | Refresh token. Check `/me/media` manually. |
| Images broken in dashboard | CDN URLs expired | Post fetcher refreshes every 10 min. Force refresh: restart app. |
| Telegram images not loading | Same CDN expiry | Images are fetched live from `display_image`. Wait for next fetch cycle. |

---

## Section 18 — What You Just Built

You now have a fully deployed, production-grade Instagram AI automation system:

### Core Capabilities

- **Comment → DM automation** — Users comment a keyword, get a personalized DM
- **Comment → Reply automation** — AI replies directly under comments
- **Story reply handling** — Responds to story mentions via DM
- **Plain DM conversations** — AI chat for anyone who DMs you, with conversation memory
- **Hinglish / multilingual** — Matches the language the user writes in
- **Context-aware replies** — LLM sees conversation history (last 6 messages)

### Configuration

- **Per-post rules** — Different prompts, tones, and triggers for each post
- **Trigger types** — keyword match, respond to any message, or let AI decide
- **Custom resources** — Attach links the AI can share (website, booking page, etc.)
- **React dashboard** — Visual rule management at your Railway URL
- **Telegram bot** — Configure rules on the go with a 6-step wizard

### Architecture

- **Queue-based pipeline** — BullMQ with Redis ensures no events are lost
- **Worker pool** — Parallel LLM inference (configurable pool size)
- **Anti-spam** — One DM per user per post per rule
- **Deduplication** — Duplicate webhook events are caught and skipped
- **Echo prevention** — Bot never replies to its own messages
- **Auto token refresh** — Daily cron keeps your Instagram token alive
- **Retry with backoff** — Failed deliveries retry 3 times with exponential backoff

### Zero API Billing

- **Claude Code CLI** uses your Claude Pro subscription — no per-token API charges
- **Gemini CLI** uses your Gemini Pro subscription — same approach
- Switch between engines with one env var: `AI_ENGINE=claude` or `AI_ENGINE=gemini`
- The entire LLM layer is engine-agnostic: stdin in, stdout out

### Deployment

- **Railway** with managed PostgreSQL and Redis
- **Healthcheck endpoint** at `/health`
- **Auto-restart** on failure (up to 10 retries)
- **Single URL** serves both API and React dashboard
- **Claude credentials** injected via environment variable — no browser needed

---

## Quick Reference Card

```
Start locally:          node index.js
Run migrations:         node src/db/migrate.js
Seed default DM rule:   npm run seed:dm
Build frontend:         npm run build
Dev frontend:           cd frontend && npm run dev
Expose webhook:         ngrok http 3000

Dashboard:              http://localhost:3000 (local)
                        https://your-app.up.railway.app (production)

Webhook URL:            https://your-domain/webhook
Health check:           https://your-domain/health
API endpoints:          GET  /api/posts
                        GET  /api/posts/:id
                        POST /api/posts/:id/rule
                        DELETE /api/posts/:id/rule
```

---

*Built with Node.js, Express, BullMQ, PostgreSQL, Redis, React, Tailwind CSS, and the Claude Code / Gemini CLI.*
