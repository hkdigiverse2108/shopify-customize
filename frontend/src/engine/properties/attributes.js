import { rememberOrder } from './attributeOrder';
import { check, textValue, linkValue, assetUrl, token, numberValue, cleanCss } from './validation';
import { classChoices } from './values';
import { providerUrl } from './providers';

export function setId(node,value,sheet) {
  const doc = node.ownerDocument;
  const old = node.id;
  check(!value || token.test(value),'Start with a letter or underscore. Use letters, numbers, hyphens or underscores.');
  check(!value || !doc.getElementById(value) || value === old,'This ID already exists.');
  sheet.rename(old,value);
  if (value) node.id = value;
  else node.removeAttribute('id');
  if (!old) return;
  const names = ['for','aria-controls','aria-labelledby','aria-describedby','href','data-bs-target','data-bs-parent'];
  for (const el of doc.querySelectorAll(names.map(n => '[' + n + ']').join(','))) {
    for (const key of names) {
      const ref = el.getAttribute(key);
      if (!ref) continue;
      const previous = ['href','data-bs-target','data-bs-parent'].includes(key) ? '#' + old : old;
      const parts = ref.split(' ');
      if (parts.includes(previous)) {
        check(value,'This ID is referenced by another element. Rename it instead.');
        el.setAttribute(key,parts.map(v => v === previous ? previous.replace(old,value) : v).join(' '));
      }
    }
  }
}

export function setAttribute(el,f,value,component,sheet) {
  const {key,attr,kind} = f;
  rememberOrder(el);
  check(attr && /^[a-z][\w-]*$/i.test(attr) && !/^on/i.test(attr));
  if (kind === 'Color' && value !== 'none') value = cleanCss('color',value,kind);
  if (attr === 'for' && value) check(token.test(value),'Use the ID of the associated input.');
  if (attr === 'id') return setId(el,value,sheet);
  if (attr === 'class') {
    if (kind === 'Tags') {
      const names = value.trim().split(/\s+/).filter(Boolean);
      check(names.length <= 64 && names.every(v => /^[-\w]+$/.test(v) && v.length <= 100),'Use valid space-separated class names.');
      if (!names.length) el.removeAttribute('class');
      else el.setAttribute('class',[...new Set(names)].join(' '));
      return;
    }
    const selected = kind === 'Toggle' ? (value ? f.on : f.off) : value;
    const allowed = classChoices(f);
    check(!selected || allowed.includes(selected));
    for (const cls of allowed) el.classList.remove(cls);
    if (selected) el.classList.add(selected);
    if (el.matches('.progress-bar') && f.label === 'Progress') el.setAttribute('aria-valuenow',selected.replace('w-','') || '0');
    return;
  }
  if (kind === 'Checkbox') {
    if (attr.startsWith('data-')) el.setAttribute(attr,String(value));
    else {
      if (attr === 'checked' && el.type === 'radio' && value) {
        for (const peer of el.ownerDocument.querySelectorAll('input[type=radio]')) {
          if (peer !== el && peer.form === el.form && peer.name === el.name) {
            rememberOrder(peer);
            peer.removeAttribute('checked');
          }
        }
      }
      el.toggleAttribute(attr,value);
    }
    return;
  }
  if (attr === 'innerHTML' || (attr === 'value' && el.matches('textarea'))) {
    check(!el.querySelector('img,video,input,select,svg,iframe,button'),'Select the nested text to preserve other components.');
    el.textContent = textValue(value,32000);
    return;
  }
  if (attr === 'data-url') {
    value = component === 'html/iframe' ? assetUrl(value) : providerUrl(el.dataset.provider || 'embed',value);
    const info = el.firstElementChild;
    if (info) info.textContent = (el.dataset.provider || 'Frame') + ' · ' + (value || 'Enter a URL');
  } else if (['href','action','cite'].includes(attr)) value = linkValue(value);
  else if (['src','poster','data'].includes(attr)) value = assetUrl(value);
  else if (attr === 'rel') check(/^[a-zA-Z -]*$/.test(value),'Enter valid link relations.');
  else if (attr === 'name' && value) check(/^[\w.-]{1,96}$/.test(value),'Use a valid field name.');
  if (component === 'widgets/paypal' && key === 'business' && value) {
    check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value),'Enter a valid merchant email.');
  }
  if (component === 'widgets/paypal' && key === 'currency_code') check(/^[A-Z]{3}$/.test(value),'Use a three-letter currency code.');
  if (attr === 'target' && value === '_blank' && !el.relList.contains('noopener')) el.relList.add('noopener');
  if (kind === 'Number' && value && ['width','height','rows','cols'].includes(key)) numberValue(value,1,10000);
  if (value === '') el.removeAttribute(attr);
  else el.setAttribute(attr,value);
}
