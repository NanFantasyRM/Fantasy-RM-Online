import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmod, lstat, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const windows = process.platform === 'win32';
const helper = fileURLToPath(new URL('./windows/Protect-State.ps1',import.meta.url));
const powershell = windows ? join(process.env.SystemRoot ?? 'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe') : '';

export async function checkPrivateState(path) {
  if (!isAbsolute(path)) throw new Error('Use um caminho absoluto para o arquivo privado.');
  for (const [target, directory] of [[dirname(path),true],[path,false]]) {
    const info = await lstat(target);
    if (!(directory ? info.isDirectory() : info.isFile()) || info.isSymbolicLink()) {
      throw new Error('Local de credencial inválido.');
    }
    if (!windows && ((info.mode & 0o077) !== 0 || info.uid !== process.getuid())) {
      throw new Error('O arquivo e a pasta devem ser privados e pertencer ao executor.');
    }
  }
}

function dpapi(action, input) {
  try {
    return execFileSync(powershell, [
      '-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',helper,action,
    ], { input, timeout:12000, windowsHide:true, stdio:['pipe','pipe','ignore'], maxBuffer:32768 });
  } catch {
    throw new Error('A proteção de credenciais do Windows recusou a operação.');
  }
}

export async function readPrivateState(path) {
  await checkPrivateState(path);
  const contents=await readFile(path);
  if(contents.length>32768)throw new Error('Arquivo privado inválido.');
  return JSON.parse((windows ? dpapi('Unprotect',contents) : contents).toString('utf8'));
}

export async function writePrivateState(path,state) {
  const temp=path+'.'+randomBytes(8).toString('hex');
  const buffer=Buffer.from(JSON.stringify(state),'utf8');
  try{
    const payload=windows ? dpapi('Protect',buffer) : buffer;
    await writeFile(temp,payload,{mode:0o600,flag:'wx'});
    const file=await open(temp,'r+');
    try{await file.sync()}finally{await file.close()}
    await rename(temp,path);
    if(!windows){
      await chmod(path,0o600);
      const directory=await open(dirname(path),'r');
      try{await directory.sync()}finally{await directory.close()}
    }
  }finally{
    buffer.fill(0);
    await rm(temp,{force:true});
  }
}
