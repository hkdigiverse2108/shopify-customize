export function dimensions(initial, handle, dx, dy) {
  const clamp = n => Math.max(12, Math.min(6000, Math.round(n)));
  return {
    width: clamp(initial.width + (handle.includes('w') ? -dx : handle.includes('e') ? dx : 0)),
    height: clamp(initial.height + (handle.includes('n') ? -dy : handle.includes('s') ? dy : 0))
  };
}

export function resizeNode(node, mode, start, handle, dx, dy) {
  const { width, height } = dimensions(start, handle, dx, dy);
  if (mode === 'attribute') {
    node.setAttribute('width', width);
    node.setAttribute('height', height);
    // Bootstrap's img-fluid rule sets height to auto. Reflect both dimensions visibly.
    if (node.matches('figure,.img-fluid') || node.style.width || node.style.height) {
      node.style.width = width + 'px';
      node.style.height = height + 'px';
    }
  } else {
    node.style.width = width + 'px';
    node.style.height = height + 'px';
  }
  if (node.style.position === 'absolute') {
    if (handle.includes('w')) node.style.left = (start.left + start.width - width) + 'px';
    if (handle.includes('n')) node.style.top = (start.top + start.height - height) + 'px';
  }
}

export function positionAt(node, x, y) {
  node.style.position = 'absolute';
  node.style.left = '0px';
  node.style.top = '0px';
  const origin = node.getBoundingClientRect();
  node.style.left = Math.round(x - origin.x) + 'px';
  node.style.top = Math.round(y - origin.y) + 'px';
}
