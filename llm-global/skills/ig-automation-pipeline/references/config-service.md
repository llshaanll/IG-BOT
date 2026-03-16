# Config Service Reference

## Instagram Post Fetcher

Runs via `node-cron` every 10 minutes.

Fields fetched: `id, caption, media_type, media_url, thumbnail_url, permalink, timestamp, children{media_url}`

Display image resolution logic:
```js
function resolveDisplayImage(post) {
  if (post.media_type === 'IMAGE') return post.media_url;
  if (post.media_type === 'VIDEO') return post.thumbnail_url;
  if (post.media_type === 'CAROUSEL_ALBUM') return post.children?.data?.[0]?.media_url ?? post.media_url;
  return post.media_url;
}
```

Upsert pattern (Instagram CDN URLs expire — always refresh):
```sql
INSERT INTO posts (media_id, media_type, caption, media_url, thumbnail_url,
                   display_image, permalink, posted_at)
VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
ON CONFLICT (media_id) DO UPDATE SET
  media_url     = EXCLUDED.media_url,
  thumbnail_url = EXCLUDED.thumbnail_url,
  display_image = EXCLUDED.display_image,
  fetched_at    = now();
```

## Config Service API Routes

```
GET    /api/posts              → all posts with has_rule status
GET    /api/posts/:id          → single post + rule if exists
POST   /api/posts/:id/rule     → create or update reply rule
DELETE /api/posts/:id/rule     → delete reply rule
```

## Telegram Bot Wizard Flow

Uses Telegraf.js with session middleware. Each step mutates `ctx.session.rule`.

```
/posts
  → Bot sends each post as a photo (display_image URL)
  → Caption: ✅/⚪ {caption snippet} · {media_type} · {date}
  → Inline buttons: [➕ Add Rule] or [✏️ Edit Rule]

Step 1/6: System prompt
  → User types: "You are DayHom assistant..."

Step 2/6: Tone
  → Inline keyboard: [friendly][professional][witty][urgent][casual]

Step 3/6: Resources
  → User types URLs (one per line), or "skip"

Step 4/6: Destination
  → Inline keyboard: [DM only][Comment reply][Both]

Step 5/6: Trigger
  → Inline keyboard: [Any comment][Keywords][AI decides]
  → If Keywords: ask for comma-separated list

Step 6/6: Message template
  → User types template with {{username}}, or "skip" (use_ai = true)

→ Bot confirms: ✅ Rule saved! Shows summary.
```

Important: Add 350ms delay between Telegram photo sends to avoid flood limits.

## React Frontend Components

### PostList.jsx
- Fetches `GET /api/posts` on mount
- Renders grid of `<PostCard>` components

### PostCard.jsx
- Props: `{ post }` where `post.display_image` is the thumbnail URL
- Shows: image, caption snippet, media_type badge, has_rule indicator
- "Configure Rule" button → opens `<RuleEditor>`

### RuleEditor.jsx
6-field form fields:
1. Prompt (textarea)
2. Tone (select: friendly/professional/witty/urgent/casual)
3. Resources (textarea, one URL per line)
4. Destination (select: dm/comment/both)
5. Trigger type (select: keyword/any/ai_decide) + keywords input when keyword selected
6. Message template (textarea) or toggle "Use AI" (hides template field)

Submit → `POST /api/posts/:id/rule`
Delete → `DELETE /api/posts/:id/rule`