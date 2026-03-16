import { Telegraf, Markup, session } from 'telegraf';
import { getAllPosts, getPostWithRule, upsertRule } from './config.service.js';

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
bot.use(session());

function initSession(ctx) {
  ctx.session ??= {};
}

const TONES = ['friendly', 'professional', 'witty', 'urgent', 'casual'];
const DESTINATIONS = ['dm', 'comment', 'both'];
const TRIGGERS = ['any', 'keyword', 'ai_decide'];

// /posts command — list all posts with rule status
bot.command('posts', async (ctx) => {
  initSession(ctx);
  const posts = await getAllPosts();

  if (!posts.length) {
    return ctx.reply('No posts found. Make sure the Post Fetcher is running.');
  }

  for (const post of posts) {
    const status = post.has_rule ? '✅' : '⚪';
    const caption = (post.caption || 'No caption').slice(0, 60);
    const date = post.posted_at ? new Date(post.posted_at).toLocaleDateString() : 'Unknown';
    const text = `${status} ${caption}\n${post.media_type} · ${date}`;

    const buttons = post.has_rule
      ? [Markup.button.callback('✏️ Edit Rule', `edit:${post.media_id}`)]
      : [Markup.button.callback('➕ Add Rule', `add:${post.media_id}`)];

    try {
      if (post.display_image) {
        await ctx.replyWithPhoto(post.display_image, {
          caption: text,
          ...Markup.inlineKeyboard(buttons),
        });
      } else {
        await ctx.reply(text, Markup.inlineKeyboard(buttons));
      }
    } catch (err) {
      await ctx.reply(text, Markup.inlineKeyboard(buttons));
    }

    // 350ms delay between sends to avoid Telegram flood limits
    await new Promise((r) => setTimeout(r, 350));
  }
});

// Start wizard on add/edit button
bot.action(/^(add|edit):(.+)$/, async (ctx) => {
  initSession(ctx);
  const mediaId = ctx.match[2];
  const { rule } = await getPostWithRule(mediaId);

  ctx.session.rule = {
    media_id: mediaId,
    prompt: rule?.prompt || '',
    tone: rule?.tone || 'friendly',
    resources: rule?.resources || [],
    destination: rule?.destination || 'dm',
    trigger_type: rule?.trigger_type || 'keyword',
    keywords: rule?.keywords || [],
    message_template: rule?.message_template || '',
    use_ai: rule?.use_ai ?? false,
    ai_context: rule?.ai_context || '',
  };
  ctx.session.step = 1;

  await ctx.answerCbQuery();
  await ctx.reply('Step 1/6: Enter the system prompt (instructions for the AI):');
});

// Wizard step handler
bot.on('text', async (ctx) => {
  initSession(ctx);
  if (!ctx.session.step) return;

  const text = ctx.message.text.trim();

  switch (ctx.session.step) {
    case 1: // Prompt
      ctx.session.rule.prompt = text;
      ctx.session.step = 2;
      await ctx.reply('Step 2/6: Choose a tone:',
        Markup.inlineKeyboard(TONES.map((t) => Markup.button.callback(t, `tone:${t}`))));
      break;

    case 3: // Resources
      if (text.toLowerCase() === 'skip') {
        ctx.session.rule.resources = [];
      } else {
        ctx.session.rule.resources = text.split('\n').map((u) => u.trim()).filter(Boolean);
      }
      ctx.session.step = 4;
      await ctx.reply('Step 4/6: Choose destination:',
        Markup.inlineKeyboard(DESTINATIONS.map((d) => Markup.button.callback(d, `dest:${d}`))));
      break;

    case 5.5: // Keywords input
      ctx.session.rule.keywords = text.split(',').map((k) => k.trim()).filter(Boolean);
      ctx.session.step = 6;
      await ctx.reply('Step 6/6: Enter message template (use {{username}} for the user\'s name), or type "skip" to let AI generate replies:');
      break;

    case 6: // Message template
      if (text.toLowerCase() === 'skip') {
        ctx.session.rule.use_ai = true;
        ctx.session.rule.message_template = '';
      } else {
        ctx.session.rule.use_ai = false;
        ctx.session.rule.message_template = text;
      }
      // Save rule
      await upsertRule(ctx.session.rule.media_id, ctx.session.rule);
      ctx.session.step = null;
      await ctx.reply(
        `✅ Rule saved!\n\n` +
        `Prompt: ${ctx.session.rule.prompt.slice(0, 80)}...\n` +
        `Tone: ${ctx.session.rule.tone}\n` +
        `Destination: ${ctx.session.rule.destination}\n` +
        `Trigger: ${ctx.session.rule.trigger_type}\n` +
        `AI Mode: ${ctx.session.rule.use_ai ? 'Yes' : 'No'}`
      );
      break;

    default:
      break;
  }
});

// Tone selection
bot.action(/^tone:(.+)$/, async (ctx) => {
  initSession(ctx);
  ctx.session.rule.tone = ctx.match[1];
  ctx.session.step = 3;
  await ctx.answerCbQuery();
  await ctx.reply('Step 3/6: Enter resource URLs (one per line), or type "skip":');
});

// Destination selection
bot.action(/^dest:(.+)$/, async (ctx) => {
  initSession(ctx);
  ctx.session.rule.destination = ctx.match[1];
  ctx.session.step = 5;
  await ctx.answerCbQuery();
  await ctx.reply('Step 5/6: Choose trigger type:',
    Markup.inlineKeyboard(TRIGGERS.map((t) => Markup.button.callback(t, `trigger:${t}`))));
});

// Trigger type selection
bot.action(/^trigger:(.+)$/, async (ctx) => {
  initSession(ctx);
  ctx.session.rule.trigger_type = ctx.match[1];
  await ctx.answerCbQuery();

  if (ctx.match[1] === 'keyword') {
    ctx.session.step = 5.5;
    await ctx.reply('Enter keywords (comma-separated):');
  } else {
    ctx.session.step = 6;
    await ctx.reply('Step 6/6: Enter message template (use {{username}} for the user\'s name), or type "skip" to let AI generate replies:');
  }
});

export function startTelegramBot() {
  bot.launch();
  console.log('[Telegram] Bot started');

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

export default bot;
