import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Store,LockKeyhole,Mail,ArrowRight,Eye,EyeOff} from 'lucide-react';
import {Input} from './components/common/Input/Input';
import {Button} from './components/common/Button/Button';
import {request} from './services/api';
import './styles/tokens.css';
import './styles/base.css';
import './styles/login.css';

function OwnerLogin(){
 const [busy,wait]=useState(false),[error,fail]=useState(''),[showPass,setShowPass]=useState(false);
 const brand=document.querySelector('meta[name="bn-brand"]')?.content||'Store admin';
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
     <div><h1>{brand}</h1><p>Store admin · Sign in with the BlockNest account that created this website.</p></div>
     {error&&<p role="alert">{error}</p>}
     <Input name="email" icon={Mail} type="email" autoComplete="username" label="Email address" maxLength={254} required/>
     <Input name="password" icon={LockKeyhole} type={showPass?'text':'password'} autoComplete="current-password" label="Password" maxLength={128} required>
       <button type="button" className="eyeBtn" aria-label={showPass?'Hide password':'Show password'} onClick={()=>setShowPass(v=>!v)}>
         {showPass?<EyeOff size={17}/>:<Eye size={17}/>}
       </button>
     </Input>
     <Button type="submit" disabled={busy}>{busy?'Signing in…':'Sign in'}<ArrowRight size={17}/></Button>
     <a href="/">Return to website</a>
   </form>
 </main>;
}
createRoot(document.querySelector('#root')).render(<OwnerLogin/>);
