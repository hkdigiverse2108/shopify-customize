import { restoreOrder } from './properties/attributeOrder';

const policy = "default-src 'none'; style-src 'self' https://fonts.googleapis.com; img-src 'self' data: https:; media-src 'self' https:; font-src 'self' https://fonts.gstatic.com; base-uri 'none'; form-action 'none'; frame-src 'none'";

export function installDocument(frame, snapshot, signal) {
  if (frame.getAttribute('sandbox') !== 'allow-same-origin') throw new Error('Unsafe canvas configuration.');
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error('Page loading timed out.')), 14000);
    function finish(error, doc) {
      clearTimeout(timer);
      frame.removeEventListener('load', ready);
      signal.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve(doc);
    }
    function abort() { finish(new DOMException('Page closed', 'AbortError')); }
    function ready() {
      const doc = frame.contentDocument;
      if (!doc?.querySelector('meta[data-bn-policy]')) return;
      if (!doc.getElementById('landing-css')?.sheet) return finish(new Error('Page styles are unavailable.'));
      for (const el of doc.querySelectorAll('[data-bn-style]')) {
        for (const [key, value, priority] of snapshot.styles[Number(el.dataset.bnStyle)]) el.style.setProperty(key,value,priority || "");
        el.removeAttribute('data-bn-style');
      }
      finish(null, doc);
    }
    frame.addEventListener('load', ready);
    signal.addEventListener('abort', abort, { once: true });
    const meta = '<meta data-bn-policy http-equiv="Content-Security-Policy" content="' + policy + '">';
    frame.srcdoc = snapshot.html.replace(/<head[^>]*>/i, head => head + meta);
  });
}

export function readDocument(doc, hidden, css = '', snapshot = false) {
  const active = hidden.active;
  if (active) hidden.reset();
  try {
    // Keep resource loads and style parsing inert while constructing the snapshot.
    const inert = doc.createElement('template').content.ownerDocument;
    const copy = inert.importNode(doc.documentElement,true);
    restoreOrder(doc.documentElement,copy);
    copy.querySelector('meta[data-bn-policy]')?.remove();
    copy.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));
    if (snapshot) copy.querySelector('link[data-page-preset]')?.remove();
    if (css) {
      const style = inert.createElement('style');
      style.id = 'vvvebjs-styles';
      style.textContent = css;
      copy.querySelector('head').append(style);
    }
    return '<!DOCTYPE html>\n' + copy.outerHTML;
  } finally {
    if (active) hidden.reveal();
  }
}

export function previewLink(event, doc, emit) {
  const link = event.target.closest('a');
  if (!link) return;
  const target = link.getAttribute('href') || '';
  if (target === 'https://www.vvveb.com/page/contact') {
    emit('navigate', 'contact');
  } else if (target.startsWith('#')) {
    doc.getElementById(target.slice(1))?.scrollIntoView();
  } else if (/^(?:\.\/)?[a-z0-9_-]+\.html$/.test(target)) {
    emit('navigate', target.replace(/^\.\//, '').slice(0, -5));
  } else if (target) {
    emit('notice', 'External links are disabled in preview.');
  }
}
