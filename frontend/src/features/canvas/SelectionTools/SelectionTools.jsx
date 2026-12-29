import { useLayoutEffect, useRef, useState } from 'react';
import { Move, Copy, Trash2, ChevronUp, ChevronDown, Plus, Ellipsis, CornerLeftUp, Type } from 'lucide-react';
import { useEditor } from '../../../context/EditorContext';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { RichText } from '../RichText/RichText';
import styles from './SelectionTools.module.css';

const handles = ['nw','n','ne','e','se','s','sw','w'];
const clamp = (value, max) => Math.max(5, Math.min(value, max));
export function SelectionTools({ scale, width, height }) {
  const { canvas, setDialog, designer } = useEditor();
  const { geometry, inspection: node, editing, dispatch, drag } = canvas;
  const { selected: rect, hovered, atEnd } = geometry;
  const [barWidth, setWidth] = useState(305);
  const bar = useRef(null);
  const visible = node && rect && (rect.y + rect.height) * scale > 0 && rect.y * scale < height;
  useLayoutEffect(() => {
    if (!bar.current) return;
    const observer = new ResizeObserver(() => { if (bar.current) setWidth(bar.current.offsetWidth); });
    observer.observe(bar.current);
    return () => observer.disconnect();
  }, [!!visible, editing]);
  const box = r => ({ left: r.x * scale, top: r.y * scale, width: r.width * scale, height: r.height * scale });
  const top = rect ? rect.y * scale : 0;
  const bottom = rect ? (rect.y + rect.height) * scale : 0;
  const toolbarTop = top >= 52 ? top - 48 : bottom < height - 52 ? bottom + 8 : 6;
  const toolbarLeft = rect ? clamp((rect.x + rect.width / 2) * scale - barWidth / 2, width - barWidth - 5) : 0;
  function begin(event, handle) { dispatch('drag', { event, handle }); }
  function addHere() {
    dispatch('inspectHover');
    setDialog('insert');
  }
  return <>
    {visible && <>
      <div className={styles.outline} style={{ ...box(rect), visibility: drag ? 'hidden' : undefined }} data-designer={designer}>
        {node.resize && !editing && handles.map(handle =>
          <button key={handle} className={styles.handle} data-handle={handle}
            title={'Resize ' + handle} aria-label={'Resize ' + handle}
            onPointerDown={event => begin(event, handle)} />)}
        {node.resize && !editing && <span className={styles.size}>{node.width} × {node.height}</span>}
      </div>
      <div ref={bar} className={styles.toolbar} role="toolbar" aria-label={editing ? 'Text formatting' : 'Element actions'}
        style={{ left: toolbarLeft, top: toolbarTop, visibility: drag ? 'hidden' : undefined }}>
        {editing ? <RichText /> : <>
          <IconButton compact icon={Move} label="Drag element" onPointerDown={event => begin(event)} />
          <IconButton compact icon={CornerLeftUp} label="Select parent" onClick={() => dispatch('inspect', node.path.at(-2)?.id)} />
          <IconButton compact icon={ChevronUp} label="Move up" disabled={!node.up} onClick={() => dispatch('up')} />
          <IconButton compact icon={ChevronDown} label="Move down" disabled={!node.down} onClick={() => dispatch('down')} />
          {node.editable && <IconButton compact icon={Type} label="Edit text" onClick={() => dispatch('text')} />}
          <IconButton compact icon={Plus} label="Insert element" onClick={() => setDialog('insert')} />
          <IconButton compact icon={Copy} label="Duplicate element" onClick={() => dispatch('clone')} />
          <IconButton compact icon={Trash2} label="Delete element" onClick={() => setDialog('delete')} />
          <IconButton compact icon={Ellipsis} label="More element actions" onClick={() => setDialog('more')} />
        </>}
      </div>
    </>}
    {!drag && !editing && hovered && <div className={styles.hover} style={box(hovered)}>
      <div className={styles.tag} onMouseLeave={() => dispatch('hover', null)}>
        {geometry.hoverName} <button type="button" aria-label="Insert at hovered element" onClick={addHere}><Plus size={14} /></button>
      </div>
    </div>}
    {!drag && !editing && atEnd && <button type="button" className={styles.add} onClick={() => setDialog('section')}>
      <Plus size={15} />Add section</button>}
    {designer && !drag && <div className={styles.mode}>Designer mode</div>}
    {drag && <div className={styles.ghost} style={{
      left: clamp(drag.x * scale + 14, width - 168), top: clamp(drag.y * scale + 14, height - 38)
    }}>{drag.position ? drag.title + ' · ' + drag.position : 'Cannot drop here'}</div>}
    {drag?.rect && <div className={styles.marker} data-placement={drag.position} style={box(drag.rect)} />}
  </>;
}
