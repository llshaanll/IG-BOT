import { spawn } from 'node:child_process';

export class LLMWorker {
  constructor(id) {
    this.id = id;
    this.busy = false;
  }

  async process(job) {
    const { rule, history, text, type, fromUsername } = job;

    if (!shouldFire(rule, text)) return null;

    const engine = process.env.AI_ENGINE || 'claude';
    const prompt = buildPrompt(rule, history, text, type, fromUsername);
    const stdout = await askCLI(prompt, engine);
    const reply = parseResponse(stdout, engine);

    return reply;
  }
}

function shouldFire(rule, text) {
  if (rule.trigger_type === 'any') return true;
  if (rule.trigger_type === 'ai_decide') return true;
  if (rule.trigger_type === 'keyword') {
    return (rule.keywords ?? []).some(
      (kw) => text.toLowerCase().includes(kw.toLowerCase())
    );
  }
  return false;
}

function buildPrompt(rule, history, text, type, fromUsername) {
  return [
    `You are a helpful assistant. Tone: ${rule.tone}.`,
    rule.prompt ? `Instructions: ${rule.prompt}` : '',
    rule.ai_context ? `Context: ${rule.ai_context}` : '',
    rule.resources?.length ? `Resources: ${JSON.stringify(rule.resources)}` : '',
    history.length ? `Conversation history (last ${history.length}): ${JSON.stringify(history)}` : '',
    `Incoming ${type} from @${fromUsername || 'unknown'}: "${text}"`,
    '',
    'Reply ONLY with this exact JSON and nothing else:',
    `{ "message": "...", "destination": "${rule.destination}", "tone_used": "...", "confidence": 0.0-1.0 }`,
  ].filter(Boolean).join('\n');
}

function askCLI(prompt, engine) {
  const args = engine === 'claude'
    ? ['-p', '--output-format', 'json']
    : ['-p'];

  return new Promise((resolve, reject) => {
    const proc = spawn(engine, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';

    proc.stdin.write(prompt);
    proc.stdin.end();

    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });

    proc.on('error', (err) => {
      reject(new Error(`Failed to spawn ${engine}: ${err.message}`));
    });

    proc.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`${engine} exited with code ${code}: ${stderr}`));
      }
      resolve(stdout);
    });
  });
}

function parseResponse(stdout, engine) {
  let raw = stdout.trim();

  // Claude wraps output in { "result": "..." } envelope
  if (engine === 'claude') {
    const outer = JSON.parse(raw);
    raw = outer.result ?? raw;
  }

  // Strip markdown fences if LLM added them
  raw = raw.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();

  const reply = JSON.parse(raw);

  if (!reply.message || !reply.destination) {
    throw new Error('LLM response missing required fields (message, destination)');
  }

  return {
    message: reply.message,
    destination: reply.destination,
    tone_used: reply.tone_used ?? 'unknown',
    confidence: reply.confidence ?? 0,
  };
}
