import { createHmac } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { dirname, isAbsolute } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const bots = {
  sentinel: { email: 'sentinelfantasyrmteste@gmail.com', cls: 'Guerreiro' },
  tester: { email: 'testerfantasyrmteste@gmail.com', cls: 'Assassino' },
};
const database = 'https://syowzuezyhpowklpyntl.supabase.co';
const local = 'http://127.0.0.1:8785';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function gameTotp(secret, timestamp = Date.now()) {
  const normalized = secret.toUpperCase().replace(/=+$/, '');
  if (!/^[A-Z2-7]{16,128}$/.test(normalized)) throw new Error('Fator dedicado inválido.');
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of normalized) {
    buffer = (buffer << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  const moving = Buffer.alloc(8);
  moving.writeBigUInt64BE(BigInt(Math.floor(timestamp / 30000)));
  const mac = createHmac('sha1', Buffer.from(bytes)).update(moving).digest();
  const offset = mac.at(-1) & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0');
}

export async function gameCredential(path) {
  if (!isAbsolute(path)) throw new Error('Use um caminho absoluto para a credencial de jogo.');
  for (const [target, directory] of [[dirname(path),true],[path,false]]) {
    const info = await lstat(target);
    if (info.uid !== process.getuid() || (info.mode & 0o077) !== 0 ||
      !(directory ? info.isDirectory() : info.isFile())) {
      throw new Error('A credencial de jogo deve pertencer ao executor e ser privada.');
    }
  }
  const value = JSON.parse(await readFile(path, 'utf8'));
  if (typeof value.password !== 'string' || !value.password ||
      !uuid.test(value.factorId ?? '') || !/^[a-f0-9]{64}$/.test(value.serviceToken ?? '')) {
    throw new Error('Credencial de jogo incompleta.');
  }
  gameTotp(value.totp ?? '');
  return value;
}

export async function installGameRouting(context) {
  await context.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    const verb = req.method();
    const read = verb === 'GET' || verb === 'HEAD';
    if (url.origin === local && read) return route.continue();
    if (url.href === 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2' && read) return route.continue();
    if (url.origin !== database) return route.abort();
    if (verb === 'OPTIONS') return route.continue();
    if (url.pathname === '/auth/v1/user' && read) return route.continue();
    if (verb === 'POST' && (['/auth/v1/token','/auth/v1/logout'].includes(url.pathname) ||
      /^\/auth\/v1\/factors\/[a-f0-9-]{36}\/(challenge|verify)$/.test(url.pathname) ||
      /^\/rest\/v1\/rpc\/rm_test_game_(account_mode|service_open|service_note|service_close)$/.test(url.pathname))) {
      return route.continue();
    }
    if (read && ['/rest/v1/player_saves','/rest/v1/player_character_slots'].includes(url.pathname)) {
      return route.continue();
    }
    return route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
}

export async function enterGame(page, bot, secret, roster) {
  const expected = bots[bot];
  const matching = roster.filter(entry => entry.bot === bot && entry.character_class === expected.cls);
  if (matching.length !== 1 || ![1,2,3].includes(matching[0].slot)) {
    throw new Error('Não foi encontrado um único personagem da classe esperada.');
  }
  const character = matching[0];
  const response = await page.goto(local + '/?bot=' + bot, { waitUntil: 'domcontentloaded', timeout: 25000 });
  const origins = new Set((await response?.text() ?? '').match(/https:\/\/[a-z0-9]+\.supabase\.co/g));
  if (response?.status() !== 200 || origins.size !== 1 || !origins.has(database)) {
    throw new Error('Página de teste inválida.');
  }
  await page.waitForFunction(() => typeof sb !== 'undefined' && Boolean(sb), undefined, { timeout: 12000 });
  const signed = await page.evaluate(async ({ email, password }) => {
    const { data, error } = await sb.auth.signInWithPassword({ email,password });
    return !error && data?.user?.email?.toLowerCase() === email;
  }, { email: expected.email, password: secret.password });
  if (!signed) throw new Error('A conta dedicada não autenticou.');
  const remaining = 30000 - Date.now() % 30000;
  if (remaining < 6000) await sleep(remaining + 250);
  const verified = await page.evaluate(async ({ factorId, code, serviceToken, email }) => {
    const verify = await sb.auth.mfa.challengeAndVerify({ factorId, code });
    if (verify.error) return false;
    const { data: assurance } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    const { data: identity, error } = await sb.auth.getUser();
    if (error || assurance?.currentLevel !== 'aal2' || identity.user?.email?.toLowerCase() !== email) return false;
    const { data, error: leaseError } = await sb.rpc('rm_test_game_service_open', { p_token:serviceToken });
    if (leaseError || data !== true) return false;
    onlineUser = identity.user;
    await enterOnlineAccount(email);
    return true;
  }, { factorId: secret.factorId, code: gameTotp(secret.totp), serviceToken: secret.serviceToken, email: expected.email });
  if (!verified) throw new Error('MFA ou sessão de serviço recusada.');
  await page.getByRole('button',{name:'Selecionar personagem '+character.slot}).click({timeout:10000});
  await page.waitForFunction(name => document.querySelector('#heroName')?.textContent===name,
    character.name,{timeout:10000});
  await page.locator('#rmNewEnter').click({timeout:10000});
  await page.waitForFunction(({slot,cls,name})=>
    activeCharacterSlot===slot && P?.cls===cls && P?.name===name && document.body.classList.contains('rm-isolated-bot'),
  {slot:character.slot,cls:expected.cls,name:character.name},{timeout:12000});
  await page.evaluate(() => { if (timer) { clearInterval(timer); timer=null; } });
}

export async function gameStep(page, step) {
  const tabs = { inventory:'bag',equipment:'character',skills:'skills',dungeons:'dungeon' };
  const checks = { inventory:/Mochila|Inventário/i,skills:/Habilidades/i,dungeons:/Dungeon|Masmorra/i };
  if (step in tabs) {
    // Use the same fixed tab dispatcher as the game navigation. No chat input
    // becomes JavaScript and no game mutation or combat is invoked.
    await page.evaluate(tabName => showTab(tabName),tabs[step]);
    if(step==='equipment'){
      await page.evaluate(() => setCharacterSubTab('status'));
      await page.locator('#tab .gearSlot').first().waitFor({timeout:12000});
    }else await page.locator('#tab').getByText(checks[step]).first().waitFor({timeout:12000});
  }
  const ok = await page.evaluate(async action => {
    const {data,error}=await sb.rpc('rm_test_game_service_note',{p_action:action});
    return !error && data===true;
  }, step);
  if (!ok) throw new Error('Navegação recusada pela sessão de serviço.');
}

export async function closeGame(page) {
  try {
    await page.evaluate(async () => {
      if (!sb) return;
      await sb.rpc('rm_test_game_service_close');
      await sb.auth.signOut({scope:'local'});
    });
  } catch {
    // The server lease also expires independently of the browser.
  }
}
