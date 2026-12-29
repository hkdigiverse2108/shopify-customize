import { rememberOrder } from './attributeOrder';
import { setSlide } from './carousel';
import { uniqueIds, makeNode } from '../fragments';
import { check, textValue, linkValue, assetUrl } from './validation';

const lists = {
  'html/list': ['Item', 'li'], 'html/listgroup':['Item','li'],
  'html/selectinput':['Option','option'], 'html/gridrow':['Column', '[class*="col-"],.col'],
  'elements/gallery':['Image','.item'], 'elements/tabs':['Tab','.nav-link','nav .nav-tabs'],
  'elements/accordion':['Panel','.accordion-item'], 'elements/social-icons':['Link','li'],
  'elements/carousel':['Slide','.swiper-slide','.swiper-wrapper'], 'html/table':['Row','tr','tbody'],
  'html/breadcrumbs':['Crumb','li'], 'html/pagination':['Page','li'], 'html/tablerow':['Cell','td,th']
};
export const points = ['xs','sm','md','lg','xl','xxl'];
function column(node) {
  return Object.fromEntries(points.map(size => {
    const prefix = size === 'xs' ? 'col' : 'col-' + size;
    const cls = [...node.classList].find(c => c === prefix || new RegExp('^' + prefix + '-(auto|[1-9]|1[0-2])$').test(c));
    return [size, cls === prefix ? 'equal' : cls?.slice(prefix.length + 1) || ''];
  }));
}
function children(node, key) {
  const [name, selector, root] = lists[key] || [];
  const box = key === 'html/pagination' && node.matches('nav') ? node.querySelector('.pagination') : root ? node.querySelector(root) : node;
  if (!box || !selector) return {};
  const rows = [...box.children].filter(el => el.matches(selector));
  const panes = key === 'elements/tabs' ? [...node.querySelectorAll(':scope > .tab-content > .tab-pane')] : [];
  return { name, box, rows, panes };
}

function labelFor(row, key) {
  if (key === 'elements/accordion') return row.querySelector('.accordion-button');
  if (key === 'elements/social-icons') return row.querySelector('span');
  if (key === 'elements/carousel') return row.querySelector('p');
  if (key === 'elements/gallery') return row.querySelector('figcaption');
  if (key === 'html/gridrow') return row.querySelector('h3');
  if (key === 'html/table') return null;
  return row.querySelector('a') || row;
}

export function collection(node,key) {
  if (key === 'html/gridcolumn') return {name:'Column', single:true, items:[{grid:column(node)}]};
  const {name, rows} = children(node,key);
  if (!rows) return null;
  return { name, items: rows.map(row => {
    const label = labelFor(row,key);
    const info = { title:row.textContent.trim().slice(0,48), active:row.matches('.active,.swiper-slide-active') || !!row.querySelector('.collapse.show') };
    if (label && !label.children.length) info.text = label.textContent.trim();
    if (row.matches('option')) Object.assign(info,{value:row.value, selected:row.hasAttribute('selected')});
    if (row.querySelector('a')) info.href = row.querySelector('a').getAttribute('href') || '';
    if (row.querySelector('img')) info.src = row.querySelector('img').getAttribute('src') || '';
    if (key === 'html/gridrow') info.grid = column(row);
    return info;
  }) };
}

function activate(node,key,index) {
  const { rows,panes } = children(node,key);
  rows.forEach((row,i) => {
    const active = i === index;
    if (key === 'elements/tabs') {
      row.classList.toggle('active',active);
      row.setAttribute('aria-selected',active);
      panes[i]?.classList.toggle('active',active);
      panes[i]?.classList.toggle('show',active);
    } else if (key === 'elements/accordion') {
      row.querySelector('.accordion-collapse')?.classList.toggle('show',active);
      row.querySelector('.accordion-button')?.classList.toggle('collapsed',!active);
      row.querySelector('.accordion-button')?.setAttribute('aria-expanded',active);
    } else if (key === 'html/selectinput') {
      rememberOrder(row);
      row.toggleAttribute('selected',active);
    }
  });
}

