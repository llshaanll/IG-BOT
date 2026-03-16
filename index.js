import 'dotenv/config';
import { testConnection } from './src/db/index.js';
import './redis.js';
import { app } from './src/server.js';

// Import workers — they self-register as BullMQ processors on import
import './src/workers/incoming.pipeline.js';
import './src/workers/outgoing.worker.js';

import { startPostFetcher } from './src/config-service/ig.post.fetcher.js';
import { startTelegramBot } from './src/config-service/telegram.bot.js';
import { startTokenRefresh } from './src/token-refresh.js';

const PORT = process.env.PORT || 3000;

async function boot() {
  try {
    await testConnection();

    app.listen(PORT, () => {
      console.log(`[Server] Listening on port ${PORT}`);
    });

    startPostFetcher();
    startTokenRefresh();

    if (process.env.TELEGRAM_BOT_TOKEN) {
      startTelegramBot();
    }

    console.log('[Boot] All systems online');
  } catch (err) {
    console.error('[Boot] Failed to start:', err.message);
    process.exit(1);
  }
}

boot();
