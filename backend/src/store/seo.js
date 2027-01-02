import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Record } from './records.js';
import { scope } from './sites.js';
const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export async function serveSEO(req, res, dir) {
  if (req.method !== 'GET' || !/^\/(?:[\w-]+\.html)?$/.test(req.path)) return false;
  const file = req.path.slice(1) || 'index.html';
  const record = await Record.findOne({
    ...scope(req),
    kind: 'seo',
    key: file === 'index.html' ? { $in: ['/', '/index.html'] } : req.path,
  }).lean();
  if (!record) return false;
  const v = record.value,
    html = await readFile(join(dir, file), 'utf8').catch(() => null);
  if (!html) return false;
  let tags = '<title>' + escape(v.title) + '</title>';
  for (const [name, value] of Object.entries({
    description: v.description,
    keywords: v.keywords,
    'og:title': v.shareTitle || v.title,
    'og:description': v.shareDescription || v.description,
    'og:image': v.image,
    'twitter:card': 'summary_large_image',
    'twitter:title': v.twitter || v.shareTitle || v.title,
    'twitter:description': v.twitterDescription || v.shareDescription || v.description,
    'twitter:image': v.image,
  })) {
    if (value)
      tags +=
        '<meta ' +
        (name.startsWith('og:') ? 'property' : 'name') +
        '="' +
        name +
        '" content="' +
        escape(value) +
        '">';
  }
  if (/^https?:\/\//.test(v.canonical)) tags += '<link rel="canonical" href="' + escape(v.canonical) + '">';
  res
    .type('html')
    .send(
      html
        .replace(
          /<title\b[^>]*>[\s\S]*?<\/title>|<meta\b[^>]*(?:name|property)=["'](?:description|keywords|og:[^"']+|twitter:[^"']+)["'][^>]*>|<link\b[^>]*rel=["']canonical["'][^>]*>/gi,
          '',
        )
        .replace(/<\/head>/i, () => tags + '</head>'),
    );
  return true;
}
