import { componentKey, propertyFields, targets } from './schema';
import { describeField } from './values';
import { applyField } from './apply';
import { collection, editCollection } from './collections';
import { transaction } from './transaction';
import { styleContext } from './styles';
import { check, textValue } from './validation';
import { playMotion } from './preview';
import { previewUrl } from './providers';

function suggestions(doc) {
  const classes = new Set();
  for (const source of doc.styleSheets) {
    try {
      for (const rule of source.cssRules) {
        for (const name of rule.selectorText?.match(/\.[a-zA-Z][\w-]+/g) || []) classes.add(name.slice(1));
      }
    } catch { /* External font sheets have no class suggestions. */ }
  }
  return [...classes].sort();
}

function declarations(node,fields,css,sheet,ctx) {
  const input = textValue(css,4000);
  const allowed = fields.filter(f => f.common && f.tab === 'style');
  const values = new Map();
  for (const row of input.split(';')) {
    if (!row.trim()) continue;
    const key = row.split(':')[0].trim();
    const value = row.slice(row.indexOf(':')+1).trim();
    check(row.includes(':') && value && allowed.some(f => f.key === key),'Use supported declarations such as color: blue;');
    values.set(key,value);
  }
  for (const f of allowed) {
    if (values.has(f.key) || sheet.read(node,ctx,f.key)) {
      let raw = values.get(f.key) || '';
      if (f.key === 'background-image') raw = raw.replace(/^url\(["']?(.+?)["']?\)$/,'$1');
      applyField(node,'_base',f,raw,sheet,ctx);
    }
  }
}

export function propertyCommands(doc,selection,commit,sheet) {
  const classes = suggestions(doc);
  return function properties(type, data = {}) {
    const node = selection.node;
    try {
      check(node?.isConnected && data.id === selection.id,'The selection changed. Select the element again.');
      const component = componentKey(node);
      const fields = propertyFields(node,component);
      const ctx = styleContext(node,data.context);
      if (type === 'properties') {
        const computed = doc.defaultView.getComputedStyle(node);
        return {
          component, classes, scopes:ctx.classes,
          fields:fields.map(field => describeField(node,component,field,sheet,ctx,computed)),
          css:fields.filter(f => f.common && f.tab === 'style').flatMap(f => {
            const value = sheet.read(node,ctx,f.key);
            return value ? [f.key + ': ' + value + ';'] : [];
          }).join('\n'),
          variables:data.variables ? sheet.globals() : [],
          list:collection(node,component), provider:node.dataset.provider,resource:node.dataset.url||node.dataset.tweet||'', previewUrl:previewUrl(node)
        };
      }
      if (type === 'animate') { playMotion(node); return true; }
      transaction(doc,sheet,node,commit,() => {
        if (type==='gallery') {
          check(component==='elements/gallery' && Array.isArray(data.urls) && data.urls.length>0 && data.urls.length<=100);
          for (const url of data.urls) {
            editCollection(node,component,{action:'add'});
            const index=collection(node,component).items.length-1;
            editCollection(node,component,{action:'src',index,value:url});
          }
          return;
        }
        if (type === 'collection') return editCollection(node,component,data);
        if (type === 'variable') return sheet.variable(data.key,data.value);
        if (type === 'declarations') return declarations(node,fields,data.value,sheet,ctx);
        const field = fields.find(f => f.id === data.field);
        check(field && type === 'property');
        const result=applyField(node,component,field,data.value,sheet,ctx);
        if (field.kind==='Image') {
          const el=targets(node,field)[0];
          if (el && data.credit) el.setAttribute('data-image-credit',textValue(data.credit,4500));
          else el?.removeAttribute('data-image-credit');
        }
        return result;
      });
      return true;
    } catch (error) {
      return type === 'properties' ? {error:error.message} : error.message;
    }
  };
}
