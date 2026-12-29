import { rememberOrder } from './attributeOrder';
import { check, numberValue, textValue, assetUrl } from './validation';
import { videoId, providerUrl } from './providers';

const defaults = {q:'',t:'q',z:'12',bbox:'',tweet:'',video_id:'',url:''};
const custom = ['widgets/googlemaps','widgets/openstreetmap','widgets/twitter','widgets/embed-video'];
const dataKey = key => key === 'video_id' ? 'videoId' : key;

export function widgetValue(node, component, key) {
  if (!custom.includes(component) || !Object.hasOwn(defaults,key)) return;
  return node.dataset[dataKey(key)] ?? (key === 't' && component === 'widgets/embed-video' ? 'y' : defaults[key]);
}

export function setWidget(node, component, key, input) {
  rememberOrder(node);
  let value = textValue(input).trim();
  const type = node.dataset.t || 'y';
  if (key === 't' && component === 'widgets/embed-video' && type !== value) {
    delete node.dataset.videoId;
    delete node.dataset.url;
  }
  if (key === 'video_id') value = videoId(type,value);
  if (key === 'url') value = assetUrl(value);
  if (key === 'tweet' && value) value = providerUrl('twitter',value);
  if (key === 'bbox' && value) {
    const coords = value.split(',').map(n => +numberValue(n.trim(),-180,180));
    check(coords.length === 4 && coords[0] < coords[2] && coords[1] < coords[3] && coords[1] >= -90 && coords[3] <= 90,
      'Enter west, south, east, north as four coordinates.');
    value = coords.join(',');
  }
  node.dataset[dataKey(key)] = value;
  if (component === 'widgets/embed-video' && node.dataset.t === 'h') {
    const video = node.ownerDocument.createElement('video');
    video.className = 'w-100 h-100';
    if (node.dataset.url) video.src = node.dataset.url;
    node.replaceChildren(video);
    syncVideo(node);
    return;
  }
  let note = node.firstElementChild;
  if (!note || note.matches('video')) {
    note = node.ownerDocument.createElement('div');
    note.className = 'bg-body-tertiary p-4 rounded h-100 text-break';
    node.replaceChildren(note);
  }
  const labels = {googlemaps:'Google Maps',openstreetmap:'OpenStreetMap',twitter:'Twitter','embed-video':node.dataset.t === 'v' ? 'Vimeo' : 'YouTube'};
  note.textContent = labels[component.split('/')[1]] + ' · ' + (node.dataset.q || node.dataset.bbox || node.dataset.tweet ||
    node.dataset.videoId || 'Configure in Content');
}

export function syncVideo(node) {
  const video = node.querySelector('video');
  if (!video) return;
  rememberOrder(video);
  for (const attr of ['controls','autoplay','playsinline','loop','mute']) video.toggleAttribute(attr === 'mute' ? 'muted' : attr,node.hasAttribute(attr));
  if (node.hasAttribute('poster')) video.setAttribute('poster',node.getAttribute('poster'));
  else video.removeAttribute('poster');
}

export function chartFields(node) {
  const config = JSON.parse(node.dataset.chart);
  return [
    {key:'labels',label:'Labels', value:config.data.labels.join(', ')},
    ...config.data.datasets.map((set,i) => ({key:'series'+i,label:'Series ' + (i+1),value:set.data.join(', ')}))
  ].map(f => ({...f, group:'Chart data', kind:'Text'}));
}

export function setChart(node,key,value) {
  const config = JSON.parse(node.dataset.chart);
  if (key === 'type') config.type = value;
  else {
    const values = value.split(',').map(item => item.trim());
    check(values.length <= 64 && values.every(item => item && item.length <= 80),'Enter 1–64 comma-separated values.');
    if (key === 'labels') config.data.labels = values;
    else config.data.datasets[Number(key.slice(6))].data = values.map(n => +numberValue(n,-1000000,1000000));
  }
  node.dataset.chart = JSON.stringify(config);
}
