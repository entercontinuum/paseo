import { createInterface } from 'node:readline';
import { appendFileSync } from 'node:fs';

const log = process.env.FAKE_AGENT_LOG;
const send = (message) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
const update = (sessionId, body) => send({ method: 'session/update', params: { sessionId, update: body } });
const say = (sessionId, text) => update(sessionId, { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } });
const held = new Map();
let sessions = 0;

const folders = new Map();
const replies = [
  [/share the score/, () => 'The best run reached $0.931$ on the test set.'],
  [/show the table/, () => '| Step | Result |\n|---|---|\n| Build | passed&#10;in 2 minutes |\n| Deploy | skipped |'],
  [/link the notes/, (cwd) => `[Release notes](<${cwd}/release notes.md>)`],
  [/show the equation/, () => 'Total cost:\n\n$$\ntotal\n=\nprice + tax\n$$'],
  [/name the summary/, () => '결과는 docs/요약.md에 있습니다.'],
  [/look for scope-needle/, () => 'Found scope-needle in one file.\n\nThe second scope-needle is here.'],
  [/list the files/, () => 'README.md is the only file.'],
];
const replyTo = (text, cwd) => (replies.find(([pattern]) => pattern.test(text))?.[1] ?? (() => 'Hello from the scripted agent.'))(cwd);

const textOf = (prompt) => (prompt ?? []).map((part) => part.text ?? '').join('\n');

createInterface({ input: process.stdin }).on('line', (line) => {
  if (!line.trim()) return;
  const message = JSON.parse(line);
  if (log) appendFileSync(log, line + '\n');
  const { id, method, params } = message;
  if (method === 'initialize') {
    return send({ id, result: { protocolVersion: 1, agentCapabilities: { loadSession: true, promptCapabilities: { image: true, embeddedContext: true }, mcpCapabilities: { http: true } }, authMethods: [] } });
  }
  if (method === 'session/new' || method === 'session/load') {
    const sessionId = params.sessionId ?? `fake-${process.pid}-${++sessions}`;
    folders.set(sessionId, params.cwd);
    return send({ id, result: { sessionId, modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  }
  if (method === 'session/prompt') {
    const text = textOf(params.prompt);
    if (/Reply with only a JSON object/.test(text)) {
      say(params.sessionId, '```json\n{"summary":"Trial chat","title":"Trial chat","branch":"trial-chat"}\n```');
      return send({ id, result: { stopReason: 'end_turn' } });
    }
    if (/hold the turn/.test(text)) {
      say(params.sessionId, 'Holding this turn open.');
      held.set(params.sessionId, id);
      return;
    }
    say(params.sessionId, replyTo(text, folders.get(params.sessionId)));
    return send({ id, result: { stopReason: 'end_turn' } });
  }
  if (method === 'session/cancel') {
    const pending = held.get(params.sessionId);
    if (pending !== undefined) {
      held.delete(params.sessionId);
      send({ id: pending, result: { stopReason: 'cancelled' } });
    }
    return;
  }
  if (id !== undefined && method) send({ id, result: {} });
});
