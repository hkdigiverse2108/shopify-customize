import {checkoutControls} from './checkout.js';
// Shared by the public store, editor and both ZIP formats. The shadow content
// belongs to the current catalog and is never serialized into a saved page.
export function connectStore(doc,css,{standalone=false,previewCart,routes={},interactive=()=>true,onResize=()=>{}}={}){
  const hostSelector='section[data-store]';
  const money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0});
  const price=v=>money.format(v.pricePaise/100);
  const ref=location.hash.match(/^#(?:editor|preview)\/([a-f0-9]{24})(?:$|\?)/)?.[1]||'root';
  const apiBase=doc!==document?'/api/preview/'+ref+'/':'/api/';
  const media=id=>apiBase+'store/images/'+id;
  const win=doc.defaultView;
  const preview=doc!==document;
  function go(kind,query=''){
    const file=routes[kind];
    if(preview||standalone||!file||!/^[-a-z0-9_]+\.html$/i.test(file))return false;
    location.assign(file+query);return true;
  }
  const shop=checkoutControls({go,previewCart,hasList:Boolean(routes.list),apiBase,doc,el,action,price,money,interactive,preview,products:()=>items||[],redraw:root=>render(root.host,root)});
  const sheet=new win.CSSStyleSheet();
  sheet.replaceSync(css);
  const roots=new Map();
  let controller,items,selected,problem='',loading=false,closed=false;
  const slug=standalone?(['cart','checkout'].includes(location.pathname.split('/')[2])?'':location.pathname.split('/')[2]):new URLSearchParams(location.search).get('product');
  function el(tag,cls='',value=''){
    const node=doc.createElement(tag);
    if(cls)node.className=cls;
    if(value)node.textContent=value;
    return node;
  }
  function action(text,go,cls='button'){
    const button=el('button',cls,text);
    button.type='button';
    button.onclick=()=>{if(interactive())go();};
    return button;
  }
  function photo(item,index=0){
    if(!item.images[index])return el('div','placeholder',item.name.charAt(0).toUpperCase());
    const img=el('img','cover');
    img.alt=item.name+' · '+(index+1);
    img.loading='lazy';
    img.src=media(item.images[index]);
    return img;
  }
  function showProduct(item,root){
    if(standalone){location.assign('/shop/'+item.slug);return;}
    if(go('detail','?product='+encodeURIComponent(item.slug)))return;
    selected=item;
    const detail=doc.querySelector('section[data-store="detail"]');
    if(detail){
      render(detail,roots.get(detail));
      detail.scrollIntoView({block:'start'});
    }else showDetail(root,item,true);
  }
  function showList(root,single){
    const grid=el('div','grid');
    if(root.host.dataset.heading==='off')root.replaceChildren(grid);else root.replaceChildren(el('p','eyebrow','Collection'),el('h2','','Our products'),grid);
    for(const item of single?[single]:items){
      const card=el('article','card');
      const available=item.variants.filter(v=>v.stock>0);
      const minimum=Math.min(...item.variants.map(v=>v.pricePaise));
      const cost=(item.variants.length>1?'From ':'')+money.format(minimum/100);
      const view=action('View product',()=>showProduct(item,root));
      view.setAttribute('aria-label','View '+item.name);
      card.append(photo(item),el('h3','',item.name),el('p','price',cost),
        el('p','muted',available.length?item.variants.map(v=>v.label).join(' · '):'Out of stock'),view);
      grid.append(card);
    }
    onResize();
  }
  function showDetail(root,item,back=false){
    const box=el('article','details'),images=el('div','images'),info=el('div','info');
    const main=photo(item);
    images.append(main);
    if(item.images.length>1){
      const rail=el('div','sizes');
      item.images.forEach((id,i)=>{
        const btn=action('',()=>{main.src=media(id);main.alt=item.name+' · '+(i+1);},'thumb');
        btn.append(photo(item,i));rail.append(btn);
      });
      images.append(rail);
    }
    const amount=el('p','price'),sizes=el('div','sizes'),status=el('p','muted');
    status.setAttribute('aria-live','polite');
    let indexNow=0;
    function pick(index){
      indexNow=index;
      const variant=item.variants[index];
      amount.textContent=price(variant);
      status.textContent=variant.stock===0?'Out of stock':variant.stock<=5?'Only '+variant.stock+' left':'In stock';
      [...sizes.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    }
    item.variants.forEach((v,i)=>sizes.append(action(v.label,()=>pick(i),'size')));
    pick(Math.max(0,item.variants.findIndex(v=>v.stock>0)));
    if(back||standalone)info.append(action('← All products',()=>standalone?location.assign('/shop'):showList(root),'back'));
    info.append(el('p','eyebrow','Product details'),el('h2','',item.name),amount,
      el('p','description',item.description),el('strong','','Select a size'),sizes,status);
    if(!standalone&&!back&&items.length>1){
      const picker=el('div','sizes');
      for(const p of items)if(p!==item)picker.append(action(p.name,()=>{selected=p;showDetail(root,p);},'back'));
      info.append(el('strong','','Explore more'),picker);
    }
    const [buy,error]=shop.add(root,()=>item.variants[indexNow]);
    info.append(buy,error,action('View cart',()=>go('cart')||shop.showCart(root,true),'size'));
    if(root.host.dataset.store==='add'){root.replaceChildren(sizes,amount,buy,error);return;}
    box.append(images,info);root.replaceChildren(box);onResize();
  }
  function render(node,root){
    if(!root)return;
    let accent=node.dataset.accent;
    const custom=new win.CSSStyleSheet();
    if(/^#[a-f0-9]{6}$/i.test(accent))custom.replaceSync('.button,.size[aria-pressed=true]{background:'+accent+';border-color:'+accent+'}');
    root.adoptedStyleSheets=[sheet,custom];
    if(problem){root.replaceChildren(el('p','muted',problem),action('Try again',reload));return;}
    if(!items){root.replaceChildren(el('p','muted','Loading products…'));return;}
    const kind=node.dataset.store;
    if(kind==='cart')return shop.showCart(root);
    if(kind==='checkout')return shop.showCheckout(root);
    if(!items.length){root.replaceChildren(el('p','muted','No published products yet.'));return;}
    const item=node.dataset.product?items.find(i=>i._id===node.dataset.product):selected||items.find(i=>i.slug===slug)||items[0];
    if(!item){root.replaceChildren(el('p','muted','Product unavailable.'));return;}
    if(kind==='list')showList(root);
    else if(kind==='card')showList(root,item);
    else if(kind==='price')root.replaceChildren(el('p','price',price(item.variants[0])));
    else showDetail(root,item);
  }
  async function reload(){
    if(loading||closed)return;
    controller=new AbortController();
    const recovering=Boolean(problem);
    loading=true;problem='';
    const endpoint=standalone&&slug?'products/'+encodeURIComponent(slug):'products';
    try{
      const response=await fetch(apiBase+'store/'+endpoint,{credentials:preview?'same-origin':'omit',redirect:'error',
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
      if(!response.ok)throw Error(response.status===404?'missing':'offline');
      const json=await response.json();
      const next=standalone&&slug?[json]:json.items;
      if(!Array.isArray(next))throw Error('offline');
      // Keep the chosen size, gallery and focus when switching between tabs.
      if(!recovering&&items&&JSON.stringify(next)===JSON.stringify(items))return;
      items=next;
      selected=items.find(x=>x._id===selected?._id);
      if(standalone)doc.title=slug?items[0].name:'Our products';
    }catch(e){problem=e.message==='missing'?'This product is unavailable.':'Could not load the store. Check the store API connection.';}
    finally{loading=false;}
    if(!closed)for(const [node,root] of roots)if(!shop.active(root))render(node,root);
  }
  function scan(){
    let added=false;
    for(const node of roots.keys())if(!node.isConnected||!node.matches(hostSelector))roots.delete(node);
    for(const node of doc.querySelectorAll(hostSelector)){
      if(roots.has(node))continue;
      const root=node.shadowRoot||node.attachShadow({mode:'open'});
      root.adoptedStyleSheets=[sheet];
      roots.set(node,root);render(node,root);added=true;
    }
    if(added&&!items&&!problem)reload();
    if(added&&!stream){
      stream=new EventSource(apiBase+'store/events');
      stream.onmessage=refresh;
    }
  }
  let stream;
  const watcher=new MutationObserver(records=>{
    scan();
    for(const {type,target} of records)if(type==='attributes'&&roots.has(target))render(target,roots.get(target));
  });
  watcher.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-store','data-product','data-accent']});
  scan();
  async function refresh(){if(roots.size){await reload();await shop.refresh();}}
  window.addEventListener('focus',refresh);
  return ()=>{
    closed=true;stream?.close();watcher.disconnect();controller?.abort();
    window.removeEventListener('focus',refresh);
    for(const root of roots.values())root.replaceChildren();
    roots.clear();
  };
}
