import {CompanyAccess} from './features/CompanyAccess/CompanyAccess';
import {Settings} from 'lucide-react';
import {createRoot} from 'react-dom/client';
import {useState,useEffect} from 'react';
import {LayoutDashboard,ShoppingBag,Package,Users,Boxes,CreditCard,ArrowUpRight,Store,LogOut,Menu,X,Truck,ClipboardList} from 'lucide-react';
import {Management} from './features/store/Management/Management';
import {Products} from './features/store/Products/Products';
import {request} from './services/api';
import './styles/tokens.css';
import './styles/base.css';
import './styles/dashboard.css';

const pages=[
 ['Overview',LayoutDashboard],['Orders',ShoppingBag],['Placed',ClipboardList],['Shipped',Truck],
 ['Products',Package],['Customers',Users],['Low stock',Boxes],['Payments',CreditCard],['Team and domain',Settings]
];
const path=label=>label.toLowerCase().replaceAll(' ','-');
const read=()=>pages.find(([label])=>'#'+path(label)===location.hash)?.[0]||'Overview';
const expire=()=>location.replace('/admin/login');

function Dashboard(){
 const [selected,select]=useState(read),[user,set]=useState(),[error,fail]=useState('');
 const canManage=user?.role==='superadmin';
 const tab=selected==='Team and domain'&&!canManage?'Overview':selected;
 const [drawer,toggle]=useState(false);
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
 if(!user)return <p className="loading">{error||'Opening store…'}</p>;
 return <div className="adminShell">
   {drawer&&<button aria-label="Dismiss sidebar" className="shade" onClick={()=>toggle(false)}/>}
   <aside className="side" data-open={drawer}>
    <div className="identity"><span><Store size={20}/></span><div><strong title={user.website}>{user.website}</strong><small>{canManage?'Super admin':'Subadmin'}</small></div></div>
    <nav aria-label="Store management">{pages.filter(([name])=>canManage||name!=='Team and domain').map(([label,Icon])=>
     <a key={label} href={'#'+path(label)} onClick={()=>toggle(false)}
       data-child={['Placed','Shipped'].includes(label)} aria-current={label===tab?'page':undefined}>
       <Icon size={17}/>{label==='Placed'?'Orders placed':label==='Shipped'?'Orders shipped':label}
     </a>)}</nav>
    <div className="operator"><b>{user.name}</b><small>{user.email}</small>
      <button onClick={signOut}><LogOut size={16}/>Sign out</button></div>
   </aside>
   <section className="workspace">
     <header className="heading">
      <button aria-label="Toggle sidebar" onClick={()=>toggle(!drawer)}>{drawer?<X/>:<Menu/>}</button>
      <div><span>Store management</span><h1>{tab==='Placed'?'Orders placed':tab==='Shipped'?'Orders shipped':tab}</h1></div>
      {user.storeLink?<a href={user.storeLink} target="_blank" rel="noopener">{user.storeLink==='/'?'View store':'View preview'} <ArrowUpRight size={16}/></a>:<small>{canManage?'No published storefront yet':'Storefront unpublished'}</small>}
     </header>
     {error&&<p role="alert">{error}</p>}
     {tab==='Team and domain'&&canManage?<CompanyAccess call={data=>request('admin/company',data)}/>:tab==='Products'?<Products user={user} onExpire={expire}/>:<Management key={tab} user={user} onExpire={expire} section={tab}/>}
   </section>
 </div>;
}
createRoot(document.querySelector('#root')).render(<Dashboard/>);
