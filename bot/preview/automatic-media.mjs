import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmod, lstat, mkdtemp, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright';
import { closeGame, enterGame, gameCredential, gameStep, installGameRouting } from './game-session.mjs';

const broker = 'https://syowzuezyhpowklpyntl.supabase.co/functions/v1/rm-automation-media';
const local = 'http://127.0.0.1:8785';
const { RM_BOT: bot, RM_AUTOMATION_CREDENTIAL_FILE: statePath } = process.env;
const once = process.argv.includes('--once');
const gamePath = process.env.RM_GAME_CREDENTIAL_FILE;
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

const gameTabs = ['inventory','equipment','skills','dungeons'];

async function gameEvidence(context, page, dir, output, duration) {
  await gameStep(page,'character');
  if (!duration) {
    const entries=[];
    for (const step of gameTabs) {
      await gameStep(page,step);
      entries.push((await page.screenshot({type:'jpeg',quality:85})).toString('base64'));
    }
    const board=await context.newPage();
    await board.setContent('<body style="margin:0"><canvas width="1280" height="800"></canvas></body>');
    await board.evaluate(async entries => {
      const ctx=document.querySelector('canvas').getContext('2d');
      const labels=['Inventário','Equipamentos','Habilidades','Dungeons'];
      for(const [index,encoded] of entries.entries()){
        const pic=new Image();
        pic.src='data:image/jpeg;base64,'+encoded;
        await pic.decode();
        const x=index%2*640, y=Math.floor(index/2)*400;
        ctx.drawImage(pic,x,y,640,400);
        ctx.fillStyle='#10121e';
        ctx.fillRect(x,y,640,26);
        ctx.fillStyle='#fff';
        ctx.font='16px sans-serif';
        ctx.fillText(labels[index],x+8,y+18);
      }
    },entries);
    await board.locator('canvas').screenshot({path:output});
    await board.close();
    return;
  }
  const rate=4;
  const total=duration*rate;
  const interval=1000/rate;
  const start=performance.now();
  let current=-1;
  for(let index=0;index<total;index++){
    await sleep(Math.max(0,start+index*interval-performance.now()),undefined,{signal:shutdown.signal});
    const next=Math.min(3,Math.floor(index*4/total));
    if(next!==current){await gameStep(page,gameTabs[next]);current=next}
    await page.screenshot({path:join(dir,'frame-'+String(index).padStart(3,'0')+'.jpg'),quality:76,timeout:5000});
  }
  execFileSync('ffmpeg',[
    '-v','error','-framerate',String(rate),'-i',join(dir,'frame-%03d.jpg'),
    '-c:v','libvpx','-deadline','realtime','-cpu-used','8','-pix_fmt','yuv420p',output,
  ],{stdio:'ignore',timeout:20000});
}

function videoDuration(output,duration){
  const seconds=Number(execFileSync('ffprobe',[
    '-v','error','-show_entries','format=duration','-of','csv=p=0',output,
  ],{timeout:5000}).toString().trim());
  if(!Number.isFinite(seconds)||Math.abs(seconds-duration)>0.25)throw new Error('Duração inesperada.');
  return seconds.toFixed(3);
}

async function capture(task, token) {
  const duration = durations[task.kind];
  if (typeof duration !== 'number') throw new Error('Tipo de tarefa inválido.');
  const headers = { 'x-rm-task': task.task_id, 'x-rm-lease': task.lease_id };
  let dir;
  let browser;
  let gamePage;
  try {
    if (await call('capture', token, headers) !== true) return;
    dir = await mkdtemp(join(tmpdir(), 'rm-media-'));
    browser = await chromium.launch();
    const game = gamePath ? await gameCredential(gamePath) : null;
    const context = await browser.newContext({
      acceptDownloads: false, serviceWorkers: 'block',
      viewport: { width: 1280, height: 800 },
      ...(duration && !game ? { recordVideo: { dir, size: { width: 1280, height: 800 } } } : {}),
    });
    const output = join(dir, duration ? 'entry.webm' : 'entry.png');
    let measured;
    if (game) {
      await installGameRouting(context);
      gamePage=await context.newPage();
      const roster=await call('game-roster',game.serviceToken);
      if(!Array.isArray(roster))throw new Error('Identidade de jogo recusada.');
      await enterGame(gamePage,bot,game,roster);
      await gameEvidence(context,gamePage,dir,output,duration);
      if(duration)measured=videoDuration(output,duration);
      await closeGame(gamePage);
      gamePage=null;
      await context.close();
    }else{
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
      if (duration) {
        await sleep((duration + 1) * 1000, undefined, { signal: shutdown.signal });
        await context.close();
        const raw = join(dir, 'raw.webm');
        await video.saveAs(raw);
        execFileSync('ffmpeg', ['-v', 'error', '-i', raw, '-t', String(duration), '-c:v', 'copy', output], {
          stdio: 'ignore', timeout: 15000,
        });
        measured = videoDuration(output,duration);
      } else {
        await page.screenshot({ path: output, timeout: 10000 });
        await context.close();
      }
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
    if(gamePage)await closeGame(gamePage);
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

