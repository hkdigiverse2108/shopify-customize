import {useEffect,useState} from 'react';
import {useEditor} from '../../../context/EditorContext';
import {customToEditablePage} from '../../../services/imports';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import styles from './Bindings.module.css';

export function Bindings({node}){
 const {canvas,documents,openAdmin,notify}=useEditor();
 const attrs=Object.fromEntries(node.attrs);
 const send=(key,value)=>canvas.dispatch('bind',{key,value,id:node.id});
 const [items,set]=useState([]),[index,pick]=useState(0),[value,edit]=useState(''),[msg,show]=useState('');
 const [extra,change]=useState({}),[converting,setConverting]=useState(false);
 const custom=attrs['data-custom'];
 const load=()=>documents.api('admin/products').then(r=>set(r.items.filter(p=>p.published))).catch(e=>show(e.message));
 useEffect(()=>{if(!custom)load();},[]);
 const p=items.find(p=>p._id===attrs['data-product'])||items[0],size=p?.variants[index];
 useEffect(()=>{edit(size?String(size.pricePaise/100):'');},[size]);
 async function save(){
   const price=Math.round(Number(value)*100);
   if(!/^\d+(\.\d{1,2})?$/.test(value)||price<1||price>100000000)return show('Enter a positive INR price, up to two decimals.');
   if(!confirm('Live data: applies immediately\n'+p.name+' · '+size.label+' · ₹'+size.pricePaise/100+' → ₹'+price/100+'?'))return;
   const {name,slug,description,published,images,revision}=p;
   const variants=p.variants.map((v,i)=>i===index?{...v,pricePaise:price}:v);
   try{
    await documents.api('admin/products/'+p._id,'PUT',{name,slug,description,published,images,revision,variants});
    show('Live price updated.');await load();
   }catch(e){show(e.message);}
 }
 async function convertToEditable(){
   setConverting(true);show('');
   try{
    const data=await documents.api('admin/custom/'+custom);
    const props=JSON.parse(attrs['data-props']||'{}');
    const base=canvas.dispatch('source');
    const {html,css}=await customToEditablePage(documents.api,data.code,props,base.html);
    const result=canvas.dispatch('applySource',{...base,mode:'page',source:html,css});
    if(result!==true)throw Error(result);
    notify?.('Converted to editable blocks. Click any button, text, or image to edit!');
   }catch(e){
    show(e.message||'Could not convert to editable blocks.');
   }finally{
    setConverting(false);
   }
 }
 if(custom){
   let props={};try{props=JSON.parse(attrs['data-props']||'{}');}catch{}
   return <div className={styles.group}><b>Custom Block · props only</b>
    <Button variant="secondary" disabled={converting} onClick={convertToEditable}>{converting?'Converting…':'Convert to Editable Blocks (Drag & Drop)'}</Button>
    {msg&&<p>{msg}</p>}
    {Object.entries(props).map(([k,v])=><Input key={k} name={'prop-'+k} label={k} value={extra[k]??String(v)} onChange={e=>change({...extra,[k]:e.target.value})}/>)}
    <Button onClick={()=>{for(const [k,v] of Object.entries(extra))props[k]=typeof props[k]==='number'?Number(v):typeof props[k]==='boolean'?v==='true':v;send('props',JSON.stringify(props));}}>Apply props</Button></div>;
 }
 return <div className={styles.group}>
   <b>Store · {attrs['data-store']}</b>
   <label>Action color <input type="color" value={attrs['data-accent']||'#286451'} onChange={e=>send('accent',e.target.value)}/></label>
   {items.length>0&&!['cart','checkout'].includes(attrs['data-store'])&&<>
     <label>Product<select value={p?._id} onChange={e=>{pick(0);send('product',e.target.value);}}>
       {items.map(item=><option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
     <strong>Live data: applies immediately</strong>
     <select aria-label="Size" value={index} onChange={e=>pick(+e.target.value)}>{p.variants.map((v,i)=><option value={i} key={v._id}>{v.label} · {v.stock} units</option>)}</select>
     <Input label="Price (₹)" name="livePrice" value={value} onChange={e=>edit(e.target.value)}/>
     <Button onClick={save} disabled={!size}>Update live price</Button>
   </>}
   <Button variant="secondary" onClick={()=>openAdmin('products')}>Manage products ↗</Button>{msg&&<p>{msg}</p>}
 </div>;
}
