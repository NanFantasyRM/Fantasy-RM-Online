import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=await realpath(fileURLToPath(new URL('../../../',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png',
  '.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.mp3':'audio/mpeg','.ogg':'audio/ogg',
  '.woff2':'font/woff2','.webm':'video/webm'};
const port={sentinel:8785,tester:8786}[process.env.RM_BOT];
if(!port)throw new Error('Bot de teste inválido.');
process.env.RM_LOCAL_PORT=String(port);

const server=createServer(async(request,response)=>{
  try{
    if(request.headers.host!=='127.0.0.1:'+port){response.writeHead(403).end();return}
    if(!['GET','HEAD'].includes(request.method)){response.writeHead(405).end();return}
    const url=new URL(request.url,'http://127.0.0.1:'+port);
    const pathname=decodeURIComponent(url.pathname);
    if(pathname.includes('\\')||pathname.includes('\0')||pathname.includes(':')||
      pathname.split('/').some(part=>part.startsWith('.'))){
      response.writeHead(403).end();return;
    }
    const requested=pathname==='/'?'index.html':pathname.slice(1);
    const path=await realpath(resolve(root,requested));
    if(!path.toLowerCase().startsWith((root+sep).toLowerCase())){
      response.writeHead(403).end();return;
    }
    const mime=types[extname(path).toLowerCase()];
    const info=await stat(path);
    if(!mime||!info.isFile()){response.writeHead(404).end();return}
    response.writeHead(200,{'Content-Type':mime,'Content-Length':info.size,'X-Content-Type-Options':'nosniff'});
    if(request.method==='HEAD'){response.end();return}
    const stream=createReadStream(path);
    stream.on('error',()=>response.destroy());
    response.on('close',()=>stream.destroy());
    stream.pipe(response);
  }catch{
    if(!response.headersSent)response.writeHead(404);
    response.end();
  }
});
await new Promise((ready,fail)=>{
  server.once('error',fail);
  server.listen(port,'127.0.0.1',ready);
});
try{
  if(process.argv.includes('--serve-only')){
    await new Promise(done=>process.once('SIGTERM',done));
  }else{
    await import('../automatic-media.mjs');
  }
}finally{
  server.closeAllConnections();
  await new Promise(done=>server.close(done));
}
