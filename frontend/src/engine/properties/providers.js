import { check, textValue } from './validation';

const domains = {
  youtube:'youtube.com youtu.be', vimeo:'vimeo.com', dailymotion:'dailymotion.com dai.ly',
  flickr:'flickr.com flic.kr', smugmug:'smugmug.com', scribd:'scribd.com', twitter:'twitter.com x.com',
  soundcloud:'soundcloud.com', slideshare:'slideshare.net', spotify:'spotify.com', imgur:'imgur.com',
  issuu:'issuu.com', mixcloud:'mixcloud.com', ted:'ted.com', animoto:'animoto.com', tumblr:'tumblr.com',
  kickstarter:'kickstarter.com', reverbnation:'reverbnation.com', reddit:'reddit.com redd.it',
  speakerdeck:'speakerdeck.com', screencast:'screencast.com', amazon:'amazon.com amazon.in amazon.co.uk',
  someecards:'someecards.com', tiktok:'tiktok.com', pinterest:'pinterest.com pin.it',
  wolfram:'wolfram.com wolframalpha.com', anghami:'anghami.com'
};

export function providerUrl(provider,raw) {
  const input = textValue(raw).trim();
  if (!input) return '';
  let url;
  try { url = new URL(input); } catch { check(false,'Enter a complete HTTPS URL.'); }
  const matches = key => Object.hasOwn(domains,key) && domains[key].split(' ').some(name => url.hostname === name || url.hostname.endsWith('.' + name));
  check(url.protocol === 'https:' && !url.port && !url.username && !url.password &&
    (provider === 'embed' ? Object.keys(domains).some(matches) : matches(provider)),
  'Use an HTTPS URL from ' + (provider === 'embed' ? 'a supported provider.' : provider + '.'));
  return url.href;
}

export function videoId(type, input) {
  if (!input) return '';
  let id = input.trim();
  if (id.startsWith('https://')) {
    const url = new URL(providerUrl(type === 'v' ? 'vimeo' : 'youtube',id));
    id = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).at(-1);
  }
  check(type === 'v' ? /^\d{4,14}$/.test(id) : /^[A-Za-z0-9_-]{11}$/.test(id),
    'Enter a valid ' + (type === 'v' ? 'Vimeo' : 'YouTube') + ' video ID or URL.');
  return id;
}

export function previewUrl(node) {
  const { q,t,z,bbox,videoId:id,provider,url } = node.dataset;
  if (node.hasAttribute('data-component-maps') && q) {
    const params = new URLSearchParams({q, z:z || '12', t:t === 'w' ? 'k' : 'm', output:'embed'});
    return 'https://maps.google.com/maps?' + params;
  }
  if (node.hasAttribute('data-component-openstreetmap') && bbox) {
    return 'https://www.openstreetmap.org/export/embed.html?bbox=' + encodeURIComponent(bbox);
  }
  let type = provider === 'vimeo' ? 'v' : provider === 'youtube' ? 'y' : t;
  if (provider === 'embed' && url) {
    try {
      const host = new URL(url).hostname;
      if (/(^|\.)vimeo\.com$/.test(host)) type = 'v';
      if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) type = 'y';
    } catch { return ''; }
  }
  if (!['v','y'].includes(type) || !(id || url)) return '';
  try {
    const code = videoId(type, id || url);
    const params = new URLSearchParams();
    for (const key of ['controls','autoplay','mute','loop','playsinline']) {
      params.set(key, node.hasAttribute(key) ? '1' : '0');
    }
    if (provider) params.set('controls','1');
    return (type === 'v' ? 'https://player.vimeo.com/video/' : 'https://www.youtube-nocookie.com/embed/') + code + '?' + params;
  } catch { return ''; }
}
