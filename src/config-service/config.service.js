import pool from '../db/index.js';

export async function getAllPosts() {
  const { rows } = await pool.query(
    'SELECT * FROM posts ORDER BY posted_at DESC'
  );
  return rows;
}

export async function getPostWithRule(mediaId) {
  const postResult = await pool.query(
    'SELECT * FROM posts WHERE media_id = $1',
    [mediaId]
  );
  const ruleResult = await pool.query(
    'SELECT * FROM reply_rules WHERE media_id = $1',
    [mediaId]
  );
  return {
    post: postResult.rows[0] ?? null,
    rule: ruleResult.rows[0] ?? null,
  };
}

export async function upsertRule(mediaId, ruleData) {
  const {
    media_label, prompt, tone, resources, destination,
    trigger_type, keywords, message_template, use_ai, ai_context,
  } = ruleData;

  const { rows } = await pool.query(
    `INSERT INTO reply_rules
       (media_id, media_label, prompt, tone, resources, destination,
        trigger_type, keywords, message_template, use_ai, ai_context)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (media_id) DO UPDATE SET
       media_label = EXCLUDED.media_label,
       prompt = EXCLUDED.prompt,
       tone = EXCLUDED.tone,
       resources = EXCLUDED.resources,
       destination = EXCLUDED.destination,
       trigger_type = EXCLUDED.trigger_type,
       keywords = EXCLUDED.keywords,
       message_template = EXCLUDED.message_template,
       use_ai = EXCLUDED.use_ai,
       ai_context = EXCLUDED.ai_context
     RETURNING *`,
    [mediaId, media_label, prompt, tone || 'friendly',
     JSON.stringify(resources || []), destination || 'dm',
     trigger_type || 'keyword', keywords || [],
     message_template, use_ai ?? false, ai_context]
  );

  await pool.query(
    'UPDATE posts SET has_rule = true WHERE media_id = $1',
    [mediaId]
  );

  return rows[0];
}

export async function deleteRule(mediaId) {
  await pool.query('DELETE FROM reply_rules WHERE media_id = $1', [mediaId]);
  await pool.query('UPDATE posts SET has_rule = false WHERE media_id = $1', [mediaId]);
}
