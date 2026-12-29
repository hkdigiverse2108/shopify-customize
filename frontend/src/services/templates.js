import pages from '../features/pages/pages.json';

// The built-in catalog uses immutable assets. Saved documents load via the account API.
export async function fetchTemplate(id, signal) {
  const page = pages.find(item => item.id === id);
  if (!page) throw new Error('This page is unavailable. Choose a page from the sidebar.');
  const response = await fetch('/landing/' + page.id + '.json', {
    signal, credentials: 'omit', redirect: 'error', cache: 'no-cache'
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The page file could not be loaded.');
  }
  const data = await response.arrayBuffer();
  if (!crypto.subtle) throw new Error('Open BlockNest on localhost or HTTPS to verify page files.');
  const hash = await crypto.subtle.digest('SHA-256', data);
  const digest = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
  if (digest !== page.digest) throw new Error('The page file changed. Reload to get the correct version.');
  return JSON.parse(new TextDecoder().decode(data));
}
