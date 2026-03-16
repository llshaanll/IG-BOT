import { Worker } from 'bullmq';
import { createConnection } from '../../redis.js';
const connection = createConnection('IncomingWorker');
import { enrich } from '../engines/context.engine.js';
import { distribute } from './load.distributor.js';
import { addToOutgoing } from '../queues/outgoing.queue.js';
import { appendToConversation } from '../db/context.repository.js';

console.log('[Incoming] Worker started, polling incoming queue');

const incomingWorker = new Worker('incoming', async (job) => {
  const event = job.data;

  // Enrich with rule + conversation history
  const enrichedJob = await enrich(event);
  if (!enrichedJob) {
    console.log(`[Incoming] No matching rule for ${event.eventId}, dropping`);
    return;
  }

  // Log incoming message to conversation
  await appendToConversation(enrichedJob.threadKey, event.accountId, {
    role: 'user',
    text: event.text,
    ts: new Date().toISOString(),
  });

  // Distribute to LLM worker
  const reply = await distribute(enrichedJob);
  if (!reply) {
    console.log(`[Incoming] Trigger did not fire for ${event.eventId}, dropping`);
    return;
  }

  // Log AI reply to conversation
  await appendToConversation(enrichedJob.threadKey, event.accountId, {
    role: 'assistant',
    text: reply.message,
    ts: new Date().toISOString(),
  });

  // Push to outgoing queue
  await addToOutgoing({
    eventId: event.eventId,
    destination: reply.destination,
    message: reply.message,
    accountId: event.accountId,
    senderId: event.senderId,
    commentId: event.commentId,
    mediaId: event.mediaId,
    ruleId: enrichedJob.rule.id,
    confidence: reply.confidence,
  });

  console.log(`[Incoming] Processed ${event.eventId} → outgoing (${reply.destination})`);
}, {
  connection,
  concurrency: 2,
});

incomingWorker.on('failed', (job, err) => {
  console.error(`[Incoming] Job ${job?.id} failed:`, err.message);
});

export default incomingWorker;
