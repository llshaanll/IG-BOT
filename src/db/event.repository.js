import pool from './index.js';

export async function isDuplicate(eventId) {
  const { rows } = await pool.query(
    'SELECT 1 FROM processed_events WHERE event_id = $1',
    [eventId]
  );
  return rows.length > 0;
}

export async function markProcessed(eventId) {
  await pool.query(
    'INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING',
    [eventId]
  );
}

export async function insertEvent(event) {
  const threadKey = event.type === 'dm' || event.type === 'story_reply'
    ? `dm:${event.senderId}`
    : `comment:${event.mediaId}`;

  await pool.query(
    `INSERT INTO events (event_id, type, media_id, thread_key, from_user, incoming, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'queued')
     ON CONFLICT (event_id) DO NOTHING`,
    [event.eventId, event.type, event.mediaId, threadKey, event.fromUserId, event.text]
  );
}
