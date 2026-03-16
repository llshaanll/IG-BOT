import IORedis from 'ioredis';

// BullMQ requires separate connections for Queue (publisher) and Worker (subscriber).
// Sharing one connection causes blocking commands to deadlock the queue.
function createConnection(label) {
  const conn = new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null,
  });

  conn.on('connect', () => {
    console.log(`[Redis] ${label} connected`);
  });

  conn.on('error', (err) => {
    console.error(`[Redis] ${label} error:`, err.message);
  });

  return conn;
}

// Default export for backward-compat (used by Workers)
const connection = createConnection('Default');

export default connection;
export { createConnection };
