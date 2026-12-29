import { useEffect, useRef, useState } from 'react';
import { ChevronRight, ChevronDown, Box, FileText, Heading, Link, Type, Image, Layers, GripHorizontal, PanelLeft, X, PanelsTopLeft } from 'lucide-react';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { useEditor } from '../../../context/EditorContext';
import styles from './Navigator.module.css';

const icons = { body: FileText, img: Image, section: Layers, header: Layers, p: Type, a: Link };

function Branch({ item, depth, selected, trail, inspect, dispatch }) {
  const here = selected === item.id;
  const ancestor = trail.some(crumb => crumb.id === item.id);
  const [open, setOpen] = useState(ancestor || depth === 0);
  useEffect(() => { if (ancestor) setOpen(true); }, [ancestor, selected]);
  const Icon = icons[item.tag] || (/^h\d/.test(item.tag) ? Heading : Box);
  const expand = item.children.length > 0;
  return <li>
    <div className={styles.line} style={{ paddingLeft: Math.min(6, depth) * 12 + 6 }} data-active={here}
      onMouseEnter={() => dispatch('hover', item.id)} onMouseLeave={() => dispatch('hover', null)}>
      {expand ? <button className={styles.arrow} aria-label={(open ? 'Collapse ' : 'Expand ') + item.name}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button> : <span className={styles.arrow} />}
      <button className={styles.name} aria-current={here ? 'true' : undefined} onClick={() => inspect(item.id)}>
        <Icon size={14} /><span>{item.name}</span>
      </button>
    </div>
    {expand && open && <ul>{item.children.map(child => <Branch item={child} depth={depth + 1} key={child.id}
      selected={selected} trail={trail} inspect={inspect} dispatch={dispatch} />)}</ul>}
  </li>;
}

export function Navigator({ floating = false }) {
  const { canvas, inspect, layout } = useEditor();
  const wrap = useRef(null);
  const tree = useRef(null);
  const current = canvas.inspection;
  useEffect(() => {
    const active = tree.current?.querySelector('[aria-current]');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }, [current?.id, canvas.tree]);
  function move(event) {
    if (!floating || event.target.closest('button')) return;
    const panel = wrap.current;
    const header = event.currentTarget;
    const dx = event.clientX - panel.offsetLeft;
    const dy = event.clientY - panel.offsetTop;
    header.setPointerCapture(event.pointerId);
    header.onpointermove = e => {
      panel.style.left = Math.max(0, Math.min(innerWidth - panel.offsetWidth, e.clientX - dx)) + 'px';
      panel.style.top = Math.max(0, Math.min(innerHeight - panel.offsetHeight, e.clientY - dy)) + 'px';
    };
    header.onlostpointercapture = () => { header.onpointermove = null; };
  }
  return <div ref={wrap} className={floating ? styles.floating : styles.docked} aria-label="Navigator" role="region">
    <div className={styles.header} onPointerDown={move}>
      {floating && <GripHorizontal size={16} />}<strong>Navigator</strong>
      {!layout.small && <IconButton compact icon={floating ? PanelLeft : PanelsTopLeft}
        label={floating ? 'Dock navigator' : 'Float navigator'}
        onClick={() => floating ? layout.chooseTab('Layers') : layout.navigator()} />}
      {floating && <IconButton compact icon={X} label="Close navigator" onClick={() => layout.setFloating(false)} />}
    </div>
    <div className={styles.tree} ref={tree}>
      {canvas.tree ? <ul><Branch item={canvas.tree} key={canvas.title} depth={0} selected={current?.id}
        trail={current?.path || []} inspect={inspect} dispatch={canvas.dispatch} /></ul> : <p>No elements available</p>}
    </div>
  </div>;
}