function add(node, key, box, rows, name) {
  const doc = node.ownerDocument;
  check(rows.length < 100, 'Use up to 100 items.');
  if (key === 'html/tablerow') {
    const cell = doc.createElement(node.closest('thead') ? 'th' : 'td');
    cell.textContent = 'Cell';
    box.append(cell);
    return;
  }
  const source = makeNode(doc, {type:'Components',id:key});
  const sample = children(source,key);
  const row = sample.rows[0];
  check(row, 'This item needs a container.');
  const n = rows.length + 1;
  const label = labelFor(row,key);
  if (label && !label.children.length) label.textContent = name + ' ' + n;
  if (key === 'html/gridrow') row.className = 'col';
  if (key === 'html/selectinput') row.value = 'value' + n;
  if (key === 'elements/tabs') {
    const pane = sample.panes[0];
    row.setAttribute('aria-controls',pane.id);
    pane.setAttribute('aria-labelledby',row.id);
    node.querySelector('.tab-content').append(pane);
  }
  if (key === 'elements/accordion') {
    if (!node.id) node.id = 'accordion-' + crypto.randomUUID().slice(0,8);
    row.querySelector('.collapse').dataset.bsParent = '#' + node.id;
  }
  if (key === 'html/table' && rows.length) {
    const fresh = uniqueIds(rows.at(-1).cloneNode(true),doc);
    for (const cell of fresh.cells) cell.textContent = 'Cell';
    box.append(fresh);
  } else box.append(row);
  if (['elements/accordion','elements/tabs'].includes(key)) activate(node,key,n - 1);
}

export function editCollection(node,key,{action,index,field,value}) {
  const {name,box,rows,panes} = children(node,key);
  if (action === 'add' && box) return add(node,key,box,rows,name);
  const row = key === 'html/gridcolumn' ? node : rows?.[index];
  check(row && Number.isInteger(index),'This item no longer exists.');
  if (action === 'grid') {
    check(points.includes(field) && ['', 'auto','equal',...Array.from({length:12},(_,i)=>String(i+1))].includes(value));
    const prefix = field === 'xs' ? 'col' : 'col-' + field;
    for (const c of [...row.classList]) if (new RegExp('^' + prefix + '(-(auto|[1-9]|1[0-2]))?$').test(c)) row.classList.remove(c);
    if (value) row.classList.add(prefix + (value === 'equal' ? '' : '-' + value));
    if (![...row.classList].some(c => /^col(-|$)/.test(c))) row.classList.add('col');
    return;
  }
  check(rows && index >= 0);
  const current = rows.find(el => el.matches('.swiper-slide-active'));
  if (action === 'remove') {
    row.remove();
    panes[index]?.remove();
    if (['elements/tabs','elements/accordion'].includes(key)) activate(node,key,Math.max(0,index-1));
  } else if (action === 'activate') activate(node,key,index);
  else if (action === 'up' || action === 'down') {
    const other = index + (action === 'up' ? -1 : 1);
    check(rows[other]);
    const method = action === 'up' ? 'before' : 'after';
    rows[other][method](row);
    if (panes[other] && panes[index]) panes[other][method](panes[index]);
  } else if (action === 'text') {
    const label = labelFor(row,key);
    check(label && !label.children.length,'Select the nested text element instead.');
    label.textContent = textValue(value,1000);
  } else if (action === 'value' && row.matches('option')) row.setAttribute('value',textValue(value));
  else if (action === 'href') row.querySelector('a').setAttribute('href',linkValue(value));
  else if (action === 'src') row.querySelector('img').setAttribute('src',assetUrl(value));
  else check(false);
  if (key === 'elements/carousel' && (current || action === 'activate')) {
    const next = [...box.children];
    const active = action === 'activate' ? index : next.indexOf(current);
    setSlide(node,active < 0 ? Math.max(0,index-1) : active);
  }
}
