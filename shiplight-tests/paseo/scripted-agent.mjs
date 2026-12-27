import { createInterface } from 'node:readline';
import { appendFileSync } from 'node:fs';

const log = process.env.FAKE_AGENT_LOG;
const send = (message) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
const update = (sessionId, body) => send({ method: 'session/update', params: { sessionId, update: body } });
const say = (sessionId, text) => update(sessionId, { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } });
const held = new Map();
let sessions = 0;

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
    say(params.sessionId, /list the files/.test(text) ? 'README.md is the only file.' : 'Hello from the scripted agent.');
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
