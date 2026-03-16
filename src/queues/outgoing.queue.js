import { Queue } from 'bullmq';
import { createConnection } from '../../redis.js';

const outgoingQueue = new Queue('outgoing', {
  connection: createConnection('OutgoingQueue'),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export async function addToOutgoing(payload) {
  await outgoingQueue.add('send-reply', payload);
}

export default outgoingQueue;
