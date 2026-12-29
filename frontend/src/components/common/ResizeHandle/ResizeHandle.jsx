import styles from './ResizeHandle.module.css';

export function ResizeHandle({ side, width, onResize }) {
  const direction = side === 'left' ? 1 : -1;
  const resize = value => onResize(Math.max(224, Math.min(390, value)));
  function start(event) {
    event.preventDefault();
    const bar = event.currentTarget;
    bar.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    bar.onpointermove = move => resize(width + direction * (move.clientX - startX));
    bar.onlostpointercapture = () => { bar.onpointermove = null; };
  }
  return <div role="separator" aria-label={'Resize ' + side + ' panel'} aria-orientation="vertical"
    tabIndex={0} aria-valuemin={224} aria-valuemax={390} aria-valuenow={width}
    className={styles.bar} data-side={side} onPointerDown={start} onKeyDown={event => {
      if (event.key === 'ArrowRight') resize(width + 10 * direction);
      if (event.key === 'ArrowLeft') resize(width - 10 * direction);
    }} />;
}
