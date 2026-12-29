import { useMemo, useState } from 'react';
import { ValueInput } from '../ValueInput/ValueInput';
import styles from './ColorPicker.module.css';

function formats(value) {
  if (!value || !CSS.supports('color',value) || /^var\(/.test(value)) return [value,value,value];
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.fillStyle = value;
  ctx.fillRect(0,0,1,1);
  const [r,g,b,alpha] = ctx.getImageData(0,0,1,1).data;
  const hex = '#' + [r,g,b,...(alpha === 255 ? [] : [alpha])].map(n => n.toString(16).padStart(2,'0')).join('').toUpperCase();
  const [x,y,z] = [r,g,b].map(n => n / 255);
  const hi = Math.max(x,y,z), low = Math.min(x,y,z), delta = hi-low, l = (hi+low)/2;
  const hue = !delta ? 0 : hi === x ? (y-z)/delta : hi === y ? 2+(z-x)/delta : 4+(x-y)/delta;
  const sat = delta ? delta / (1-Math.abs(2*l-1)) : 0;
  const a = alpha === 255 ? '' : ' / ' + +(alpha/255).toFixed(3);
  return [hex,'rgb(' + [r,g,b].join(' ') + a + ')',
    'hsl(' + (Math.round(60*hue)+360)%360 + ' ' + Math.round(sat*100) + '% ' + Math.round(l*100) + '%' + a + ')'];
}
export function ColorPicker({label,value,onChange}) {
  const [mode,setMode] = useState(0);
  const colors = useMemo(() => formats(value), [value]);
  return <div className={styles.picker}>
    <input type="color" value={/^#[\da-f]{6}/i.test(colors[0]) ? colors[0].slice(0,7) : '#000000'}
      aria-label={label + ' swatch'} title="Choose a color" onChange={e => onChange(e.target.value)} />
    <ValueInput label={label} value={colors[mode]} onChange={onChange} maxLength={140} placeholder="Default" />
    <button type="button" title="Switch HEX, RGB or HSL" aria-label={label + ' color format'}
      onClick={() => setMode((mode+1)%3)}>{['HEX','RGB','HSL'][mode]}</button>
  </div>;
}
