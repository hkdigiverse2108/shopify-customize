for(const host of document.querySelectorAll('section[data-custom]')){
 const id=host.dataset.custom;
 if(!/^[a-f0-9]{24}$/.test(id))continue;
 fetch('/blocks/'+id+'.json',{credentials:'omit'}).then(r=>r.json()).then(({code})=>{
   const frame=document.createElement('iframe');
   frame.title=host.getAttribute('aria-label')||'Custom component';
   frame.setAttribute('sandbox','allow-scripts');
   frame.setAttribute('width','100%');frame.setAttribute('height',host.dataset.height||'280');
   frame.src='/isolate.html';frame.referrerPolicy='no-referrer';
   frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'bn-custom',code,props:JSON.parse(host.dataset.props||'{}')},'*'),{once:true});
   host.replaceChildren(frame);
 }).catch(()=>host.textContent='Custom block unavailable.');
}
