// BlockNest export only. Never insert analytics or new scripts into the editing document.
const clean = value => value?.replace(/\s+/g,' ').trim() || '';
const xml = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function siteOptions(input={}) {
  const site=clean(input.site), pixel=clean(input.pixel);
  let base='';
  if(site){
    try{
      const url=new URL(site);
      if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash ||
        /[?#\\]/.test(site) || url.pathname!=='/' || !url.hostname.includes('.')) throw Error();
      base=url.origin+'/';
    }catch{throw Error('Use the HTTPS root of your site, for example https://cars.example.com');}
  }
  if(pixel && !/^\d{5,25}$/.test(pixel)) throw Error('Enter only the numeric Meta Pixel ID or leave it empty.');
  return {base,pixel};
}

function setMeta(doc,key,value){
  const attr=key.startsWith('og:')?'property':'name';
  doc.head.querySelectorAll('meta['+attr+'="'+key+'"]').forEach(n=>n.remove());
  if(!value)return;
  const meta=doc.createElement('meta');
  meta.setAttribute(attr,key);
  meta.content=value;
  doc.head.append(meta);
}

export function createSeo(zip,base,warnings){
  const urls=[],titles=new Set();
  function apply(doc,file,name,override={}){
    const text=selector=>clean(doc.querySelector(selector)?.textContent);
    const demo=!clean(override.title)&&/vvveb/i.test(doc.title);
    const title=clean(override.title)||(demo?text('h1'):clean(doc.title))||name||text('h1')||'Home';
    const given=clean(override.description)||clean(doc.head.querySelector('meta[name="description"]')?.content);
    const lead=clean(doc.querySelector('h1')?.closest('header,section,main')?.querySelector('h2,p')?.textContent);
    const description=given||(lead||text('main p')||text('header p')||text('p')||title).slice(0,160);
    if(!given)warnings.add(file+' — review the generated description in Page settings.');
    if(demo)warnings.add(file+' — review the title generated in place of the demo title.');
    if(titles.has(title))warnings.add(file+' — duplicate page title.');
    titles.add(title);
    if(doc.querySelectorAll('h1').length!==1) warnings.add(file+' — review the main heading (H1).');
    const missing=doc.querySelectorAll('img:not([alt])').length;
    if(missing)warnings.add(file+' — '+missing+' image(s) without alt attributes.');
    doc.title=title;
    doc.documentElement.lang ||= 'en';
    if(!doc.querySelector('meta[charset]')){
      const meta=doc.createElement('meta');meta.setAttribute('charset','utf-8');doc.head.prepend(meta);
    }
    if(!doc.querySelector('meta[name=viewport]'))setMeta(doc,'viewport','width=device-width, initial-scale=1');
    setMeta(doc,'description',description);
    const noindex=/noindex|none/i.test(doc.querySelector('meta[name=robots]')?.content||'');
    let url='',image='';
    if(base){
      url=new URL(file.replace(/(^|\/)index\.html$/,'$1'),base).href;
      if(!noindex)urls.push(url);
      doc.head.querySelectorAll('link[rel=canonical]').forEach(n=>n.remove());
      const link=doc.createElement('link');
      link.rel='canonical';link.href=url;doc.head.append(link);
      const pic=doc.querySelector('meta[property="og:image"]')?.content ||
        doc.querySelector('main img[src],header img[src],section img[src]')?.getAttribute('src');
      if(pic && !/^(?:data:|blob:)/i.test(pic)){
        try{
          const resolved=new URL(pic,url);
          if(resolved.protocol==='https:'&&!resolved.search&&!resolved.username&&!resolved.password) image=resolved.href;
        }catch{warnings.add(file+' — check social image URL.');}
      }
    }
    for(const key of ['og','twitter']){
      setMeta(doc,key+':title',title);setMeta(doc,key+':description',description);
      if(image)setMeta(doc,key+':image',image);
    }
    setMeta(doc,'og:type','website');
    if(url)setMeta(doc,'og:url',url);
    setMeta(doc,'twitter:card',image?'summary_large_image':'summary');
    if(url){
      const schema=doc.createElement('script');
      schema.type='application/ld+json';
      schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'WebPage',
        name:title,description,url,inLanguage:doc.documentElement.lang,...(image?{image}:{})}).replaceAll('<','\\u003c');
      doc.head.append(schema);
    }
  }
  function finish(){
    if(!base)warnings.add('No site URL entered. Canonical URLs, WebPage data and sitemap omitted.');
    zip.file('robots.txt','User-agent: *\nAllow: /\n'+(urls.length?'Sitemap: '+base+'sitemap.xml\n':''));
    if(urls.length)zip.file('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
      urls.map(url=>'  <url><loc>'+xml(url)+'</loc></url>').join('\n')+'\n</urlset>\n');
  }
  return {apply,finish};
}
