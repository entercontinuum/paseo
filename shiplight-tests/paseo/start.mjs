import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const packages = path.resolve(process.env.PASEO_PACKAGES ?? path.join(here, '..', '..', 'node_modules'));
const port = Number(process.env.PASEO_TEST_PORT ?? 17900);
const listen = `127.0.0.1:${port}`;
const root = mkdtempSync(path.join(tmpdir(), 'paseo-shiplight-'));
const home = path.join(root, 'home');
const paseoHome = path.join(root, 'paseo-home');
const project = path.join(root, 'demo-app');
const emptyProject = path.join(root, 'quiet-app');
const lastProject = path.join(root, 'last-app');
const changedProject = path.join(root, 'changed-app');
for (const dir of [home, paseoHome, project, emptyProject, lastProject, changedProject]) mkdirSync(dir, { recursive: true });

const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('PASEO_')));
const env = {
  ...inherited,
  HOME: home,
  USERPROFILE: home,
  PASEO_HOME: paseoHome,
  PASEO_LISTEN: listen,
  PASEO_WEB_UI_ENABLED: 'true',
  PASEO_RELAY_ENABLED: '0',
  PASEO_DICTATION_ENABLED: '0',
  PASEO_VOICE_MODE_ENABLED: '0',
};

writeFileSync(path.join(paseoHome, 'config.json'), JSON.stringify({
  version: 1,
  agents: {
    metadataGeneration: { providers: [{ provider: 'scripted', model: 'default' }] },
    providers: {
      ...Object.fromEntries(['claude', 'codex', 'copilot', 'opencode', 'pi', 'omp'].map((name) => [name, { enabled: false }])),
      scripted: { extends: 'acp', label: 'Scripted', command: [process.execPath, path.join(here, 'scripted-agent.mjs')] },
      spare: { extends: 'acp', label: 'Spare', command: [process.execPath, path.join(here, 'scripted-agent.mjs')] },
    },
  },
}, null, 2));

const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, stdio: 'ignore' });
const projects = [
  [project, {
    'README.md': '# Demo app\n',
    'release notes.md': '# What changed\n',
    'LINKS.md': '[Dot](./docs/guides)\n\n[Bare](docs/guides)\n\n[Guide](docs/guides/setup.md)\n',
    'docs/guide.md': '# Guide\n\n[Details](guide/details.md)\n',
    'docs/guide/details.md': '# Nested details\n',
    'docs/guides/setup.md': '# Setup guide\n',
    'docs/요약.md': '# 작업 요약\n',
  }],
  [emptyProject, { 'README.md': '# Quiet app\n' }],
  [lastProject, { 'README.md': '# Last app\n' }],
  [changedProject, { 'edited.txt': 'before\n', 'removed.txt': 'old\n' }],
];
for (const [folder, files] of projects) {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    writeFileSync(path.join(folder, name), text);
  }
  git(folder, 'init', '-q', '-b', 'main');
  git(folder, 'add', '.');
  git(folder, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'First commit');
}
git(changedProject, 'checkout', '-q', '-b', 'feature');
writeFileSync(path.join(changedProject, 'edited.txt'), 'after\n');
rmSync(path.join(changedProject, 'removed.txt'));
writeFileSync(path.join(changedProject, 'added.txt'), 'new\n');

const packageDir = (name) => path.join(packages, ...name.split('/'));
const cliBin = path.join(packageDir('@getpaseo/cli'), Object.values(require(path.join(packageDir('@getpaseo/cli'), 'package.json')).bin)[0]);
const paseo = (...args) => execFileSync(process.execPath, [cliBin, ...args], { cwd: project, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const log = openSync(path.join(root, 'daemon.log'), 'a');
const daemon = spawn(process.execPath, [path.join(packageDir('@getpaseo/server'), 'dist/scripts/supervisor-entrypoint.js')], { cwd: root, env, stdio: ['ignore', log, log] });
let stopping = false;
let failed = false;
const stop = () => { if (!stopping) { stopping = true; daemon.kill('SIGTERM'); } };
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop);
daemon.on('exit', () => {
  if (!stopping || failed) console.error(readFileSync(path.join(root, 'daemon.log'), 'utf8').slice(-3000));
  rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  process.exit(stopping && !failed ? 0 : 1);
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function untilConnected(timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      return paseo('ls', '--host', listen);
    } catch (error) {
      if (Date.now() > deadline || stopping) throw error;
      await sleep(250);
    }
  }
}

try {
  await untilConnected(60_000);
  const runAgent = (title, prompt, ...options) => paseo('run', '--provider', 'scripted', '--title', title, '--no-wait', '--host', listen, ...options, prompt);
  const openWorkspace = (folder, title) => JSON.parse(paseo('workspace', 'create', '--isolation', 'local', '--path', folder, '--title', title, '--json', '--host', listen)).workspaceId;
  paseo('workspace', 'archive', openWorkspace(emptyProject, 'Quiet workspace'), '--host', listen);
  openWorkspace(lastProject, 'Only workspace');
  openWorkspace(changedProject, 'Changed files');
  for (const [title, prompt] of [['Score agent', 'share the score'], ['Table agent', 'show the table'], ['Link agent', 'link the notes'], ['Equation agent', 'show the equation'], ['Korean agent', 'name the summary'], ['Find agent', 'look for scope-needle']]) runAgent(title, prompt);
  for (const title of ['Queue agent', 'Stop agent run']) runAgent(title, 'hold the turn');
  for (const title of ['Answer agent', 'Files agent']) runAgent(title, 'say hello');
  runAgent('Archive agent', 'say hello', '--new-workspace', 'worktree', '--new-branch', 'finished-work', '--base', 'refs/heads/main');
  createServer((_, response) => response.end('ready')).listen(port + 1, '127.0.0.1');
  console.log(`Paseo is ready on http://localhost:${port}`);
} catch (error) {
  console.error(error.message);
  failed = true;
  stop();
}
