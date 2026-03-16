import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { isDuplicate, markProcessed, insertEvent } from './db/event.repository.js';
import { addToIncoming } from './queues/incoming.queue.js';
import configRouter from './config-service/config.router.js';
import { errorHandler } from './middleware/error-handler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

function verifySignature(req, res, buf) {
  const header = req.headers['x-hub-signature-256'];
  if (!header) return; // GET requests (verification handshake) have no signature

  const signature = header.replace('sha256=', '');
  const expected = crypto
    .createHmac('sha256', process.env.META_APP_SECRET)
    .update(buf)
    .digest('hex');

  if (signature !== expected) {
    throw new Error('Invalid webhook signature');
  }
}

// Health check for Railway
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// GET requests pass through (no body to verify), POST requests get signature checked
app.use('/webhook', express.json({ verify: verifySignature }));

function parseEvents(body) {
  const events = [];

  for (const entry of body.entry ?? []) {
    const accountId = entry.id;

    // DMs and story replies
    for (const msg of entry.messaging ?? []) {
      // Skip echo messages (sent by our own account) and read receipts
      if (msg.message?.is_echo) {
        console.log(`[Webhook] Skipping echo message: ${msg.message?.mid}`);
        continue;
      }
      if (msg.read) {
        continue; // Read receipt, not a real message
      }
      if (!msg.message) {
        continue; // Delivery receipt or other non-message event
      }

      const isStoryReply = msg.referral?.source?.type === 'STORY';

      console.log(`[Webhook] Incoming: "${msg.message?.text ?? ''}"`);
      events.push({
        eventId: msg.message?.mid,
        type: isStoryReply ? 'story_reply' : 'dm',
        mediaId: isStoryReply ? msg.referral.source.id : null,
        commentId: null,
        senderId: msg.sender?.id,
        fromUserId: msg.sender?.id,
        fromUsername: null,
        text: msg.message?.text ?? '',
        accountId,
      });
    }

    // Comments
    for (const change of entry.changes ?? []) {
      if (change.field !== 'comments') continue;
      const v = change.value;

      events.push({
        eventId: v.id,
        type: 'comment',
        mediaId: v.media?.id ?? null,
        commentId: v.id,
        senderId: v.from?.id,
        fromUserId: v.from?.id,
        fromUsername: v.from?.username ?? null,
        text: v.text ?? '',
        accountId,
      });
    }
  }

  return events;
}

app.post('/webhook', (req, res) => {
  res.sendStatus(200);

  console.log(`[Webhook] Raw body:`, JSON.stringify(req.body, null, 2));
  const events = parseEvents(req.body);
  console.log(`[Webhook] Received ${events.length} events`);

  for (const event of events) {
    processEvent(event).catch((err) => {
      console.error('[Webhook] Failed to process %s: %s', event.eventId, err.message);
    });
  }
});

async function processEvent(event) {
  if (!event.eventId) return;

  if (await isDuplicate(event.eventId)) {
    console.log(`[Webhook] Duplicate skipped: ${event.eventId}`);
    return;
  }

  await markProcessed(event.eventId);
  await insertEvent(event);
  await addToIncoming(event);
  console.log(`[Webhook] Queued ${event.type} from ${event.fromUserId}: ${event.eventId}`);
}

app.get('/webhook', (req, res) => {
  if (req.query['hub.verify_token'] === process.env.VERIFY_TOKEN) {
    // Meta sends a numeric challenge string — validate before reflecting
    const raw = req.query['hub.challenge'];
    if (typeof raw !== 'string' || !/^[a-zA-Z0-9_.-]+$/.test(raw)) {
      return res.sendStatus(400);
    }
    res.type('text/plain').send(raw);
  } else {
    res.sendStatus(403);
  }
});

// JSON body parser for config API routes
app.use('/api', express.json());
app.use('/api', configRouter);

// Rate limiter for general routes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per window
  standardHeaders: true,
  legacyHeaders: false,
});

// Serve frontend static files in production
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendDist));
app.get('*', limiter, (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/webhook') || req.path === '/health') {
    return next();
  }
  res.sendFile(path.join(frontendDist, 'index.html'));
});

// Centralized error handler
app.use(errorHandler);

export { app };
