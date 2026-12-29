import definitions from './matchers.json' with { type: 'json' };

// Preserve the attribute, class, pattern and tag priority of VvvebJs.
const values = new Map(), attributes = new Map(), classes = new Map(), nodes = new Map();
const patterns = [];
for (const item of definitions.entries) {
  for (const tag of item.nodes || []) nodes.set(tag, item);
  for (const cls of item.classes || []) classes.set(cls, item);
  for (const pattern of item.regex || []) patterns.push([new RegExp(pattern), item]);
  if (Array.isArray(item.attributes)) {
    for (const name of item.attributes) attributes.set(name, item);
  } else {
    for (const [key, value] of Object.entries(item.attributes || {})) values.set(key + '=' + value, item);
  }
}

export function matchNode(node) {
  for (const attr of node.attributes) {
    const match = values.get(attr.name + '=' + attr.value) || attributes.get(attr.name);
    if (match) return match;
  }
  for (const name of node.classList) if (classes.has(name)) return classes.get(name);
  for (const [pattern, item] of patterns) if (pattern.test(node.getAttribute('class') || '')) return item;
  return nodes.get(node.localName) || { key: '_base', name: 'Element' };
}

export const canEdit = node => node?.matches('h1,h2,h3,h4,h5,h6,p,button,a,span,li,label,strong,em,small,figcaption,td,th,blockquote,pre,code,div')
  && !node.closest('svg,[data-component-maps],[data-component-openstreetmap],[data-component-video],[data-component-twitter]') && !node.querySelector('img,video,iframe,input,textarea,select,svg,div,p,ul,ol,section,form,table,header,footer,nav,h1,h2,h3,h4,h5,h6');
