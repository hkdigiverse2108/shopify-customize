import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { randomBytes } from 'node:crypto';

export const root=fileURLToPath(new URL('../',import.meta.url));
export const backend=resolve(root,'backend');
export const frontend=resolve(root,'frontend');
export const privateDir=resolve(root,'.local');
const readEnv=path=>existsSync(path)?parseEnv(readFileSync(path,'utf8')):{};
export function localConfig(){
 const vars={...readEnv(resolve(root,'.env')),...readEnv(resolve(backend,'.env')),...process.env};
 mkdirSync(privateDir,{recursive:true,mode:0o700});
 const keyPath=resolve(privateDir,'github.key');
 if(!vars.GITHUB_TOKEN_KEY){
   if(!existsSync(keyPath))writeFileSync(keyPath,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});
   vars.GITHUB_TOKEN_KEY=readFileSync(keyPath,'utf8').trim();
 }
 const localDb=!vars.MONGODB_URI;
 const uri=vars.MONGODB_URI||'mongodb://127.0.0.1:27931/blocknest?replicaSet=bn';
 const env={...vars,MONGODB_URI:uri,PORT:'4000',BN_LOOPBACK:'1',TRUST_PROXY:'0',SECURE_COOKIES:'false',
  PUBLIC_URL:'http://localhost:5173',LIVE_URL:'http://127.0.0.1:8081',LIVE_PORT:'8081',
  UPLOAD_DIR:resolve(backend,vars.UPLOAD_DIR||'uploads')};
 return {localDb,env};
}
