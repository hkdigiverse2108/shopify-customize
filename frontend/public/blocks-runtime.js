for(const host of document.querySelectorAll('section[data-custom]')){
 const id=host.dataset.custom;
 if(!/^[a-f0-9]{24}$/.test(id))continue;
 fetch('/blocks/'+id+'.json',{credentials:'omit'}).then(r=>r.json()).then(({code})=>{
   const frame=document.createElement('iframe');
   frame.title=host.getAttribute('aria-label')||'Custom component';
   frame.setAttribute('sandbox','allow-scripts allow-top-navigation-by-user-activation');
   frame.setAttribute('scrolling','no');
   frame.style.border='0';frame.style.display='block';frame.style.width='100%';
   frame.style.height=(host.dataset.height||280)+'px';
   frame.src='/isolate.html';frame.referrerPolicy='no-referrer';
   window.addEventListener('message',e=>{
    if(e.source===frame.contentWindow&&e.data?.type==='bn-custom-height'&&Number.isFinite(e.data.height)&&e.data.height>=120){
     frame.style.height=Math.min(20000,Math.ceil(e.data.height))+'px';
    }
   });
   frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'bn-custom',code,props:JSON.parse(host.dataset.props||'{}')},'*'),{once:true});
   host.replaceChildren(frame);
 }).catch(()=>host.textContent='Custom block unavailable.');
}
