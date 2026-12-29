import { placement, contents } from './undo';
import { positionAt } from './resize';
import { slot } from './placement';
import { reusableRules, makeNode, uniqueIds, safeContents } from './fragments';

export function actions({ doc, selection, commit, emit, sheet }) {
  const fail = text => { emit('notice', text); return false; };
  function applyDrop(node, drop, fresh) {
    if (!drop) return fail('That element cannot go here. Choose another target or position.');
    const before = fresh ? selection.node : node;
    if (!fresh && drop.parent === node.parentNode && (drop.next === node || drop.next === node.nextSibling)) return false;
    const undo = placement(node);
    if (drop.position === 'free') {
      if (fresh) doc.body.append(node);
      positionAt(node, drop.x, drop.y);
    } else {
      if (!fresh && node.style.position === 'absolute') {
        node.style.position = '';
        node.style.left = '';
        node.style.top = '';
      }
      drop.parent.insertBefore(node, drop.next);
    }
    const extra=reusableRules.get(node);
    if (extra?.length && fresh) {
      const prior=sheet.snapshot(), redo=placement(node);
      sheet.merge(extra);
      const next=sheet.snapshot();
      commit('Insert reusable',before,node,()=>{undo();sheet.restore(prior);},()=>{redo();sheet.restore(next);});
    } else commit(fresh ? 'Insert' : 'Move', before, node, undo, placement(node));
    return true;
  }
  function action(type, data) {
    const node = selection.node;
    if (type === 'insert') {
      const element = makeNode(doc, data.item);
      if (!element) return fail('This item is unavailable.');
      const where = slot(node, element, data.position, data.position !== 'inside');
      if (!applyDrop(element, where, true)) return false;
      element.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      return true;
    }
    if (!node || node === doc.body || !node.isConnected) return false;
    if (type === 'markup') {
      try {
        const fragment = safeContents(doc, data);
        if (node.matches('p,h1,h2,h3,h4,h5,h6,a,span,b,button,strong,label') &&
          fragment.querySelector('div,p,pre,h1,h2,h3,h4,h5,h6,ul,ol,li,blockquote,hr')) {
          return 'Only inline text formatting fits here.';
        }
        if (node.closest('a,button') && fragment.querySelector('a')) return 'A link cannot be nested here.';
        const undo = contents(node);
        node.replaceChildren(fragment);
        commit('Edit HTML', node, node, undo, contents(node));
        return true;
      } catch (error) { return error.message; }
    }
    if (type === 'clone') {
      const copy = uniqueIds(node.cloneNode(true), doc);
      const target = slot(node, copy, 'after');
      if (!target) return fail('Cannot duplicate this element here.');
      const originals = [node, ...node.querySelectorAll('[id]')];
      const copies = [copy, ...copy.querySelectorAll('[id]')];
      originals.forEach((original,i) => {
        if (original.id && copies[i]?.id) sheet.rename(original.id,copies[i].id,true);
      });
      return applyDrop(copy, target, true);
    }
    if (type === 'delete') {
      const parent = node.parentNode;
      const undo = placement(node);
      node.remove();
      commit('Delete', node, parent, undo, placement(node));
      return true;
    }
    if (type === 'up' || type === 'down') {
      const other = type === 'up' ? node.previousElementSibling : node.nextElementSibling;
      if (!other) return false;
      return applyDrop(node, slot(other, node, type === 'up' ? 'before' : 'after'), false);
    }
  }
  return { action, applyDrop };
}
