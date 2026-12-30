// Modified for BlockNest Local Studio on 29 December 2026.
import {customItem} from '../../../services/imports';
import previews from '../catalog/previews.json';
import { useEffect, useState } from 'react';
import {
  Search, Heading, Link, Image, Minus, RectangleHorizontal, AlignLeft, Box, LayoutGrid,
  GalleryHorizontal, Layers, Quote, List, Rows3, Mail, Table, Code2, Badge, SquarePlay, Blocks
} from 'lucide-react';
import { Accordion } from '../../../components/common/Accordion/Accordion';
import { Input } from '../../../components/common/Input/Input';
import { useEditor } from '../../../context/EditorContext';
import { catalog } from '../catalog';
import styles from './Library.module.css';

const icons = {
  heading: Heading, link: Link, image: Image, hr: Minus, button: RectangleHorizontal, btn: RectangleHorizontal,
  paragraph: AlignLeft, blockquote: Quote, list: List, gridrow: Rows3, form: Mail, table: Table, code: Code2,
  badge: Badge, video: SquarePlay, gallery: GalleryHorizontal, card: LayoutGrid, container: Box
};

export function Library({ picker = false, initial = 'Components', onPick }) {
  const { canvas, insert, layout, documents, notify } = useEditor();
  const [type, setType] = useState(initial);
  const [query, setQuery] = useState('');
  const [expanded,setExpanded]=useState(null);
  const [cache,setCache]=useState({});
  const [retry,setRetry]=useState(0);
  const reusable=type==='Reusable';
  const browse=type==='Styles';
  const [custom,setCustom]=useState([]);
  useEffect(()=>{
    const fetchCustom=()=>documents.api('admin/custom').then(r=>setCustom(r.items)).catch(()=>{});
    fetchCustom();window.addEventListener('custom-library',fetchCustom);
    return ()=>window.removeEventListener('custom-library',fetchCustom);
  },[documents.api]);
  const source=type==='Custom Blocks'?{Imported:custom.map(row=>[row._id,row.name,row])}:reusable?Object.fromEntries(['block','section'].map(kind=>[kind==='block'?'Blocks':'Sections',
    documents.blocks.filter(v=>v.kind===kind).map(v=>[v._id,v.name,v])])):catalog[type];
  useEffect(()=>{
    if (!reusable) return;
    let active=true;
    async function load() {
      for (const row of documents.blocks) {
        if (!active) break;
        if (cache[row._id]?.revision===row.revision) continue;
        try {
          const item=await documents.api('blocks/'+row._id);
          if (active) setCache(prev=>({...prev,[row._id]:item}));
        } catch {
          if (active) setCache(prev=>({...prev,[row._id]:{failed:true}}));
        }
      }
    }
    load();
    return ()=>{active=false;};
  },[reusable,documents.blocks,retry]);
  const groups = Object.entries(source).map(([name, entries]) => [
    name, entries.filter(([, label]) => (name + ' ' + label).toLowerCase().includes(query.trim().toLowerCase()))
  ]).filter(([, entries]) => entries.length);
  function choose(item) {
    if (browse) {canvas.dispatch('preset',item.id.split('/')[1]);notify(item.label+' applied.');return;}
    if (picker) onPick(item);
    else insert(item);
  }
  const drag = !picker && !layout.small;
  return <div className={styles.library} data-picker={picker}>
    <div className={styles.tools}>
      <select value={type} aria-label="Library category" onChange={e => { setExpanded(null); setQuery(''); setType(e.target.value); }}>
        {[...Object.keys(catalog),'Custom Blocks','Reusable'].filter(key => !picker || key !== 'Styles').map(key => <option key={key}>{key}</option>)}
      </select>
      <Input icon={Search} type="search" name="items" aria-label="Search library" value={query}
        onChange={e => setQuery(e.target.value)} maxLength={80} placeholder={'Search ' + type.toLowerCase()} />
      <div className={styles.filters}>
        <button onClick={()=>setExpanded(expanded===true?false:true)}>{expanded===true?'Collapse all':'Expand all'}</button>
        {query && <button onClick={()=>setQuery('')}>Clear</button>}
        {browse && <button onClick={()=>canvas.dispatch('preset','')}>Reset style</button>}
      </div>
      {!picker && <p>{browse ? 'Choose a page style. Three original preset files are unavailable.' :
        (drag ? 'Drag onto the page or click ' : 'Tap ') + (type === 'Sections' ? 'to add at the end.' : 'to add after the selection.')}</p>}
    </div>
    {groups.map(([name, entries], i) =>
      <Accordion key={type + name + !!query + expanded} label={name} count={entries.length} initial={!!query || (expanded ?? (i === 0 || reusable))}>
        <ul>{entries.map(([id, label,row]) => {
          const saved=type==='Custom Blocks'?customItem(row):cache[id];
          const item = { type:reusable?(row.kind==='block'?'Blocks':'Sections'):type, id, label, saved };
          const thumbnail=previews[type.toLowerCase()+'/'+id];
          const unavailable=browse && !['base/gold-dark','base/marcellus'].includes(id);
          const Icon = icons[id.split('/').at(-1)] || (type === 'Blocks' ? Blocks : type === 'Sections' ? Layers : Box);
          return <li key={id}><button type="button" title={unavailable?'Missing original stylesheet':label} disabled={unavailable || (reusable && !saved?.html) || canvas.phase !== 'ready'}
            data-drag={drag && !browse}
            onPointerDown={event => { if (drag && !browse) canvas.dispatch('drag', { event, item }); }}
            onClick={() => choose(item)}>
            {thumbnail ? <img src={thumbnail} loading="lazy" alt=""/> : <Icon size={20} strokeWidth={1.6} aria-hidden="true" />}{label}
            {unavailable && <small>Unavailable</small>}
            {reusable && !saved && <small>Loading…</small>}
          </button>
          {reusable && !picker && <div className={styles.filters}>
            {saved?.failed && <button onClick={()=>setRetry(n=>n+1)}>Retry</button>}
            <button onClick={()=>documents.manage('rename',row)}>Rename</button>
            <button onClick={()=>documents.manage('delete',row)}>Delete</button>
          </div>}</li>;
        })}</ul>
      </Accordion>)}
    {!groups.length && <p className={styles.tools}>{reusable && !query?'Select an element and choose Save as reusable under More element actions.':'No matching items.'}</p>}
  </div>;
}
