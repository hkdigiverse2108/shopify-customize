// Modified for BlockNest GitHub Studio, 30 December 2026.
import {isUtf8} from 'node:buffer';
import {model,Schema} from 'mongoose';
import {HttpError} from '../common/index.js';
import {digest} from './compile.js';
import {client,remember,accountKey} from './gitAccess.js';

const Tracking=model('GitBranch',new Schema({_id:String,sha:String,hashes:String}));
const issue=m=>new HttpError(422,m);
const conflict=()=>new HttpError(409,'The remote branch changed. Inspect GitHub before continuing. Nothing was force-pushed.');
const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99}$/.test(s)&&!s.includes('..')&&!s.endsWith('.');
const branchOk=s=>typeof s==='string'&&s.length<=160&&s.split('/').every(v=>valid(v)&&!v.endsWith('.lock'));
const key=(repo,branch,user)=>(user.role==='owner'?'':accountKey(user)+':')+repo.toLowerCase()+':'+branch;
function checkRepo(repo){
 if(typeof repo!=='string'||repo.split('/').length!==2||!repo.split('/').every(valid))throw issue('Use owner/repository or an HTTPS GitHub repository URL.');
 return '/repos/'+repo;
}
export function repository(value){
 if(typeof value!=='string')throw issue('Enter a repository.');
 const repo=value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/^git@github\.com:/i,'').replace(/\/$/,'').replace(/\.git$/i,'');
 checkRepo(repo);
 return repo;
}
async function branchList(api,root){
 const names=[];
 for(let i=1;i<=10;i++){
  let rows;
  try{rows=await api(root+'/branches?per_page=100&page='+i);}
  catch(e){if(e.githubStatus===409&&i===1)return [];throw e;}
  names.push(...rows.map(r=>r.name).filter(branchOk));
  if(rows.length<100)break;
 }
 return names;
}
async function info(api,repo){
 const data=await api(checkRepo(repo));
 if(data.archived||data.disabled||data.permissions?.push===false)throw issue('Select a repository you can write to.');
 checkRepo(data.full_name);
 return data;
}
export async function repos(req,res){
 const api=await client(req.user);
 const {repo,branch,from,name,add}=req.body||{};
 if(name!==undefined){
   if(!valid(name))throw issue('Enter a short repository name without spaces.');
   const data=await api('/user/repos',{name,private:true,auto_init:true});
   await remember(data.full_name,req.user);
   return res.json({repo:data.full_name,branch:data.default_branch});
 }
 if(repo||add){
   const data=await info(api,repository(add||repo));
   const root=checkRepo(data.full_name);
   if(branch!==undefined){
    if(!branchOk(branch)||!branchOk(from))throw issue('Use a branch such as main or feature/home.');
    const ref=await api(root+'/git/ref/heads/'+from);
    await api(root+'/git/refs',{ref:'refs/heads/'+branch,sha:ref.object.sha});
    const parent=await Tracking.findById(key(data.full_name,from,req.user));
    if(parent?.sha===ref.object.sha)await Tracking.updateOne({_id:key(data.full_name,branch,req.user)},
      {$set:{sha:parent.sha,hashes:parent.hashes}},{upsert:true});
   }
   const branches=await branchList(api,root);
   await remember(data.full_name,req.user);
   return res.json({repo:data.full_name,private:data.private,branches,
     branch:branch||data.default_branch||'main',empty:!branches.length});
 }
 const rows=await api('/user/repos?per_page=100&sort=updated');
 res.json({repos:rows.filter(r=>r.permissions?.push&&!r.archived&&!r.disabled).map(r=>r.full_name)});
}
export function differences(files,old={}){
 const hashes=Object.fromEntries([...files].map(([path,data])=>[path,digest(data)]));
 const changed=Object.keys(hashes).filter(k=>old[k]!==hashes[k]);
 const deleted=Object.keys(old).filter(k=>!Object.hasOwn(hashes,k));
 return {changed,deleted,hashes};
}
async function headOf(api,root,branch){
 try{return (await api(root+'/git/ref/heads/'+branch)).object.sha;}
 catch(e){
   if(![404,409].includes(e.githubStatus))throw e;
   const meta=await api(root);
   if(meta.default_branch!==branch||(await branchList(api,root)).length)throw conflict();
   return '';
 }
}
async function saveHead(id,sha,hashes){
 await Tracking.updateOne({_id:id},{$set:{sha,hashes:JSON.stringify(hashes)}},{upsert:true});
}
async function treeEntries(api,url,files,changed,deleted){
 const entries=[],blobs=new Map();
 let inline=0;
 // Text may be embedded in the tree request. Only binary and large files need separate blobs.
 for(const file of changed){
  const bytes=files.get(file),entry={path:'blocknest/'+file,type:'blob',mode:'100644'};
  if(bytes.length<900000&&inline+bytes.length<5500000&&isUtf8(bytes)&&!bytes.includes(0)){
    entry.content=bytes.toString('utf8');
    inline+=bytes.length;
  }else{
    const hash=digest(bytes);
    if(!blobs.has(hash)){
      const blob=await api(url+'/blobs',{content:bytes.toString('base64'),encoding:'base64'});
      blobs.set(hash,blob.sha);
    }
    entry.sha=blobs.get(hash);
  }
  entries.push(entry);
 }
 for(const path of deleted)entries.push({path:'blocknest/'+path,type:'blob',mode:'100644',sha:null});
 return entries;
}
const pending=new Set();
export async function git(files,opts,push=false,user){
 const {repo,branch}=opts;
 checkRepo(repo);
 if(!branchOk(branch))throw issue('Choose a valid branch.');
 const id=key(repo,branch,user);
 if(pending.has(id))throw new HttpError(409,'A push is already running for this branch.');
 pending.add(id);
 try{return await sync(await client(user),files,opts,push,id);}
 finally{pending.delete(id);}
}
async function sync(api,files,{repo,branch,message,baseSha,reviewId},push,id){
 const root=checkRepo(repo),url=root+'/git';
 let head=await headOf(api,root,branch);
 const tracked=await Tracking.findById(id);
 if((tracked&&tracked.sha!==head)||(push&&head!==baseSha))throw conflict();
 const old=JSON.parse(tracked?.hashes||'{}');
 const {changed,deleted,hashes}=differences(files,old);
 const review=digest(JSON.stringify([repo,branch,head,message,hashes]));
 if(push&&reviewId!==review)throw new HttpError(409,'These files or the commit message changed. Review again.');
 let parent=head?await api(url+'/commits/'+head):null;
 if(!tracked&&parent){
  const tree=await api(url+'/trees/'+parent.tree.sha);
  if(tree.truncated||tree.tree.some(o=>o.path.toLowerCase()==='blocknest'))throw new HttpError(409,'The blocknest/ directory already exists and is untracked. Choose a clean destination.');
 }
 if(!push)return {changed,deleted,baseSha:head,reviewId:review};
 if(!changed.length&&!deleted.length)return head;
 if(!head){
  if(!files.has('README.md')||await headOf(api,root,branch))throw conflict();
  // GitHub cannot create refs in an empty repository. Seed only its generated README.
  const first=await api(root+'/contents/blocknest/README.md',{message:'Initialize BlockNest website',content:files.get('README.md').toString('base64')},'PUT');
  head=first.commit.sha;
  await saveHead(id,head,{'README.md':hashes['README.md']});
  parent=await api(url+'/commits/'+head);
 }
 const entries=await treeEntries(api,url,files,changed,deleted);
 const tree=await api(url+'/trees',{base_tree:parent.tree.sha,tree:entries});
 const commit=await api(url+'/commits',{message,tree:tree.sha,parents:[head]});
 if(await headOf(api,root,branch)!==head)throw conflict();
 const ref=await api(url+'/refs/heads/'+branch,{sha:commit.sha,force:false},'PATCH');
 if(ref.object?.sha!==commit.sha)throw conflict();
 await saveHead(id,commit.sha,hashes);
 return commit.sha;
}
