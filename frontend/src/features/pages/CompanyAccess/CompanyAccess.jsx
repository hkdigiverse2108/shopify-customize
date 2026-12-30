// Shared company controls for the standalone admin and the builder.
import {useEffect,useState} from 'react';
import {Globe,Users,Copy} from 'lucide-react';
import styles from './CompanyAccess.module.css';

export function CompanyAccess({call,onChange}){
 const [site,set]=useState(),[busy,wait]=useState(false),[error,fail]=useState(''),[notice,tell]=useState(''),[reset,choose]=useState(null);
 async function run(action,message){
   if(busy)return;
   wait(true);fail('');tell('');
   try{
     const next=await call(action);
     set(next);tell(message);choose(null);
     if(action)onChange?.(next);
     return true;
   }catch(e){fail(Object.values(e.fields||{})[0]||e.message);return false;}
   finally{wait(false);}
 }
 useEffect(()=>{run(undefined,'');},[]);
 async function submit(event){
   event.preventDefault();
   const form=event.currentTarget;
   const values=Object.fromEntries(new FormData(form));
   const action=form.dataset.action;
   if(reset&&action==='reset')values.id=reset._id;
   if(await run({...values,action},action==='domain'?'DNS instructions are ready.':action==='add'?'Subadmin created for this website.':'Password changed. Previous sessions have expired.'))form.reset();
 }
 async function copy(){
   try{await navigator.clipboard.writeText(site.admin);tell('Admin link copied.');}catch{fail('Select and copy the link manually.');}
 }
 return <div className={styles.access}>
  {error&&<p role="alert">{error}</p>}
  {notice&&<p role="status">{notice}</p>}
  {!site?busy?<p>Opening website…</p>:<button onClick={()=>run(undefined,'')}>Retry</button>:
  <fieldset disabled={busy}>
   <section>
    <h3><Users size={17}/> Subadmins <small>{site.members.length}</small></h3>
    <p>Share this login link with the people managing {site.name}. They can manage products, orders, customers and payments for this website only.</p>
    <div className={styles.link}><a href={site.admin} target="_blank" rel="noopener noreferrer">{site.admin}</a><button title="Copy admin link" aria-label="Copy admin link" onClick={copy}><Copy size={15}/></button></div>
    {site.members.map(m=><div className={styles.person} key={m._id}>
     <div><strong>{m.name}</strong><small>{m.email}</small></div>
     <button onClick={()=>choose(m)}>Reset password</button>
     <button className={styles.remove} onClick={()=>confirm('Remove '+m.email+' from '+site.name+' and end their sessions?')&&run({action:'remove',id:m._id},'Access revoked.')}>Remove</button>
    </div>)}
    <form key={reset?._id||'new'} data-action={reset?'reset':'add'} onSubmit={submit} autoComplete="off">
     {reset?<b>New password for {reset.email}</b>:<>
      <label>Full name<input required name="name" minLength={2} maxLength={60}/></label>
      <label>Email address<input required name="email" type="email" maxLength={254}/></label>
     </>}
     <label>Password<input required name="password" autoComplete="new-password" type="password" minLength={12} maxLength={128} placeholder="12+ characters"/></label>
     <div className={styles.actions}><button type="submit">{reset?'Save password':'Create subadmin'}</button>
     {reset&&<button type="button" onClick={()=>choose(null)}>Cancel</button>}</div>
    </form>
   </section>
   <section>
    <h3><Globe size={17}/> Custom domain</h3>
    <p>{site.domain?'Verified · '+site.domain:'Use your own hostname.'} Point the hostname to your deployed store and configure HTTPS before verifying.</p>
    <form data-action="domain" onSubmit={submit}>
     <label>Domain name<input required name="domain" placeholder="enginor.com" maxLength={253}/></label>
     <button type="submit">Save domain</button>
    </form>
    {site.pending&&<div className={styles.dns}>
     <b>Waiting for DNS verification</b>
     <p>Add a TXT record for <code>_blocknest.{site.pending}</code> with this value</p>
     <code>{site.token}</code>
     <p>After verification, Store admin opens https://{site.pending}/admin. Verification checks ownership only.</p>
     <button onClick={()=>run({action:'verify'},'Domain verified. The admin link is updated.')}>Verify DNS</button>
    </div>}
    {(site.pending||site.domain)&&<div className={styles.actions}>
     <a href={site.local} target="_blank" rel="noopener noreferrer">Local admin</a>
     <button className={styles.remove} onClick={()=>confirm('Remove active and pending domains for this store?')&&run({action:'disconnect'},'Domain disconnected.')}>Disconnect domain</button>
    </div>}
   </section>
  </fieldset>}
 </div>;
}
