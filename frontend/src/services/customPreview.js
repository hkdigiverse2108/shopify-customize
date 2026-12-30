export function overlayBlocks(canvas,api,scale){
 const main=canvas.frame.current;
 const doc=main?.contentDocument;
 if(!doc)return;
 const frames=[],ctrl=new AbortController();
 const before=[];
 for(const node of doc.querySelectorAll('section[data-custom]')){
   const id=node.dataset.custom;
   if(!/^[a-f0-9]{24}$/.test(id))continue;
   before.push([node,node.style.minHeight]);node.style.minHeight='280px';
   const frame=document.createElement('iframe');
   frame.title='Custom block preview';frame.sandbox='allow-scripts';frame.src='/isolate.html';
   frame.referrerPolicy='no-referrer';
   Object.assign(frame.style,{position:'absolute',border:0,zIndex:2,background:'white',transformOrigin:'top left',transform:'scale('+scale+')'});
   const loaded=new Promise(resolve=>frame.addEventListener('load',resolve,{once:true}));
   frames.push([node,frame]);main.parentNode.append(frame);
   Promise.all([loaded,api('admin/custom/'+id,'GET',undefined,ctrl.signal)]).then(([,data])=>{
    if(frame.isConnected)frame.contentWindow.postMessage({type:'bn-custom',code:data.code,props:JSON.parse(node.dataset.props||'{}')},'*');
   }).catch(()=>frame.remove());
 }
 function position(){
   for(const [node,frame] of frames){
    const rect=node.getBoundingClientRect();
    Object.assign(frame.style,{top:rect.top*scale+'px',left:rect.left*scale+'px',width:rect.width+'px',height:rect.height+'px'});
   }
 }
 const observer=new ResizeObserver(position);
 observer.observe(doc.body);
 doc.addEventListener('scroll',position,{capture:true});position();
 return ()=>{observer.disconnect();ctrl.abort();doc.removeEventListener('scroll',position,true);
  for(const [n,h] of before)n.style.minHeight=h;
  for(const [,f] of frames)f.remove();};
}
export async function exportCustom(doc,files,api,signal){
 const nodes=[...doc.querySelectorAll('section[data-custom]')];if(!nodes.length)return;
 for(const name of ['isolate.html','isolate.js','blocks-runtime.js']){
   const r=await fetch('/'+name,{signal,credentials:'omit',redirect:'error'});
   if(!r.ok)throw Error('Missing sandbox runtime.');
   files.file(name,await r.text());
 }
 for(const node of nodes){
   const id=node.dataset.custom;
   if(!/^[a-f0-9]{24}$/.test(id))throw Error('Invalid custom component.');
   const data=await api('admin/custom/'+id,'GET',undefined,signal);
   files.file('blocks/'+id+'.json',JSON.stringify({code:data.code}));
 }
 const tag=doc.createElement('script');tag.defer=true;tag.src='/blocks-runtime.js';doc.head.append(tag);
}
