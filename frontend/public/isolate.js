// The only executable custom code path. Require an opaque, framed context.
if(parent!==window&&self.origin==='null'){
 window.addEventListener('message',function receive(e){
  if(e.source!==parent||e.data?.type!=='bn-custom'||typeof e.data.code!=='string')return;
  removeEventListener('message',receive);
  window.blockProps=e.data.props;
  const code=document.createElement('script');
  code.src=URL.createObjectURL(new Blob([e.data.code],{type:'text/javascript'}));
  document.body.append(code);
 });
}
