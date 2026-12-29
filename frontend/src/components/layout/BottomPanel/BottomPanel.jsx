import { ChevronRight, Code2, Layers, Minus, Plus, ChevronDown } from 'lucide-react';
import { useEditor } from '../../../context/EditorContext';
import { IconButton } from '../../common/IconButton/IconButton';
import { Popover } from '../../common/Popover/Popover';
import styles from './BottomPanel.module.css';

export function BottomPanel() {
  const { preview, layout, canvas, inspect, tray, setTray, zoom, setZoom, percent, device } = useEditor();
  const path = canvas.inspection?.path || [];
  const shown = path.length > 4 ? [path[0], ...path.slice(-3)] : path;
  const step = zoom || Math.round(percent / 10);
  const shift = delta => setZoom(Math.max(1, Math.min(10, step + delta)));
  return <footer className={styles.bar}>
    {!preview && <>
      <IconButton compact icon={Layers} label="Toggle navigator (Ctrl+Shift+L)" aria-pressed={layout.floating}
        onClick={layout.navigator} />
      <IconButton compact icon={Code2} label="View source (Ctrl+E)" aria-pressed={tray} onClick={() => setTray(!tray)} />
      <nav className={styles.crumbs} aria-label="Element path">
        {shown.map((item, index) => <div key={item.id}>
          {index > 0 && <ChevronRight size={13} />}
          {index === 1 && path.length > 4 && <Popover above align="left" trigger={props =>
            <button aria-label="Show ancestors" {...props}>…</button>}>
            {path.slice(1, -3).map(ancestor => <button key={ancestor.id} onClick={() => inspect(ancestor.id)}>
              {ancestor.name}<small>{ancestor.tag}</small>
            </button>)}
          </Popover>}
          <button onClick={() => inspect(item.id)}>{item.name}</button>
        </div>)}
      </nav>
    </>}
    <span className={styles.size}>{device ? device.name + ' · ' + Math.round(device.width) + ' px' : 'Fluid width'}</span>
    <IconButton compact icon={Minus} label="Zoom out" disabled={step <= 1} onClick={() => shift(-1)} />
    <Popover above trigger={props =>
      <button className={styles.percent} aria-label="Zoom level" {...props}>{zoom ? '' : 'Fit · '}{percent}% <ChevronDown size={13} /></button>}>
      <button onClick={() => setZoom(0)} aria-pressed={!zoom}>Fit to canvas</button>
      {Array.from({ length: 10 }, (_, i) => 10 - i).map(value =>
        <button key={value} onClick={() => setZoom(value)} aria-pressed={zoom === value}>{value * 10}%</button>)}
    </Popover>
    <IconButton compact icon={Plus} label="Zoom in" disabled={step >= 10} onClick={() => shift(1)} />
  </footer>;
}
