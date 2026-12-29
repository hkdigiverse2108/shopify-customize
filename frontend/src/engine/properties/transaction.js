// Record only this synchronous operation. Keep actual nodes so earlier canvas history remains valid.
function play(records, reverse) {
  for (const record of reverse ? [...records].reverse() : records) {
    const { target, type, attributeName, oldValue, value, nextSibling } = record;
    if (type === 'attributes') {
      const attr = reverse ? oldValue : value;
      if (attr == null) target.removeAttribute(attributeName);
      else if (attributeName === 'style') target.style.cssText = attr;
      else target.setAttribute(attributeName, attr);
    } else if (type === 'characterData') target.data = reverse ? oldValue : value;
    else {
      const remove = reverse ? record.addedNodes : record.removedNodes;
      const add = reverse ? record.removedNodes : record.addedNodes;
      for (const node of remove) if (node.parentNode === target) node.remove();
      for (const node of add) target.insertBefore(node, nextSibling?.parentNode === target ? nextSibling : null);
    }
  }
}

export function transaction(doc, sheet, node, commit, change) {
  const before = sheet.snapshot();
  const observer = new MutationObserver(() => {});
  observer.observe(doc.documentElement, { subtree: true, childList: true, attributes: true,
    attributeOldValue: true, characterData: true, characterDataOldValue: true });
  let focus;
  try {
    focus = change() || node;
  } catch (err) {
    play(observer.takeRecords(), true);
    sheet.restore(before);
    throw err;
  } finally {
    // Drain the observer before disconnecting, including when the mutation was rejected.
    if (!focus) observer.disconnect();
  }
  const records = observer.takeRecords().map(r => ({
    type: r.type, target: r.target, attributeName: r.attributeName, oldValue: r.oldValue,
    value: r.type === 'attributes' ? r.target.getAttribute(r.attributeName) : r.target.data,
    addedNodes: [...r.addedNodes], removedNodes: [...r.removedNodes], nextSibling: r.nextSibling
  }));
  observer.disconnect();
  const after = sheet.snapshot();
  if (!records.length && before === after) return;
  commit('Edit properties', node, focus,
    () => { play(records, true); sheet.restore(before); },
    () => { play(records, false); sheet.restore(after); });
}
