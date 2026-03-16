import { getRuleByMediaId, getConversationHistory } from '../db/context.repository.js';

export async function enrich(event) {
  const mediaId = event.mediaId;
  if (!mediaId) return null;

  const rule = await getRuleByMediaId(mediaId);
  if (!rule) return null;

  const threadKey = event.type === 'comment'
    ? `comment:${mediaId}`
    : `dm:${event.senderId}`;

  const history = await getConversationHistory(threadKey);

  return {
    ...event,
    threadKey,
    rule,
    history,
  };
}
