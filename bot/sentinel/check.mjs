import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const url = process.env.GAME_URL;
if (!url || new URL(url).protocol !== 'https:') throw new Error('Set GAME_URL to the approved HTTPS game URL');
const dir = 'bot/reports/sentinel';
await mkdir(dir, {recursive:true});
const report = {timestamp:new Date().toISOString(), checks:[], errors:[]};
let browser;
try {
 browser = await chromium.launch({headless:true});
 const page = await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror', e => report.errors.push({type:'javascript',message:e.message.slice(0,500)}));
 const response = await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
 report.checks.push({name:'HTTP',ok:!!response?.ok(),status:response?.status()});
 await page.locator('body').waitFor({state:'visible',timeout:15000});
 report.checks.push({name:'Visible body',ok:true});
 await page.screenshot({path:dir+'/desktop.png'});
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:dir+'/mobile.png'});
} catch(e) {
 report.errors.push({type:'runner',message:String(e).slice(0,500)});
} finally {
 await browser?.close();
 report.ok=report.errors.length===0 && report.checks.length>0 && report.checks.every(c=>c.ok);
 await writeFile(dir+'/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
 process.exitCode=report.ok?0:1;
}
