import { Queue } from 'bullmq';
import connection from '../../redis.js';

const incomingQueue = new Queue('incoming', { connection });

export async function addToIncoming(event) {
  await incomingQueue.add('webhook-event', event, {
    removeOnComplete: 100,
    removeOnFail: 500,
  });
}

export default incomingQueue;
