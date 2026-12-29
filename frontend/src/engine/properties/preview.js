import { carouselPreview } from './carousel';
import { check } from './validation';
export function playMotion(node) {
  const type = node.dataset.aos;
  check(type,'Choose an animation first.');
  const x = type.includes('left') ? 45 : type.includes('right') ? -45 : 0;
  const y = type.includes('up') ? 45 : type.includes('down') ? -45 : 0;
  let transform = 'translate(' + x + 'px,' + y + 'px)';
  if (type.startsWith('zoom')) transform += type.includes('out') ? ' scale(1.35)' : ' scale(0.65)';
  if (type.startsWith('flip')) transform = 'perspective(800px) rotate' + (x ? 'Y' : 'X') + '(' + (x || y) * 2 + 'deg)';
  return node.animate([{opacity:0,transform}, {opacity:1,transform:'none'}], {
    duration: Math.min(10000,+node.dataset.aosDuration || 650),
    delay: Math.min(10000,+node.dataset.aosDelay || 0), easing:'ease-out', fill:'backwards'
  });
}

export function previewBehavior(doc,signal,emit) {
  const slides = carouselPreview(doc,emit);
  const originals = new Map(), running = new Set();
  const motion = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.target.dataset.aos) continue;
      const handle = playMotion(entry.target);
      running.add(handle);
      handle.onfinish = () => running.delete(handle);
      motion.unobserve(entry.target);
    }
  });
  function toggle(el, name, flag) {
    if (!el) return;
    if (!originals.has(el)) originals.set(el,el.getAttribute('class'));
    el.classList.toggle(name,flag);
  }
  function click(event) {
    const el = event.target.closest('[data-bs-toggle]');
    if (!el) return false;
    const selector = el.dataset.bsTarget || el.getAttribute('href');
    if (!selector?.startsWith('#')) return false;
    const target = doc.getElementById(selector.slice(1));
    if (!target) return false;
    if (el.dataset.bsToggle === 'tab') {
      for (const link of el.parentElement.querySelectorAll('.nav-link')) toggle(link,'active',link === el);
      for (const pane of target.parentElement.querySelectorAll('.tab-pane')) {
        toggle(pane,'active',pane === target);
        toggle(pane,'show',pane === target);
      }
    } else if (el.dataset.bsToggle === 'collapse') {
      const show = !target.classList.contains('show');
      toggle(target,'show',show);
      toggle(el,'collapsed',!show);
    } else return false;
    return true;
  }
  function set(on) {
    slides(on);
    if (on && !doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const el of doc.querySelectorAll('[data-aos]')) motion.observe(el);
    } else {
      motion.disconnect();
      for (const handle of running) handle.cancel();
      running.clear();
      for (const [el,cls] of originals) {
        if (cls === null) el.removeAttribute('class');
        else el.setAttribute('class',cls);
      }
      originals.clear();
    }
  }
  signal.addEventListener('abort',() => set(false),{once:true});
  return { set, click };
}
