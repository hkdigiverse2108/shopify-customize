import { buildCss } from '../properties/styles';
import { previewUrl } from '../properties/providers';

const origin=()=>location.origin;
const html=doc=>'<!DOCTYPE html>\n'+doc.documentElement.outerHTML;
function link(doc,path) {
  const el=doc.createElement('link');
  el.rel='stylesheet';el.setAttribute('href',path);doc.head.append(el);
}
function runtime(doc,name) {
  const el=doc.createElement('script');
  el.defer=true;el.setAttribute('src','/runtime/'+name+'.js');doc.body.append(el);
}

// Work on a detached copy. The live frame never gets a script or a provider iframe.
export function outputDocument(source,saved=null,interactive=true,isolated=false) {
  const doc=new DOMParser().parseFromString(source,'text/html');
  if(doc.querySelector('script,base,object,iframe,embed,meta[http-equiv],[srcdoc]'))throw Error('Unsupported markup in output.');
  if(saved) {
    if(['marcellus','gold-dark'].includes(saved.preset))link(doc,'/landing/css/styles/'+saved.preset+'.css');
    const css=buildCss(doc,saved.rules||[],saved.css);
    if(css){
      const style=doc.createElement('style');
      style.id='vvvebjs-styles';style.textContent=css;doc.head.append(style);
    }
  }
  for(const el of doc.querySelectorAll('[data-page-preset],[data-font-family],[contenteditable]')) {
    for(const name of ['data-page-preset','data-font-family','contenteditable'])el.removeAttribute(name);
  }
  if(!isolated){
    for(const el of doc.querySelectorAll('[data-component-maps],[data-component-openstreetmap],[data-component-video],[data-component-oembed],[data-component-twitter]')){
      const src=previewUrl(el);
      if(src) {
        const player=doc.createElement('iframe');
        player.src=src;player.title=el.dataset.provider||'Embedded content';player.loading='lazy';
        player.className='border-0 w-100 h-100';player.referrerPolicy='no-referrer';
        player.setAttribute('sandbox','allow-scripts allow-presentation');
        el.replaceChildren(player);
      } else if(el.dataset.provider||el.dataset.tweet){
        const url=el.dataset.url||el.dataset.tweet;
        if(!/^https:\/\//i.test(url||''))continue;
        const anchor=doc.createElement('a');
        anchor.setAttribute('href',url);anchor.rel='noopener noreferrer';anchor.textContent=el.dataset.embedTitle||url;
        el.replaceChildren(anchor);
      }
    }
  }
  for(const el of doc.querySelectorAll('[data-preview-style],[data-preview-css],[data-preview-runtime]')){
    for (const key of ['previewStyle','previewCss','previewRuntime']) delete el.dataset[key];
  }
  if(interactive){
    if(isolated)runtime(doc,'preview');
    runtime(doc,'bootstrap');
    if(doc.querySelector('[data-aos]')){link(doc,'/runtime/aos.css');runtime(doc,'aos');}
    if(doc.querySelector('.swiper[data-slides-per-view]')){link(doc,'/runtime/swiper.css');runtime(doc,'swiper');}
    if(doc.querySelector('[data-component-chartjs]'))runtime(doc,'charts');
    if(doc.querySelector('[data-component-lottie]'))runtime(doc,'lottie');
    runtime(doc,'page');
  }
  return doc;
}
export function previewPage(source,run) {
  const doc=outputDocument(source,null,run,true);
  if(run){
    for(const el of doc.querySelectorAll('[style]')){
      el.dataset.previewStyle=el.getAttribute('style');el.removeAttribute('style');
    }
    const style=doc.querySelector('style#vvvebjs-styles');
    if(style){doc.body.dataset.previewCss=style.textContent;style.remove();}
  }
  for(const anchor of doc.querySelectorAll('a[href]')){
    if(!anchor.getAttribute('href').startsWith('#'))anchor.removeAttribute('href');
  }
  for(const el of doc.querySelectorAll('[src],link[href]')){
    const key=el.hasAttribute('src')?'src':'href';
    const raw=el.getAttribute(key);
    if(raw.startsWith('/'))el.setAttribute(key,origin()+raw);
  }
  return html(doc);
}
export const outputHtml=doc=>html(doc);
