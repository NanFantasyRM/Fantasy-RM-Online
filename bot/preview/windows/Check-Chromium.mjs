import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launchMediaBrowser } from '../browser-runtime.mjs';
import { recordFrames } from '../record-frames.mjs';

let browser;
let dir;
try {
  browser = await launchMediaBrowser();
  if (process.argv.includes('--capture')) {
    dir=await mkdtemp(join(tmpdir(),'rm-chrome-check-'));
    const page=await browser.newPage({viewport:{width:640,height:360}});
    await page.setContent('<h1>Fantasy RM · teste local</h1>');
    const image=join(dir,'check.png');
    const video=join(dir,'check.webm');
    await page.screenshot({path:image});
    await recordFrames(page,dir,video,1);
    const seconds=Number(execFileSync('ffprobe',[
      '-v','error','-show_entries','format=duration','-of','csv=p=0',video,
    ],{timeout:5000,windowsHide:true}).toString().trim());
    if (!(await stat(image)).size || !(await stat(video)).size || Math.abs(seconds-1)>0.1 || !Number.isFinite(seconds)) {
      throw new Error('Midia de diagnostico invalida.');
    }
  }
} catch {
  console.error('O Google Chrome ou a captura local nao passou no diagnostico.');
  process.exitCode = 1;
} finally {
  try { await browser?.close() } finally { if(dir)await rm(dir,{recursive:true,force:true}) }
}
