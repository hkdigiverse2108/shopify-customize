import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Store,LockKeyhole,Mail,ArrowRight} from 'lucide-react';
import {Input} from './components/common/Input/Input';
import {Button} from './components/common/Button/Button';
import {request} from './services/api';
import './styles/tokens.css';
import './styles/base.css';
import './styles/login.css';

function OwnerLogin(){
 const [busy,wait]=useState(false),[error,fail]=useState('');
 const [name,show]=useState('');
 useEffect(()=>{fetch('/admin/brand.json').then(r=>r.json()).then(info=>{show(info.name);document.title=info.name+' · Store admin';}).catch(()=>{});},[]);
 async function submit(event){
  event.preventDefault();
  if(busy)return;
  const credentials=Object.fromEntries(new FormData(event.currentTarget));
  wait(true);fail('');
  try{await request('owner-login',credentials);location.replace(location.search==='?local=1'?'/admin?local=1':'/admin');}
  catch(e){fail(e.message);wait(false);}
 }
 return <main className="loginPage">
   <form className="ownerLogin" onSubmit={submit}>
     <span className="storeMark"><Store size={25}/></span>
     <div><h1>{name||"Store admin"}</h1><p>Sign in with the owner or subadmin account assigned to this store.</p></div>
     {error&&<p role="alert">{error}</p>}
     <Input name="email" icon={Mail} type="email" autoComplete="username" label="Email address" maxLength={254} required/>
     <Input name="password" icon={LockKeyhole} type="password" autoComplete="current-password" label="Password" maxLength={128} required/>
     <Button type="submit" disabled={busy}>{busy?'Signing in…':'Sign in'}<ArrowRight size={17}/></Button>
     <a href="/">Return to website</a>
   </form>
 </main>;
}
createRoot(document.querySelector('#root')).render(<OwnerLogin/>);
