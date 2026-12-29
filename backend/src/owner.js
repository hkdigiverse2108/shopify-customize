// Local operator command. Never expose this command through an HTTP endpoint.
import mongoose from 'mongoose';
import { email as address } from './validation/user.js';
import { initApp } from './helper/startup.js';
import { issueTicket,ticketLink } from './helper/recovery.js';

const [action,value]=process.argv.slice(2);
const parsed=address.safeParse(value);
if(!['setup','reset'].includes(action)||!parsed.success){
  console.error('Usage: node src/owner.js setup|reset you@example.com');
  process.exitCode=1;
}else{
  try{
    const config=await initApp();
    const setup=action==='setup';
    const token=await issueTicket(parsed.data,setup);
    if(!token)throw Error('No matching account.');
    console.log('Private single-use link, expires in 15 minutes. Open in your browser and do not share.');
    console.log(ticketLink(config,token,setup));
  }catch(err){
    console.error(['Owner already configured. Use reset instead.','No matching account.'].includes(err.message)?
      err.message:'Could not prepare the link. Check database connectivity and configuration.');
    process.exitCode=1;
  }finally{await mongoose.disconnect();}
}
