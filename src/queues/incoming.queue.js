import { Queue } from 'bullmq';
import { createConnection } from '../../redis.js';

const incomingQueue = new Queue('incoming', { connection: createConnection('IncomingQueue') });

export async function addToIncoming(event) {
  await incomingQueue.add('webhook-event', event, {
    removeOnComplete: 100,
    removeOnFail: 500,
  });
}

export default incomingQueue;
