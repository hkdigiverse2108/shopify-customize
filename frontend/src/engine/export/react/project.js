// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store Stage 2 — product catalog.
import checkout from '../../../services/checkout.js?raw';
import store from '../../../services/storefront.js?raw';
import shopCss from '../../../features/store/Shop/catalog.css?raw';
import { jsx } from './jsx';
import buildScript from './build.txt?raw';
import main from './main.txt?raw';
import config from './config.txt?raw';
import app from './app.txt?raw';
import widgets from './widgets.txt?raw';

const json=data=>JSON.stringify(data,null,2)+'\n';
const pkg={
  name:'blocknest-website',private:true,version:'1.0.0',type:'module',engines:{node:'>=22.14'},
  scripts:{dev:'vite',build:'node scripts/build.mjs',preview:'vite preview'},
  dependencies:{react:'19.3.1','react-dom':'19.3.1'},devDependencies:{vite:'7.3.8'}
};
const pascal=text=>text.match(/[a-z0-9]+/gi)?.map(s=>s[0].toUpperCase()+s.slice(1)).join('').slice(0,52)||'Section';
const componentName=(node,i)=>{
  const label=node.getAttribute('data-name')||node.getAttribute('aria-label')||
    node.classList[0]||node.localName;
  return 'Section'+String(i+1).padStart(2,'0')+pascal(label);
};

function components(zip,doc,name){
  const dir='src/pages/'+name+'/';
  const imports=[],content=[];
  for(const node of doc.body.childNodes){
    if(node.nodeType===3){
      if(node.data.trim()||!node.data.includes('\n'))content.push(jsx(node));
      continue;
    }
    if(node.nodeType!==1)continue;
    const part=componentName(node,imports.length);
    const folder='components/'+part+'/';
    imports.push("import "+part+" from './"+folder+part+".jsx';");
    content.push('<'+part+' />');
    const path=dir+folder+part;
    zip.file(path+'.module.css','/* Scoped additions for this section. Website styles stay in public/. */\n@media print {\n  .section :is(h1, h2, h3) { break-after: avoid; }\n  .section img { break-inside: avoid; }\n}\n');
    zip.file(path+'.jsx',"import styles from './"+part+".module.css';\n\n"+'export default function '+part+'() {\n  return (\n    '+jsx(node)+'\n  );\n}\n');
  }
  zip.file(dir+name+'.jsx',imports.join('\n')+'\n\nexport default function '+name+'() {\n  return (\n    <>\n      '+
    content.join('\n      ')+'\n    </>\n  );\n}\n');
}

export function reactProject(zip){
  const pages=[];
  let live=false;
  function page(doc,file){
    const name='Page'+file[0].toUpperCase()+file.slice(1,-5).replaceAll('_','__').replaceAll('-','_d_');
    const scripts=[];
    for(const script of doc.querySelectorAll('script[src]')){
      scripts.push({src:script.getAttribute('src'),pixel:script.dataset.pixel});
      script.remove();
    }
    if(doc.querySelector('section[data-store]'))live=true;
    components(zip,doc,name);
    pages.push({name,file,scripts,stores:[...doc.querySelectorAll('section[data-store]')].map(node=>node.dataset.store)});
    doc.body.replaceChildren();
    doc.body.dataset.reactPage=name;
    // Place the entry in head so hydration has no script children to reconcile.
    const entry=doc.createElement('script');
    entry.type='module';entry.setAttribute('src','/src/main.jsx');doc.head.append(entry);
    for(const link of doc.querySelectorAll('link[rel=stylesheet][href^="assets/"]')){
      link.setAttribute('href','/'+link.getAttribute('href'));
    }
    for(const [i,style] of Array.from(doc.querySelectorAll('head style')).entries()){
      const path='styles/'+name+'-'+i+'.css';
      zip.file('public/'+path,style.textContent.replaceAll('url("assets/','url("../assets/'));
      const link=doc.createElement('link');
      link.rel='stylesheet';link.setAttribute('href','/'+path);style.replaceWith(link);
    }
    zip.file(file,'<!doctype html>\n'+doc.documentElement.outerHTML+'\n');
  }
  function finish(){
    pages.sort((a,b)=>a.file==='index.html'?-1:b.file==='index.html'?1:a.file.localeCompare(b.file));
    zip.file('package.json',json(pkg));
    zip.file('src/pages.json',json(pages));
    zip.file('src/render.jsx',pages.map(({name})=>"import "+name+" from './pages/"+name+"/"+name+".jsx';").join('\n')+
      '\n\nexport const components = { '+pages.map(p=>p.name).join(', ')+' };\n');
    zip.file('scripts/build.mjs',buildScript);
    if(live){
      zip.file('src/services/storefront.js',store);
      zip.file('src/services/checkout.js',checkout);
      zip.file('src/styles/catalog.css',shopCss);
    }
    const proxy="  server: {proxy:{'/api':process.env.BLOCKNEST_API || 'http://127.0.0.1:4000'}},\n";
    zip.file('vite.config.js',live?config.replace('  build: {',proxy+'  build: {'):config);
    zip.file('src/main.jsx',main);
    const routes={};
    for(const {file,stores} of pages)for(const kind of stores){
      if(!Object.hasOwn(routes,kind)||file!=='index.html')routes[kind]=file;
    }
    const storeImports="import {connectStore} from '../services/storefront.js';\nimport catalogCss from '../styles/catalog.css?raw';\n";
    zip.file('src/App/App.jsx',live?storeImports+app.replace('  return <Page', '  useEffect(() => connectStore(document,catalogCss,{routes:'+JSON.stringify(routes)+'}), []);\n  return <Page'):app);
    zip.file('src/services/widgets.js',widgets);
    zip.file('.gitignore','node_modules/\ndist/\n.render/\n.env*\n');
    zip.file('README.md',[
      '# Exported React website','',
      'Use Node.js 22.14+ or 24. From this folder run npm install, then npm run dev.',
      'Run npm run build to prerender every route. Use npm run preview to check the production site.',
      'Publish only dist/ at the site root. Keep license and attribution notices with your deployment.','',
      ...(live?['## Live products','',
        'Run the Node launcher on port 4000 for the local Vite proxy. In production forward /api/store to your BlockNest API on the same domain.',
        'The project uses published products only. Keep private credentials and admin routes off the public export.','']:[]),
      '## Edit the website','',
      ...pages.map(p=>'- '+p.file+' → src/pages/'+p.name+'/'+p.name+'.jsx'),
      '', 'Each page imports its editable sections from components/. Each section pairs a JSX file with a CSS Module for local rules and print styling.',
      'The HTML files are Vite entry shells with per-page metadata. The production build renders React into them.',
      'Edit the shared Bootstrap styles under public/assets and page overrides under public/styles when present.',
      'Inline styles remain React style objects. src/App handles startup. src/services/widgets.js loads local scripts after rendering.',
      'Update the title, description, social metadata, structured data and public/sitemap.xml when changing content or URLs.',
      'See README.txt for export warnings, asset credits and any active marketing integration.',
      'Forms, account flows and payment processing need their own backend. This download excludes the BlockNest editor and user database.',''
    ].join('\n'));
  }
  return {page,finish};
}
