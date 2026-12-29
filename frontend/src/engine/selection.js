import { createIndex } from './registry';
import { bounds, describe } from './inspect';
import { matchNode, canEdit } from './matching';

export function createSelection(doc, emit, signal) {
  const win = doc.defaultView;
  const index = createIndex(doc);
  let selected, hovered, pending = 0;
  function schedule() {
    if (signal.aborted || pending) return;
    pending = win.requestAnimationFrame(() => {
      pending = 0;
      emit('geometry', {
        selected: bounds(selected), hovered: bounds(hovered),
        hoverName: index.get(index.idFor(hovered))?.entry.name,
        atEnd: doc.documentElement.scrollHeight - win.scrollY - win.innerHeight < 72
      });
    });
  }
  function measure() {
    if (!selected) return;
    const description = describe(index, index.idFor(selected));
    if (description) {
      const meta = matchNode(selected);
      emit('inspection', {
        ...description, component: meta.key, resize: meta.resize,
        editable: canEdit(selected), movable: selected !== doc.body,
        up: !!selected.previousElementSibling, down: !!selected.nextElementSibling
      });
    }
    schedule();
  }
  function select(node, scroll = false) {
    if (!node || !doc.body.contains(node)) node = doc.body;
    if (selected && selected !== doc.body && selected !== node) resize.unobserve(selected);
    selected = node;
    if (node !== doc.body) resize.observe(node);
    hovered = null;
    if (scroll) node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    measure();
  }
  function rebuild(node = selected) {
    emit('tree', index.rebuild());
    select(node);
  }
  const resize = new ResizeObserver(measure);
  resize.observe(doc.body);
  signal.addEventListener('abort', () => {
    resize.disconnect();
    win.cancelAnimationFrame(pending);
  }, { once: true });
  doc.addEventListener('scroll', schedule, { signal, capture: true });
  win.addEventListener('resize', measure, { signal });
  doc.fonts.ready.then(() => { if (!signal.aborted) measure(); });
  return {
    select, measure, rebuild, schedule, get node() { return selected; }, get id() { return index.idFor(selected); },
    resolve: id => index.get(id)?.node,
    element(el) {
      const widget = el?.closest?.('[data-component-maps],[data-component-openstreetmap],[data-component-video],[data-component-twitter],[data-component-oembed],[data-component-iframe],[data-component-chartjs],[data-component-lottie],[data-component-paypal]');
      return index.get(index.idFor(widget || el))?.node;
    },
    hover(node) {
      const target = node === selected ? null : node;
      if (hovered === target) return;
      hovered = target;
      schedule();
    },
    get hovered() { return hovered; }
  };
}
