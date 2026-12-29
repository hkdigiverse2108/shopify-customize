// Each entry owns one completed gesture. Unchanged subtrees keep their node identity.
export function createHistory(emit, limit = 100) {
  let past = [], future = [], revision = 0, next = 0, clean = 0;
  function state() {
    return { undo: past.length > 0, redo: future.length > 0, dirty: revision !== clean,
      undoLabel: past.at(-1)?.label, redoLabel: future.at(-1)?.label, revision };
  }
  function update() { emit('history', state()); }
  function record(change) {
    past.push({ ...change, from: revision, to: ++next });
    revision = next;
    if (past.length > limit) past.shift();
    future = [];
    update();
  }
  function travel(back) {
    const entry = (back ? past : future).pop();
    if (!entry) return;
    (back ? entry.undo : entry.redo)();
    (back ? future : past).push(entry);
    revision = back ? entry.from : entry.to;
    update();
    return back ? entry.before : entry.after;
  }
  return { record, travel, state, checkpoint(saved = revision) { clean = saved; update(); } };
}

export function placement(node) {
  const parent = node.parentNode;
  const next = node.nextSibling;
  const styles = node.style.cssText;
  const width = node.getAttribute('width');
  const height = node.getAttribute('height');
  return () => {
    if (parent) parent.insertBefore(node, next?.parentNode === parent ? next : null);
    else node.remove();
    restoreStyle(node, styles);
    for (const [name, value] of [['width', width], ['height', height]]) {
      if (value === null) node.removeAttribute(name);
      else node.setAttribute(name, value);
    }
  };
}

export function restoreStyle(node, css) {
  if (css) node.style.cssText = css;
  else node.removeAttribute('style');
}

export function contents(node) {
  const children = Array.from(node.childNodes);
  const styles = node.style.cssText;
  return () => {
    node.replaceChildren(...children);
    restoreStyle(node, styles);
  };
}
