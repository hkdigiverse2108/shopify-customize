import { check } from './validation';

export const shapes = {
  Wave:'M0 50 Q25 5 50 50 T100 50 V100 H0Z', Slope:'M0 5 L100 90 V100 H0Z',
  Valley:'M0 5 L50 85 L100 5 V100 H0Z', Curve:'M0 10 Q50 145 100 10 V100 H0Z',
  Peak:'M0 95 L50 5 L100 95 V100 H0Z', Steps:'M0 25 H25 V45 H50 V65 H75 V85 H100 V100 H0Z'
};
export const sectionParts = {
  overlay:':scope > .overlay', top_separator:':scope > .separator.top', bottom_separator:':scope > .separator.bottom'
};
export function background(node) {
  const box = node.querySelector(':scope > .background-container');
  return box?.querySelector('video') ? 'bg-video' : box?.querySelector('img') ? 'bg-image' :
    box?.querySelector('.iframe-container') ? 'bg-yt' : 'none';
}
function part(node,cls,tag = 'div') {
  const el = node.ownerDocument.createElement(tag);
  el.className = cls;
  return el;
}
export function setSection(node,key,value) {
  const doc = node.ownerDocument;
  if (key === 'section-bg') {
    const old = node.querySelector(':scope > .background-container');
    if (value === 'none') return old?.remove();
    const box = old || part(node,'background-container');
    if (!old) node.prepend(box);
    const media = part(node,'w-100 h-100 object-fit-cover',value === 'bg-video' ? 'video' : value === 'bg-image' ? 'img' : 'div');
    if (value === 'bg-image') { media.src = '/alpine.jpg'; media.alt = ''; }
    if (value === 'bg-video') for (const attr of ['playsinline','muted','loop']) media.setAttribute(attr,'');
    if (value === 'bg-yt') {
      media.classList.add('iframe-container');
      media.textContent = 'YouTube background';
    }
    box.replaceChildren(media);
    return;
  }
  check(Object.hasOwn(sectionParts,key));
  if (!value) return node.querySelector(sectionParts[key])?.remove();
  if (key === 'overlay') {
    const overlay = part(node,'overlay');
    overlay.style.backgroundColor = '#000000';
    overlay.style.opacity = '0.4';
    node.prepend(overlay);
    return;
  }
  const holder = part(node,'separator ' + (key === 'top_separator' ? 'top' : 'bottom'));
  const svg = doc.createElementNS('http://www.w3.org/2000/svg','svg');
  for (const [k,v] of Object.entries({viewBox:'0 0 100 100',width:320,height:90,preserveAspectRatio:'none',fill:'currentColor'})) svg.setAttribute(k,v);
  holder.append(svg);
  setShape(svg,'Wave');
  node.append(holder);
}
export function setShape(svg,value) {
  check(Object.hasOwn(shapes,value));
  const path = svg.ownerDocument.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',shapes[value]);
  svg.replaceChildren(path);
}
export function container(node) {
  let box = node.querySelector(':scope > .container, :scope > .container-fluid');
  if (box) return box;
  box = part(node,'container');
  const content = Array.from(node.childNodes).filter(n => !n.matches?.('.overlay,.background-container,.separator'));
  node.append(box);
  box.append(...content);
  return box;
}
