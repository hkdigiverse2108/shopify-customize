// Modified for BlockNest React and SEO downloads.
import { projectRows } from '../engine/export/routes';
import { createSeo,siteOptions } from '../engine/export/seo';
import { reactProject } from '../engine/export/react/project';
import pixelRuntime from '../engine/export/pixel.js?raw';
import JSZip from 'jszip';
import { collectAssets,relativePath } from '../engine/export/assets';
import { outputDocument,outputHtml } from '../engine/export/page';
import { readAsset } from './assets';

export function download(file,name){
  const url=URL.createObjectURL(file);
  const a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export async function websiteZip({source,current,documents,all,signal,progress,react=false,options={}}) {
  const zip=new JSZip(),warnings=new Set();
  const {rows,paths}=projectRows(current,documents.pages,all,react);
  const {base,pixel}=siteOptions(options);
  const files=react?zip.folder('public'):zip;
  const project=react?reactProject(zip):null;
  const seo=createSeo(files,base,warnings);
  if(pixel)files.file('assets/runtime/marketing.js',pixelRuntime);
  const read=url=>readAsset(url,documents.ownerId,signal);
  const assets=collectAssets(files,read,warnings);
  let htmlBytes=0;
  for(const [index,{row,file,source:original}] of rows.entries()){
    signal.throwIfAborted();
    progress('Collecting page '+(index+1)+' of '+rows.length);
    const saved=index?await documents.api('pages/'+row._id,'GET',undefined,signal):null;
    if(saved && saved.revision!==row.revision)throw Error('A saved page changed. Refresh the page list before exporting.');
    const doc=outputDocument(saved?saved.html:source,saved);
    for(const a of doc.querySelectorAll('a[href]')){
      const ref=a.getAttribute('href');
      if(react && ref==='/'){a.setAttribute('href','index.html');continue;}
      if(!/\.html(?:[?#].*)?$/i.test(ref))continue;
      let url;
      try{url=new URL(ref,'https://export.invalid/'+original);}catch{warnings.add('Invalid link on '+file);continue;}
      if(url.origin!=='https://export.invalid')continue;
      let path;
      try{path=decodeURIComponent(url.pathname.slice(1));}
      catch{warnings.add('Invalid link on '+file);continue;}
      const target=paths.get(path.toLowerCase())||(react&&ref==='index.html'?'index.html':null);
      if(target)a.setAttribute('href',relativePath(file,target)+url.search+url.hash);
      else warnings.add('Linked page outside this archive: '+url.pathname);
    }
    await assets.rewrite(doc,file);
    seo.apply(doc,file,row.title||row.name,index?{}:options);
    if(pixel){
      const tag=doc.createElement('script');
      tag.setAttribute('src',relativePath(file,'assets/runtime/marketing.js'));
      tag.defer=true;tag.dataset.pixel=pixel;doc.head.append(tag);
    }
    const html=outputHtml(doc);
    htmlBytes+=new Blob([html]).size;
    if(htmlBytes>16000000)throw Error('The pages exceed the export limit. Export fewer pages.');
    if(project)project.page(doc,file);else zip.file(file,html);
  }
  const notices=['bootstrap','popper','landing','vvvebjs','theme-credits','landing-inter','line-awesome','line-awesome-notice','aos','chartjs','kurkle','lottie','swiper'];
  if(react)notices.push('react','react-dom','scheduler');
  for(const name of notices){
    const path='/licenses/'+name+'.txt';
    const notice=await read(new URL(path,location.origin));
    files.file('licenses/'+name+'.txt',notice);
  }
  seo.finish();
  project?.finish();
  const entry=react?'README.md':rows[0].file;
  const report=['BlockNest website','Open '+entry,'','Pages',...rows.map(r=>r.file),'',
    base?'Production root '+base:'Add your production URL before publishing.',
    pixel?'Meta Pixel '+pixel+' enabled after visitor consent. Review your privacy notice and consent setup.':'Meta Pixel disabled.',
    'Check headings, image descriptions, social images, links and any pages that should stay private.',
    'Keep the included licenses. Credit Line Awesome by Icons8 (https://icons8.com/line-awesome) and verify demo and third-party media rights before publishing.',
    'Remote sources and links still require network access.','',...warnings].join('\n');
  zip.file('README.txt',report);
  signal.throwIfAborted();progress('Compressing the website…');
  const file=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}});
  signal.throwIfAborted();
  return {file,entry,warnings:[...warnings],count:rows.length};
}
