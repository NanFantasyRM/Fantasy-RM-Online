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
      report.checks.push({ viewport, status, ok: true, stage });
    } catch (error) {
      report.errors.push({ width: viewport.width, stage, type: error.message.match(/net::ERR_[A-Z_]+/)?.[0] || error.name });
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
