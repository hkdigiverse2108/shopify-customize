const restrict = {
  ul: ['li'], ol: ['li'], menu: ['li'], table: ['thead','tbody','tfoot','caption','colgroup'],
  thead: ['tr'], tbody: ['tr'], tfoot: ['tr'], tr: ['td','th'], colgroup: ['col'],
  select: ['option','optgroup'], optgroup: ['option'], dl: ['dt','dd']
};
const structural = new Set(Object.values(restrict).flat());
const containers = /^(body|main|div|aside|header|footer|section|article|nav|li|td|th|form|fieldset|blockquote|figure|figcaption|details|dialog|dd|address)$/;
const inlineTags = /^(span|a|strong|b|i|small|em|s|u|code|label|p|h[1-6]|button|sup|sub|mark)$/;
const phrasing = /^(a|span|br|strong|em|b|i|small|s|u|img|button|input|video|audio|select|textarea|code|svg|label|sup|sub|mark)$/;

export function accepts(parent, node) {
  if (!parent || !node || node.contains(parent) || parent.closest('svg,template,script,style')) return false;
  if (parent.closest('form') && (node.matches('form') || node.querySelector('form'))) return false;
  if (parent.closest('a,button') && (node.matches('a,button,input,select,textarea') || node.querySelector('a,button,input,select,textarea'))) return false;
  const tags = restrict[parent.localName];
  if (tags) return tags.includes(node.localName);
  if (structural.has(node.localName)) return false;
  if (containers.test(parent.localName)) return true;
  return inlineTags.test(parent.localName) && phrasing.test(node.localName);
}

export function slot(target, node, position, ascend = false) {
  if (!target || target === node || node.contains(target)) return null;
  const body = target.ownerDocument.body;
  if (position === 'end') {
    const footer = body.querySelector(':scope > footer');
    const last = [...body.children].filter(el => el.matches('section, main, header, nav')).at(-1);
    return accepts(body, node) ? { parent: body, next: footer || last?.nextSibling || null, target: footer || last || body, position: footer ? 'before' : 'after' } : null;
  }
  if (position === 'inside' || target === body) {
    return accepts(target, node) ? { parent: target, next: null, target, position: 'inside' } : null;
  }
  while (target && target !== body) {
    const parent = target.parentElement;
    if (accepts(parent, node)) {
      return { parent, next: position === 'before' ? target : target.nextSibling, target, position };
    }
    if (!ascend) break;
    target = parent;
  }
  return null;
}

export function findDrop(doc, node, x, y, section) {
  let target = doc.elementFromPoint(x, y);
  if (!target || target === doc.documentElement) target = doc.body;
  target = target.closest('svg') || target;
  if (node.contains(target)) return null;
  if (section && target !== doc.body) {
    while (target.parentElement && target.parentElement !== doc.body) target = target.parentElement;
  }
  const rect = target.getBoundingClientRect();
  const fraction = (y - rect.top) / Math.max(1, rect.height);
  const position = !section && fraction > .24 && fraction < .76 && accepts(target, node)
    && (containers.test(target.localName) || restrict[target.localName]) ? 'inside' : fraction < .5 ? 'before' : 'after';
  return slot(target, node, position, true);
}
