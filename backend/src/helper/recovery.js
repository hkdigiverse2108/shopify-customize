import { randomBytes, createHash } from 'node:crypto';
import { User, Session } from '../database/index.js';
import { hashPassword, HttpError } from '../common/index.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const lifetime = 15 * 60_000;

// Only the server operator can issue an owner setup ticket. Public recovery
// cannot create a setup ticket or turn a customer into an owner.
export async function issueTicket(email,setup=false) {
  const token=randomBytes(32).toString('base64url');
  const kind=setup?'setup':'reset';
  const update={$set:{[kind+'Digest']:digest(token),[kind+'Until']:new Date(Date.now()+lifetime)}};
  if(setup){
    if(await User.exists({role:'owner'}))throw Error('Owner already configured. Use reset instead.');
    update.$setOnInsert={name:'Store owner',passwordHash:await hashPassword(randomBytes(40).toString('hex'))};
  }
  const user=await User.findOneAndUpdate({email,scope:null},update,{upsert:setup,returnDocument:'after'});
  return user?token:null;
}

export function ticketLink(config,token,setup=false){
  return config.publicUrl+'/#'+(setup?'setup':'reset')+'='+token;
}

export async function consumeTicket({token,password,setup}){
  const kind=setup?'setup':'reset';
  const invalid=new HttpError(400,'This link is invalid or expired. Request another link.');
  const match={[kind+'Digest']:digest(token)};
  if(!await User.exists(match))throw invalid;
  const passwordHash=await hashPassword(password);
  let user;
  try{
    user=await User.findOneAndUpdate({...match,[kind+'Until']:{$gt:new Date()}},{
      $set:{passwordHash,...(setup?{role:'owner'}:{})},
      $inc:{credentialVersion:1},
      $unset:{resetDigest:1,resetUntil:1,...(setup?{setupDigest:1,setupUntil:1}:{})}
    },{returnDocument:'after'});
  }catch(err){
    if(err.code===11000)throw new HttpError(409,'A store owner has already been configured.');
    throw err;
  }
  if(!user)throw invalid;
  await Session.deleteMany({user:user._id,credentialVersion:{$ne:user.credentialVersion}});
}

export async function mailRecovery(config,email){
  const token=await issueTicket(email);
  if(!token)return;
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Bearer '+config.mailKey,'Content-Type':'application/json'},
    body:JSON.stringify({from:config.mailFrom,to:[email],subject:'Reset your BlockNest password',
      text:'Use this private link within 15 minutes to set a new password.\n\n'+ticketLink(config,token)+
        '\n\nIf you did not request this, ignore this email.'})
  });
  if(!response.ok)throw Error('Recovery email unavailable');
}
