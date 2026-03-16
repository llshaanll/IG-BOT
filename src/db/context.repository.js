import pool from './index.js';

export async function getRuleByMediaId(mediaId) {
  const { rows } = await pool.query(
    'SELECT * FROM reply_rules WHERE media_id = $1 AND active = true',
    [mediaId]
  );
  return rows[0] ?? null;
}

export async function getDefaultDmRule() {
  const { rows } = await pool.query(
    "SELECT * FROM reply_rules WHERE media_id = '__default_dm__' AND active = true"
  );
  return rows[0] ?? null;
}

export async function getConversationHistory(threadKey) {
  const { rows } = await pool.query(
    'SELECT history FROM conversations WHERE thread_key = $1',
    [threadKey]
  );
  if (!rows[0]) return [];
  const history = rows[0].history ?? [];
  return history.slice(-6);
}

export async function appendToConversation(threadKey, accountId, message) {
  await pool.query(
    `INSERT INTO conversations (thread_key, account_id, history, updated_at)
     VALUES ($1, $2, $3::jsonb, now())
     ON CONFLICT (thread_key) DO UPDATE SET
       history = (conversations.history || $3::jsonb),
       updated_at = now()`,
    [threadKey, accountId, JSON.stringify([message])]
  );
}
