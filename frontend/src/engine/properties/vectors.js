import DOMPurify from 'dompurify';
import { vectorPaths } from '../../services/vectorCatalog';
import icons from '../../features/properties/data/icons.json';
import { check, textValue } from './validation';

export function setVector(svg,value) {
  const doc = svg.ownerDocument;
  const data = vectorPaths(value);
  check(Array.isArray(data),'Select a vector from the catalog.');
  svg.setAttribute('viewBox','0 0 32 32');
  svg.replaceChildren(...data.map(([d,rule]) => {
    const path = doc.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',d);
    if (rule) path.setAttribute('fill-rule',rule);
    return path;
  }));
}

export function setIcon(node,value) {
  check(icons.entries.includes(value));
  for (const cls of [...node.classList]) {
    if (/^la[bros]?$/.test(cls) || (cls.startsWith('la-') && !/^la-(lg|\dx)$/.test(cls))) node.classList.remove(cls);
  }
  node.classList.add(...(value === 'la la-close' ? 'la la-times' : value).split(' '));
}

export function editVector(svg,raw) {
  const input = textValue(raw,32000);
  const clean = DOMPurify.sanitize(input, {
    ALLOWED_TAGS:['body','svg','g','path','rect','circle','ellipse','polygon','line','polyline','title'],
    ALLOWED_ATTR:'xmlns viewBox width height d x y x1 y1 x2 y2 cx cy rx ry r fill stroke stroke-width opacity points transform fill-rule stroke-linecap stroke-linejoin id class'.split(' '),
    ALLOW_DATA_ATTR:false, ALLOW_ARIA_ATTR:false, RETURN_DOM_FRAGMENT:true
  });
  const next = clean.firstElementChild;
  check(!DOMPurify.removed.length && next?.localName === 'svg' && clean.children.length === 1 &&
    !/url\s*\(|\\|[<>]\s*script/i.test(input) && !next.querySelector('svg') && next.querySelectorAll('*').length <= 250,
    'Use a single static SVG with basic shapes and no links, styles or scripts.');
  for (const element of [next,...next.querySelectorAll('*')]) {
    for (const name of ['fill','stroke']) {
      const color = element.getAttribute(name);
      check(!color || color === 'none' || CSS.supports('color',color),'Use a plain SVG color.');
    }
  }
  const copy = svg.ownerDocument.importNode(next,true);
  for (const child of copy.querySelectorAll('[id]')) child.removeAttribute('id');
  for (const attr of ['width','height','viewBox','fill','stroke','stroke-width']) {
    if (copy.hasAttribute(attr)) svg.setAttribute(attr,copy.getAttribute(attr));
  }
  svg.replaceChildren(...copy.childNodes);
}
