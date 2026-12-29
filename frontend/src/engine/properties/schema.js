import base from '../../features/properties/data/base.json';
import html from '../../features/properties/data/html.json';
import elements from '../../features/properties/data/elements.json';
import widgets from '../../features/properties/data/widgets.json';
import embeds from '../../features/properties/data/embeds.json';
import { matchNode, canEdit } from '../matching';
import { background, sectionParts, shapes } from './sections';
import { chartFields } from './widgets';
import { animations } from '../../services/animations';

const definitions = {...html.entries,...elements.entries,...widgets.entries,...embeds.entries};
export const common = [...base.entries._base,
  { key:'box-shadow', label:'Box shadow', kind:'Text', group:'Appearance', attr:'style', tab:'style' },
  { key:'text-shadow', label:'Text shadow', kind:'Text', group:'Appearance', attr:'style', tab:'style' }
];
export function componentKey(node) {
  if (node === node.ownerDocument.body) return 'html/html';
  if (node.matches('header,footer,section,body > main,body > nav:not(:has(> .pagination))')) return 'elements/section';
  if (node.matches('nav') && node.querySelector(':scope > .pagination')) return 'html/pagination';
  if (node.matches('.c-compare')) return 'elements/image-compare';
  if (node.matches('.swiper')) return 'elements/carousel';
  if (node.matches('div.form-check') && node.querySelector('input[type=checkbox]')) return 'html/checkbox';
  if (node.matches('div') && node.firstElementChild?.matches('.form-check') && node.querySelector('input[type=radio]')) return 'html/radiobutton';
  return matchNode(node).key;
}

export const extra = {
  'elements/image-compare': [
    {key:'left',attr:'src',label:'Left image',child:'.c-compare__left',kind:'Image'},
    {key:'right',attr:'src',label:'Right image',child:'.c-compare__right',kind:'Image'},
    {key:'--value',attr:'style',label:'Split',kind:'Range',min:0,max:100,step:1}
  ],
  'html/audio':[{key:'controls',attr:'controls',child:'audio',kind:'Checkbox',label:'Controls'}],
  'html/tablecell':[{key:'colspan',attr:'colspan',label:'Column span',kind:'Number',min:1,max:100},
    {key:'rowspan',attr:'rowspan',label:'Row span',kind:'Number',min:1,max:100}],
  'elements/carousel':[{key:'active-slide',group:'Carousel',kind:'Number',label:'Current slide',min:1,max:100}],
  'elements/gallery':[], 'embeds/embed':[]
};
extra['html/tableheadercell'] = extra['html/tablecell'];

function usable(node, component, field) {
  if (field.parent && !node.parentElement?.matches(field.parent)) return false;
  if (component === 'elements/section') {
    if (field.when?.startsWith('bg-')) return background(node) === field.when;
    if (field.when) return !!node.querySelector(sectionParts[field.when]);
    if (field.key === 'parallax') return background(node) !== 'none';
  }
  if (component === 'elements/gallery' && field.when) return node.classList.contains(field.when);
  if (component === 'widgets/embed-video') {
    if (field.key === 'video_id') return node.dataset.t !== 'h';
    if (['url','poster'].includes(field.key)) return node.dataset.t === 'h';
  }
  if (field.attr === 'innerHTML' && !field.child && !canEdit(node)) return false;
  return true;
}

export function propertyFields(node, component) {
  const fields = [...(definitions[component] || []), ...(extra[component] || [])];
  if (component === 'widgets/chartjs') fields.push(...chartFields(node));
  if (!fields.some(f => f.attr === 'innerHTML') && canEdit(node) && !node.querySelector('*')) {
    fields.push({key:'innerHTML',label:'Text',kind:'Textarea',attr:'innerHTML'});
  }
  const local = fields.map((field,i) => {
    const f = {group:'Content',...field,id:'content-' + i,tab:'content'};
    if (f.key === 'class') f.kind = 'Tags';
    if (component === 'elements/carousel' && (f.key === 'slidesPerView' || f.key.endsWith('.view'))) {
      f.min = 1;
      f.max = 100;
    }
    if (component === 'widgets/lottie' && f.key === 'path') {
      f.kind = 'Select';
      f.choices = animations.map(v => [v,v.split('/').at(-1)]);
    }
    if (component === 'html/pagination' && node.matches('nav')) f.child = ':scope > .pagination';
    if (component === 'html/html') f.label = ({title:'Page title',description:'Description',keywords:'Keywords'})[f.key];
    if (f.when?.endsWith('separator') && f.key === 'icon') {
      f.kind = 'Select';
      f.label = 'Shape';
      f.choices = Object.keys(shapes).map(v => [v,v]);
    }
    if (component === 'elements/figure' && f.kind === 'CssUnit') f.attr = 'style';
    if (component === 'html/video' && ['width','height'].includes(f.key)) {
      f.kind = 'Number';
      f.min = 1;
      f.max = 10000;
    }
    if (component === 'html/iframe' || component === 'embeds/embed') {
      delete f.child;
      if (['width','height'].includes(f.key)) { f.kind = 'CssUnit'; f.attr = 'style'; }
      else f.attr = 'data-url';
    }
    if (f.key === 'autoplay' && component === 'widgets/embed-video') f.label = 'Autoplay';
    if (component === 'elements/section' && f.when === 'bg-yt') f.label = 'YouTube URL';
    if (['html/checkbox','html/radiobutton'].includes(component) && !node.matches('input')) f.child = 'input';
    if (component === 'html/radiobutton' && !node.matches('input') && ['value','checked'].includes(f.key)) {
      f.child = ':scope > .form-check:first-child input';
      f.label = 'First option · ' + f.label;
    }
    if (f.when?.endsWith('separator') && f.child) f.child = ':scope > ' + f.child;
    if (component === 'elements/svg-image' && f.key === 'code') f.label = 'SVG markup';
    return f;
  }).filter(f => usable(node, component,f));
  return [...local,...common.map((field,i) => {
    const f = {...field,id:'common-' + i,common:true};
    if (f.key === 'font-family') f.kind = 'Font';
    if (f.key === 'class') f.tab = 'advanced';
    if (f.key === 'id') f.label = 'Element ID';
    if (f.group === 'Hide based on device screen width') f.group = 'Hide on devices';
    if (f.group === 'Display') f.group = ['color','background-color','opacity'].includes(f.key) ? 'Appearance' : 'Layout';
    return f;
  })];
}

export function targets(node, f) {
  const doc = node.ownerDocument;
  if (node === doc.body && f.child) return [...doc.head.querySelectorAll(f.child)];
  if (f.when === 'bg-yt') return [...node.querySelectorAll(':scope > .background-container > .iframe-container')];
  if (f.key?.startsWith('container-')) return [...node.querySelectorAll(':scope > .container, :scope > .container-fluid')].slice(0,1);
  if (f.parent) return [node.parentElement];
  if (f.child) return [...node.querySelectorAll(f.child)];
  return [node];
}
