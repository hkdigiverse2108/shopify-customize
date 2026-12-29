export function bounds(node) {
  if (!node || node.localName === 'body') return null;
  const { x, y, width, height } = node.getBoundingClientRect();
  return width && height ? { x, y, width, height } : null;
}

export function describe(index, id) {
  const info = index.get(id);
  if (!info) return null;
  const { node, entry } = info;
  const { width, height } = node.getBoundingClientRect();
  const style = node.ownerDocument.defaultView.getComputedStyle(node);
  const computed = {};
  const fields = [
    'display','position','fontFamily','fontSize','fontWeight','lineHeight','textAlign',
    'backgroundColor','color','borderRadius','opacity','margin','padding'
  ];
  for (const field of fields) computed[field] = style[field];
  return {
    id, name: entry.name, tag: entry.tag, path: index.path(id),
    width: Math.round(width), height: Math.round(height), computed,
    attrs: [...node.attributes].map(({ name, value }) => [name, value]),
    text: (node.innerText || node.textContent || '').trim().slice(0, 500),
    count: entry.children.length, visible: width > 0 && height > 0
  };
}

// Temporary display overrides are scoped to the live frame and undone before serialization.
export function hiddenElements(doc) {
  const previous = new Map();
  function reset() {
    for (const [el, original] of previous) {
      if (original == null) el.removeAttribute('style');
      else el.setAttribute('style', original);
    }
    previous.clear();
  }
  function reveal() {
    const hidden = [...doc.body.querySelectorAll('[hidden], [style], [class*="d-"]')]
      .filter(el => el instanceof doc.defaultView.HTMLElement && !el.matches('input[type=hidden],.modal,.offcanvas,.alert-top'))
      .filter(el => doc.defaultView.getComputedStyle(el).display === 'none');
    for (const el of hidden) {
      previous.set(el, el.getAttribute('style'));
      el.style.setProperty('display', 'block', 'important');
      el.style.setProperty('outline', '1px dashed currentColor', 'important');
    }
    return previous.size;
  }
  return { reset, reveal, get active() { return previous.size > 0; } };
}
