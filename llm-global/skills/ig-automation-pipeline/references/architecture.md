# Architecture Reference

## Master Pipeline Flow

```
Instagram webhook
    │
    ▼
server.js
  - Verify X-Hub-Signature-256 (raw buffer, before JSON parse)
  - ACK 200 immediately
  - Push raw event to INCOMING QUEUE
    │
    ▼
INCOMING QUEUE (BullMQ)
  { eventId, type, mediaId, commentId, senderId,
    fromUserId, fromUsername, text, accountId }
    │
    ▼
context.engine.js
  - Query reply_rules WHERE media_id = mediaId
  - Query conversations WHERE thread_key = threadKey (last 6 messages)
  - Return enriched job (or null → drop if no rule)
    │
    ▼
load.distributor.js
  - Poll workerManager.getFree() every 200ms
  - Mark worker busy, assign job
  - Release busy=false in finally block
  - Timeout 30s → reject
    │
    ▼
llm.worker.js
  - Check trigger_type / keywords
  - Build structured prompt
  - spawn('claude' or 'gemini', ['-p', ...])
  - Parse JSON response (unwrap Claude envelope first)
  - Return { message, destination, tone_used, confidence }
    │
    ▼
OUTGOING QUEUE (BullMQ)
  - Save event to PostgreSQL (status: 'queued')
  - Retry: 3 attempts, exponential backoff 2s
    │
    ▼
outgoing.worker.js
  - services[destination].send(payload)
  - updateStatus(eventId, 'delivered')
    │
    ├── dm.service.js        POST /{accountId}/messages
    ├── comment.service.js   POST /{commentId}/replies
    └── story.service.js     → delegates to dm.service.js
```

## Webhook Payload Shapes

### DM
```json
{
  "object": "instagram",
  "entry": [{ "id": "ACCOUNT_ID",
    "messaging": [{
      "sender": { "id": "USER_PSID" },
      "recipient": { "id": "ACCOUNT_ID" },
      "timestamp": 1710000000,
      "message": { "mid": "mid.abc123", "text": "message text" }
    }]
  }]
}
```

### Comment
```json
{
  "object": "instagram",
  "entry": [{ "id": "ACCOUNT_ID",
    "changes": [{
      "field": "comments",
      "value": {
        "id": "COMMENT_ID",
        "text": "comment text",
        "media": { "id": "MEDIA_ID", "media_product_type": "REELS" },
        "from": { "id": "USER_PSID", "username": "username" }
      }
    }]
  }]
}
```

### Story Reply (DM with referral block)
```json
{
  "messaging": [{
    "sender": { "id": "USER_PSID" },
    "message": { "mid": "mid.xyz", "text": "Love this!" },
    "referral": { "source": { "id": "STORY_ID", "type": "STORY" } }
  }]
}
```

## Webhook Signature Verification

```js
function verifySignature(req, res, buf) {
  const sig = req.headers['x-hub-signature-256']?.replace('sha256=', '');
  const expected = crypto
    .createHmac('sha256', process.env.META_APP_SECRET)
    .update(buf)
    .digest('hex');
  if (sig !== expected) throw new Error('Invalid signature');
}
app.use('/webhook', express.json({ verify: verifySignature }));
```

## Service Registry Pattern

```js
// services/index.js
export const services = {
  dm:          dmService,
  comment:     commentService,
  story_reply: storyService,
};

// outgoing.worker.js
const service = services[destination];
if (!service) throw new Error(`Unknown destination: ${destination}`);
await service.send(payload);
```

## Anti-Spam Logic

- `processed_events` table: deduplicate by `event_id` (mid or comment_id) — Meta fires duplicates
- `dm_sent_log` table: prevent same user receiving same rule's DM twice on same post
- Worker concurrency: `concurrency: 2` per worker × 4 workers = 8 max parallel LLM calls
- 350ms delay between Telegram photo sends (flood limit)
- BullMQ `limiter` on outgoing queue to throttle Graph API calls

## Graph API Endpoints

| Action | Method | URL | Body |
|--------|--------|-----|------|
| Send DM | POST | `/{accountId}/messages` | `{recipient:{id},message:{text}}` |
| Reply to comment | POST | `/{commentId}/replies` | `{message:"text"}` |
| Like comment | POST | `/{commentId}/likes` | `{}` |
| Get posts | GET | `/me/media` | fields, limit, access_token |
| Refresh token | GET | `/refresh_access_token` | grant_type, access_token |

All requests: `Authorization: Bearer {IG_ACCESS_TOKEN}` header.
Token expires in 60 days — schedule refresh via cron before expiry.