import {createRoot} from 'react-dom/client';
import {useState,useEffect} from 'react';
import {LayoutDashboard,ShoppingBag,Package,Users,Boxes,CreditCard,ArrowUpRight,Store,LogOut,Menu,X,Truck,ClipboardList,KeyRound,Eye,EyeOff} from 'lucide-react';
import {Management} from './features/store/Management/Management';
import {Products} from './features/store/Products/Products';
import {Modal} from './components/common/Modal/Modal';
import {Input} from './components/common/Input/Input';
import {Button} from './components/common/Button/Button';
import {request} from './services/api';
import './styles/tokens.css';
import './styles/base.css';
import './styles/dashboard.css';

const pages=[
 ['Overview',LayoutDashboard],['Orders',ShoppingBag],['Placed',ClipboardList],['Shipped',Truck],
 ['Products',Package],['Customers',Users],['Low stock',Boxes],['Payments',CreditCard]
];
const path=label=>label.toLowerCase().replaceAll(' ','-');
const read=()=>pages.find(([label])=>'#'+path(label)===location.hash)?.[0]||'Overview';
const expire=()=>location.replace('/admin/login');

function Dashboard(){
 const [tab,select]=useState(read),[user,set]=useState(),[error,fail]=useState('');
 const [drawer,toggle]=useState(false);
 const [pwOpen,setPwOpen]=useState(false),[curPw,setCurPw]=useState(''),[newPw,setNewPw]=useState(''),[showCur,setShowCur]=useState(false),[showNew,setShowNew]=useState(false),[pwBusy,setPwBusy]=useState(false),[pwMsg,setPwMsg]=useState('');
 useEffect(()=>{
   function change(){select(read());toggle(false);}
   window.addEventListener('hashchange',change);
   const controller=new AbortController();
   request('admin/me',undefined,{signal:controller.signal}).then(set).catch(e=>e.status===401?expire():fail(e.message));
   return ()=>{controller.abort();window.removeEventListener('hashchange',change);};
 },[]);
 useEffect(()=>{if(user)document.title=tab+' · '+user.website;},[user,tab]);
 async function signOut(){
   try{await request('admin/logout',{});expire();}
   catch(e){if(e.status===401)expire();else fail(e.message);}
 }
 async function savePassword(e){
   e.preventDefault();
   setPwBusy(true);setPwMsg('');
   try{
     await request('admin/password',{currentPassword:curPw,newPassword:newPw});
     setCurPw('');setNewPw('');setPwOpen(false);
   }catch(err){setPwMsg(err.message||'Could not update password.');}
   finally{setPwBusy(false);}
 }
 if(!user)return <p className="loading">{error||'Opening store…'}</p>;
 return <div className="adminShell">
   {drawer&&<button aria-label="Dismiss sidebar" className="shade" onClick={()=>toggle(false)}/>}
   <aside className="side" data-open={drawer}>
    <div className="identity"><span><Store size={20}/></span><div><strong title={user.website}>{user.website}</strong><small>Store admin</small></div></div>
    <nav aria-label="Store management">{pages.map(([label,Icon])=>
     <a key={label} href={'#'+path(label)} onClick={()=>toggle(false)}
       data-child={['Placed','Shipped'].includes(label)} aria-current={label===tab?'page':undefined}>
       <Icon size={17}/>{label==='Placed'?'Orders placed':label==='Shipped'?'Orders shipped':label}
     </a>)}</nav>
    <div className="operator"><b>{user.name}</b><small>{user.email}</small>
      <button onClick={()=>{setPwMsg('');setCurPw('');setNewPw('');setPwOpen(true);}}><KeyRound size={16}/>Change password</button>
      <button onClick={signOut}><LogOut size={16}/>Sign out</button></div>
   </aside>
   {pwOpen&&<Modal title="Change password" close={()=>!pwBusy&&setPwOpen(false)}>
     <form onSubmit={savePassword} style={{display:'grid',gap:'14px'}}>
       <Input name="curPw" label="Current password" type={showCur?'text':'password'} value={curPw} onChange={e=>setCurPw(e.target.value)} required>
         <button type="button" onClick={()=>setShowCur(v=>!v)} style={{border:0,background:'transparent',cursor:'pointer',display:'grid',placeItems:'center'}} aria-label={showCur?'Hide':'Show'}>{showCur?<EyeOff size={16}/>:<Eye size={16}/>}</button>
       </Input>
       <Input name="newPw" label="New password" type={showNew?'text':'password'} value={newPw} onChange={e=>setNewPw(e.target.value)} minLength={6} required>
         <button type="button" onClick={()=>setShowNew(v=>!v)} style={{border:0,background:'transparent',cursor:'pointer',display:'grid',placeItems:'center'}} aria-label={showNew?'Hide':'Show'}>{showNew?<EyeOff size={16}/>:<Eye size={16}/>}</button>
       </Input>
       {pwMsg&&<p role="alert" style={{color:'var(--issue)',margin:0,fontSize:'.875rem'}}>{pwMsg}</p>}
       <Button type="submit" disabled={pwBusy}>{pwBusy?'Updating…':'Update password'}</Button>
     </form>
   </Modal>}
   <section className="workspace">
     <header className="heading">
      <button aria-label="Toggle sidebar" onClick={()=>toggle(!drawer)}>{drawer?<X/>:<Menu/>}</button>
      <div><span>Store management</span><h1>{tab==='Placed'?'Orders placed':tab==='Shipped'?'Orders shipped':tab}</h1></div>
      <a href="/" target="_blank" rel="noopener">View store <ArrowUpRight size={16}/></a>
     </header>
     {error&&<p role="alert">{error}</p>}
     {tab==='Products'?<Products user={user} onExpire={expire}/>:<Management key={tab} user={user} onExpire={expire} section={tab}/>}
   </section>
 </div>;
}
createRoot(document.querySelector('#root')).render(<Dashboard/>);
