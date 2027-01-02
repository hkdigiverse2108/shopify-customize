// Modified for BlockNest Local Studio on 29 December 2026.
import {overlayBlocks} from '../../../services/customPreview';
import { SelectionTools } from '../SelectionTools/SelectionTools';
import { useLayoutEffect, useRef, useState } from 'react';
import { FileWarning } from 'lucide-react';
import { useEditor } from '../../../context/EditorContext';
import { Button } from '../../../components/common/Button/Button';
import { Loader } from '../../../components/common/Loader/Loader';
import { viewportSize } from '../devices';
import styles from './Canvas.module.css';

export function Canvas() {
  const { documents, canvas, preview, page, device, zoom, setPercent, openPage, dirty, draft } = useEditor();
  const area = useRef(null);
  const [box, setBox] = useState({ width: 800, height: 640 });
  const { width, height, scale, percent } = viewportSize(box, device, zoom);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: rect }]) =>
      setBox({ width: Math.max(1, Math.floor(rect.width)), height: Math.max(1, Math.floor(rect.height)) }));
    observer.observe(area.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    setPercent(percent);
    canvas.dispatch('measure');
  }, [width, height, percent, canvas.dispatch, setPercent]);
  const { phase } = canvas;
  useLayoutEffect(()=>{
    if(phase==='ready')return overlayBlocks(canvas,documents.api,scale,!preview);
  },[preview,phase,documents.api,scale,page?.id,dirty,draft]);
  useLayoutEffect(() => {
    area.current.parentElement.scrollLeft = 0;
  }, [page, device, zoom, preview]);
  return <main className={styles.stage} data-preview={preview} aria-label="Page canvas">
    <div className={styles.space} ref={area}>
      <div className={styles.paper}
        style={{ width: Math.floor(width * scale), height: Math.floor(height * scale) }}>
        <iframe ref={canvas.frame} title="Website canvas" sandbox="allow-same-origin"
          referrerPolicy="no-referrer" style={{ width, height, transform: 'scale(' + scale + ')' }} />
        {!preview && phase === 'ready' &&
          <SelectionTools scale={scale} width={width * scale} height={height * scale} />}
      </div>
    </div>
    {phase !== 'ready' && <div className={styles.state}>
      {phase === 'loading' ? <Loader label="Loading page…" /> :
        <div role="alert">
          <FileWarning size={30} />
          <h2>Unable to open this page</h2>
          <p>{canvas.error}</p>
          <Button variant="secondary" onClick={page ? canvas.reload : () => openPage('index')}>
            {page ? 'Try again' : 'Open Home'}
          </Button>
        </div>}
    </div>}
  </main>;
}
