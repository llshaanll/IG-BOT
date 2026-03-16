# Deployment Reference

## One-Time CLI Login (Required Before First Run)

```bash
# Install CLI tools globally
npm install -g @anthropic/claude-code
npm install -g @google/gemini-cli

# Interactive login — saves session to ~/.claude/ and ~/.gemini/
claude     # follow browser OAuth prompt
gemini     # follow browser OAuth prompt

# Verify headless mode works
echo "reply with: hello" | claude -p --output-format json
echo "reply with: hello" | gemini -p
```

All subsequent headless spawns (`spawn('claude', ['-p', ...])`) reuse the
saved session silently — no API key needed, flat Pro subscription billing.

## PM2 Setup

```bash
npm install -g pm2

# Start pipeline
pm2 start src/index.js --name ig-pipeline --interpreter node

# Auto-restart on server reboot
pm2 save
pm2 startup   # follow the printed command

# Monitor
pm2 logs ig-pipeline
pm2 monit
```

## Railway Deployment

1. Push repo to GitHub
2. Create new Railway project → "Deploy from GitHub repo"
3. Add environment variables in Railway dashboard (all vars from .env)
4. Add PostgreSQL and Redis plugins in Railway
5. Set `DATABASE_URL` and `REDIS_URL` from Railway's auto-generated values
6. Railway provides public HTTPS URL — use as Meta webhook callback URL
7. Run one-time CLI login on Railway shell before first deploy

## Meta Webhook Setup

1. In Meta Developer Console → Your App → Instagram → Webhooks
2. Callback URL: `https://your-app.railway.app/webhook`
3. Verify Token: match `VERIFY_TOKEN` env var
4. Subscribe to: `messages`, `messaging_postbacks`, `comments`

Verification GET handler:
```js
app.get('/webhook', (req, res) => {
  if (req.query['hub.verify_token'] === process.env.VERIFY_TOKEN) {
    res.send(req.query['hub.challenge']);
  } else {
    res.sendStatus(403);
  }
});
```

## Token Refresh Cron

Instagram access tokens expire after 60 days. Schedule refresh before expiry:

```js
// Runs daily, refreshes if token age > 50 days
cron.schedule('0 9 * * *', async () => {
  const res = await axios.get('https://graph.instagram.com/refresh_access_token', {
    params: { grant_type: 'ig_refresh_token', access_token: process.env.IG_ACCESS_TOKEN }
  });
  // Save new token to .env or environment config
  console.log('Token refreshed, expires in:', res.data.expires_in, 'seconds');
});
```

## package.json (key fields)

```json
{
  "type": "module",
  "engines": { "node": ">=18" },
  "dependencies": {
    "express": "^4",
    "bullmq": "^5",
    "ioredis": "^5",
    "pg": "^8",
    "telegraf": "^4",
    "axios": "^1",
    "node-cron": "^3"
  }
}
```