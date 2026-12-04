import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
const url=new URL(process.env.PREVIEW_URL || '');
const approved=process.env.APPROVED_PREVIEW_ORIGIN;
if(url.protocol!=='https:' || !approved || url.origin!==approved || url.hostname==='fantasy-rm-online.vercel.app') throw Error('Approved preview origin required');
const dir='bot/reports/tester';
await mkdir(dir,{recursive:true});
const report={timestamp:new Date().toISOString(),origin:url.origin,checks:[],errors:[]};
let browser;
try {
 browser=await chromium.launch();
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
 const context=await browser.newContext({viewport,recordVideo:{dir}});
 try{
 const page=await context.newPage();
 await page.route('**/*',route=>{const req=route.request();return req.isNavigationRequest()&&new URL(req.url()).origin!==approved?route.abort():route.continue();});
 page.on('pageerror',e=>report.errors.push(e.message.slice(0,500)));
 const res=await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('body').waitFor({state:'visible'});
 report.checks.push({viewport,status:res?.status(),ok:!!res?.ok()});
 await page.screenshot({path:dir+'/'+viewport.width+'.png'});
 }finally{await context.close();}
 }
}catch(e){report.errors.push(String(e).slice(0,500));}
finally{await browser?.close();report.ok=report.checks.length===2&&report.checks.every(x=>x.ok)&&!report.errors.length;await writeFile(dir+'/report.json',JSON.stringify(report,null,2));process.exitCode=report.ok?0:1;}
