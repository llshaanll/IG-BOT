# PostgreSQL Schema Reference

```sql
-- All posts fetched from Instagram
CREATE TABLE posts (
  media_id      TEXT PRIMARY KEY,
  media_type    TEXT,               -- IMAGE | VIDEO | CAROUSEL_ALBUM
  caption       TEXT,
  media_url     TEXT,
  thumbnail_url TEXT,               -- VIDEO/REELS only
  display_image TEXT,               -- RESOLVED: use this in all UIs
  permalink     TEXT,
  posted_at     TIMESTAMPTZ,
  has_rule      BOOLEAN DEFAULT false,
  fetched_at    TIMESTAMPTZ DEFAULT now()
);

-- Rules per post set by owner
CREATE TABLE reply_rules (
  id                SERIAL PRIMARY KEY,
  media_id          TEXT UNIQUE NOT NULL,
  media_label       TEXT,
  prompt            TEXT,
  tone              TEXT DEFAULT 'friendly',
  resources         JSONB DEFAULT '[]',
  destination       TEXT DEFAULT 'dm',       -- dm | comment | both
  trigger_type      TEXT DEFAULT 'keyword',  -- keyword | any | ai_decide
  keywords          TEXT[] DEFAULT '{}',
  message_template  TEXT,
  use_ai            BOOLEAN DEFAULT false,
  ai_context        TEXT,
  active            BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT now()
);

-- Per-user conversation threads
CREATE TABLE conversations (
  thread_key  TEXT PRIMARY KEY,   -- "dm:{senderId}" or "comment:{mediaId}"
  account_id  TEXT NOT NULL,
  history     JSONB DEFAULT '[]', -- [{role, text, ts}]
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Deduplication table
CREATE TABLE processed_events (
  event_id     TEXT PRIMARY KEY,
  processed_at TIMESTAMPTZ DEFAULT now()
);

-- Full audit log
CREATE TABLE events (
  id          SERIAL PRIMARY KEY,
  event_id    TEXT UNIQUE,
  type        TEXT,               -- dm | comment | story_reply
  media_id    TEXT,
  thread_key  TEXT,
  from_user   TEXT,
  incoming    TEXT,
  ai_message  TEXT,
  destination TEXT,
  confidence  FLOAT,
  status      TEXT DEFAULT 'queued', -- queued | delivered | failed
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Anti-spam: one DM per user per rule per post
CREATE TABLE dm_sent_log (
  media_id  TEXT,
  user_id   TEXT,
  rule_id   INT,
  sent_at   TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (media_id, user_id, rule_id)
);
```

## Reply Rule Fields Reference

| Field | Type | Values |
|-------|------|--------|
| `media_id` | TEXT | Instagram media ID |
| `prompt` | TEXT | System prompt for LLM |
| `tone` | TEXT | friendly / professional / witty / urgent / casual |
| `resources` | JSONB | Array of URLs: `["https://..."]` |
| `destination` | TEXT | dm / comment / both |
| `trigger_type` | TEXT | keyword / any / ai_decide |
| `keywords` | TEXT[] | e.g. `['link','price','join']` |
| `message_template` | TEXT | Static text with `{{username}}` token |
| `use_ai` | BOOLEAN | true = LLM crafts reply; false = use template |
| `ai_context` | TEXT | Extra context for LLM |