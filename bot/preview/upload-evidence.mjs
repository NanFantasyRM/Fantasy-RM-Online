import { readFile } from 'node:fs/promises';

const database = 'https://syowzuezyhpowklpyntl.supabase.co';
const { RM_BOT: bot, GITHUB_RUN_ID: run, GITHUB_RUN_ATTEMPT: attempt,
  RM_EVIDENCE_EMAIL: email, RM_EVIDENCE_PASSWORD: password,
  RM_TEST_PUBLISHABLE_KEY: apikey } = process.env;
if (!['sentinel', 'tester'].includes(bot) || !/^\d+$/.test(run ?? '') ||
    !/^\d+$/.test(attempt ?? '') || !email || !password ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(apikey ?? '')) {
  throw new Error('Configuração de upload de evidências ausente ou inválida.');
}

const auth = await fetch(database + '/auth/v1/token?grant_type=password', {
  method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
  headers: { apikey, 'content-type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
if (!auth.ok) throw new Error('Autenticação do uploader retornou HTTP ' + auth.status);
const { access_token: token } = await auth.json();
if (!token) throw new Error('Sessão de upload indisponível.');

for (const [ext, type] of [['png', 'image/png'], ['webm', 'video/webm']]) {
  const body = await readFile('bot/reports/local/' + bot + '.' + ext);
  const path = [bot, run, attempt, 'entry.' + ext].join('/');
  const response = await fetch(database + '/storage/v1/object/rm-bot-evidence/' + path, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { apikey, authorization: 'Bearer ' + token, 'content-type': type, 'x-upsert': 'false' },
    body,
  });
  if (!response.ok) throw new Error('Upload ' + ext + ' retornou HTTP ' + response.status);
  console.log('Evidência privada gravada em ' + path);
}
