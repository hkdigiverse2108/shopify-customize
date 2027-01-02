// The only executable custom code path. Require an opaque, framed context.
if(parent!==window&&self.origin==='null'){
 let lastHeight=0,lastError='';
 window.addEventListener('error',ev=>{lastError=ev.message||'Script error';});
 window.addEventListener('unhandledrejection',ev=>{lastError=String(ev.reason?.message||ev.reason||'Async error');});
 function reportHeight(){
  const body=document.body,doc=document.documentElement;
  if(!body||!doc)return;
  const h=Math.max(120,Math.ceil(Math.max(body.scrollHeight,doc.scrollHeight)));
  if(h!==lastHeight){
   lastHeight=h;
   parent.postMessage({type:'bn-custom-height',height:h},'*');
  }
 }
 window.addEventListener('message',function onExtract(e){
  if(e.source!==parent||e.data?.type!=='bn-extract')return;
  const root=document.getElementById('root');
  const html=root?root.innerHTML.trim():'';
  if(!html&&!lastError&&!e.data?.force)return;
  const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');
  parent.postMessage({type:'bn-extracted',html,css,error:lastError},'*');
 });
 window.addEventListener('message',function receive(e){
  if(e.source!==parent||e.data?.type!=='bn-custom'||typeof e.data.code!=='string')return;
  removeEventListener('message',receive);
  window.blockProps=e.data.props;
  const code=document.createElement('script');
  code.src=URL.createObjectURL(new Blob([e.data.code],{type:'text/javascript'}));
  document.body.append(code);
  if(typeof ResizeObserver==='function'){
   const ro=new ResizeObserver(reportHeight);
   ro.observe(document.documentElement);
   ro.observe(document.body);
  }
  window.addEventListener('load',reportHeight);
  setTimeout(reportHeight,50);
  setTimeout(reportHeight,300);
 });
}
