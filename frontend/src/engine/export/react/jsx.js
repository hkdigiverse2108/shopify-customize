// Treat all document text and attribute values as data, never as JSX expressions.
const names = new Map(('autoCorrect enableBackground className htmlFor tabIndex readOnly autoFocus autoComplete autoPlay allowFullScreen '+
  'acceptCharset encType charSet colSpan rowSpan maxLength minLength crossOrigin referrerPolicy '+
  'cellPadding cellSpacing srcSet useMap contentEditable spellCheck dateTime playsInline formAction '+
  'strokeWidth strokeLinecap strokeLinejoin strokeOpacity strokeDasharray strokeDashoffset fillRule fillOpacity '+
  'clipRule clipPath textAnchor stopColor stopOpacity fontFamily fontSize colorInterpolationFilters vectorEffect')
  .split(' ').map(n=>[n.toLowerCase(),n]));
const bool=new Set('disabled required readonly hidden controls loop multiple autofocus autoplay muted playsinline allowfullscreen open reversed checked novalidate itemscope formnovalidate'.split(' '));
const empty=new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const camel=k=>k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
const literal=v=>JSON.stringify(v).replaceAll('<','\\u003c').replaceAll('>','\\u003e');

function attributes(el,root){
  const props=[];
  const put=(name,value)=>props.push(name+'={'+literal(value)+'}');
  for(const {name,value} of el.attributes){
    const key=name.toLowerCase();
    if(/^on|^(key|ref|children|dangerouslysetinnerhtml|srcdoc|__self|__source|__proto__|constructor|prototype|suppresshydrationwarning|suppresscontenteditablewarning)$/i.test(key))continue;
    if(root&&key==='class')continue;
    if(key==='style'){
      const style=Object.create(null);
      for(const k of el.style){
        const cssKey=k.startsWith('--')?k:camel(k.replace(/^-ms-/,'ms-'));
        if(cssKey!=='__proto__')style[cssKey]=el.style.getPropertyValue(k);
      }
      put('style',style);continue;
    }
    if(key==='selected'||(key==='value'&&['select','textarea'].includes(el.localName)))continue;
    const special={'class':'className',for:'htmlFor','xlink:href':'xlinkHref','xml:space':'xmlSpace',
      'accept-charset':'acceptCharset',novalidate:'noValidate',formnovalidate:'formNoValidate',
      itemscope:'itemScope',itemtype:'itemType',itemprop:'itemProp',checked:'defaultChecked'};
    let prop=Object.hasOwn(special,key)?special[key]:names.get(key.replaceAll('-',''))||name;
    if(key==='value' && el.localName==='input')prop='defaultValue';
    if(!/^[a-zA-Z_][\w-]*$/.test(prop))continue;
    put(prop,bool.has(key)?true:value);
  }
  if(root){
    const classes=el.getAttribute('class');
    props.push(classes?'className={'+literal(classes+' ')+' + styles.section}':'className={styles.section}');
  }
  if(el.localName==='textarea')put('defaultValue',el.value);
  if(el.localName==='select'){
    const values=Array.from(el.querySelectorAll('option[selected]'),opt=>opt.value);
    if(values.length)put('defaultValue',el.multiple?values:values[0]);
  }
  return props.length?' '+props.join(' '):'';
}

export function jsx(node,depth=2,root=depth===2){
  if(node.nodeType===3)return '{'+literal(node.data)+'}';
  if(node.nodeType!==1)return '';
  const tag=node.localName;
  if(!/^[a-z][\w-]*$/.test(tag)||['script','style','template','object','embed'].includes(tag))return '';
  const start='<'+tag+attributes(node,root);
  if(empty.has(tag))return start+' />';
  const children=tag==='textarea'?[]:Array.from(node.childNodes).filter(n=>{
    if(n.nodeType!==3)return n.nodeType===1;
    if(node.closest('pre,code,svg')||n.data.trim()||!n.data.includes('\n'))return true;
    // Keep whitespace between inline siblings, skip indentation around structural tags.
    const block=/^(div|p|section|header|footer|nav|main|ul|li|ol|table|thead|tr|th|td|tbody|article|aside|h[1-6])$/;
    return !!n.previousSibling && !!n.nextSibling && !block.test(n.previousSibling.localName) && !block.test(n.nextSibling.localName);
  });
  if(!children.length)return start+' />';
  const pad='  '.repeat(depth);
  const parts=children.map(c=>jsx(c,depth+1,false));
  const content=children.length===1&&children[0].nodeType===3?parts[0]:
    '\n'+parts.map(v=>pad+'  '+v).join('\n')+'\n'+pad;
  return start+'>'+content+'</'+tag+'>';
}
