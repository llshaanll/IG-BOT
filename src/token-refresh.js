import cron from 'node-cron';
import axios from 'axios';

export function startTokenRefresh() {
  // Run daily at 9 AM — refresh IG token if approaching 60-day expiry
  cron.schedule('0 9 * * *', async () => {
    try {
      const res = await axios.get('https://graph.instagram.com/refresh_access_token', {
        params: {
          grant_type: 'ig_refresh_token',
          access_token: process.env.IG_ACCESS_TOKEN,
        },
      });
      console.log(`[TokenRefresh] Token refreshed, expires in: ${res.data.expires_in}s`);
    } catch (err) {
      console.error('[TokenRefresh] Refresh failed:', err.message);
    }
  });

  console.log('[TokenRefresh] Cron started (daily at 9 AM)');
}
