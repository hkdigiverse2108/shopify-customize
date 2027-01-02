import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {HttpError} from '../common/index.js';

const tunnels=new Map();

function bin(){
 const win='C:\\Program Files (x86)\\cloudflared\\cloudflared.exe';
 if(process.platform==='win32'&&existsSync(win))return win;
 return 'cloudflared';
}

export function getTunnel(siteKey){
 const entry=tunnels.get(siteKey);
 if(!entry?.url)return {url:'',adminUrl:''};
 return {url:entry.url,adminUrl:entry.url+'/admin'};
}

export function stopTunnel(siteKey){
 const entry=tunnels.get(siteKey);
 if(!entry)return;
 tunnels.delete(siteKey);
 try{entry.proc.kill();}catch{}
}

export async function startTunnel(siteKey,localUrl){
 const existing=tunnels.get(siteKey);
 if(existing?.url)return {url:existing.url,adminUrl:existing.url+'/admin'};
 const u=new URL(localUrl);
 const target='http://127.0.0.1:'+(u.port||'8081');
 const proc=spawn(bin(),['tunnel','--url',target,'--http-host-header',u.host],{stdio:['ignore','pipe','pipe']});
 return new Promise((resolve,reject)=>{
  let done=false;
  const timer=setTimeout(()=>{
   if(done)return;done=true;
   try{proc.kill();}catch{}
   reject(new HttpError(504,'Timed out creating public tunnel. Check your internet connection.'));
  },25000);
  const onData=chunk=>{
   const match=String(chunk).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
   if(match&&!done){
    done=true;clearTimeout(timer);
    const url=match[0];
    tunnels.set(siteKey,{url,proc});
    proc.once('exit',()=>{if(tunnels.get(siteKey)?.proc===proc)tunnels.delete(siteKey);});
    resolve({url,adminUrl:url+'/admin'});
   }
  };
  proc.stdout.on('data',onData);
  proc.stderr.on('data',onData);
  proc.once('error',()=>{
   if(done)return;done=true;clearTimeout(timer);
   reject(new HttpError(500,'cloudflared is not installed on this machine.'));
  });
  proc.once('exit',code=>{
   if(tunnels.get(siteKey)?.proc===proc)tunnels.delete(siteKey);
   if(!done){done=true;clearTimeout(timer);reject(new HttpError(502,'Tunnel exited with code '+code+'.'));}
  });
 });
}
