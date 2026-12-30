import {parse} from 'parse5';
import {encodeTree,htmlOf} from './tree.js';
import {cleanContent} from '../helper/markup.js';
import {cleanStylesheet} from '../helper/stylesheet.js';
import {HttpError} from '../common/httpStatus.js';

export function toDesign(data){
  const {html,rules}=cleanContent(data);
  const ids=data.nodeIds||[];
  const used=new Set();
  const root=encodeTree(parse(html).childNodes.find(e=>e.tagName==='html'),(_,i)=>{
    const id=ids[i]||'n'+i;
    if(used.has(id))throw new HttpError(422,'Duplicate component identity.');
    used.add(id);return id;
  });
  return {version:1,root,rules,css:cleanStylesheet(data.css||''),preset:data.preset||''};
}
export function materialize(row){
  if(!row.design)return row;
  const {css,preset,rules}=row.design;
  return {...row,html:htmlOf(row.design),css,preset,rules};
}
export function pageFields(body){
  const design=toDesign(body);
  return {design,preset:design.preset,html:'',css:'',rules:[]};
}

// Normalize the v1 JSON transport through the exact same allowlist as old HTML.
export function decodeDesign(input){
  if(!input?.design)return input;
  const {design,...meta}=input;
  const nodeIds=[];
  function visit(node,depth=0){
    if(typeof node==='string')return;
    if(depth>90||nodeIds.length>45000||!node||!/^([a-z][a-z0-9-]*)$/i.test(node.type)||
       !Array.isArray(node.children)||!node.props||typeof node.props!=='object'||
       Object.entries(node.props).some(([k,v])=>!/^[-\w.:]+$/.test(k)||typeof v!=='string'))throw Error();
    if(node.binding&&(!/^[a-zA-Z0-9_-]{1,64}$/.test(node.binding.kind)||typeof node.binding.kind!=='string'||
       typeof node.binding.product!=='string'||node.binding.product.length>160))throw Error();
    nodeIds.push(node.id);
    for(const child of node.children)visit(child,depth+1);
  }
  try{
    if(design.version!==1||design.root.type!=='html')throw Error();
    visit(design.root);
    return {...meta,html:htmlOf(design),nodeIds,rules:design.rules,preset:design.preset,css:design.css};
  }catch{return {invalidDesign:true};}
}
