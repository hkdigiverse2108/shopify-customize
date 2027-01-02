import { EventEmitter } from 'node:events';
const bus = new EventEmitter();
bus.setMaxListeners(0);
export function changed(type = 'catalog', site) {
  bus.emit('update', type, site);
}
export function stream(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  });
  const send = (type, site) => {
    if (site !== undefined && (site || 'store') !== (req.website?._id || 'store')) return;
    if (type === 'operations' && !req.adminEvents) return;
    res.write('data: ' + type + '\n\n');
  };
  send('sync');
  bus.on('update', send);
  const timer = setInterval(() => res.write(': heartbeat\n\n'), 15000);
  res.on('close', () => {
    clearInterval(timer);
    bus.off('update', send);
  });
}
