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
      card.append(photo(item),el('p','eyebrow',item.badge||item.category||''),el('h3','',item.name),el('p','price',cost),
        el('p','muted',available.length?item.variants.map(v=>v.label).join(' · '):'Out of stock'),view);
      grid.append(card);
    }
    onResize();
  }
  let content=[];
  function tracker(root){
    const form=el('form','pay'),number=el('input'),email=el('input'),submit=el('button','button','Check status'),result=el('p','description');
    Object.assign(number,{placeholder:'BN order number',required:true});
    Object.assign(email,{placeholder:'Checkout email',type:'email',required:true});
    form.append(number,email,submit,result);submit.disabled=preview;
    form.onsubmit=async e=>{
      e.preventDefault();if(preview||!interactive())return;
      submit.disabled=true;
      try{
       const res=await fetch(apiBase+'store/track',{method:'POST',headers:{'Content-Type':'application/json','X-BlockNest':'1'},body:JSON.stringify({number:number.value.trim().toUpperCase(),email:email.value.trim()})});
       if(!res.ok)throw Error();
       const data=await res.json();
       result.textContent=[data.status,data.courier,data.awb].filter(Boolean).join(' · ');
       if(data.tracking){const link=el('a','back',' Track shipment ↗');link.href=data.tracking;link.target='_blank';link.rel='noopener';result.append(link);}
      }catch{result.textContent='Unable to find the order. Check your details or try again later.'}finally{submit.disabled=false;}
    };
    root.replaceChildren(el('h2','','Track your order'),form);
  }
  function community(node,kind,product=''){
    const list=content.filter(x=>x.kind===kind&&(x.product||'')===product);
    if(kind!=='content')node.append(el('h2','',({inquiry:'Contact us',subscriber:'Newsletter',review:'Reviews',faq:'Frequently asked questions'})[kind]));
    for(const x of list){
      if(kind==='faq'){
        const d=el('details');d.append(el('summary','',x.category+' · '+x.question),el('p','description',x.answer));node.append(d);
      }else if(kind==='content')node.append(el('h3','',x.heading),el('p','description',x.body));
      else if(kind==='review'){
        node.append(el('strong','',x.name+' · '+'★'.repeat(x.rating)),el('p','description',x.message));
        if(x.reply)node.append(el('p','muted','Store reply · '+x.reply));
      }
    }
    if(['content','faq'].includes(kind))return;
    const form=el('form','pay'),status=el('p','muted');
    for(const name of ({inquiry:['name','email','phone','subject','message'],subscriber:['email'],review:['name','rating','message']})[kind]){
      const label=el('label','field',name==='rating'?'Rating (1–5)':name.charAt(0).toUpperCase()+name.slice(1));
      const input=el(name==='message'?'textarea':'input');
      if(name==='email')input.type='email';
      if(name==='rating')Object.assign(input,{type:'number',min:1,max:5});
      Object.assign(input,{name,required:name!=='phone',maxLength:name==='message'?3000:120});label.append(input);form.append(label);
    }
    const send=el('button','button',kind==='review'?'Submit review':kind==='subscriber'?'Subscribe':'Send inquiry');
    send.disabled=preview;form.append(send,status);node.append(form);
    form.onsubmit=async e=>{
      e.preventDefault();if(preview||!interactive())return;
      const body=Object.fromEntries(new win.FormData(form));
      if(kind==='review')Object.assign(body,{product,rating:Number(body.rating)});
      send.disabled=true;
      try{
       const res=await fetch(apiBase+'store/submit/'+kind,{method:'POST',headers:{'Content-Type':'application/json','X-BlockNest':'1'},body:JSON.stringify(body)});
       if(!res.ok)throw Error();
       form.reset();status.textContent=kind==='review'?'Thank you. Your review is awaiting approval.':'Thank you. Your details were received.';
      }catch{status.textContent='Could not submit. Check your details and try again.'}finally{send.disabled=false;}
    };
  }
  function merchandising(root,item,info,images){
    const d=item.display||{}
    if(item.video){
     const source=item.video.startsWith('video:')?apiBase+'store/video/'+item.video.slice(6):item.video
     if(item.video.startsWith('video:')||/\.mp4(?:$|\?)/i.test(source)){
      const video=el('video','demo');video.controls=true;video.preload='metadata';video.src=source;images.append(video)
     }else{const a=el('a','back','Watch product demo ↗');a.href=source;a.target='_blank';a.rel='noopener';images.append(a)}
    }
    if((d.viewers||d.sold)&&!preview){
      const stats=el('p','muted');info.append(stats)
      async function active(){
        if(!stats.isConnected||closed)return
        if(!doc.hidden)try{
          const r=await fetch(apiBase+'store/view/'+item._id,{method:'POST',headers:{'X-BlockNest':'1','Content-Type':'application/json'},body:'{}'})
          if(r.ok){const x=await r.json();stats.textContent=[x.viewers&&x.viewers+' viewing now',x.sold&&x.sold+' sold in 24 hours'].filter(Boolean).join(' · ')}
          else stats.textContent=''
        }catch{stats.textContent=''}
        if(!closed)setTimeout(active,30000)
      }
      setTimeout(active,50)
    }
    const glyph={Truck:'⛟',Rotate:'↻',Shield:'⛨',Card:'▤',Droplet:'◉',Sparkles:'✦',Leaf:'❧',Star:'★',Check:'✓',Clock:'◷'}
    for(const [key,target] of [['trust',info],['features',root]]){
     if(!d[key]?.length)continue
     const strip=el('div','strip')
     for(const b of d[key]){const badge=el('div','badge');badge.append(el('b','',glyph[b.icon]+'  '+b.title));if(b.detail)badge.append(el('p','muted',b.detail));strip.append(badge)}
     target.append(strip)
    }
    if(d.proof){
     const group=el('section','extra'),frame=el('div','comparison'),slider=el('input','slider')
     group.append(el('h3','',d.proof.title),el('p','description',d.proof.detail))
     for(const k of ['after','before']){const img=el('img',k);img.src=media(d.proof[k]);img.alt=k;frame.append(img)}
     Object.assign(slider,{type:'range',min:0,max:100,value:50})
     slider.setAttribute('aria-label','Compare before and after')
     slider.oninput=()=>frame.style.setProperty('--split',slider.value+'%')
     frame.append(el('b','compareLeft','Before'),el('b','compareRight','After'))
     group.append(frame,slider);root.append(group)
    }
    for(const [key,title,note] of [['steps',d.heading||'How to use',d.tip],['surfaces','Recommended use'],['cautions','Caution • avoid using on'],['specs','Specifications',d.eco]]){
     if(!d[key]?.length&&!note)continue
     const block=el('details','extra '+key);block.append(el('summary','',title))
     ;(d[key]||[]).forEach((r,i)=>{
      const row=el('div','detailRow')
      if(typeof r==='string')row.append(el('b','','× '+r))
      else row.append(el('b','',(key==='steps'?i+1+'. ':'')+r.title),el('p','',r.detail))
      block.append(row)
     })
     if(note)block.append(el('p','description',(key==='steps'?'Pro tip · ':'')+note))
     root.append(block)
    }
    for(const [k,title] of [['together','Frequently bought together'],['related','You may also like']]){
      const group=(d[k]||[]).map(id=>items.find(p=>p._id===id&&p._id!==item._id&&p.variants.some(v=>v.stock))).filter(Boolean)
      if(!group.length)continue
      const section=el('section','extra'),grid=el('div','grid')
      section.append(el('h3','',title),grid)
      for(const p of group){
       const tile=el('article','card'),sizes=el('select','size')
       for(const v of p.variants.filter(v=>v.stock)){const option=el('option','',v.label+' · '+price(v));option.value=v._id;sizes.append(option)}
       const [add,err]=shop.add(root,()=>p.variants.find(v=>v._id===sizes.value))
       tile.append(photo(p),action(p.name,()=>{if(standalone||routes.detail)showProduct(p,root);else{selected=p;showDetail(root,p,true);root.host.scrollIntoView() }},'back'),sizes,add,err);grid.append(tile)
      }
      root.append(section)
    }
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
      const mrp=variant.mrp||(!index&&item.mrp)
      amount.textContent=price(variant)+(mrp>variant.pricePaise/100?' · MRP ₹'+mrp:'')+(variant.units>1?' · '+money.format(variant.pricePaise/100/variant.units)+' each':'');
      status.textContent=variant.stock===0?'Out of stock':variant.stock<=5?'Only '+variant.stock+' left':'In stock';
      [...sizes.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    }
    item.variants.forEach((v,i)=>sizes.append(action(v.label+(v.best?' ★ Best value':''),()=>pick(i),'size')));
    pick(Math.max(0,item.variants.findIndex(v=>v.stock>0)));
    if(back||standalone)info.append(action('← All products',()=>standalone?location.assign('/shop'):showList(root),'back'));
    info.append(el('p','eyebrow','Product details'),el('h2','',item.name),amount,
      el('p','description',item.description),el('strong','','Select a pack or variant'),sizes,status);
    if(!standalone&&!back&&items.length>1){
      const picker=el('div','sizes');
      for(const p of items)if(p!==item)picker.append(action(p.name,()=>{selected=p;showDetail(root,p);},'back'));
      info.append(el('strong','','Explore more'),picker);
    }
    const [buy,error]=shop.add(root,()=>item.variants[indexNow]);
    info.append(buy,error,action('View cart',()=>go('cart')||shop.showCart(root,true),'size'));
    if(root.host.dataset.store==='add'){root.replaceChildren(sizes,amount,buy,error);return;}
    info.prepend(el('p','eyebrow',[item.quality,item.badge,item.tagline].filter(Boolean).join(' · ')));
    box.append(images,info);root.replaceChildren(box);merchandising(root,item,info,images);community(root,'review',item._id);onResize();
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
    if(kind==='tracking'){tracker(root);return;}
    if(['review','faq','subscriber','content','inquiry'].includes(kind)){root.replaceChildren();community(root,kind);onResize();return;}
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
    const endpoint='products';
    try{
      const response=await fetch(apiBase+'store/'+endpoint,{credentials:preview?'same-origin':'omit',redirect:'error',
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
      if(!response.ok)throw Error(response.status===404?'missing':'offline');
      const json=await response.json();
      const extra=await fetch(apiBase+'store/content',{signal:controller.signal}).then(r=>r.ok?r.json():[]).catch(()=>content);
      const same=JSON.stringify(content)===JSON.stringify(extra);content=extra;
      const next=json.items;
      if(standalone&&slug&&!next.some(p=>p.slug===slug))throw Error('missing');
      if(!Array.isArray(next))throw Error('offline');
      // Keep the chosen size, gallery and focus when switching between tabs.
      if(same&&!recovering&&items&&JSON.stringify(next)===JSON.stringify(items))return;
      items=next;
      selected=items.find(x=>x._id===selected?._id);
      if(standalone)doc.title=slug?items.find(p=>p.slug===slug).name:'Our products';
    }catch(e){problem=e.message==='missing'?'This product is unavailable.':'Could not load the store. Check the store API connection.';}
    finally{loading=false;}
    if(!closed)for(const [node,root] of roots)if(!shop.active(root)&&!root.querySelector('form:focus-within')&&![...root.querySelectorAll('form input,form textarea')].some(field=>field.value))render(node,root);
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
      stream.onmessage=e=>{if(e.data!=='operations')refresh()};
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
