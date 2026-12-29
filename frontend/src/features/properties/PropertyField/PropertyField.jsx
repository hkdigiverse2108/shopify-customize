import { useEditor } from '../../../context/EditorContext';
import { useEffect, useState } from 'react';
import { AlignLeft, AlignRight, AlignCenter, AlignJustify, RotateCcw, X } from 'lucide-react';
import { Select } from '../../../components/common/Select/Select';
import { ValueInput } from '../../../components/common/ValueInput/ValueInput';
import { ColorPicker } from '../../../components/common/ColorPicker/ColorPicker';
import { CatalogPicker } from '../CatalogPicker/CatalogPicker';
import { SizeInput } from '../SizeInput/SizeInput';
import styles from './PropertyField.module.css';

const alignment = {left:AlignLeft,center:AlignCenter,right:AlignRight,justify:AlignJustify,'':X};
function Range({field,change}) {
  const { min=0, max=100, step=1, label, value } = field;
  const [current,set] = useState(value || min);
  useEffect(() => set(value || min), [value,min]);
  return <div className={styles.range}>
    <input type="range" aria-label={label + ' slider'} min={min} max={max} step={step} value={current}
      onChange={e => set(e.target.value)} onPointerUp={e => change(e.currentTarget.value)}
      onKeyUp={e => { if (e.key.startsWith('Arrow') || ['Home','End'].includes(e.key)) change(e.currentTarget.value); }} />
    <ValueInput label={label} value={current} type="number" min={min} max={max} step={step} onChange={change} />
  </div>;
}

function Tags({value,change,classes=[]}) {
  const [draft,set] = useState('');
  const tags = value.split(/\s+/).filter(Boolean);
  function add() {
    if (draft.trim()) change([...tags, draft.trim()].join(' '));
    set('');
  }
  return <>
    <div className={styles.tags}>{tags.map(tag => <button type="button" key={tag} title={'Remove ' + tag}
      onClick={() => change(tags.filter(t => t !== tag).join(' '))}>{tag}<X size={11} /></button>)}</div>
    <input className={styles.tagInput} list="property-classes" aria-label="Add class" placeholder="Add class and press Enter"
      maxLength={120} value={draft} onChange={e => set(e.target.value)} onBlur={add}
      onKeyDown={e => { if (e.key === 'Enter') {e.preventDefault();add();} }} />
    <datalist id="property-classes">{classes.filter(c => c.includes(draft)).slice(0,60).map(c => <option key={c}>{c}</option>)}</datalist>
  </>;
}

function Control({field:f,change,component,classes}) {
  const { openMedia }=useEditor();
  const { kind,choices,label,value,key } = f;
  const props = {label,value,onChange:change};
  if (['Font','HtmlListSelect'].includes(kind)) return <CatalogPicker {...{field:f,component,change}} />;
  if (kind === 'Color') return <ColorPicker {...props} />;
  if (kind === 'CssUnit') return <SizeInput {...props} unitless={key === 'line-height'} />;
  if (kind === 'Range') return <Range field={f} change={change} />;
  if (kind === 'Tags') return <Tags {...{value,change,classes}} />;
  if (['Checkbox','Toggle'].includes(kind)) return <input className={styles.switch} type="checkbox" aria-label={label}
    checked={!!value} onChange={e => change(e.target.checked)} />;
  if (kind === 'RadioButton' && choices.length <= 5 && (key === 'text-align' || choices.every(([,name]) => name.length <= 8))) {
    return <div className={styles.segment} role="group" aria-label={label}>
      {choices.map(([v,name]) => {
        const Icon = key === 'text-align' && alignment[v];
        return <button type="button" key={v} title={name} aria-label={label + ' ' + name}
          aria-pressed={value === v} onClick={() => change(v)}>{Icon ? <Icon size={15} /> : name}</button>;
      })}
    </div>;
  }
  if (choices) return <Select {...props} options={choices} />;
  if (kind === 'Textarea') return <ValueInput {...props} multiline maxLength={32000} />;
  if (kind === 'Number') return <ValueInput {...props} type="number" min={f.min ?? 0} max={f.max ?? 10000} step={f.step || 1} />;
  return <>
    {kind==='Image' && <button className={styles.browse} type="button" onClick={()=>openMedia((url,credit)=>change(url,credit))}>Choose from media</button>}
    {kind==='Video' && <small>Enter an HTTPS video URL. Uploads support images only.</small>}
    {kind === 'Image' && value.startsWith('/') && <img className={styles.thumb} src={value} alt="Selected asset" />}
    <ValueInput {...props} maxLength={2048} placeholder={['Video','Image','Link'].includes(kind) ? 'https://…' : 'Default'} />
  </>;
}

export function PropertyField({field, onChange, component, classes, wide = false}) {
  const [error,setError] = useState('');
  function change(value,credit) {
    const result = onChange(value,credit);
    setError(result === true ? '' : result || 'Cannot edit this selection.');
    return result;
  }
  const toggle = ['Checkbox','Toggle'].includes(field.kind);
  return <div className={styles.field} data-wide={wide || toggle} data-toggle={toggle} data-key={field.key}>
    <div className={styles.caption} title={field.label}>{field.label}
      {field.changed && <button title={'Reset ' + field.label} aria-label={'Reset ' + field.label}
        onClick={() => change('')}><RotateCcw size={12}/></button>}
    </div>
    <Control {...{field,change,component,classes}} />
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </div>;
}
