/**
 * Boot script for Railway deployment.
 * Writes Claude CLI credentials from env var to ~/.claude/.credentials.json
 * before starting the main app.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

// Write Claude CLI credentials if provided
const creds = process.env.CLAUDE_CREDENTIALS;
if (creds) {
  const claudeDir = path.join(os.homedir(), '.claude');
  const credsPath = path.join(claudeDir, '.credentials.json');

  fs.mkdirSync(claudeDir, { recursive: true });
  fs.writeFileSync(credsPath, creds, 'utf-8');
  console.log('[Boot] Claude CLI credentials written to', credsPath);
} else {
  console.warn('[Boot] CLAUDE_CREDENTIALS env var not set — Claude CLI may not authenticate');
}

// Now start the actual app
await import('./index.js');
