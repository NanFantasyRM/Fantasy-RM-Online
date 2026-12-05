import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmod, lstat, mkdtemp, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright';

const broker = 'https://syowzuezyhpowklpyntl.supabase.co/functions/v1/rm-automation-media';
const local = 'http://127.0.0.1:8785';
const { RM_BOT: bot, RM_AUTOMATION_CREDENTIAL_FILE: statePath } = process.env;
const once = process.argv.includes('--once');
const tokenPattern = /^[a-f0-9]{64}$/;
const durations = { screenshot: 0, record_15: 15, record_30: 30 };
if (!['sentinel', 'tester'].includes(bot) || !statePath || !isAbsolute(statePath)) {
  throw new Error('Informe o bot e o caminho absoluto do arquivo privado de credencial.');
}
process.umask(0o077);
for (const path of [dirname(statePath), statePath]) {
  const info = await lstat(path);
  if (info.isSymbolicLink() || (info.mode & 0o077) !== 0 || info.uid !== process.getuid()) {
    throw new Error('O arquivo e a pasta da credencial devem ser privados e pertencer ao executor.');
  }
}
const lockPath = statePath + '.lock';
const lock = await open(lockPath, 'wx', 0o600);
let stopping = false;
const shutdown = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    stopping = true;
    shutdown.abort();
  });
}

async function call(action, token, headers = {}, body) {
  const response = await fetch(broker, {
    method: 'POST', redirect: 'error',
    signal: AbortSignal.any([shutdown.signal, AbortSignal.timeout(45000)]),
    headers: { 'x-rm-action': action, 'x-rm-worker-token': token, ...headers },
    body,
  });
  if (response.status === 403) return null;
  if (!response.ok) throw new Error('O serviço de teste recusou a operação ' + action);
  return response.json();
}

async function save(state) {
  const temp = statePath + '.' + randomBytes(8).toString('hex');
  try {
    await writeFile(temp, JSON.stringify(state), { mode: 0o600, flag: 'wx' });
    const file = await open(temp, 'r+');
    try { await file.sync(); } finally { await file.close(); }
    await rename(temp, statePath);
    await chmod(statePath, 0o600);
    const directory = await open(dirname(statePath), 'r');
    try { await directory.sync(); } finally { await directory.close(); }
  } finally {
    await rm(temp, { force: true });
  }
}

async function session() {
  const state = JSON.parse(await readFile(statePath, 'utf8'));
  if (!tokenPattern.test(state.active ?? '') || (state.pending && !tokenPattern.test(state.pending))) {
    throw new Error('Credencial inválida.');
  }
  if (state.pending) {
    const pending = await call('session', state.pending);
    if (pending?.bot === bot) {
      await save({ active: state.pending });
      return state.pending;
    }
  }
  const current = await call('session', state.active);
  if (current?.bot !== bot) return null;
  if (once) return state.active;
  if (Date.parse(current.expires_at) - Date.now() > 55 * 60 * 1000) return state.active;

  const next = state.pending ?? randomBytes(32).toString('hex');
  await save({ active: state.active, pending: next });
  const renewed = await call('rotate', state.active, {
    'x-rm-next-digest': createHash('sha256').update(next).digest('hex'),
  });
  if (renewed?.bot !== bot) return null;
  await save({ active: next });
  return next;
}

async function capture(task, token) {
  const duration = durations[task.kind];
  if (typeof duration !== 'number') throw new Error('Tipo de tarefa inválido.');
  const headers = { 'x-rm-task': task.task_id, 'x-rm-lease': task.lease_id };
  let dir;
  let browser;
  try {
    if (await call('capture', token, headers) !== true) return;
    dir = await mkdtemp(join(tmpdir(), 'rm-media-'));
    browser = await chromium.launch();
    const context = await browser.newContext({
      acceptDownloads: false, serviceWorkers: 'block',
      viewport: { width: 1280, height: 800 },
      ...(duration ? { recordVideo: { dir, size: { width: 1280, height: 800 } } } : {}),
    });
    await context.route('**/*', route => {
      const req = route.request();
      return new URL(req.url()).origin === local && ['GET', 'HEAD'].includes(req.method())
        ? route.continue() : route.abort();
    });
    await context.routeWebSocket('**/*', socket => socket.close());
    const page = await context.newPage();
    const video = page.video();
    const response = await page.goto(local + '/', { waitUntil: 'domcontentloaded', timeout: 20000 });
    if (response?.status() !== 200 || !(await page.title()).startsWith('Fantasy RM Online')) {
      throw new Error('Entrada de teste indisponível.');
    }
    const origins = new Set((await response.text()).match(/https:\/\/[a-z0-9]+\.supabase\.co/g));
    if (origins.size !== 1 || !origins.has(new URL(broker).origin)) {
      throw new Error('A página local não pertence ao ambiente de teste.');
    }
    await page.locator('input#pass[type="password"]').waitFor({ state: 'visible', timeout: 10000 });
    const output = join(dir, duration ? 'entry.webm' : 'entry.png');
    let measured;
    if (duration) {
      await sleep((duration + 1) * 1000, undefined, { signal: shutdown.signal });
      await context.close();
      const raw = join(dir, 'raw.webm');
      await video.saveAs(raw);
      execFileSync('ffmpeg', ['-v', 'error', '-i', raw, '-t', String(duration), '-c:v', 'copy', output], {
        stdio: 'ignore', timeout: 15000,
      });
      const seconds = Number(execFileSync('ffprobe', [
        '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', output,
      ], { timeout: 5000 }).toString().trim());
      if (!Number.isFinite(seconds) || Math.abs(seconds - duration) > 0.25) {
        throw new Error('Duração inesperada.');
      }
      measured = seconds.toFixed(3);
    } else {
      await page.screenshot({ path: output, timeout: 10000 });
      await context.close();
    }
    if ((await lstat(output)).size > 10 * 1024 * 1024) throw new Error('Mídia excede o limite.');
    const result = await call('upload', token, {
      ...headers, 'content-type': duration ? 'video/webm' : 'image/png',
      ...(measured ? { 'x-rm-duration': measured } : {}),
    }, await readFile(output));
    if (result !== true) throw new Error('A entrega da mídia foi recusada.');
    console.log('Tarefa concluída: ' + task.task_id);
  } catch {
    await call('failed', token, headers).catch(() => {});
    console.error('Tarefa interrompida: ' + task.task_id);
    if (once) process.exitCode = 1;
  } finally {
    try { await browser?.close(); } finally {
      if (dir) await rm(dir, { recursive: true, force: true });
    }
  }
}

try {
  do {
    try {
      const token = await session();
      if (token) {
        const [task] = await call('claim', token) ?? [];
        if (task) await capture(task, token);
      }
    } catch {
      console.error('Executor de teste indisponível. Nenhuma credencial foi exibida.');
      if (once) process.exitCode = 1;
    }
    if (!stopping && !once) await sleep(60000, undefined, { signal: shutdown.signal }).catch(() => {});
  } while (!stopping && !once);
} finally {
  await lock.close();
  await rm(lockPath, { force: true });
}

