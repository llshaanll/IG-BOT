import cron from 'node-cron';
import axios from 'axios';
import pool from '../db/index.js';

const GRAPH_API = 'https://graph.instagram.com/v21.0';
const FIELDS = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{media_url}';

function resolveDisplayImage(post) {
  if (post.media_type === 'IMAGE') return post.media_url;
  if (post.media_type === 'VIDEO') return post.thumbnail_url;
  if (post.media_type === 'CAROUSEL_ALBUM') return post.children?.data?.[0]?.media_url ?? post.media_url;
  return post.media_url;
}

async function fetchAndUpsertPosts() {
  try {
    const { data } = await axios.get(`${GRAPH_API}/me/media`, {
      params: {
        fields: FIELDS,
        limit: 50,
        access_token: process.env.IG_ACCESS_TOKEN,
      },
    });

    for (const post of data.data ?? []) {
      const displayImage = resolveDisplayImage(post);

      await pool.query(
        `INSERT INTO posts (media_id, media_type, caption, media_url, thumbnail_url,
                            display_image, permalink, posted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (media_id) DO UPDATE SET
           media_url     = EXCLUDED.media_url,
           thumbnail_url = EXCLUDED.thumbnail_url,
           display_image = EXCLUDED.display_image,
           fetched_at    = now()`,
        [post.id, post.media_type, post.caption, post.media_url,
         post.thumbnail_url, displayImage, post.permalink, post.timestamp]
      );
    }

    console.log(`[PostFetcher] Upserted ${data.data?.length ?? 0} posts`);
  } catch (err) {
    console.error('[PostFetcher] Fetch failed:', err.message);
  }
}

export function startPostFetcher() {
  // Run immediately on boot, then every 10 minutes
  fetchAndUpsertPosts();
  cron.schedule('*/10 * * * *', fetchAndUpsertPosts);
  console.log('[PostFetcher] Cron started (every 10 min)');
}

export { fetchAndUpsertPosts };
