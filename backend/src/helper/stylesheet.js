import postcss from 'postcss';
import { HttpError } from '../common/httpStatus.js';

const invalid=message=>{ throw new HttpError(422,message); };

// Allow ordinary CSS and responsive groups, without external imports, resource loads or raw HTML.
export function cleanStylesheet(source='') {
  if (!source.trim()) return '';
  if (Buffer.byteLength(source)>131072) throw new HttpError(413,'Keep page CSS below 128 KiB.');
  if (/[<\\\x00-\x08\x0b\x0c\x0e-\x1f]/.test(source)) invalid('Remove markup and escapes from CSS.');
  let root;
  try {root=postcss.parse(source,{from:undefined});}
  catch (err) {invalid('Invalid CSS on line '+(err.line||1)+'. Check the syntax.');}
  let count=0;
  for (const group of root.nodes) {
    if (group.type==='comment') continue;
    const media=group.type==='atrule';
    const isMedia=media&&group.name==='media'&&group.nodes&&/^[\w ():\-.,/]+$/.test(group.params);
    const isKeyframes=media&&/^(?:-webkit-)?keyframes$/i.test(group.name)&&group.nodes&&/^[a-zA-Z_-][\w-]{0,79}$/.test(group.params.trim());
    if (media && !isMedia && !isKeyframes) {
      invalid('Only @media and @keyframes groups are supported.');
    }
    for (const rule of media?group.nodes:[group]) {
      if (rule.type==='comment') continue;
      const validKey=isKeyframes&&rule.type==='rule'&&rule.selector&&/^(?:from|to|\d{1,3}(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d{1,3}(?:\.\d+)?%))*$/i.test(rule.selector.trim());
      if (!validKey&&(rule.type!=='rule'||!rule.selector||rule.selector.length>500||!/^[-\w\s,.#\[\]="'*:()>+~^$|]+$/.test(rule.selector))) {
        invalid('Use a simple CSS selector on line '+rule.source.start.line+'.');
      }
      for (const d of rule.nodes) {
        if (d.type==='comment') continue;
        if (++count>2000 || d.type!=='decl' || !/^-{0,2}[a-z][a-z0-9-]*$/i.test(d.prop) || !d.value || d.value.length>1024 ||
          /(?:url|image-set|image|src|expression|element|paint|attr)\s*\(|behavior|binding|[{}@<>\\;]/i.test(d.prop+':'+d.value)) {
          invalid('Unsupported declaration on line '+d.source.start.line+'. Set background images in the inspector.');
        }
      }
    }
  }
  return source;
}
