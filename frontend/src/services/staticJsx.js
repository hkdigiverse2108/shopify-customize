// Parse only literal JSX. No evaluation or execution inside the editor.
import {parse} from '@babel/parser';
const check=ok=>{if(!ok)throw Error('Use the sandbox for dynamic JSX.');};
function literal(node){
 check(['StringLiteral','NumericLiteral','BooleanLiteral'].includes(node?.type));
 return node.value;
}
function element(doc,node){
 if(node.type==='JSXText')return doc.createTextNode(node.value);
 if(node.type==='JSXExpressionContainer')return doc.createTextNode(String(literal(node.expression)));
 if(node.type==='JSXFragment'){
   const group=doc.createDocumentFragment();
   for(const child of node.children)group.append(element(doc,child));
   return group;
 }
 check(node.type==='JSXElement');
 const tag=node.openingElement.name.name;
 check(/^[a-z][a-z0-9]*$/.test(tag)&&!['script','iframe','style','object','link','base','embed','meta','template'].includes(tag));
 const el=doc.createElement(tag);
 for(const attr of node.openingElement.attributes){
   let name=attr.name?.name;
   check(attr.type==='JSXAttribute'&&typeof name==='string'&&!/^(?:on|dangerouslySetInnerHTML$|srcDoc$|ref$)/i.test(name));
   if(name==='key')continue;
   if(name==='className')name='class';
   if(name==='htmlFor')name='for';
   const expr=attr.value?.expression;
   if(name==='style'&&expr?.type==='ObjectExpression'){
    for(const prop of expr.properties){
     check(prop.type==='ObjectProperty'&&!prop.computed);
     const key=prop.key.name||prop.key.value;
     const val=literal(prop.value);
     check(typeof val==='string'||['opacity','zIndex','fontWeight','lineHeight','flex','order'].includes(key));
     el.style.setProperty(key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),String(val));
    }
    continue;
   }
   const value=attr.value?literal(expr||attr.value):true;
   if(value!==false)el.setAttribute(name,value===true?'':String(value));
 }
 for(const child of node.children)el.append(element(doc,child));
 return el;
}
export function literalJsx(source){
 const ast=parse(source,{sourceType:'module',plugins:['jsx','typescript']});
 const declarations=ast.program.body.filter(n=>n.type!=='ImportDeclaration'||(!/\.css$/.test(n.source.value)&&n.source.value!=='react'));
 const mod=declarations.find(n=>n.type==='ExportDefaultDeclaration');
 let fn=mod?.declaration;
 if(fn?.type==='Identifier')fn=declarations.find(n=>n.id?.name===fn.name)||declarations.find(n=>n.declarations?.[0]?.id?.name===fn.name)?.declarations[0].init;
 check(fn&&fn.params?.length===0&&declarations.every(n=>n===mod||n===fn||n.declarations?.[0]?.init===fn));
 let tree=fn.body;
 if(tree.type==='BlockStatement'){
   check(tree.body.length===1&&tree.body[0].type==='ReturnStatement');
   tree=tree.body[0].argument;
 }
 const doc=document.implementation.createHTMLDocument();
 doc.body.append(element(doc,tree));
 check(doc.body.childElementCount>0);
 return doc.body.innerHTML;
}
