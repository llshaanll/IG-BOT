# Deployment Guide — IG Bot

## Prerequisites

- Node.js >= 18
- PostgreSQL database
- Redis instance
- Meta Developer App with Instagram webhooks configured
- Claude CLI or Gemini CLI installed and authenticated (Pro subscription)

## Local Development

```bash
# 1. Clone and install
npm install
cd frontend && npm install && cd ..

# 2. Set up environment
cp .env.example .env
# Edit .env with your actual values

# 3. Run database migration
npm run migrate

# 4. One-time CLI login (required before first run)
claude    # follow browser OAuth prompt
# or
gemini    # follow browser OAuth prompt

# 5. Start development
npm run dev            # backend with nodemon
cd frontend && npm run dev   # frontend with Vite
```

## Railway Deployment

The project includes both `railway.json` and `Procfile` for Railway compatibility.

`railway.json` configures:
- **Builder:** Nixpacks (auto-detects Node.js)
- **Start command:** `node index.js`
- **Healthcheck:** GET `/webhook`
- **Restart policy:** on failure, up to 10 retries

Steps:

1. Push repo to GitHub
2. Create new Railway project → "Deploy from GitHub repo"
3. Add **PostgreSQL** and **Redis** plugins in Railway
4. Set environment variables in Railway dashboard:
   - Copy all vars from `.env.example`
   - Use Railway's auto-generated `DATABASE_URL` and `REDIS_URL`
5. Railway reads `railway.json` → builds with Nixpacks → runs `node index.js`
6. Run migration on first deploy: `npm run migrate` (via Railway shell)
7. Railway provides public HTTPS URL — use as Meta webhook callback URL

### One-Time Setup on Railway Shell

```bash
# SSH into Railway shell and run CLI login
claude    # or gemini — follow browser OAuth, saves session
```

## Meta Webhook Setup

1. In Meta Developer Console → Your App → Instagram → Webhooks
2. Callback URL: `https://your-app.railway.app/webhook`
3. Verify Token: must match `VERIFY_TOKEN` env var
4. Subscribe to: `messages`, `messaging_postbacks`, `comments`

## PM2 (VPS/Self-hosted)

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup   # follow the printed command
pm2 logs ig-pipeline
```

## Token Refresh

IG access tokens expire after 60 days. The app runs a daily cron at 9 AM to refresh automatically. Ensure `IG_ACCESS_TOKEN` in your environment is the long-lived token.

## Frontend Build (Production)

```bash
cd frontend
npm run build
```

Serve the `frontend/dist/` directory via Express static or a CDN.
