import { slideLayout, setSlide } from './carousel';
import { targets } from './schema';
import { check, textValue, numberValue, cleanCss } from './validation';
import { setAttribute } from './attributes';
import { setWidget, widgetValue, syncVideo, setChart } from './widgets';
import { providerUrl } from './providers';
import { sectionParts, container, setSection, setShape } from './sections';
import { editVector, setIcon, setVector } from './vectors';

function changeTag(node,tag) {
  const replacement = node.ownerDocument.createElement(tag);
  for (const attr of node.attributes) {
    if (attr.name === 'style') replacement.style.cssText = node.style.cssText;
    else replacement.setAttribute(attr.name,attr.value);
  }
  node.replaceWith(replacement);
  replacement.append(...node.childNodes);
  return replacement;
}
function wrapImage(node,enabled) {
  const parent = node.parentElement;
  if (enabled && !parent.matches('a')) {
    check(!parent.closest('a,button'),'A link cannot be nested here.');
    const link = node.ownerDocument.createElement('a');
    link.href = '#';
    node.before(link);
    link.append(node);
  } else if (!enabled && parent.matches('a')) {
    check(parent.children.length === 1 && !parent.textContent.trim(),'The link contains other elements. Select the link to edit it.');
    parent.replaceWith(node);
  }
}

function presetStyle(el,field,value) {
  const {key,kind} = field;
  let css;
  if (kind === 'Toggle') css = value ? field.on : field.off;
  else if (key === 'flex-basis') css = 'calc(100% / ' + value + ')';
  else if (key === 'grid-template-columns') css = 'repeat(' + value + ', minmax(0, 1fr))';
  else if (key === '--value') css = value + '%';
  else css = cleanCss(key,value,kind);
  el.style.setProperty(key,css || '');
}

export function applyField(node,component,field,raw,sheet,context) {
  const {key,kind,attr} = field;
  const doc = node.ownerDocument;
  let value = raw;
  if (['Checkbox','Toggle'].includes(kind)) check(typeof value === 'boolean');
  else {
    value = textValue(raw,kind === 'Textarea' ? 32000 : 2048);
    if (field.choices && kind !== 'Font') check(!value || field.choices.some(([option]) => option === value),'Select an available option.');
    if ((kind === 'Range' && (!field.common || value)) || (kind === 'Number' && value)) value = numberValue(value,field.min,field.max);
  }
  if (field.common && field.tab === 'style') return sheet.write(node,context,field,value);
  if (!field.common) {
    if (component === 'elements/carousel' && key === 'slidesPerView' && !value) value = '1';
    if (kind === 'Number' && value && !key.endsWith('.view') && key !== 'slidesPerView') {
      check(Number.isInteger(+value),'Enter a whole number.');
    }
    if (component === 'html/heading' && key === 'size') {
      check(/^[1-6]$/.test(value));
      return changeTag(node,'h' + value);
    }
    if (component === 'html/list' && key === 'type') {
      check(['ul','ol'].includes(value));
      return changeTag(node,value);
    }
    if (key === 'enable_link') return wrapImage(node,value);
    if (component === 'elements/section' && (key === 'section-bg' || Object.hasOwn(sectionParts,key))) {
      return setSection(node,key,value);
    }
    if (key === 'active-slide') {
      const slides = [...node.querySelectorAll('.swiper-slide')];
      check(slides[+value - 1],'Select an existing slide.');
      setSlide(node,+value - 1);
      return;
    }
    if (component === 'widgets/chartjs') return setChart(node,key,value);
    if (widgetValue(node,component,key) !== undefined) return setWidget(node,component,key,value);
    if (component === 'elements/svg-image' && attr === 'outerHTML') return editVector(node,value);
    if (component === 'elements/svg-image' && key === 'icon') return setVector(node,value);
    if (component === 'elements/font-icon' && key === 'icon') return setIcon(node,value);
  }
  if (key.startsWith('container-')) container(node);
  let list = targets(node,field);
  if (!list.length && node === doc.body && field.child) {
    const meta = doc.createElement(key === 'title' ? 'title' : 'meta');
    if (key !== 'title') meta.name = key;
    doc.head.append(meta);
    list = [meta];
  }
  check(list.length,'The target element is missing. Add it before editing.');
  for (const el of list) {
    if (field.when === 'bg-yt') el.dataset.url = providerUrl('youtube',value);
    else if (key === 'icon') setShape(el,value);
    else if (attr === 'style') presetStyle(el,field,value);
    else setAttribute(el,field,value,component,sheet);
  }
  if (component === 'elements/carousel' && !field.common) slideLayout(node,key,value);
  if (component === 'widgets/embed-video') syncVideo(node);
}
