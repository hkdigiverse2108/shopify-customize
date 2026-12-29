import { protectedGet } from './auth.js';

export async function loadCounts(ownerId) {
  const results = await Promise.all(['pages', 'blocks', 'media'].map(protectedGet));
  if (results.some(item => item.ownerId !== ownerId)) {
    throw new Error('Your account changed in another tab. Reload to continue.');
  }
  return results.map(item => item.total);
}
