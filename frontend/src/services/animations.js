// Only packaged, reviewed animations can be loaded until the media pipeline validates JSON.
export const animations = ['/animations/orbit.json'];
const cache = new Map();
export async function animationData(path, signal) {
  if (!animations.includes(path)) throw new Error('Choose a packaged animation.');
  if (!cache.has(path)) {
    const response = await fetch(path,{signal,credentials:'omit',redirect:'error'});
    if (!response.ok) throw new Error('Animation is unavailable.');
    cache.set(path,await response.json());
  }
  return structuredClone(cache.get(path));
}
