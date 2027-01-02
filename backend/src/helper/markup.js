import { parse, parseFragment, serialize } from 'parse5';
import { HttpError } from '../common/httpStatus.js';

const tags = new Set(('html head title meta link body section article header main aside nav footer address div span p ' +
  'h1 h2 h3 h4 h5 h6 a button form fieldset legend input label select option optgroup textarea canvas ' +
  'table caption thead tbody tfoot tr td th ol ul li dl dt dd figure figcaption img picture video audio source ' +
  'hr br strong b em small i u mark s sub sup pre code cite blockquote time details summary ' +
  'dialog datalist output progress meter abbr dfn kbd samp var wbr ' +
  'svg path g circle ellipse line polygon rect polyline defs lineargradient radialgradient stop clippath mask pattern text tspan textpath use symbol switch view ' +
  'filter fegaussianblur feoffset feblend fecolormatrix fecomponenttransfer fefunca fefuncr fefuncg fefuncb fedropshadow femerge femergenode feflood fecomposite feturbulence fedisplacementmap femorphology feconvolvematrix marker desc animate animatetransform set').split(' '));
const attributes = new Set(('action alt autocomplete autocorrect border cellspacing charset checked cite class color colspan content controls cx cy d ' +
  'enable-background enctype fill fill-rule for height href id lang dir loading loop method minlength maxlength min max step multiple muted name ' +
  'opacity placeholder playsinline points poster preload preserveaspectratio r rel required role rows cols rowspan rx ry scope sizes src stroke stroke-linecap ' +
  'stroke-linejoin stroke-width style tabindex target title transform type value version viewbox width x x1 x2 y y1 y2 xmlns xmlns:xlink xml:space ' +
  'gradientunits gradienttransform offset stop-color stop-opacity clip-path text-anchor dominant-baseline font-family font-size font-weight letter-spacing startoffset spacing ' +
  'download autofocus disabled selected autoplay readonly referrerpolicy hidden spellcheck align face size').split(' '));
