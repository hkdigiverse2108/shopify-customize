import componentCss from './components.css?inline';
import { check, cleanCss, fontNames, token } from './validation';

const states = { normal:'', hover:':hover', active:':active', even:':nth-of-type(2n)' };
const screens = [0,1399.98,1199.98,991.98,767.98,575.98];
export function styleContext(node, options = {}) {
  const { scope = 'element', state = 'normal', width = 0 } = options;
  const classes = [...node.classList].filter(c => token.test(c)).map(c => '.' + c);
  check(['inline','element',...classes].includes(scope) && Object.hasOwn(states,state) && screens.includes(width));
  return { scope, state, width, classes };
}

function selector(node, context) {
  const { scope, state } = context;
  const id = token.test(node.id) ? node.id : null;
  const base = scope === 'element' ? (id ? '#' + id : '') : scope;
  return base && base + states[state];
}

function variables(doc) {
  const names = new Set();
  for (const sheet of doc.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (!rule.selectorText?.includes(':root')) continue;
      for (const key of rule.style) if (/^--bs-[a-z0-9-]+$/.test(key)) names.add(key);
    }
  }
  return [...names].sort();
}
export function buildCss(doc,rules,custom) {
    let css = screens.map(width => {
      const group = rules.filter(r => r.width === width && (!r.owner || doc.getElementById(r.owner)))
        .sort((a,b) => Number(a.selector.includes(':')) - Number(b.selector.includes(':')))
        .map(r => r.selector + ' { ' + r.key + ': ' + r.value + ' !important; }').join('\n');
      return group && width ? '@media (max-width: ' + width + 'px) {\n' + group + '\n}' : group;
    }).filter(Boolean).join('\n');
    if (doc.querySelector('.swiper[data-slides-per-view],[data-component-gallery],:is(section,header,footer) > :is(.background-container,.overlay,.separator),.d-xs-none')) {
      css = componentCss + '\n' + css;
    }
    if (custom) css+='\n'+custom;
    return css;
}

export function createStyles(doc) {
  const sheet = new doc.defaultView.CSSStyleSheet();
  doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
  const names = variables(doc);
  let rules = [], css = '', custom = '';
  function update() {
    css=buildCss(doc,rules,custom);
    sheet.replaceSync(css);
    const fonts = new Set();
    function add(family) {
      const name = family?.split(',')[0].replaceAll(/["']/g,'').trim();
      if (name && fontNames.includes(name)) fonts.add(name);
    }
    for (const r of rules) if (r.key.includes('font') && (!r.owner || doc.getElementById(r.owner))) add(r.value);
    for (const el of doc.querySelectorAll('[style*="font-family"]')) add(el.style.fontFamily);
    for (const link of doc.head.querySelectorAll('link[data-font-family]')) {
      if (!fonts.delete(link.dataset.fontFamily)) link.remove();
    }
    for (const name of fonts) {
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.dataset.fontFamily = name;
      link.referrerPolicy = 'no-referrer';
      link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name) + '&display=swap';
      doc.head.append(link);
    }
  }
  function read(node, context, key) {
    if (context.scope === 'inline') return node.style.getPropertyValue(key);
    const match = selector(node,context);
    return rules.find(r => r.width === context.width && r.selector === match && r.key === key)?.value || '';
  }
  function put(selector, width, key, value, owner) {
    rules = rules.filter(r => r.selector !== selector || r.width !== width || r.key !== key);
    if (value) rules.push({ selector, width, key, value, owner });
  }
  function write(node, context, field, raw) {
    const value = cleanCss(field.key,raw,field.kind);
    if (context.scope === 'inline') {
      check(context.state === 'normal' && !context.width,'Inline styles apply to all widths and states.');
      node.style.setProperty(field.key, value);
      return;
    }
    if (context.scope === 'element' && !node.id && value) node.id = 'bn-' + crypto.randomUUID().slice(0,10);
    const target = selector(node,context);
    if (!target && !value) return;
    check(target,'Set a valid ID in Content or choose Inline.');
    put(target,context.width,field.key,value,context.scope === 'element' ? node.id : '');
  }
  function rename(old, id, copy = false) {
    if (!old) return;
    const affected = rules.filter(r => r.owner === old);
    if (!affected.length) return;
    check(token.test(id),'Keep an ID while this element has stylesheet rules.');
    if (!copy) rules = rules.filter(r => r.owner !== old);
    for (const r of affected) put('#' + id + r.selector.slice(old.length + 1),r.width,r.key,r.value,id);
  }
  function globals() {
    const computed = doc.defaultView.getComputedStyle(doc.documentElement);
    return names.flatMap(key => {
      const value = computed.getPropertyValue(key).trim();
      const kind = CSS.supports('color', value) ? 'Color' : key.includes('font-family') || key.includes('font-sans') ||
        key.endsWith('monospace') ? 'Font' : /^-?[\d.]+(?:px|rem|em|%)$/.test(value) ? 'CssUnit' : null;
      if (!kind) return [];
      return [{key, value, kind, label:key.slice(5).replaceAll('-', ' '), changed:rules.some(r => r.key === key)}];
    });
  }
  function variable(key,raw) {
    const item = globals().find(x => x.key === key);
    check(item);
    put(':root',0,key,cleanCss(key, raw,item.kind),'');
  }
  function merge(items) {
    for (const r of items) {
      if (!rules.some(prev=>prev.selector===r.selector && prev.key===r.key && prev.width===r.width)) rules.push(r);
    }
  }
  return { get custom(){return custom;}, set custom(value){custom=value;update();},merge, read, write, update, globals, variable, rename, get css() { return css; },
    snapshot: () => JSON.stringify(rules), restore: data => { rules = JSON.parse(data); update(); } };
}
