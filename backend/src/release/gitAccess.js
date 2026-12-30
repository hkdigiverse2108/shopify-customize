import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
import {model,Schema} from 'mongoose';
import {HttpError} from '../common/index.js';
import {digest} from './compile.js';

const Account=model('GitAccount',new Schema({
 _id:String,state:String,until:Date,verifier:String,token:String,login:String,method:String,repos:[String]
}));
const env=process.env;
export const accountKey=user=>user.role==='owner'?'owner':String(user._id);
const callback=req=>req.app.locals.config.publicUrl+'/api/github/callback';
const hasKey=()=>/^[a-f0-9]{64}$/i.test(env.GITHUB_TOKEN_KEY||'');
const ready=()=>!!env.GITHUB_CLIENT_ID&&!!env.GITHUB_CLIENT_SECRET&&hasKey();
const key=()=>Buffer.from(env.GITHUB_TOKEN_KEY,'hex');
const issue=message=>new HttpError(422,message);
function encrypt(token){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv);
 const data=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64');
}
function decrypt(text){
 try{
  const buf=Buffer.from(text,'base64');
  const c=createDecipheriv('aes-256-gcm',key(),buf.subarray(0,12));
  c.setAuthTag(buf.subarray(12,28));
  return Buffer.concat([c.update(buf.subarray(28)),c.final()]).toString('utf8');
 }catch{throw issue('GitHub key changed. Connect the account again.');}
}
export async function connection(user){
 const keyId=accountKey(user);
 const saved=await Account.findById(keyId);
 return {configured:ready(),terminal:hasKey()&&env.BN_LOOPBACK==='1',login:hasKey()&&saved?.token?saved.login:'',
 method:saved?.method||'',repos:saved?.repos||[],production:env.PRODUCTION_BRANCH||'main'};
}
export async function disconnect(req,res){
 const keyId=accountKey(req.user);
 await Account.deleteOne({_id:keyId});
 res.sendStatus(204);
}
export async function remember(repo,user){
 const keyId=accountKey(user);
 await Account.updateOne({_id:keyId},{$addToSet:{repos:repo}});
}
async function request(token,path,body,method='POST'){
 let r;
 try{
   r=await fetch('https://api.github.com'+path,{method:body?method:'GET',body:body&&JSON.stringify(body),
    headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'BlockNest-Studio'},
    redirect:'error',signal:AbortSignal.timeout(50000)});
 }catch{throw new HttpError(502,'GitHub could not be reached. Check the connection before retrying.');}
 if(!r.ok){
   const details={
     401:'GitHub sign-in expired. Disconnect and connect again.',
     403:'GitHub denied this action. Check repository permissions and API limits.',
     404:'Repository or branch unavailable. Check the URL and grant access to this repository.',
     409:'The GitHub branch changed or has no commits. Refresh the repository and review again.',
     422:'GitHub rejected this change. Check the branch name, branch protection and current commit.',
     429:'GitHub rate limit reached. Wait and try again.'
   };
   const error=new HttpError([409,422].includes(r.status)?409:502,details[r.status]||'GitHub returned '+r.status+'. Try again later.');
   error.githubStatus=r.status;
   throw error;
 }
 return r.json();
}
export async function client(user){
 const keyId=accountKey(user);
 const c=await Account.findById(keyId);
 if(!hasKey()||!c?.token)throw issue('Connect GitHub first.');
 const token=decrypt(c.token);
 return (...args)=>request(token,...args);
}
export async function saveAccess(token,method,keyId){
 if(!keyId)throw issue('Choose your BlockNest account first.');
 if(!hasKey())throw issue('Configure a 32-byte token encryption key first.');
 const {login}=await request(token,'/user');
 if(!login)throw issue('GitHub did not identify this account.');
 const old=await Account.findById(keyId);
 await Account.updateOne({_id:keyId},{$set:{token:encrypt(token),login,method,repos:old?.login===login?old.repos:[]},
   $unset:{state:1,until:1,verifier:1}},{upsert:true});
 return login;
}
export async function connect(req,res){
 const keyId=accountKey(req.user);
 if(!ready())throw issue('Configure a GitHub App or use connect-github.bat.');
 const state=randomBytes(32).toString('hex'),verifier=randomBytes(48).toString('base64url');
 await Account.updateOne({_id:keyId},{$set:{state:digest(state),verifier:encrypt(verifier),until:new Date(Date.now()+600000)}},{upsert:true});
 res.cookie('bn_connect',state,{sameSite:'lax',httpOnly:true,secure:req.app.locals.config.secure,path:'/api/github/callback',maxAge:600000});
 const params=new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,redirect_uri:callback(req),state,
   code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
 res.json({url:'https://github.com/login/oauth/authorize?'+params});
}
export async function oauth(req,res){
 const {code,state}=req.query;
 if(!ready()||typeof code!=='string'||typeof state!=='string'||state!==req.cookies.bn_connect)throw issue('Connection expired or cancelled.');
 const entry=await Account.findOneAndUpdate({state:digest(state),until:{$gt:new Date()}},{$unset:{state:1,verifier:1}});
 if(!entry)throw issue('Invalid connection attempt.');
 res.clearCookie('bn_connect',{path:'/api/github/callback'});
 const exchange=await fetch('https://github.com/login/oauth/access_token',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
  headers:{Accept:'application/json','Content-Type':'application/json'},
  body:JSON.stringify({code,client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,
   code_verifier:decrypt(entry.verifier),redirect_uri:callback(req)})});
 const {access_token:token}=await exchange.json();
 if(!token)throw issue('GitHub did not authorize this connection.');
 await saveAccess(token,'app',entry._id);
 res.set('Referrer-Policy','no-referrer').type('html').send('<p>GitHub connected. Return to BlockNest and select Refresh.</p>');
}