const sheets = new Set(['/landing/css/style.bundle.css','/landing/css/custom.css']);
const invalid = message => { throw new HttpError(422,message); };
function url(value,media = false) {
  if (!value) return;
  if (/[\x00-\x1f\\<>"\x7f]|^\/\/|(?:^|\/)\.\.(?:\/|$)|%2e|%5c/i.test(value) || value.trim() !== value) invalid('Invalid resource path.');
  if (media && !/^https:\/\//i.test(value) && !/^\/(?:landing\/demo\/img\/[\w./-]+|alpine\.jpg|api\/media\/[a-f\d]{24}\/content)$/.test(value)) invalid('Use an HTTPS or library image.');
  let parsed;
  try { parsed = new URL(value,'https://blocknest.invalid/'); } catch { invalid('Invalid link.'); }
  if (!['https:','http:','tel:','mailto:'].includes(parsed.protocol) || parsed.username || parsed.password) invalid('Unsafe link protocol.');
}
function css(key,value) {
  if (!/^(?:--)?[a-z][a-z0-9-]*$/i.test(key) || /[;{}<>\\@\x00-\x1f]|\/\*|expression\s*\(|image-set\s*\(|behavior|-moz-binding/i.test(value + key)) invalid('Unsupported CSS value.');
  if (/url\s*\(/i.test(value)) {
    const match = /^url\(["']?([^"'()\s]+)["']?\)$/.exec(value);
    if (!match || !['background','background-image'].includes(key)) invalid('Unsupported CSS resource.');
    url(match[1],true);
  }
}
function inspect(node,block) {
  const tag = node.tagName;
  if (!tags.has(tag.toLowerCase()) || (block && ['html','head','body','meta','link'].includes(tag))) invalid('Unsupported element <' + tag + '> in saved content.');
  const attr = Object.fromEntries(node.attrs.map(a=>[a.name,a.value]));
  if (tag === 'link' && (attr.rel !== 'stylesheet' || (!sheets.has(attr.href) &&
    !/^https:\/\/fonts\.googleapis\.com\/css2\?family=[\w%+.-]+&display=swap$/.test(attr.href)))) invalid('Unknown stylesheet.');
  for (const a of node.attrs) {
    const key = ((a.prefix ? a.prefix + ':' : '') + a.name).toLowerCase();
    const v = a.value;
    if (/^on|^data-bn-/.test(key) || ['http-equiv','srcdoc','formaction','srcset'].includes(key)) invalid('Active content is not allowed.');
    if (!attributes.has(key) && !/^(?:data|aria)-[a-z0-9_-]+$/.test(key)) continue;
    if (['src','poster','href','action','cite'].includes(key)) url(v,['src','poster'].includes(key));
    if (['fill','stroke','color'].includes(key) && /url\s*\(|\\/i.test(v)) invalid('Invalid vector color.');
    if (key === 'style') for (const row of v.split(';')) {
      if (!row.trim()) continue;
      const colon = row.indexOf(':');
      if (colon < 1) invalid('Invalid inline style.');
      css(row.slice(0,colon).trim(),row.slice(colon+1).trim());
    }
  }
  node.attrs = node.attrs.filter(a => attributes.has(((a.prefix ? a.prefix + ':' : '')+a.name).toLowerCase()) ||
    /^(?:data|aria)-[a-z0-9_-]+$/i.test(a.name));
  if (attr['data-chart']) {
    let chart;
    try { chart=JSON.parse(attr['data-chart']); } catch { invalid('Invalid chart.'); }
    const data = chart?.data;
    if (!['bar','line','pie','scatter','bubble','doughnut','polarArea','radar'].includes(chart?.type) ||
      !Array.isArray(data?.labels) || data.labels.length>64 || !Array.isArray(data.datasets) || data.datasets.length>12 ||
      data.datasets.some(d => !Array.isArray(d?.data) || d.data.length>64 || d.data.some(n=>!Number.isFinite(n)))) invalid('Invalid chart values.');
    node.attrs.find(a=>a.name==='data-chart').value=JSON.stringify({type:chart.type,data:{
      labels:data.labels.map(v=>String(v).slice(0,80)),datasets:data.datasets.map(d=>({data:d.data,label:String(d.label||'').slice(0,80)}))
    }});
  }
}

export function cleanContent({html,rules},block=false) {
  if (Buffer.byteLength(html) > (block ? 512*1024 : 2*1024*1024)) throw new HttpError(413,block?'Blocks are limited to 512 KiB.':'Pages are limited to 2 MiB.');
  for (const rule of rules) {
    css(rule.key,rule.value);
    if (rule.owner && rule.selector.split(':')[0] !== '#'+rule.owner) invalid('Invalid rule owner.');
  }
  const root = block ? parseFragment(html) : parse(html);
  let count = 0, base = false;
  function walk(node,depth) {
    if (++count>45000 || depth>90) invalid('Page structure is too complex.');
    if (node.tagName) {
      inspect(node,block);
      if (node.tagName==='link' && node.parentNode?.tagName==='head' && node.attrs.some(a=>a.name==='id' && a.value==='landing-css') && node.attrs.some(a=>a.name==='href' && a.value==='/landing/css/style.bundle.css')) base=true;
    }
    if (!node.childNodes) return;
    node.childNodes=node.childNodes.filter(child=>child.nodeName!=='#comment');
    for (const child of node.childNodes) walk(child,depth+1);
  }
  walk(root,0);
  if (block && (root.childNodes.filter(n=>n.tagName).length !== 1 || root.childNodes.some(n=>n.nodeName==='#text' && n.value.trim()))) invalid('Choose a single reusable element.');
  if (!block && !base) invalid('The page must include the Landing stylesheet.');
  return { html:serialize(root),rules };
}
