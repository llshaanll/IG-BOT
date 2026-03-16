import { Worker } from 'bullmq';
import connection from '../../redis.js';
import { services } from '../services/index.js';
import pool from '../db/index.js';

async function isDmAlreadySent(mediaId, userId, ruleId) {
  const { rows } = await pool.query(
    'SELECT 1 FROM dm_sent_log WHERE media_id = $1 AND user_id = $2 AND rule_id = $3',
    [mediaId, userId, ruleId]
  );
  return rows.length > 0;
}

async function logDmSent(mediaId, userId, ruleId) {
  await pool.query(
    'INSERT INTO dm_sent_log (media_id, user_id, rule_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
    [mediaId, userId, ruleId]
  );
}

async function updateEventStatus(eventId, status, aiMessage) {
  await pool.query(
    'UPDATE events SET status = $1, ai_message = $2 WHERE event_id = $3',
    [status, aiMessage, eventId]
  );
}

const outgoingWorker = new Worker('outgoing', async (job) => {
  const { eventId, destination, message, accountId, senderId, commentId, mediaId, ruleId } = job.data;

  // Anti-spam: prevent duplicate DMs
  if (destination === 'dm' || destination === 'story_reply') {
    if (await isDmAlreadySent(mediaId, senderId, ruleId)) {
      console.log(`[Outgoing] Anti-spam: DM already sent to ${senderId} for rule ${ruleId} on ${mediaId}`);
      await updateEventStatus(eventId, 'skipped', message);
      return;
    }
  }

  const service = services[destination];
  if (!service) throw new Error(`Unknown destination: ${destination}`);

  try {
    await service.send({
      accountId,
      recipientId: senderId,
      commentId,
      message,
    });

    if (destination === 'dm' || destination === 'story_reply') {
      await logDmSent(mediaId, senderId, ruleId);
    }

    await updateEventStatus(eventId, 'delivered', message);
    console.log(`[Outgoing] Delivered ${destination} to ${senderId}: ${eventId}`);
  } catch (err) {
    await updateEventStatus(eventId, 'failed', message);
    throw err;
  }
}, {
  connection,
  concurrency: 2,
});

outgoingWorker.on('failed', (job, err) => {
  console.error(`[Outgoing] Job ${job?.id} failed:`, err.message);
});

export default outgoingWorker;
