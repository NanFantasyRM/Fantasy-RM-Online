import { chromium } from 'playwright';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const fixture = process.argv.includes('--local-fixture');
const fixtureOrigin = 'https://fantasy-rm-online-fixture-fantasy-rm-online.vercel.app';
const gameRoot = fileURLToPath(new URL('../../', import.meta.url));
const url = new URL(fixture ? fixtureOrigin : process.env.PREVIEW_URL || '');
const approved = fixture ? fixtureOrigin : process.env.APPROVED_PREVIEW_ORIGIN;
const previewHost = /^fantasy-rm-online-[a-z0-9-]+-fantasy-rm-online\.vercel\.app$/;
if (url.protocol !== 'https:' || !previewHost.test(url.hostname) || url.origin !== approved
  || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
  throw new Error('Approved Fantasy RM preview origin required');
}

const dir = process.env.TESTER_REPORT_DIR || 'bot/reports/tester';
await mkdir(dir, { recursive: true });
const report = { timestamp: new Date().toISOString(), origin: url.origin, mode: fixture ? 'repository-fixture' : 'protected-preview', checks: [], errors: [] };
const share = fixture ? undefined : process.env.VERCEL_PREVIEW_SHARE;
const oidc = fixture ? undefined : process.env.VERCEL_OIDC_TOKEN;
const entry = new URL(url);
if (share) entry.searchParams.set('x-vercel-share', share);
const viewports = [{ width: 1280, height: 800 }, { width: 390, height: 844 }];

