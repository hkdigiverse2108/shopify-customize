import {encodeTree,htmlOf} from './tree';
import {restoreOrder} from './properties/attributeOrder';

export function documentModel(doc,initial){
 const ids=new WeakMap();
 let current;
 const queue=[];
 function walk(n){if(n&&typeof n==='object'){queue.push(n.id);n.children.forEach(walk);}}
 walk(initial?.root);
 function read(){
   const inert=doc.createElement('template').content.ownerDocument;
   const clone=inert.importNode(doc.documentElement,true);
   restoreOrder(doc.documentElement,clone);
   const originals=[doc.documentElement,...doc.documentElement.querySelectorAll('*')];
   const map=new WeakMap();
   [clone,...clone.querySelectorAll('*')].forEach((el,i)=>map.set(el,originals[i]));
   clone.querySelectorAll('[data-bn-policy],[data-page-preset]').forEach(n=>n.remove());
   clone.querySelectorAll('[contenteditable]').forEach(n=>n.removeAttribute('contenteditable'));
   const root=encodeTree(clone,(el,i)=>{
     const live=map.get(el);
     if(!ids.has(live))ids.set(live,(!current&&queue[i])||(!current?'n'+i:'c'+crypto.randomUUID()));
     return ids.get(live);
   });
   current=root;
 }
 return {
   read,
   snapshot:({rules,css,preset})=>({version:1,root:current,rules,css,preset}),
   html(css,preset){
     const style=css?'<style id="vvvebjs-styles">'+css+'</style>':'';
     const link=preset?'<link rel="stylesheet" data-page-preset="'+preset+'" href="/landing/css/styles/'+preset+'.css">':'';
     return htmlOf({root:current}).replace('</head>',()=>link+style+'</head>');
   }
 };
}
