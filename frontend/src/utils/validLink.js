export function validLink(raw) {
  if (typeof raw !== 'string') return false;
  const value = raw.trim();
  if (!value || value.length > 2048 || /[\u0000-\u0020\\]/.test(value)) return false;
  if (/^(?:[#?]|\/(?!\/)|\.\.?\/)/.test(value)) return true;
  if (/^[a-z0-9][a-z0-9_-]{0,79}\.html$/.test(value)) return true;
  try { return ['https:', 'http:', 'mailto:', 'tel:'].includes(new URL(value).protocol); }
  catch { return false; }
}
