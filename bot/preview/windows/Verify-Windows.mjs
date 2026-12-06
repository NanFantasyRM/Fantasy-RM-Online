import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { launchMediaBrowser } from '../browser-runtime.mjs';
import { readPrivateState,writePrivateState } from '../private-state.mjs';
import { gameTotp } from '../game-session.mjs';

assert.equal(process.platform,'win32');
assert.equal(gameTotp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',59000),'287082');
const directory=await mkdtemp(join(tmpdir(),'rm-dpapi-'));
const workers=[];
let browser;
try{
  const file=join(directory,'fixture.dpapi');
  await writePrivateState(file,{active:'synthetic-test-data'});
  assert.equal((await readPrivateState(file)).active,'synthetic-test-data');
  assert.equal((await readFile(file)).includes(Buffer.from('synthetic-test-data')),false);
  await writePrivateState(file,{active:'fixture-rotated'});
  assert.equal((await readPrivateState(file)).active,'fixture-rotated');

  for(const bot of ['sentinel','tester']){
    workers.push(spawn(process.execPath,['bot/preview/windows/serve-worker.mjs','--serve-only'],{
      env:{...process.env,RM_BOT:bot},windowsHide:true,stdio:'ignore',
    }));
  }
  browser=await launchMediaBrowser();
  const page=await browser.newPage();
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    return url.hostname==='127.0.0.1'?route.continue():route.abort();
  });
  for(const port of [8785,8786]){
    const origin='http://127.0.0.1:'+port;
    let response;
    for(let count=0;count<20;count++){
      response=await fetch(origin+'/').catch(()=>null);
      if(response)break;
      await sleep(200);
    }
    assert.equal(response?.status,200);
    assert.match(await response.text(),/syowzuezyhpowklpyntl/);
    assert.equal((await fetch(origin+'/.git/config')).status,403);
    assert.equal((await fetch(origin+'/',{method:'POST'})).status,405);
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await page.locator('input#pass[type="password"]').waitFor({state:'visible'});
  }
  await writePrivateState(file,{active:'a'.repeat(64)});
  process.env.RM_BOT='sentinel';
  process.env.RM_AUTOMATION_CREDENTIAL_FILE=file;
  process.argv.push('--once');
  const fetchReal=globalThis.fetch;
  let requests=0;
  try{
    globalThis.fetch=async (url,options)=>{
      assert.match(String(url),/^https:\/\/syowzuezyhpowklpyntl\.supabase\.co\/functions\/v1\/rm-automation-media$/);
      assert.equal(options.headers['x-rm-action'],'session');
      requests++;
      return new Response(null,{status:403});
    };
    await import('../automatic-media.mjs');
    assert.equal(requests,1);
  }finally{globalThis.fetch=fetchReal}
  console.log('DPAPI, credential rotation on disk, two loopback ports, system Chrome and fail-closed worker passed.');
}finally{
  await browser?.close();
  workers.forEach(worker=>worker.kill());
  await rm(directory,{recursive:true,force:true});
}
