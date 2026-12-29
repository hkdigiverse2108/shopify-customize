import { useState } from 'react';
import { Modal } from '../../../components/common/Modal/Modal';
import { vectorNames, vectorPaths, loadVectors } from '../../../services/vectorCatalog';
import icons from '../data/icons.json';
import fonts from '../data/fonts.json';
import styles from './CatalogPicker.module.css';

export function CatalogPicker({field,change,component}) {
  const [open,setOpen] = useState(false);
  const [query,search] = useState('');
  const font = field.kind === 'Font';
  const vector = component === 'elements/svg-image';
  const [limit,setLimit] = useState(80);
  const [names,setNames] = useState(vectorNames);
  const [failed,setFailed] = useState(false);
  function show() {
    setLimit(80);
    setFailed(false);
    search('');
    setOpen(true);
    if (vector) loadVectors().then(setNames).catch(() => setFailed(true));
  }
  const choices = font ? [...(field.choices || []),...fonts.entries.map(v => [v,v])] :
    vector ? names.map(v => [v,v]) : icons.entries.map((v,i) => [v,v.split(' ')[1].slice(3),icons.glyphs[i]]);
  const filtered = choices.filter(([,label]) => label.toLowerCase().includes(query.toLowerCase().trim()));
  const title = font ? 'Choose font' : 'Choose icon';
  return <>
    <button className={styles.choose} type="button" aria-label={field.label} onClick={show}>
      <span>{font ? field.value.split(',')[0].replaceAll(/["']/g,'') || 'Default' : field.value || title}</span>
      <small>{font ? 'Aa' : '…'}</small>
    </button>
    {open && <Modal title={title} close={() => setOpen(false)}>
      <input className={styles.search} aria-label="Filter choices" placeholder={font ? 'Search fonts' : 'Search icons'}
        value={query} onChange={e => {search(e.target.value);setLimit(80);}} maxLength={80} />
      <p className={styles.note}>{font ? 'System fonts and Google Fonts. Google fonts load from Google when selected.' : 'Select a symbol to replace this icon.'}</p>
      {failed && <p role="alert" className={styles.note}>Full catalog unavailable. Showing built-in icons.</p>}
      <div className={styles.grid} data-font={font} key={query}>
        {filtered.slice(0,limit).map(([v,label,glyph],i) => <button type="button" key={v+i} title={label} aria-label={label}
          onClick={() => { change(v); setOpen(false); search(''); }}>
          {font ? label : vector ? <svg viewBox="0 0 32 32" width="24" height="24" fill="currentColor">
            {vectorPaths(v).map(([d,rule],j) => <path key={j} d={d} fillRule={rule} />)}
          </svg> : <span aria-hidden="true" data-brand={v.startsWith('lab ')} className={styles.icon}>{glyph}</span>}
          {!font && <span className={styles.caption}>{label}</span>}
        </button>)}
        {filtered.length > limit && <button type="button" className={styles.more} onClick={() => setLimit(n => n+80)}>Show more</button>}
      </div>
      <small className={styles.note}>{filtered.length ? 'Showing ' + Math.min(filtered.length,limit) + ' of ' + filtered.length : 'No matches'}</small>
    </Modal>}
  </>;
}
