import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const url = new URL(process.env.GAME_URL || '');
const approved = process.env.APPROVED_PREVIEW_ORIGIN;
if (url.protocol !== 'https:' || url.origin !== approved
  || !/^fantasy-rm-online-[a-z0-9-]+-fantasy-rm-online\.vercel\.app$/.test(url.hostname)
  || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
  throw new Error('Approved Fantasy RM preview origin required');
}
const oidc = process.env.VERCEL_OIDC_TOKEN;
const share = process.env.VERCEL_PREVIEW_SHARE;
if (share) url.searchParams.set('x-vercel-share', share);
const dir = 'bot/reports/sentinel';
await mkdir(dir, {recursive:true});
const report = {timestamp:new Date().toISOString(), checks:[], errors:[]};
let browser;
try {
 browser = await chromium.launch({headless:true});
 const context = await browser.newContext({
  viewport: {width:1280,height:800}, recordVideo: { dir },
 });
 await context.route('**/*', async route => {
  const req = route.request();
  const sameOrigin = new URL(req.url()).origin === approved;
  if (!sameOrigin && req.isNavigationRequest()) return route.abort();
  if (!sameOrigin || !oidc) return route.continue();
  const response = await route.fetch({
   headers: { ...req.headers(), 'x-vercel-trusted-oidc-idp-token': oidc },
   maxRedirects: 0,
  });
  return route.fulfill({ response });
 });
 const page = await context.newPage();
 page.on('pageerror', () => report.errors.push({type:'javascript'}));
 const response = await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
 report.checks.push({name:'HTTP',ok:!!response?.ok(),status:response?.status()});
 if (!response?.ok() || !/Fantasy RM Online/.test(await page.title())) {
  throw new Error('Game preview unavailable');
 }
 await page.locator('#pass').waitFor({state:'visible',timeout:15000});
 report.checks.push({name:'Game login screen',ok:true});
 await page.screenshot({path:dir+'/desktop.png'});
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:dir+'/mobile.png'});
 await context.close();
} catch(e) {
 report.errors.push({type:'runner',message:e.message.match(/net::ERR_[A-Z_]+/)?.[0] || e.name});
} finally {
 await browser?.close();
 report.ok=report.errors.length===0 && report.checks.length>0 && report.checks.every(c=>c.ok);
 await writeFile(dir+'/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
 process.exitCode=report.ok?0:1;
}
