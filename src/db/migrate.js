import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const migration = `
CREATE TABLE IF NOT EXISTS posts (
  media_id      TEXT PRIMARY KEY,
  media_type    TEXT,
  caption       TEXT,
  media_url     TEXT,
  thumbnail_url TEXT,
  display_image TEXT,
  permalink     TEXT,
  posted_at     TIMESTAMPTZ,
  has_rule      BOOLEAN DEFAULT false,
  fetched_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reply_rules (
  id                SERIAL PRIMARY KEY,
  media_id          TEXT UNIQUE NOT NULL,
  media_label       TEXT,
  prompt            TEXT,
  tone              TEXT DEFAULT 'friendly',
  resources         JSONB DEFAULT '[]',
  destination       TEXT DEFAULT 'dm',
  trigger_type      TEXT DEFAULT 'keyword',
  keywords          TEXT[] DEFAULT '{}',
  message_template  TEXT,
  use_ai            BOOLEAN DEFAULT false,
  ai_context        TEXT,
  active            BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conversations (
  thread_key  TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL,
  history     JSONB DEFAULT '[]',
  updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS processed_events (
  event_id     TEXT PRIMARY KEY,
  processed_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id          SERIAL PRIMARY KEY,
  event_id    TEXT UNIQUE,
  type        TEXT,
  media_id    TEXT,
  thread_key  TEXT,
  from_user   TEXT,
  incoming    TEXT,
  ai_message  TEXT,
  destination TEXT,
  confidence  FLOAT,
  status      TEXT DEFAULT 'queued',
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dm_sent_log (
  media_id  TEXT,
  user_id   TEXT,
  rule_id   INT,
  sent_at   TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (media_id, user_id, rule_id)
);
`;

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(migration);
    console.log('[MIGRATE] All 6 tables created successfully');
  } catch (err) {
    console.error('[MIGRATE] Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
