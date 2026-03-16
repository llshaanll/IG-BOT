# LLM Worker Reference

## Spawn Mechanics

```js
// llm.worker.js
function askCLI(prompt, engine = 'claude') {
  const args = engine === 'claude'
    ? ['-p', '--output-format', 'json']
    : ['-p'];

  return new Promise((resolve, reject) => {
    const proc = spawn(engine, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    proc.stdin.write(prompt);
    proc.stdin.end();
    proc.stdout.on('data', d => stdout += d.toString());
    proc.stderr.on('data', d => console.error(`[LLM stderr] ${d}`));
    proc.on('close', code => {
      if (code !== 0) return reject(new Error(`LLM exited with code ${code}`));
      resolve(stdout);
    });
  });
}
```

The worker `await`s this Promise — it holds the BullMQ job open until the
child process exits. No API billing — flat Pro subscription.

## Claude CLI Envelope Unwrapping

When `--output-format json` is used, Claude wraps output:
```json
{ "result": "{\"message\":\"...\",\"destination\":\"dm\",\"tone_used\":\"friendly\",\"confidence\":0.92}" }
```

Parse outer first, then inner:
```js
const outer = JSON.parse(stdout);
let raw = outer.result ?? stdout;
raw = raw.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
const reply = JSON.parse(raw);
```

Gemini CLI outputs plain text — parse directly (no outer envelope).

## Required JSON Output Structure

The prompt MUST instruct the LLM to output ONLY this JSON — no preamble, no markdown, no extra keys:
```json
{
  "message":     "the reply text here",
  "destination": "dm",
  "tone_used":   "friendly",
  "confidence":  0.92
}
```

## Prompt Template

```
You are a helpful assistant for [brand]. Tone: {tone}.
Context: {ai_context}
Resources: {JSON.stringify(resources)}
Conversation history (last 6): {JSON.stringify(history)}
Incoming {type} from @{fromUsername}: "{text}"

Reply ONLY with this exact JSON and nothing else:
{ "message": "...", "destination": "{destination}", "tone_used": "...", "confidence": 0.0-1.0 }
```

## Trigger Type Logic

```js
function shouldFire(rule, text) {
  if (rule.trigger_type === 'any') return true;
  if (rule.trigger_type === 'keyword') {
    return rule.keywords.some(kw => text.toLowerCase().includes(kw.toLowerCase()));
  }
  if (rule.trigger_type === 'ai_decide') return true; // let LLM decide in prompt
  return false;
}
```

## Worker Pool Pattern

```js
// worker.manager.js
class WorkerManager {
  constructor(size) {
    this.workers = Array.from({ length: size }, (_, i) => new LLMWorker(i));
  }
  getFree() {
    return this.workers.find(w => !w.busy) ?? null;
  }
}

// load.distributor.js
async function distribute(job) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Worker timeout')), 30000);
    const poll = setInterval(() => {
      const worker = workerManager.getFree();
      if (!worker) return;
      clearInterval(poll);
      clearTimeout(timeout);
      worker.busy = true;
      worker.process(job)
        .then(resolve)
        .catch(reject)
        .finally(() => { worker.busy = false; });
    }, 200);
  });
}
```