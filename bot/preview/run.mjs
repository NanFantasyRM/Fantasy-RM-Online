import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const preview = 'https://fantasy-rm-online-git-guardian-rm-fantasy-rm-online.vercel.app/';
const database = 'https://syowzuezyhpowklpyntl.supabase.co';
const { RM_WORKER_TOKEN, RM_TEST_PUBLISHABLE_KEY, VERCEL_OIDC_TOKEN } = process.env;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const bot = process.argv[2];
if (!['sentinel', 'tester'].includes(bot) ||
    !/^[a-f0-9]{64}$/.test(RM_WORKER_TOKEN ?? '') ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(RM_TEST_PUBLISHABLE_KEY ?? '') ||
    !VERCEL_OIDC_TOKEN) {
  throw new Error('Informe o bot, a credencial individual, a chave pública de teste e a identidade Vercel.');
}

process.umask(0o077);

async function rpc(name, args) {
  const response = await fetch(database + '/rest/v1/rpc/' + name, {
    method: 'POST',
    redirect: 'error',
    headers: {
      apikey: RM_TEST_PUBLISHABLE_KEY,
      'content-type': 'application/json',
      'x-rm-worker-token': RM_WORKER_TOKEN,
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(name + ' retornou HTTP ' + response.status);
  return response.json();
}

async function inspect(task, browser) {
  const dir = join('bot', 'reports', bot, task.id);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const context = await browser.newContext({
    acceptDownloads: false,
    serviceWorkers: 'block',
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir },
  });
  let status;
  let title;
  let password;
  let captured = false;
  try {
    await context.route('**/*', async route => {
      const request = route.request();
      if (new URL(request.url()).origin !== new URL(preview).origin ||
          !['GET', 'HEAD'].includes(request.method())) return route.abort();
      try {
        const response = await route.fetch({
          headers: { ...request.headers(), 'x-vercel-trusted-oidc-idp-token': VERCEL_OIDC_TOKEN },
          maxRedirects: 0,
          maxRetries: 0,
          timeout: 10000,
        });
        const headers = { ...response.headers(), 'referrer-policy': 'no-referrer' };
        // Stop redirects before Chromium follows them with the deployment credential.
        delete headers.location;
        await route.fulfill({ response, headers });
      } catch {
        await route.abort().catch(() => {});
      }
    });
    const page = await context.newPage();
    const response = await page.goto(preview, { waitUntil: 'domcontentloaded', timeout: 20000 });
    status = response?.status();
    title = /^Fantasy RM Online(?:\s*\|.*)?$/.test(await page.title());
    password = await page.locator('input#pass[type="password"]').isVisible();
    if (status === 200 && title && password) {
      await page.screenshot({ path: join(dir, 'entrada.png'), timeout: 6000 });
      captured = true;
    }
  } catch {
    console.error('A navegação ou a captura falhou.');
  } finally {
    await context.close();
  }
  const label = value => value === undefined ? 'não verificado' : value ? 'sim' : 'não';
  return {
    ok: status === 200 && title && password && captured,
    evidence: [
      preview,
      'HTTP ' + (status ?? 'sem resposta'),
      'Título esperado: ' + label(title),
      'Campo de senha visível: ' + label(password),
      'Captura local: ' + label(captured),
    ].join(' · '),
  };
}

const browser = await chromium.launch();
try {
  const rows = await rpc('rm_preview_worker_claim', {});
  for (const task of rows) {
    if (!uuid.test(task.id) || !uuid.test(task.lease)) throw new Error('Referência de tarefa inválida.');
    let result;
    try {
      result = await inspect(task, browser);
    } catch {
      result = { ok: false, evidence: preview + ' · Falha ao iniciar ou finalizar a captura.' };
    }
    const saved = await rpc('rm_preview_worker_finish', {
      p_id: task.id,
      p_lease: task.lease,
      p_ok: result.ok,
      p_evidence: result.evidence,
    });
    if (saved !== true) throw new Error('O Messenger não aceitou a conclusão da tarefa.');
    console.log(result.evidence);
  }
} finally {
  await browser.close();
}
