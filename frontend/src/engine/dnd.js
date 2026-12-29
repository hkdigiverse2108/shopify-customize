import { findDrop } from './placement';
import { bounds } from './inspect';
import { matchNode } from './matching';
import { placement } from './undo';
import { resizeNode } from './resize';

export function toLocal(rect, scale, x, y) {
  return { x: (x - rect.left) / scale, y: (y - rect.top) / scale };
}

// Track the original pointer surface. Both the toolbar and the scaled iframe use viewport coordinates.
export function pointerGestures({ doc, signal, emit, selection, applyDrop, commit }) {
  const frame = doc.defaultView.frameElement;
  const outer = frame.ownerDocument.defaultView;
  let cancel, suppressOn;
  // Escape can precede pointerup by any duration. Ignore only the gesture's trailing click.
  for (const context of [outer, doc.defaultView]) {
    context.addEventListener('pointerdown', () => { suppressOn = null; }, { signal, capture: true });
    context.addEventListener('click', event => {
      if (suppressOn !== context || event.detail === 0) return;
      suppressOn = null;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { signal, capture: true });
  }

  function begin({ event, node, item, handle, designer }) {
    if (!node || node === doc.body || event.button !== 0 || event.isPrimary === false) return;
    cancel?.();
    const target = event.currentTarget === doc ? event.target : event.currentTarget;
    const owner = target.ownerDocument;
    const inside = owner === doc;
    const win = owner.defaultView;
    const drag = new AbortController();
    const opts = { signal: drag.signal, capture: true };
    const { pointerId, clientX, clientY } = event;
    const undo = handle && placement(node);
    const start = bounds(node);
    const resizeMode = handle && matchNode(node).resize;
    if (handle && !resizeMode) return;
    if (start) {
      start.left = parseFloat(node.style.left) || 0;
      start.top = parseFloat(node.style.top) || 0;
    }
    const scale = () => frame.getBoundingClientRect().width / frame.offsetWidth;
    const point = (x, y) => inside ? { x, y } : toLocal(frame.getBoundingClientRect(), scale(), x, y);
    const first = point(clientX, clientY);
    let moved = false, auto = 0, drop, last;
    const title = item?.label || (handle ? 'Resize' : 'Move element');
    function render(x, y) {
      const p = point(x, y);
      if (handle) {
        resizeNode(node, resizeMode, start, handle, p.x - first.x, p.y - first.y);
        selection.measure();
        return;
      }
      const area = frame.getBoundingClientRect();
      const screen = inside ? { x: area.left + x * scale(), y: area.top + y * scale() } : { x, y };
      const viewport = frame.closest('main').getBoundingClientRect();
      const valid = screen.x >= viewport.left && screen.x < viewport.right &&
        screen.y >= viewport.top && screen.y < viewport.bottom &&
        p.x >= 0 && p.y >= 0 && p.x < frame.clientWidth && p.y < frame.clientHeight;
      drop = null;
      if (valid) {
        if (designer) {
          const offset = (v, size) => Math.max(0, Math.min(v, size));
          drop = { position: 'free',
            x: p.x - (item ? 0 : offset(first.x - start.x, start.width)),
            y: p.y - (item ? 0 : offset(first.y - start.y, start.height)) };
        } else drop = findDrop(doc, node, p.x, p.y, item?.type === 'Sections');
      }
      const rect = drop?.target ? bounds(drop.target) : null;
      emit('drag', { title, screen, rect, position: drop?.position, x: p.x, y: p.y });
      const speed = valid ? (p.y < 38 ? -15 : p.y > frame.clientHeight - 38 ? 15 : 0) : 0;
      outer.cancelAnimationFrame(auto);
      if (speed) auto = outer.requestAnimationFrame(() => {
        const pos = doc.defaultView.scrollY;
        doc.defaultView.scrollBy({ top: speed, behavior: 'instant' });
        if (doc.defaultView.scrollY !== pos && !drag.signal.aborted) render(x, y);
      });
    }
    function move(e) {
      if (e.pointerId !== pointerId) return;
      if (!moved && Math.hypot(e.clientX - clientX, e.clientY - clientY) * (inside ? scale() : 1) < 4) return;
      if (!moved) {
        moved = true;
        selection.hover(null);
      }
      last = e;
      render(e.clientX, e.clientY);
      e.preventDefault();
    }
    function finish(accept, e) {
      if (e && e.pointerId !== pointerId) return;
      if (accept && moved && e && (last.clientX !== e.clientX || last.clientY !== e.clientY)) render(e.clientX, e.clientY);
      drag.abort();
      signal.removeEventListener('abort', stop);
      outer.cancelAnimationFrame(auto);
      cancel = null;
      if (!moved) return;
      emit('drag', null);
      suppressOn = win;
      if (handle) {
        if (accept) commit('Resize', node, node, undo, placement(node));
        else { undo(); selection.measure(); }
      } else if (accept && drop) applyDrop(node, drop, !!item);
    }
    function stop() { finish(false); }
    cancel = stop;
    signal.addEventListener('abort', stop, { once: true });
    win.addEventListener('pointermove', move, opts);
    win.addEventListener('pointerup', e => finish(true, e), opts);
    win.addEventListener('pointercancel', stop, opts);
    target.addEventListener('lostpointercapture', stop, opts);
    // Focus moving into the iframe is not a window deactivation.
    outer.addEventListener('blur', () => {
      if (!outer.document.hasFocus()) stop();
    }, { signal: drag.signal });
    for (const context of [outer, doc.defaultView]) {
      context.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); stop(); }
      }, opts);
    }
    if (target.isConnected && event.pointerId != null) target.setPointerCapture(pointerId);
    if (!inside) event.preventDefault();
  }
  return { begin, stop: () => cancel?.() };
}
