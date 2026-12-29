import { targets } from './schema';
import { widgetValue } from './widgets';
import { background, sectionParts, shapes } from './sections';
import { token } from './validation';

export function classChoices(f) {
  return [...new Set([...(f.allowed || []),...(f.choices || []).map(([value]) => value),f.on,f.off]
    .filter(item => item && typeof item === 'string').map(item => item.trim()).filter(item => token.test(item)))];
}
function styleValue(value, key) {
  if (key === 'background-image') return value.match(/^url\(["']?(.+?)["']?\)$/)?.[1] || '';
  if (key === '--bs-breadcrumb-divider') return value.replace(/^["']|["']$/g,'');
  if (key === 'grid-template-columns') return value.match(/repeat\((\d+)/)?.[1] || '3';
  if (key === 'flex-basis') return value.match(/\/\s*(\d+)/)?.[1] || '3';
  if (key === '--value') return parseFloat(value) || 0;
  return value;
}

export function describeField(node, component, f, sheet, context, computed) {
  const { key, kind, attr } = f;
  const el = targets(node,f)[0];
  if (f.common && f.tab === 'style') {
    const own = sheet.read(node,context,key);
    let value = styleValue(own || computed.getPropertyValue(key),key);
    if (kind === 'CssUnit' && !own) value = value.replace(/^-?[\d.]+px$/,n => +parseFloat(n).toFixed(2) + 'px');
    return {...f,value,changed:!!own};
  }
  function get() {
    if (attr === 'style') {
      const val = el?.style.getPropertyValue(key) || '';
      if (kind === 'Toggle') return val === f.on;
      return styleValue(val || (el && node.ownerDocument.defaultView.getComputedStyle(el).getPropertyValue(key)) || '',key);
    }
    if (f.when === 'bg-yt') return el?.dataset.url || '';
    if (key === 'size' && component === 'html/heading') return node.localName.slice(1);
    if (key === 'type' && component === 'html/list') return node.localName;
    if (component === 'widgets/chartjs' && !f.common) return key === 'type' ? JSON.parse(node.dataset.chart).type : f.value;
    if (component === 'elements/section' && !f.common) {
      if (key === 'section-bg') return background(node);
      if (sectionParts[key]) return !!node.querySelector(sectionParts[key]);
      if (key === 'icon') return Object.keys(shapes).find(shape => shapes[shape] === el?.querySelector('path')?.getAttribute('d')) || '';
    }
    if (key === 'enable_link') return !!node.parentElement?.matches('a');
    if (key === 'active-slide') return node.dataset.activeSlide || '1';
    if (key === 'icon') return component === 'elements/font-icon' ? [...node.classList].filter(c => !/^la-(lg|\dx)$/.test(c)).join(' ') : '';
    if (attr === 'outerHTML') return node.outerHTML;
    if (attr === 'innerHTML') return el?.textContent || '';
    if (node.matches('textarea') && key === 'value') return node.defaultValue;
    if (attr === 'class' && kind !== 'Tags') {
      if (kind === 'Toggle') return !!el?.classList.contains(f.on);
      return classChoices(f).find(c => el?.classList.contains(c)) || '';
    }
    if (kind === 'Checkbox') return attr.startsWith('data-') ? el?.getAttribute(attr) === 'true' : !!el?.hasAttribute(attr);
    const custom = widgetValue(node,component,key);
    if (custom !== undefined) return custom;
    return el?.getAttribute(attr) ?? '';
  }
  return {...f,value:get()};
}
