// Load before the first paint. The system preference is followed until explicitly overridden.
(() => {
  const media = matchMedia('(prefers-color-scheme: dark)');
  let preference;
  const apply = value => {
    preference = value;
    document.documentElement.dataset.theme = ['dark', 'light'].includes(value)
      ? value : (media.matches ? 'dark' : 'light');
  };
  window.applyBlockNestTheme = apply;
  try { preference = localStorage.getItem('blocknest.theme'); } catch {}
  apply(preference);
  media.addEventListener('change', () => apply(preference));
})();
