import {useState} from 'react';
import {Plus,X} from 'lucide-react';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import {Modal} from '../../../components/common/Modal/Modal';
import {photo} from '../../../services/products';
import styles from './ProductForm.module.css';

const slugify=value=>value.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,90).replace(/^-|-$/g,'');
const blank=()=>({label:'',price:'',stock:'0'});
const clean=value=>value.trim()&&!/[<>\x00-\x1f]/.test(value);
export function ProductForm({item,api,saved,close}){
  const [name,setName]=useState(item.name||''),[slug,setSlug]=useState(item.slug??null);
  const [description,describe]=useState(item.description||''),[published,publish]=useState(item.published||false);
  const [images,setImages]=useState(item.images||[]),[media,setMedia]=useState(null);
  const [rows,setRows]=useState(item.variants?.map(v=>({_id:v._id,label:v.label,price:String(v.pricePaise/100),stock:String(v.stock)}))||[blank()]);
  const [busy,wait]=useState(false),[error,fail]=useState('');
  const dismiss=()=>{if(!busy)close();};
  function change(i,key,value){setRows(old=>old.map((v,j)=>j===i?{...v,[key]:value}:v));}
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    fail('');
    try{
      const path=slug??slugify(name);
      if(!clean(name)||!path||slugify(path)!==path||/[<>]/.test(description))throw Error('Choose a name, plain text description and a URL like aloe-face-wash.');
      const variants=rows.map(({_id,label,price,stock})=>{
        if(!clean(label)||!/^\d+(\.\d{1,2})?$/.test(price)||Number(price)<0.01||Number(price)>1000000||
          !/^\d+$/.test(stock)||Number(stock)>1000000)throw Error('Each size needs a label, a price from ₹0.01 to ₹10,00,000 and a whole stock count up to 10,00,000.');
        return {_id,label:label.trim(),pricePaise:Math.round(Number(price)*100),stock:Number(stock)};
      });
      if(new Set(variants.map(v=>v.label.toLowerCase())).size!==rows.length)throw Error('Each size needs a unique label.');
      wait(true);
      saved(await api.save(item._id,{name:name.trim(),slug:path,description,images,published,variants,revision:item.revision}));
    }catch(err){fail(Object.values(err.fields||{})[0]||err.message);wait(false);}
  }
  async function load(files){
    wait(true);fail('');
    try{
      if(!files){setMedia(media?null:(await api.images()).items);return;}
      if(files.length+images.length>8)throw Error('Choose up to eight images per product.');
      for(const file of files){
        const uploaded=await api.upload(file);
        setImages(old=>[...old,uploaded._id]);
      }
      setMedia(null);
    }catch(e){fail(e.message);}
    finally{wait(false);}
  }
  return <Modal title={item._id?'Edit product':'Add product'} wide close={dismiss}>
    <form onSubmit={submit} className={styles.form}>
      <fieldset disabled={busy}>
        <div className={styles.pair}>
          <Input label="Product name" name="product-name" maxLength={120} required placeholder="Aloe Face Wash" value={name} onChange={e=>setName(e.target.value)}/>
          <Input label="URL slug" name="slug" maxLength={90} required placeholder="aloe-face-wash" value={slug??slugify(name)} onChange={e=>setSlug(e.target.value)}/>
        </div>
        <label>Description<textarea maxLength={5000} rows={3} value={description} onChange={e=>describe(e.target.value)} placeholder="Ingredients, benefits and how to use it"/></label>
        <div className={styles.group}><strong>Images · {images.length}/8</strong>
          <label className={styles.upload}>Upload photos<input type="file" aria-label="Upload photos" accept="image/jpeg,image/webp,image/png,image/gif" multiple onChange={e=>{load([...e.target.files]);e.target.value='';}}/></label>
          <Button variant="secondary" onClick={()=>load()}>{media?'Close media':'Choose from media'}</Button>
        </div>
        <small>First image is the cover. Publishing makes all selected photos public. Uploads remain in Media.</small>
        {!!images.length&&<div className={styles.photos}>{images.map((id,i)=><div key={id}>
          <button type="button" title="Make cover" onClick={()=>setImages([id,...images.filter(x=>x!==id)])}><img src={photo(id)} alt={'Product photo '+(i+1)}/></button>
          <button type="button" aria-label={'Remove photo '+(i+1)} onClick={()=>setImages(images.filter(x=>x!==id))}><X size={14}/></button>
        </div>)}</div>}
        {media&&<div className={styles.photos}>{!media.length?'No images yet.':media.map(m=><button type="button" key={m._id} disabled={images.includes(m._id)||images.length===8} onClick={()=>setImages([...images,m._id])}><img src={photo(m._id)} alt={m.name}/></button>)}</div>}
        <div className={styles.group}><strong>Variants</strong>
          <Button variant="secondary" disabled={rows.length===40} onClick={()=>setRows([...rows,blank()])}><Plus size={15}/>Add size</Button>
        </div>
        {rows.map((v,i)=><div className={styles.row} key={i}>
          <Input label="Size / variant" name={'size'+i} required maxLength={50} placeholder="100 ml" value={v.label} onChange={e=>change(i,'label',e.target.value)}/>
          <Input label="Price (₹)" name={'price'+i} required inputMode="decimal" maxLength={10} placeholder="249" value={v.price} onChange={e=>change(i,'price',e.target.value)}/>
          <Input label="Stock" name={'stock'+i} required inputMode="numeric" maxLength={7} value={v.stock} onChange={e=>change(i,'stock',e.target.value)}/>
          <button className={styles.remove} type="button" disabled={rows.length===1} aria-label={'Remove size '+(i+1)} onClick={()=>setRows(rows.filter((_,j)=>i!==j))}><X size={17}/></button>
        </div>)}
        <label className={styles.check}><input type="checkbox" checked={published} onChange={e=>publish(e.target.checked)}/>Published in store</label>
        {error&&<p role="alert">{error}</p>}
        <div className={styles.buttons}><Button variant="secondary" onClick={dismiss}>Cancel</Button>
          <Button type="submit">{busy?'Please wait…':'Save product'}</Button>
        </div>
      </fieldset>
    </form>
  </Modal>;
}
