import {
  ArrowUpRight, ChevronDown, Image, Layers, LayoutGrid, Monitor, Mountain,
  MousePointer2, Plus, RectangleHorizontal, Smartphone, Tablet, Type
} from 'lucide-react';
import styles from './CanvasArtwork.module.css';

// Decorative sample only. It never mounts the editing engine or accepts input.
export function CanvasArtwork() {
  return (
    <aside className={styles.panel} aria-hidden="true">
      <div className={styles.scene}>
        <div className={styles.window}>
          <div className={styles.tools}>
            <div className={styles.dots}><i /><i /><i /></div>
            <div className={styles.sizes}><Monitor /><Tablet /><Smartphone /></div>
            <Layers />
          </div>
          <div className={styles.cover}>
            <div className={styles.nav}>
              <b><Mountain /> Alpine</b>
              <span>Stays</span><span>About</span><span>Contact</span>
            </div>
            <div className={styles.hero}>
              <div className={styles.selection}>
                <i /><i /><i /><i />
                <small>Heading</small>
                Into the wild
              </div>
              <div className={styles.cta}>Explore stays <ArrowUpRight /></div>
            </div>
          </div>
        </div>
        <div className={styles.palette}>
          <Plus /><LayoutGrid /><Type /><Image /><RectangleHorizontal />
        </div>
        <div className={styles.pointer}><MousePointer2 /></div>
        <div className={styles.colors}>
          <strong>Color <ChevronDown /></strong>
          <div><i /><i /><i /><i /><i /></div>
        </div>
      </div>
      <div className={styles.caption}>
        <h2>Build one block at a time.</h2>
        <p>Drag, drop and style your pages on a live canvas.</p>
      </div>
    </aside>
  );
}
