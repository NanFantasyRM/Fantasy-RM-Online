import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';

const database = 'https://syowzuezyhpowklpyntl.supabase.co';
const local = 'http://127.0.0.1:8785';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const { RM_MEDIA_TASK_ID: taskId, RM_BOT: bot, GITHUB_RUN_ID: run, GITHUB_RUN_ATTEMPT: attempt,
  RM_EVIDENCE_EMAIL: email, RM_EVIDENCE_PASSWORD: password,
  RM_TEST_PUBLISHABLE_KEY: apikey, RUNNER_TEMP } = process.env;
if (!['sentinel','tester'].includes(bot) || !/^\d+$/.test(run ?? '') ||
    !uuid.test(taskId ?? '') || !/^\d+$/.test(attempt ?? '') || !email || !password || !RUNNER_TEMP ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(apikey ?? '')) {
  throw new Error('Configuração do executor de mídia inválida.');
}
process.umask(0o077);
const auth = await fetch(database + '/auth/v1/token?grant_type=password', {
  method:'POST', redirect:'error', signal:AbortSignal.timeout(10000),
  headers:{apikey,'content-type':'application/json'},
  body:JSON.stringify({email,password}),
});
if (!auth.ok) throw new Error('Autenticação do uploader retornou HTTP ' + auth.status);
const {access_token:token} = await auth.json();
if (!token) throw new Error('Sessão de upload indisponível.');
const headers={apikey,authorization:'Bearer '+token,'content-type':'application/json'};
async function rpc(name,body){
  const response=await fetch(database+'/rest/v1/rpc/'+name,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers,body:JSON.stringify(body),
  });
  if(!response.ok)throw new Error(name+' retornou HTTP '+response.status);
  return response.json();
}
console.log('Aguardando autorização: '+bot+' · tarefa '+taskId+' · execução '+run+' · tentativa '+attempt);
const deadline=Date.now()+120000;
let task;
do{
  [task]=await rpc('rm_media_claim',{p_run:run,p_attempt:Number(attempt),p_task_id:taskId,p_bot:bot});
  if(task)break;
  await new Promise(resolve=>setTimeout(resolve,5000));
}while(Date.now()<deadline);
if(!task)throw new Error('Tarefa indisponível ou execução sem autorização.');
const durations={screenshot:0,record_15:15,record_30:30};
const duration=durations[task.kind];
if(task.bot!==bot||duration===undefined||task.id!==taskId.toLowerCase()||!uuid.test(task.lease))throw new Error('Tarefa fora do escopo.');
console.log('Tarefa recebida: '+task.id+' · '+task.kind);
let dir;
let stage='preparação';
let recordedSeconds;
try{
  dir=await mkdtemp(RUNNER_TEMP+'/rm-request-'+task.id+'-');
  stage='abertura do Chromium';
  const browser=await chromium.launch();
  try{
    const context=await browser.newContext({
      serviceWorkers:'block',viewport:{width:1280,height:800},
      ...(duration?{recordVideo:{dir,size:{width:1280,height:800}}}:{}),
    });
    await context.route('**/*',route=>{
      const req=route.request();
      return new URL(req.url()).origin===local&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();
    });
    await context.routeWebSocket('**/*',socket=>socket.close());
    const page=await context.newPage();
    const video=page.video();
    stage='carregamento da entrada local';
    const response=await page.goto(local+'/',{waitUntil:'domcontentloaded',timeout:20000});
    if(response?.status()!==200||!(await page.title()).startsWith('Fantasy RM Online'))throw new Error('Entrada indisponível');
    await page.locator('input#pass[type="password"]').waitFor({state:'visible',timeout:10000});
    stage=duration?'gravação':'captura de tela';
    if(duration)await new Promise(resolve=>setTimeout(resolve,(duration+1)*1000));
    else await page.screenshot({path:dir+'/entry.png',timeout:10000});
    await context.close();
    if(video){
      await video.saveAs(dir+'/raw.webm');
      execFileSync('ffmpeg',['-v','error','-i',dir+'/raw.webm','-t',String(duration),'-c:v','copy',dir+'/entry.webm'],{stdio:'ignore',timeout:30000});
      const seconds=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',dir+'/entry.webm'],{timeout:5000}).toString().trim());
      if(!Number.isFinite(seconds)||Math.abs(seconds-duration)>0.25)throw new Error('Duração inesperada');
      recordedSeconds=seconds.toFixed(3).replace('.',',');
      console.log('Duração medida pelo FFprobe: '+recordedSeconds+' s');
    }
  }finally{await browser.close()}
  stage='upload privado';
  if(await rpc('rm_media_upload_ready',{p_id:task.id,p_lease:task.lease})!==true){
    throw new Error('Autorização para upload indisponível');
  }
  const filename=duration?'entry.webm':'entry.png';
  const data=await readFile(dir+'/'+filename);
  if(!data.length)throw new Error('Arquivo vazio');
  const upload=await fetch(database+'/storage/v1/object/rm-bot-evidence/'+[bot,run,attempt,filename.replace('entry.','request.')].join('/'),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{...headers,'content-type':duration?'video/webm':'image/png','x-upsert':'false'},body:data,
  });
  if(!upload.ok){console.error('Storage retornou HTTP '+upload.status);throw new Error('Upload rejeitado')}
  stage='confirmação no Messenger';
  const done=await rpc('rm_media_finish',{p_id:task.id,p_lease:task.lease,p_ok:true,
    p_detail:recordedSeconds
      ? 'Vídeo privado da tela de entrada local recebido. Duração medida: '+recordedSeconds+' s.'
      : 'Arquivo privado da tela de entrada local recebido.'});
  if(done!==true)throw new Error('Conclusão recusada');
  console.log('Tarefa concluída: '+task.id+' · '+filename+' · '+data.length+' bytes');
}catch{
  try{await rpc('rm_media_finish',{p_id:task.id,p_lease:task.lease,p_ok:false,p_detail:'Falha na etapa: '+stage+'.'})}catch{}
  throw new Error('Execução interrompida na etapa: '+stage);
}finally{
  if(dir)await rm(dir,{recursive:true,force:true});
}
