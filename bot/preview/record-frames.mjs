import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export async function recordFrames(page, dir, output, duration, { signal, beforeFrame } = {}) {
  const rate = 4;
  const total = duration * rate;
  const start = performance.now();
  for (let index=0; index<total; index++) {
    await sleep(Math.max(0,start+index*1000/rate-performance.now()),undefined,{signal});
    await beforeFrame?.(index,total);
    await page.screenshot({path:join(dir,'frame-'+String(index).padStart(3,'0')+'.jpg'),quality:76,timeout:5000});
  }
  execFileSync('ffmpeg',[
    '-v','error','-framerate',String(rate),'-i',join(dir,'frame-%03d.jpg'),
    '-c:v','libvpx','-deadline','realtime','-cpu-used','8','-pix_fmt','yuv420p',output,
  ],{stdio:'ignore',timeout:20000,windowsHide:true});
}
