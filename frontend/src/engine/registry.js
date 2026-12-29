import { matchNode } from './matching';
const tags = {
  body: 'Page', nav: 'Navigation', main: 'Main', header: 'Header', footer: 'Footer',
  p: 'Paragraph', a: 'Link', img: 'Image', ul: 'List', li: 'List item', div: 'Container',
  form: 'Form', textarea: 'Text area', hr: 'Divider', svg: 'Vector', br: 'Line break'
};

export const titleCase = text => text.replace(/[-_]+/g, ' ').replace(/^./, c => c.toUpperCase());

export function labelFor(el) {
  const tag = el.localName;
  if (el.parentElement === el.ownerDocument.body) {
    if (el.getAttribute('aria-label') && !/-[0-9]+$/.test(el.getAttribute('aria-label'))) return titleCase(el.getAttribute('aria-label'));
    if (tag === 'header') return 'Hero';
    if (tag === 'section') {
      const name = el.getAttribute('aria-label') || el.title || el.classList[0] || 'Section';
      const section = titleCase(name.replace(/-\d+$/, ''));
      return { Cta: 'Call to action', Faq: 'FAQ', 'Latest post': 'Latest posts' }[section] || section;
    }
  }
  if (/^h[1-6]$/.test(tag)) return 'Heading ' + tag[1];
  if (el.classList.contains('btn')) return 'Button';
  if (el.classList.contains('row')) return 'Row';
  if (Array.from(el.classList).some(c => /^col(-|$)/.test(c))) return 'Column';
  const match = matchNode(el);
  if (match.key !== '_base' && match.key.startsWith('widgets/')) return match.name;
  return tags[tag] || titleCase(tag);
}

export function createIndex(doc) {
  const keys = new WeakMap();
  const nodes = new Map();
  let count = 0;
  function walk(node, parent) {
    if (!keys.has(node)) keys.set(node, 'n' + (++count));
    const id = keys.get(node);
    const entry = { id, parent, tag: node.localName, name: labelFor(node), children: [] };
    nodes.set(id, { entry, node });
    if (node.localName !== 'svg') {
      entry.children = [...node.children]
        .filter(el => !el.matches('style,script,link,meta,noscript,template'))
        .map(child => walk(child, id));
    }
    return entry;
  }
  return {
    rebuild() {
      nodes.clear();
      return walk(doc.body, null);
    },
    get: id => nodes.get(id),
    idFor(element) {
      while (element && !keys.has(element)) element = element.parentElement;
      return keys.get(element);
    },
    path(id) {
      const path = [];
      while (nodes.has(id)) {
        const { entry } = nodes.get(id);
        path.unshift({ id, name: entry.name, tag: entry.tag });
        id = entry.parent;
      }
      return path;
    }
  };
}
