// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store Stage 2 — product catalog.
import shop from '../features/components/catalog/shop.json';
import { validLink } from '../utils/validLink';
import DOMPurify from 'dompurify';
import components from '../features/components/markup/components.json';
import blocks from '../features/components/markup/blocks.json';

// Resolve by source category. Keep all templates available synchronously for pointer capture.
const sections = import.meta.glob('../features/components/markup/sections/*.json', { eager: true, import: 'default' });
const Sections = Object.assign({}, ...Object.values(sections).map(group => group.entries));

const templates = { Components: {...components.entries,...Object.fromEntries(shop.items.map(item=>[item.id,item.html]))}, Blocks: blocks.entries, Sections };
// DOMPurify creates a body wrapper internally, the returned fragment only contains its children.
const editableTags = 'body p div span strong em b i u a br s small sub sup mark code pre blockquote h1 h2 h3 h4 h5 h6 ol ul li hr'.split(' ');

export function safeContents(doc, text) {
  if (typeof text !== 'string' || text.length > 32000) throw new Error('Use up to 32,000 characters.');
  const clean = DOMPurify.sanitize(text, {
    ALLOWED_TAGS: editableTags, ALLOWED_ATTR: ['href','class','title','lang','dir'],
    ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false, RETURN_DOM_FRAGMENT: true
  });
  if (DOMPurify.removed.length || [...clean.querySelectorAll('[href]')].some(el => !validLink(el.getAttribute('href')))) {
    throw new Error('Use text, safe links and basic formatting. Scripts, inline styles and embeds are unavailable.');
  }
  return doc.importNode(clean, true);
}

// Repair internal targets when cloning or inserting another copy of a tab group or form.
export function uniqueIds(node, doc, replacing=null) {
  const ids = new Map();
  const elements = [node, ...node.querySelectorAll('*')];
  const suffix = crypto.randomUUID().slice(0, 8);
  for (const el of elements.filter(el => el.id)) {
    const old = el.id;
    if (old.includes('parentId') || (doc.getElementById(old) && !replacing?.contains(doc.getElementById(old))) || ids.has(old)) {
      el.id = old.replaceAll('parentId', suffix) + (old.includes('parentId') ? '' : '-' + suffix);
      if (ids.has(old)) el.id += '-' + crypto.randomUUID().slice(0, 5);
    }
    if (!ids.has(old)) ids.set(old, el.id);
  }
  for (const el of elements) {
    for (const name of ['for','href','aria-labelledby','aria-controls','aria-describedby','data-bs-target','data-bs-parent']) {
      const value = el.getAttribute(name);
      if (!value) continue;
      const updated = value.split(' ').map(part => {
        const hash = part.startsWith('#') ? '#' : '';
        return hash + (ids.get(part.slice(hash.length)) || part.slice(hash.length));
      }).join(' ');
      if (updated !== value) el.setAttribute(name, updated);
    }
  }
  return node;
}

export const reusableRules = new WeakMap();
export function makeNode(doc, item) {
  if (item.type === 'blank') {
    const section = doc.createElement('section');
    section.className = 'py-5';
    section.setAttribute('aria-label', 'New section');
    section.innerHTML = '<div class="container py-4"></div>';
    return section;
  }
  const group = item.saved ? { [item.id]:item.saved.html } : templates[item.type];
  if (!group || !Object.hasOwn(group, item.id) || typeof group[item.id] !== 'string') return null;
  const template = doc.createElement('template');
  template.innerHTML = group[item.id].replaceAll('RANDOM_ID', crypto.randomUUID().slice(0, 8));
  const node = template.content.firstElementChild;
  if (!node) return null;
  const copy = doc.importNode(node, true);
  for (const el of [copy, ...copy.querySelectorAll('[style]')]) {
    const css = el.getAttribute('style');
    if (css) { el.removeAttribute('style'); el.style.cssText = css; }
  }
  if (item.saved) {
    const nodes=[copy,...copy.querySelectorAll('[id]')];
    const ids=new Map(nodes.filter(el=>el.id).map(el=>[el.id,el]));
    uniqueIds(copy,doc);
    reusableRules.set(copy,item.saved.rules.map(rule=>{
      const owner=ids.get(rule.owner)?.id;
      return owner ? {...rule,owner,selector:'#'+owner+rule.selector.slice(rule.owner.length+1)} : rule;
    }));
    return copy;
  }
  return uniqueIds(copy, doc);
}
