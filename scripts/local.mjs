import { createRequire } from 'node:module';
import { spawn,spawnSync } from 'node:child_process';
import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { backend,frontend,localConfig } from './config.mjs';
import { startDatabase } from './database.mjs';

function install(cwd){
 const require=createRequire(join(cwd,'package.json'));
 const pkg=JSON.parse(readFileSync(join(cwd,'package.json')));
 const missing=Object.entries({...pkg.dependencies,...pkg.devDependencies}).some(([name,version])=>{
  const p=join(cwd,'node_modules',name,'package.json');
  return !existsSync(p)||JSON.parse(readFileSync(p)).version!==version;
 });
 if(!missing)return;
 console.log('Installing dependencies in '+cwd);
 const r=spawnSync(process.platform==='win32'?'npm.cmd':'npm',['ci','--include=dev','--no-fund','--no-audit'],
   {cwd,stdio:'inherit',shell:process.platform==='win32'});
 if(r.status!==0)throw Error('npm ci failed. Check npm and the internet connection.');
}
function free(port,host){
 return new Promise((resolve,reject)=>{
  const check=createServer();
  check.once('error',()=>reject(Error('Port '+port+' is already in use. Stop the previous server and retry.')));
  check.listen(port,host,()=>check.close(resolve));
 });
}
const children=new Set();
let shutdownDb,stopping=false;
async function stop(code){
 if(stopping)return;
 stopping=true;
 for(const child of children)child.kill();
 if(shutdownDb)await shutdownDb();
 process.exit(code);
}
function run(cwd,args,env){
 const child=spawn(process.execPath,args,{cwd,env,stdio:'inherit'});
 children.add(child);
 child.once('exit',code=>{children.delete(child);if(!stopping)stop(code??1);});
}
process.on('SIGINT',()=>stop(0));
process.on('SIGTERM',()=>stop(0));
try{
 const [major,minor]=process.versions.node.split('.').map(Number);
 if(major<22||major===22&&minor<14)throw Error('Use Node.js 24 or 22.14+.');
 const {env,localDb}=localConfig();
 await Promise.all([free(4000,'127.0.0.1'),free(8081,'127.0.0.1'),free(5173,'localhost'),...(localDb?[free(27931,'127.0.0.1')]:[])]);
 install(backend);
 install(frontend);
 if(localDb)shutdownDb=await startDatabase();
 run(backend,['server.js'],env);
 for(let i=0;;i++){
  try{if((await fetch('http://127.0.0.1:4000/api/health')).ok)break;}catch{}
  if(i>120)throw Error('API startup timed out. Check the MongoDB connection.');
  await delay(250);
 }
 const prod=process.argv.includes('--prod');
 if(prod){
  console.log('Building frontend production bundle...');
  const b=spawnSync(process.platform==='win32'?'npm.cmd':'npm',['run','build'],{cwd:frontend,stdio:'inherit',shell:process.platform==='win32'});
  if(b.status!==0)throw Error('Frontend build failed.');
 }
 console.log('Create an account or sign in to open the editor.');
 console.log('BlockNest Websites'+(prod?' (production build)':'')+' | http://localhost:5173/ | Ctrl+C to stop');
 run(frontend,['node_modules/vite/bin/vite.js',...(prod?['preview']:[]),'--host','localhost','--port','5173','--strictPort'],process.env);
}catch(e){
 console.error(e.message?.includes('mongodb://')||e.message?.includes('mongodb+srv://')?'Check MongoDB configuration.':e.message);
 await stop(1);
}
