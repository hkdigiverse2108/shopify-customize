// Shared document format. The tree is ordered and text is preserved as a value.
const voids=new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const attr=s=>escapeText(s).replaceAll('"','&quot;');
export function encodeTree(root,identify){
  let next=0;
  function encode(node){
    if(node.nodeName==='#text')return node.value??node.data;
    const tag=node.localName||node.tagName;
    if(!tag)return null;
    const props=Object.fromEntries(Array.from(node.attrs||node.attributes,a=>[a.prefix&&!a.name.includes(':')?a.prefix+':'+a.name:a.name,a.value]));
    const {style,...rest}=props;
    const id=identify?.(node,next++)||'n'+(++next);
    const binding=props['data-store'];
    if(binding){delete rest['data-store'];delete rest['data-product'];}
    const children=Array.from(node.childNodes||[],encode).filter(v=>v!==null);
    return {id,type:tag,props:rest,...(style?{style}:{}),...(binding?{binding:{kind:binding,product:props['data-product']||''}}:{}),children};
  }
  return encode(root);
}
export function renderTree(node){
  if(typeof node==='string')return escapeText(node);
  const {type,binding,style,children}=node;
  const props={...node.props};
  if(binding){
    props['data-store']=binding.kind;
    if(binding.product)props['data-product']=binding.product;
  }
  let html='<'+type;
  for(const [k,v] of Object.entries(props||{}))html+=' '+k+'="'+attr(v)+'"';
  if(style)html+=' style="'+attr(style)+'"';
  html+='>';
  if(voids.has(type))return html;
  const inside=children.map(renderTree).join('');
  return html+(['pre','textarea'].includes(type)&&inside.startsWith('\n')?'\n':'')+inside+'</'+type+'>';
}
export const htmlOf=design=>'<!DOCTYPE html>\n'+renderTree(design.root);
