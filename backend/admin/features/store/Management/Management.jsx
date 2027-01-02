import {useState,useCallback,useEffect,useMemo} from 'react';
import {Package,ArrowUpRight,WalletCards,UsersRound,ShoppingBag,RefreshCw,Download} from 'lucide-react';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import {Modal} from '../../../components/common/Modal/Modal';
import {management,csv} from '../../../services/commerce';
import {money} from '../../../services/products';
import style from './Management.module.css';

const date=d=>new Date(d).toLocaleString('en-IN');
const filters=['pending','paid','packed','shipped','delivered','cancelled','refunded','review','failed','due','expired'];
function PaymentSettings({data,save}){
 const [cod,setCod]=useState(data.preferences.cod),[online,setOnline]=useState(data.preferences.razorpay);
 const [fee,edit]=useState(String(data.preferences.fee/100));
 const valid=!fee||(/^\d+(\.\d{1,2})?$/.test(fee)&&Number(fee)<=100000);
 return <div className={style.settings}>
   <h3>Checkout methods</h3>
   <label><input type="checkbox" checked={online} disabled={!data.ready&&!online} onChange={e=>setOnline(e.target.checked)}/> Razorpay · Test mode</label>
   {!data.ready&&<p>Add test credentials and a webhook secret to enable Razorpay.</p>}
   <label><input type="checkbox" checked={cod} onChange={e=>setCod(e.target.checked)}/> Cash on delivery</label>
   <Input name="codfee" label="COD extra charge (₹)" placeholder="0" value={fee} inputMode="decimal" onChange={e=>edit(e.target.value)} error={valid?'':'Enter ₹0 to ₹1,00,000 with up to two decimals.'}/>
   {!cod&&!online&&<p>Payments unavailable · Both methods are disabled.</p>}
   <Button disabled={!valid} onClick={()=>save({cod,razorpay:online,revision:data.preferences.revision,fee:Math.round(Number(fee)*100)})}>Save payment settings</Button>
 </div>;
}
export function Management({user,onExpire,section}){
 const api=useMemo(()=>management(user.id,onExpire),[user.id,onExpire]);
 const [data,set]=useState(null),[error,fail]=useState(''),[message,notify]=useState('');
 const tab=['Overview','Placed','Shipped'].includes(section)?'Orders':section;
 const [query,search]=useState(''),[filter,choose]=useState(section==='Shipped'?'shipped':section==='Placed'?'placed':''),[opened,open]=useState('');
 const reload=useCallback(async()=>{try{set(await api.load());fail('');}catch(e){fail(e.message);}},[api]);
 useEffect(()=>{
   reload();
   const stream=new EventSource('/api/store/events');
   stream.onmessage=event=>{if(event.data!=='sync')reload();};
   const t=setInterval(reload,20000);
   return ()=>{stream.close();clearInterval(t);};
 },[reload]);
 async function save(fn,text){
   try{await fn();notify(text);await reload();}catch(e){notify('');fail(e.message);}
 }
 if(!data)return <p role="status">{error||'Loading store…'}</p>;
 const shown=data.orders.filter(o=>(!filter||(filter==='placed'?['pending','paid'].includes(o.status):[o.status,o.payment].includes(filter)))&&
   [o.number,o.source,o.buyerInfo.name,o.buyerInfo.email,o.buyerInfo.phone,...o.lines.map(l=>l.name)].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
 const order=data.orders.find(o=>o.number===opened);
 const people=new Map(data.people.map(p=>[p._id,{...p,orders:[]}]));
 for(const o of data.orders){
   const key=o.customerId||'guest-'+o.buyerInfo.email;
   if(!people.has(key))people.set(key,{...o.buyerInfo,orders:[]});
   people.get(key).orders.push(o);
 }
 return <section className={style.panel}>
   {section==='Overview'&&<div className={style.metrics}>{[[ShoppingBag,'Orders',data.orders.length],[WalletCards,'Collected revenue',money(data.revenue)],
   [UsersRound,'Customers',people.size],[Package,'Low stock sizes',data.low.length]].map(([Icon,label,value])=>
   <article key={label}><Icon size={18}/>{label}<strong>{value}</strong></article>)}</div>}
   <div className={style.card}>
    <nav><b>{section==='Overview'?'Recent orders':tab==='Orders'?shown.length+(shown.length===1?' order':' orders'):section==='Payments'?'Checkout settings':section}</b>
    {section==='Overview'&&<a href="#orders">All orders ↗</a>}
        <button title="Refresh" aria-label="Refresh" onClick={reload}><RefreshCw size={15}/></button></nav>
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    {tab==='Orders'&&<>
     {section!=='Overview'&&<div className={style.tools}>
      <Input name="ordersearch" aria-label="Search orders" placeholder="Order, email, product, phone or domain" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Order status" value={filter} onChange={e=>choose(e.target.value)}><option value="">All statuses</option><option value="placed">Newly placed</option>{filters.map(f=><option key={f}>{f}</option>)}</select>
      <Button variant="secondary" onClick={()=>csv(shown)}><Download size={15}/> CSV</Button>
     </div>}
     {!shown.length&&<p>No orders to show. Orders matching your filters will appear here.</p>}
     {(section==='Overview'?shown.slice(0,6):shown).map(o=><button key={o.number} className={style.row} onClick={()=>open(o.number)}>
       <span><b>{o.buyerInfo.name}</b><small>{o.number}</small></span>
       <span>{date(o.createdAt)}<small title={o.source}>{o.source?.startsWith('draft-')?'Browser preview':o.source}</small></span><span>{o.method.toUpperCase()} · {o.payment}</span>
       <b>{money(o.total)}</b><span><em data-state={o.status}>{o.status==='pending'?'Placed':o.status}</em> ↗</span></button>)}
    </>}
    {tab==='Customers'&&(!people.size?<p>Customer accounts and guest orders will appear here.</p>:
      [...people.values()].map((p,i)=><details key={i}><summary>{p.name} · {p.email} · {p.orders.length} orders</summary>
       {p.orders.map(o=><button key={o.number} className={style.row} onClick={()=>open(o.number)}>{o.number} · {date(o.createdAt)} · {money(o.total)} ↗</button>)}</details>))}
    {tab==='Low stock'&&(!data.low.length?<p>No sizes at or below five units.</p>:data.low.map((v,i)=><p key={i}>{v.name} · {v.size} · <b>{v.stock} left</b></p>))}
    {tab==='Payments'&&<PaymentSettings key={data.preferences.revision} data={data} save={body=>save(()=>api.payments(body),'Checkout settings updated.')}/>}
   </div>
   {order&&<Modal title={order.number} close={()=>open('')}>
     <div className={style.detail}>
       <b>{order.website} · {order.source}</b><span>{date(order.createdAt)}</span>
       <p>{order.buyerInfo.name}<br/>{order.buyerInfo.email} · {order.buyerInfo.phone}<br/>{order.buyerInfo.address}, {order.buyerInfo.city} {order.buyerInfo.pin}</p>
       {order.lines.map(l=><b key={l.variant}>{l.name} · {l.size} · {l.qty} × {money(l.unit)}</b>)}
       <span>Subtotal {money(order.subtotal)} · COD fee {money(order.charge)}</span>
       <h3>{money(order.total)} · {order.method.toUpperCase()} · {order.payment}</h3>
       {order.paymentId&&<small>{order.paymentId}</small>}
       {order.history.map((h,i)=><span key={i}>{date(h.date)} · {h.state}</span>)}
       {error&&<span role="alert">{error}</span>}
       {order.options.map(status=><Button key={status} variant="secondary" onClick={()=>{
        if(confirm(status==='refunded'?'Confirm that the cash refund has already been paid.':'Mark this order '+status+'?'))save(()=>api.update(order,status),'Status updated.');
       }}>Mark {status}</Button>)}
     </div>
   </Modal>}
 </section>;
}
