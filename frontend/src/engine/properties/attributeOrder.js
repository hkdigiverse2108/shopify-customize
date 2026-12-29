// Re-adding a removed DOM attribute appends it to the tag. Remember the order
// on first edit and normalize only the detached copy used for HTML output.
const originals = new WeakMap();

export function rememberOrder(el) {
  if (!originals.has(el)) originals.set(el,el.getAttributeNames());
}

export function restoreOrder(source,copy) {
  const live = source.ownerDocument.createTreeWalker(source,1);
  const output = copy.ownerDocument.createTreeWalker(copy,1);
  do {
    const order = originals.get(live.currentNode);
    if (!order) continue;
    const node = output.currentNode;
    const attrs = [...node.attributes];
    const rank = a => order.indexOf(a.name) < 0 ? order.length : order.indexOf(a.name);
    const sorted = [...attrs].sort((a,b) => rank(a) - rank(b));
    const first = attrs.findIndex((attr,i) => attr !== sorted[i]);
    if (first < 0) continue;
    for (const attr of attrs.slice(first)) node.removeAttributeNode(attr);
    for (const attr of sorted.slice(first)) node.setAttributeNodeNS(attr);
  } while (live.nextNode() && output.nextNode());
}
