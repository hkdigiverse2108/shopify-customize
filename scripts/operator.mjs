import {createInterface} from 'node:readline/promises';
import {Writable} from 'node:stream';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {localConfig,backend} from './config.mjs';

async function secret(){
 if(!process.stdin.isTTY)throw Error('Open connect-github.bat in a local terminal.');
 const silent=new Writable({write(_chunk,_encoding,next){next();}});
 const reader=createInterface({input:process.stdin,output:silent,terminal:true,historySize:0});
 console.log('Use https://github.com/settings/personal-access-tokens/new');
 console.log('Select your repository and give Contents read and write access.');
 console.log('Paste the fine-grained token here and press Enter. Input is hidden.');
 reader.on('SIGINT',()=>process.exit(1));
 try{return (await reader.question('')).trim();}finally{reader.close();}
}
async function operate(){
 if(!existsSync(join(backend,'node_modules','mongoose')))throw Error('Run start.bat first and keep it open.');
 Object.assign(process.env,localConfig().env);
 if(process.argv[2]==='owner'){
   process.argv.splice(2,1);
   await import('../backend/src/owner.js');
   return;
 }
 if(process.argv[2]!=='github')throw Error('Use npm run github or npm run owner -- setup your@email.com');
 const {initApp}=await import('../backend/src/helper/startup.js');
 const {saveAccess,accountKey}=await import('../backend/src/release/gitAccess.js');
 const {default:mongoose}=await import('../backend/node_modules/mongoose/index.js');
 try{
   await initApp();
   const {User}=await import('../backend/src/database/index.js');
   const ui=createInterface({input:process.stdin,output:process.stdout});
   let email;
   try{email=(await ui.question('BlockNest account email: ')).trim().toLowerCase();}finally{ui.close();}
   const user=await User.findOne({email,scope:null,role:{$in:['owner','creator']}});
   if(!user)throw Error('Create your BlockNest account in the browser first.');
   const token=await secret();
   if(!/^github_pat_[A-Za-z0-9_]{30,240}$/.test(token))throw Error('Use a GitHub fine-grained personal access token.');
   const login=await saveAccess(token,'terminal',accountKey(user));
   console.log('Connected as '+login+'. Open GitHub in the editor and click Refresh.');
 }finally{await mongoose.disconnect();}
}
operate().catch(e=>{
 console.error(e.name==='MongooseServerSelectionError'?'Start BlockNest first and check your database settings.':e.message?.includes('mongodb')?'Check the database settings.':e.message);
 process.exitCode=1;
});
