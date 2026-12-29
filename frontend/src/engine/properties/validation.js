import { validLink } from '../../utils/validLink';
import fonts from '../../features/properties/data/fonts.json';
export const fontNames = fonts.entries;
export const token = /^-?[a-zA-Z_][\w-]{0,99}$/;
export function check(ok, message = 'Choose a valid value.') {
  if (!ok) throw new Error(message);
}

export function textValue(value, length = 2048) {
  check(typeof value === 'string' && value.length <= length && !/[\0-\x08\x0b\x0c\x0e-\x1f]/.test(value),
    'Enter up to ' + length + ' characters.');
  return value;
}

export function numberValue(value, min = 0, max = 10000) {
  check(/^-?(?:\d+\.?\d*|\.\d+)$/.test(value) && Number.isFinite(Number(value)) && +value >= min && +value <= max,
    'Enter a number from ' + min + ' to ' + max + '.');
  return String(Number(value));
}

export function assetUrl(raw) {
  const value = textValue(raw).trim();
  if (!value) return '';
  check(!/[\s"'()\\<>]/.test(value) && !/%2e|%2f|%5c|\.\./i.test(value) &&
    (/^\/(landing\/demo\/img\/[\w./-]+|alpine\.jpg|api\/media\/[a-f0-9]{24}\/content)$/.test(value) ||
    (/^https:\/\//.test(value) && validLink(value) && !new URL(value).username)),
  'Choose a local image or enter an HTTPS media URL.');
  return value;
}

export function linkValue(value) {
  const url = textValue(value).trim();
  check(!url || validLink(url) || /^[a-z0-9_-]+\.html(?:#[\w-]+)?$/i.test(url),
    'Use an HTTP or HTTPS link, a page path, an anchor, mailto or tel.');
  return url;
}

export function cleanCss(key, raw, kind) {
  const value = textValue(raw, 240).trim();
  if (!value) return '';
  if (key === 'background-image') return 'url("' + assetUrl(value) + '")';
  if (key === '--bs-breadcrumb-divider') {
    check(/^[\w >›»·→/|.-]{1,12}$/.test(value), 'Enter a short divider.');
    return JSON.stringify(value);
  }
  check(!/[;{}<>\\@]|url\s*\(|expression\s*\(|\/\*/i.test(value), 'Use a single safe CSS value.');
  if (kind === 'Color') check(CSS.supports('color', value), 'Use a CSS color, for example #6948ef.');
  if (kind === 'CssUnit') {
    check(/^-?(?:\d+\.?\d*|\.\d+)(?:px|em|rem|%|vh|vw|vmin|vmax|ch|ex|pt|cm|mm|in)?$|^(auto|normal|initial|inherit|unset|fit-content|max-content|min-content)$/i.test(value),
      'Enter a number and unit or a valid CSS keyword.');
    check(!Number.isFinite(parseFloat(value)) || Math.abs(parseFloat(value)) <= 10000, 'Size must be within 10,000 units.');
  }
  if (kind === 'Font') check(/^[\w .,'"-]+$/.test(value), 'Choose a font or type its family name.');
  const css = kind === 'CssUnit' && key !== 'line-height' && /^-?[\d.]+$/.test(value) ? value + 'px' : value;
  const probe = key.startsWith('--') ? ({Color:'color', Font:'font-family', CssUnit:'width'}[kind] || 'font-weight') : key;
  check(CSS.supports(probe, css), 'This value is invalid for ' + key + '.');
  return css;
}
