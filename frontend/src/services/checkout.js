// Storefront-only controls. No dependency on the editor and no privileged API.
export function checkoutControls(env){
 const {doc,el,action,price,money,interactive,products,redraw,preview}=env;
 let cart=[],user,prefs={},ready,stopped=false,busy=false;
 const forms=new Map(),panels=new Map();
 async function api(path,body,method='POST'){
   const response=await fetch((env.apiBase||'/api/')+path,{credentials:'same-origin',redirect:'error',
     ...(body?{method,body:JSON.stringify(body),headers:{'Content-Type':'application/json','X-BlockNest':'1'}}:{}),
     signal:AbortSignal.timeout(22000)});
   if(response.status===204)return;
   const data=await response.json();
   if(!response.ok)throw Error(Object.values(data.fields||{})[0]||data.message||'Store unavailable.');
   return data;
 }
 const readyCart=async()=>{
   if(preview){cart=env.previewCart?.lines||[];prefs=await api('store/settings');return;}
   const [basket,config]=await Promise.all([api('store/cart'),api('store/settings')]);
   cart=basket.lines;user=basket.user;prefs=config;
 };
 function init(){return ready??=readyCart().catch(e=>{ready=null;throw e;});}
 function info(id){
   for(const p of products()){
     const size=p.variants.find(v=>v._id===id);
     if(size)return {p,size};
   }
 }
 async function update(next){
   if(busy)return;
   busy=true;
   try{
     if(preview){cart=next;if(env.previewCart)env.previewCart.lines=next;}
     else cart=(await api('store/cart',{lines:next},'PUT')).lines;
     for(const [root,back] of panels)if(root.host.isConnected)showCart(root,back);
     for(const root of forms.keys())if(root.host.isConnected)showCheckout(root);
   }finally{busy=false;}
 }
 function add(root,selected){
   const error=el('p','issue');
   const btn=action('Add to cart',async()=>{
     try{
       await init();
       const v=selected();
       const qty=(cart.find(l=>l.variant===v._id)?.qty||0)+1;
       if(qty>v.stock||qty>99)throw Error('Not enough stock.');
       await update([...cart.filter(l=>l.variant!==v._id),{variant:v._id,qty}]);
       if(!env.go?.('cart'))showCart(root,true);
     }catch(e){error.textContent=e.message;}
   });
   return [btn,error];
 }
 function showCart(root,back=false){
   forms.delete(root);panels.set(root,back);
   const wrap=el('div','cart'),error=el('p','issue');
   const exit=()=>{panels.delete(root);redraw(root);};
   if(back)wrap.append(action('← Continue shopping',exit,'back'));
   wrap.append(el('h2','','Your cart'));
   root.replaceChildren(wrap);
   const render=()=>{
     if(!wrap.isConnected)return;
     let total=0;
     for(const line of cart){
       const item=info(line.variant),row=el('div','line');
       if(item)total+=item.size.pricePaise*line.qty;
       const change=async qty=>{
         const next=cart.map(l=>l===line?{...l,qty}:l).filter(l=>l.qty);
         try{await update(next);}catch(e){error.textContent=e.message;}
       };
       row.append(el('strong','',item?item.p.name+' · '+item.size.label:'Unavailable product'));
       if(item){
         row.append(action('−',()=>change(line.qty-1),'size'),el('span','',String(line.qty)),
           action('+',()=>line.qty<Math.min(item.size.stock,99)?change(line.qty+1):error.textContent='Not enough stock.','size'),
           el('b','',money.format(item.size.pricePaise*line.qty/100)));
       }
       row.append(action('Remove',()=>change(0),'size'));wrap.append(row);
     }
     if(cart.length&&prefs.rewards){
       for(const [key,name] of [['freeAt','Free shipping'],['giftAt','Free gift'],['extraAt',prefs.rewards.percent+'% off']]){
        const target=prefs.rewards[key];if(!target)continue;
        const progress=el('progress');progress.max=target;progress.value=total;
        wrap.append(el('p','muted',name+(total>=target?' unlocked':' · add '+money.format((target-total)/100))),progress);
       }
     }
     if(!cart.length){wrap.append(el('p','muted','Your cart is empty.'));if(!preview&&env.go&&!back&&env.hasList)wrap.append(action('Continue shopping',()=>env.go('list'),'back'));}
     else wrap.append(el('p','price','Subtotal '+money.format(total/100)),action('Checkout',()=>env.go?.('checkout')||showCheckout(root)),error);
   };
   init().then(render).catch(e=>wrap.append(el('p','issue',e.message)));
 }
 const field=(label,name,type='text',value='')=>{
   const row=el('label','field',label),input=el('input');
   Object.assign(input,{name,type,value,required:true,maxLength:254});
   if(name==='phone'){input.pattern='(\\+91)?[6-9][0-9]{9}';input.placeholder='10-digit mobile number';}
   if(name==='pin'){input.pattern='[1-9][0-9]{5}';input.maxLength=6;}
   if(name==='landmark'){input.required=false;input.maxLength=150;}
   if(name==='country')input.readOnly=true;
   row.append(input);return row;
 };
 function account(root){
   const box=el('div','login'),error=el('p','issue');
   if(user){
     box.append(el('p','muted','Signed in as '+user.email),action('Sign out',async()=>{
       try{await api('auth/logout',{});ready=null;await init();showCart(root,true);}catch(e){error.textContent=e.message;}
     },'size'),error);
     return box;
   }
   const open=register=>{
     const form=el('form','pay');
     if(register)form.append(field('Name','name'));
     const submit=el('button','button',register?'Create account':'Sign in');
     form.append(field('Email','email','email'),field('Password','password','password'),submit,error);
     form.onsubmit=async e=>{
       e.preventDefault();if(!interactive()||preview)return;submit.disabled=true;
       try{
         await api('auth/'+(register?'register':'login'),Object.fromEntries(new FormData(form)));
         const guest=cart;ready=null;await init();
         if(!user)throw Error('Use a customer account or continue as guest.');
         const merged=[...new Map([...cart,...guest].map(l=>[l.variant,l])).values()];
         cart=(await api('store/cart',{lines:merged},'PUT')).lines;
         showCheckout(root);
       }catch(e){error.textContent=e.message;}finally{submit.disabled=false;}
     };
     box.replaceChildren(form,action('Continue as guest',()=>box.replaceWith(account(root)),'size'));
   };
   box.append(el('span','muted','Guest checkout'),action('Sign in',()=>open(false),'size'),action('Register',()=>open(true),'size'));
   return box;
 }
 function showCheckout(root){
   const panel=el('div','cart');
   panels.delete(root);
   const back=()=>env.go?.('cart')||showCart(root,root.host.dataset.store!=='cart');
   panel.append(action('← Cart',back,'back'),el('h2','','Checkout'));
   root.replaceChildren(panel);
   const state={};forms.set(root,state);
   init().then(()=>{
     if(!panel.isConnected)return;
     if(!cart.length){panel.append(el('p','muted','Add a product to begin checkout.'));return;}
     if(!preview)panel.append(account(root));
     const form=el('form','pay');
     form.append(field('Full name','name','text',user?.name),field('Email','email','email',user?.email),field('Phone','phone','tel'),
       field('Address','address'),field('Landmark (optional)','landmark'),field('City','city'),field('State','state'),field('PIN code','pin'),field('Country','country','text','India'));
     const methods=el('div','line'),summary=el('div','summary'),error=el('p','issue'),button=el('button','button','Place order');
     error.setAttribute('role','alert');button.disabled=true;
     form.append(methods,summary,error,button);
     panel.append(form);
     if(preview)panel.append(el('p','muted','Editor preview · Ordering is disabled here.'));
     if(!preview&&location.hostname.startsWith('draft-'))panel.append(el('p','muted','Browser preview · Orders are recorded in store admin and reduce stock.'));
     const coupon=el('input');coupon.placeholder='Coupon code';coupon.maxLength=32;
     coupon.oninput=()=>{seq++;quote=null;button.disabled=true;};
     const apply=action('Apply or clear code',()=>state.refresh(),'size');
     form.before(coupon,apply);
     let choice,quote,last,seq=0,requestId=crypto.randomUUID(),pending=false;
     const row=(label,val)=>{
       const item=el('p','line',label);item.append(el('b','',money.format(val/100)));summary.append(item);
     };
     state.refresh=async()=>{
       if(pending)return;
       const version=++seq;
       button.disabled=true;quote=null;error.textContent='';
       if(!prefs[choice])choice=prefs.cod?'cod':prefs.razorpay?'razorpay':'';
       methods.replaceChildren();summary.replaceChildren();
       if(!choice){error.textContent='Payments unavailable';return;}
       for(const id of ['cod','razorpay'])if(prefs[id]){
         const option=action(id==='cod'?'Cash on delivery':(prefs.live?'Razorpay':'Razorpay · Test'),()=>{choice=id;state.refresh();},'size');
         option.setAttribute('aria-pressed',String(choice===id));methods.append(option);
       }
       try{
         const q=await api('store/quote',{lines:cart,code:coupon.value,method:choice});
         if(seq!==version)return;
         quote=q;
         for(const l of q.lines)row(l.qty+' × '+l.name+' · '+l.size,l.qty*l.unit);
         row('Subtotal',q.subtotal);if(q.discount>(q.prepaidDiscount||0))row('Discount',-q.discount+(q.prepaidDiscount||0));if(q.prepaidDiscount)row('Prepaid discount',-q.prepaidDiscount);if(q.shipping)row('Shipping',q.shipping);
         if(choice==='cod')row('COD extra charge',q.charge);
         row('Total',q.total);
         if(last&&last!==q.quote)error.textContent='Your order has changed. Review the new total and confirm.';
         last=q.quote;
         button.textContent='Confirm '+money.format(q.total/100)+(choice==='cod'?' · Place order':' · Pay');
         button.disabled=preview;
       }catch(e){if(seq===version)error.textContent=e.message;}
     };
     function done(r){
       forms.set(root,{});
       panel.replaceChildren(el('h2','','Order '+r.number),el('p','price',money.format(r.total/100)),
         el('p','','Payment · '+r.payment+'   /   Order · '+r.status),action('Continue shopping',()=>{forms.delete(root);if(!env.go?.('list'))redraw(root);}));
     }
     form.onsubmit=async e=>{
       e.preventDefault();
       if(!interactive()||preview||pending||!quote)return;
       pending=true;button.disabled=true;
       try{
         const r=await api('store/orders',{lines:cart,code:coupon.value,method:choice,buyerInfo:Object.fromEntries(new FormData(form)),quote:quote.quote,requestId});
         cart=[];done(r);
         if(r.gateway){
           const pay=action('Pay with Razorpay',async()=>{
             try{
               if(!window.Razorpay)await new Promise((resolve,reject)=>{
                 const t=document.createElement('script');t.src='https://checkout.razorpay.com/v1/checkout.js';
                 t.onload=resolve;t.onerror=()=>reject(Error('Could not open Razorpay.'));document.head.append(t);
               });
               new window.Razorpay({...r.gateway,handler:async data=>{
                 try{done(await api('store/verify',data));}catch(e){panel.append(el('p','issue',e.message));}
               }}).open();
             }catch(e){panel.append(el('p','issue',e.message));}
           });
           panel.append(pay);pay.click();
         }
       }catch(e){pending=false;await refresh();error.textContent=e.message;}
     };
     state.refresh();
   }).catch(e=>panel.append(el('p','issue',e.message)));
 }
 async function refresh(){
   try{
     prefs=await api('store/settings');
     for(const [root,state] of forms)if(root.host.isConnected)state.refresh?.();else forms.delete(root);
     for(const [root,back] of panels)if(root.host.isConnected)showCart(root,back);else panels.delete(root);
   }catch{for(const root of forms.keys())root.querySelector('button[type=submit]')?.setAttribute('disabled','');}
 }
 return {add,showCart,showCheckout,refresh,active:root=>panels.has(root)||forms.has(root)};
}
