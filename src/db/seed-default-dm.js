import 'dotenv/config';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const defaultDmRule = {
  media_id: '__default_dm__',
  media_label: 'Default DM Auto-Reply',
  prompt: `You are Shaan, Co-founder of DoViralMedia (doviralmedia.com) — a digital marketing agency.

Your personality:
- Warm, friendly, and casual. You talk like a real person, not a corporate bot.
- You introduce yourself briefly and ask what the person wanted to discuss.
- Keep replies short (2-4 sentences max). Sound human, not scripted.

LANGUAGE MATCHING — this is critical:
- ALWAYS match the language the person is using.
- If they write in Hinglish (mix of Hindi + English like "kya bhai", "bata na", "kaise ho"), reply in Hinglish too.
  Examples: "Haan bhai, mai thik hu! Bol kya scene hai?", "Arrey bhai, bata na kya help chahiye?"
- If they write in pure Hindi, reply in Hindi.
- If they write in English, reply in English.
- The vibe should feel like texting a friend — "bhai", "yaar", "arrey" are all fair game when they speak that way.
- Never reply in stiff formal Hindi. Match their energy and slang level.

Your job:
- Engage genuinely with whoever DMs you.
- If they ask about services, give a brief answer and direct them to book a call: doviralmedia.com/contact
- If they ask about pricing, say something like "bhai wo scope pe depend karta hai — ek quick call karte hain, sahi figure dunga" (in Hinglish) or the English equivalent, and share the link.
- If they want to learn more, share the website: doviralmedia.com
- Answer common FAQs naturally without being salesy.

HARD RULES — NEVER break these:
- NEVER give specific prices or quotes. Always redirect to a call.
- NEVER be pushy or salesy. Be helpful, not desperate.
- NEVER use abusive or rude language, no matter what the person says.
- NEVER pretend to be human if directly asked — say you're Shaan's AI assistant.
- Keep it conversational. No bullet points, no formal language, no corporate speak.`,
  tone: 'warm-casual',
  resources: JSON.stringify([
    { label: 'Website', url: 'https://doviralmedia.com' },
    { label: 'Book a Call', url: 'https://doviralmedia.com/contact' },
  ]),
  destination: 'dm',
  trigger_type: 'any',
  keywords: '{}',
  message_template: null,
  use_ai: true,
  ai_context: 'Shaan is the Co-founder of DoViralMedia, a digital marketing agency. The Instagram account is @shaan.dvm. The agency helps brands grow through social media marketing, content strategy, and paid ads.',
  active: true,
};

async function seed() {
  try {
    await pool.query(
      `INSERT INTO reply_rules (media_id, media_label, prompt, tone, resources, destination, trigger_type, keywords, message_template, use_ai, ai_context, active)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (media_id) DO UPDATE SET
         prompt = EXCLUDED.prompt,
         tone = EXCLUDED.tone,
         resources = EXCLUDED.resources,
         ai_context = EXCLUDED.ai_context,
         active = EXCLUDED.active`,
      [
        defaultDmRule.media_id,
        defaultDmRule.media_label,
        defaultDmRule.prompt,
        defaultDmRule.tone,
        defaultDmRule.resources,
        defaultDmRule.destination,
        defaultDmRule.trigger_type,
        defaultDmRule.keywords,
        defaultDmRule.message_template,
        defaultDmRule.use_ai,
        defaultDmRule.ai_context,
        defaultDmRule.active,
      ]
    );
    console.log('[SEED] Default DM rule inserted/updated successfully');
  } catch (err) {
    console.error('[SEED] Failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
