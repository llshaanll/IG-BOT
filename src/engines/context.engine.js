import { getRuleByMediaId, getDefaultDmRule, getConversationHistory } from '../db/context.repository.js';

export async function enrich(event) {
  const mediaId = event.mediaId;
  console.log(`[Enrich] Processing event: type=${event.type}, mediaId=${mediaId}, eventId=${event.eventId}`);

  let rule;

  if (mediaId) {
    rule = await getRuleByMediaId(mediaId);
    console.log(`[Enrich] Rule by mediaId: ${rule ? `found (id=${rule.id})` : 'not found'}`);
  }

  // For plain DMs (no mediaId) or DMs with no post-specific rule, fall back to default DM rule
  if (!rule && event.type === 'dm') {
    rule = await getDefaultDmRule();
    console.log(`[Enrich] Default DM rule: ${rule ? `found (id=${rule.id})` : 'not found'}`);
  }

  if (!rule) {
    console.log(`[Enrich] No rule found, returning null`);
    return null;
  }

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