let browser;
try {
  browser = await chromium.launch(!fixture && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport, recordVideo: { dir } });
    let page;
    let stage = 'navigation';
    try {
      await context.route('**/*', async route => {
        const req = route.request();
        const sameOrigin = new URL(req.url()).origin === approved;
        if (fixture) {
          if (!sameOrigin) return route.abort();
          const path = new URL(req.url()).pathname;
          const file = resolve(gameRoot, '.' + decodeURIComponent(path === '/' ? '/index.html' : path));
          if (!file.startsWith(resolve(gameRoot) + '/') || !(await stat(file).catch(() => null))?.isFile()) {
            return route.abort();
          }
          return route.fulfill({ path: file });
        }
        if (!sameOrigin && req.isNavigationRequest()) return route.abort();
        if (!sameOrigin || !oidc) return route.continue();
        const response = await route.fetch({
          headers: { ...req.headers(), 'x-vercel-trusted-oidc-idp-token': oidc },
          maxRedirects: 0,
        });
        return route.fulfill({ response });
      });
      page = await context.newPage();
      page.on('pageerror', () => report.errors.push({ width: viewport.width, stage, type: 'pageerror' }));
      const response = await page.goto(entry.href, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const status = response?.status();
      if (!response?.ok() || !/Fantasy RM Online/.test(await page.title())) {
        report.checks.push({ viewport, status, ok: false, stage });
        continue;
      }
      stage = 'login-controls';
      const password = page.locator('#pass');
      const switchMode = page.locator('#swap');
      await password.waitFor({ state: 'visible', timeout: 8000 });
      await page.locator('#togglePw').click({ timeout: 8000 });
      if (await password.getAttribute('type') !== 'text') throw new Error('Password toggle failed');
      await page.locator('#togglePw').click({ timeout: 8000 });
      if (await password.getAttribute('type') !== 'password') throw new Error('Password toggle failed');
      await switchMode.click({ timeout: 8000 });
      if ((await switchMode.textContent()).trim() !== 'JÁ TENHO CONTA') throw new Error('Registration mode failed');
      await switchMode.click({ timeout: 8000 });
      if ((await switchMode.textContent()).trim() !== 'CRIAR CONTA') throw new Error('Login mode failed');
      if (fixture) {
        const hero = viewport.width > 900 ? { cls: 'Guerreiro', level: 20 } : { cls: 'Mago', level: 60 };
        stage = 'gameplay-start';
        await page.evaluate(({cls,level}) => {
          currentUser = 'tester-fixture';
          document.getElementById('login').classList.add('hidden');
          openAvatarCreator(cls);
          document.getElementById('creatorHeroName').value = 'Tester RM';
          confirmAvatarClass();
          clearInterval(timer);
          P.level = level;
          P.stones = 100;
          P.bag = [{...buildDropItem(4), classTarget: cls, type: 'Arma', reqLevel: 1}];
        }, hero);
        await page.locator('#game').waitFor({ state: 'visible', timeout: 8000 });

        stage = 'gameplay-skill';
        const usedSkill = await page.evaluate(() => {
          const skill = classes[P.cls].skills[0];
          const mana = P.mp, hp = E.hp, kills = P.totalMobKills;
          const random = Math.random;
          try {
            Math.random = () => 0.5;
            useSkillFromCharacter(skill, 0);
          } finally {
            Math.random = random;
          }
          return P.mp < mana && skillCooldownRemaining(skill) > 0
            && (E.hp < hp || P.totalMobKills > kills);
        });
        if (!usedSkill) throw new Error('Combat did not apply damage, mana cost and cooldown');

        stage = 'gameplay-equipment-enchant';
        const equipped = await page.evaluate(() => {
          const itemId = P.bag[0].id;
          equip(0);
          const item = P.equip.Arma;
          const before = P.stones;
          doEnchant(item);
          return item.id === itemId && item.enchant === 1 && P.stones < before;
        });
        if (!equipped) throw new Error('Equipment or enchant result did not apply');

        stage = 'gameplay-gem';
        const socketed = await page.evaluate(() => {
          const key = Object.keys(runeDefs)[0];
          P.gold = 100000;
          buyRune(key, 1);
          const index = P.runeBag.findIndex(rune => rune.key === key);
          if (index < 0) return false;
          openGemPicker('equipped', 'Arma');
          confirmGemPick(index);
          return P.equip.Arma.runes.some(rune => rune.key === key);
        });
        if (!socketed) throw new Error('Gem did not move from inventory to equipment');

        stage = 'gameplay-pet';
        const summoned = await page.evaluate(() => {
          P.petCoins = 2;
          normalizePets();
          const before = P.pets.length;
          summonPet(1);
          document.getElementById('rmPortalReveal')?.remove();
          return P.pets.length === before + 1 && P.petCoins === 1;
        });
        if (!summoned) throw new Error('Pet summon did not credit a pet and debit essence');

        stage = 'gameplay-dungeon';
        const entered = await page.evaluate(() => {
          const index = dungeonBosses.findIndex(boss => boss.level <= P.level && !boss.expDungeon);
          if (index < 0) return false;
          enterDungeonNow(index);
          const entered = D?.active && E?.dungeon && D.bossIndex === index;
          D = null;
          spawn();
          return entered;
        });
        if (!entered) throw new Error('Solo dungeon did not start');

        stage = 'gameplay-goddess';
        const goddess = await page.evaluate(() => {
          const state = gdState();
          const before = state.cards.length;
          state.invites = 1;
          gdSummon(1);
          return P.level >= 60 ? state.cards.length === before + 1 : state.cards.length === before;
        });
        if (!goddess) throw new Error('Goddess unlock or summon failed');

        stage = 'gameplay-navigation';
        const screens = await page.evaluate(async () => {
          const selectors = {};
          for (const screen of ['quests','summons','dungeon','goddesses']) {
            const view = document.getElementById('tab');
            view.replaceChildren();
            if (screen === 'dungeon') await renderDungeon();
            else showTab(screen);
            selectors[screen] = view.childElementCount > 0;
          }
          return selectors;
        });
        if (!Object.values(screens).every(Boolean)) throw new Error('A gameplay screen did not render');
        report.checks.push({ viewport, status, ok: true, stage, hero, screens, actions: ['skill','equip','enchant','gem','pet','solo-dungeon','goddess-gate'] });
      } else {
        report.checks.push({ viewport, status, ok: true, stage });
      }
    } catch (error) {
      report.errors.push({ width: viewport.width, stage, type: error.message.match(/net::ERR_[A-Z_]+/)?.[0] || error.name,
        detail: fixture ? error.message.slice(0, 250) : undefined,
        reproduction: fixture ? 'Run node bot/tester/check.mjs --local-fixture and inspect the named stage.' : undefined });
    } finally {
      try {
        if (page) await page.screenshot({ path: join(dir, viewport.width + '.png'), timeout: 8000 });
      } catch {
        report.errors.push({ width: viewport.width, stage: 'screenshot', type: 'capture_failed' });
      } finally {
        await context.close();
      }
    }
  }
} catch (error) {
  report.errors.push({ stage: 'browser', type: error.name });
} finally {
  await browser?.close();
  report.ok = report.checks.length === viewports.length
    && report.checks.every(check => check.ok) && report.errors.length === 0;
  await writeFile(join(dir, 'report.json'), JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
}
