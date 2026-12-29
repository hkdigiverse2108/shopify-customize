// Modified for BlockNest Store — Stage 1, owner and customer access.
import { ownerLogin } from './owner-login.js';
import { test, expect } from '@playwright/test';
import { createServer } from 'vite';
import { randomUUID } from 'node:crypto';

test('each default template mounts, saves and reopens through the account API',async({page,baseURL,request})=>{
  test.setTimeout(150000);
  const headers={Origin:baseURL,'X-BlockNest':'1'};
  await ownerLogin(request,baseURL);
  const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try {
    await server.listen();
    const url=server.resolvedUrls.local[0]+'starters';
    await page.route(url,route=>route.fulfill({contentType:'text/html',
      body:'<!doctype html><iframe sandbox="allow-same-origin"></iframe>'}));
    await page.route('https://**/*',route=>route.abort());
    await page.exposeFunction('storePage',async(data)=>{
      const result=await request.post('/api/pages',{headers,data});
      if (result.status()!==201) throw Error(data.template+' failed to save. '+await result.text());
      const {_id}=await result.json();
      const reopened=await request.get('/api/pages/'+_id);
      expect(reopened.status()).toBe(200);
      return reopened.json();
    });
    await page.goto(url);
    const count=await page.evaluate(async()=>{
      const {default:catalog}=await import('/src/features/pages/pages.json');
      const {mount}=await import('/src/engine/core.js');
      const {fetchTemplate}=await import('/src/services/templates.js');
      const {prepareSaved}=await import('/src/engine/storage.js');
      const frame=document.querySelector('iframe');
      let record,issue;
      const engine=mount(frame,{fetchPage:(id,signal)=>id==='saved'?prepareSaved(record):fetchTemplate(id,signal),onKey:()=>{}});
      engine.subscribe((event,data)=>{if(event==='error')issue=data;});
      try {
        for(const {id,title} of catalog){
          await engine.loadPage(id);
          if(issue)throw Error(id+' failed to load. '+issue);
          const {html,rules,preset}=engine.dispatch('capture');
          const initial=frame.contentDocument.body.textContent.trim();
          record=await window.storePage({name:title,filename:id+'.html',folder:'Catalog',template:id,html,rules,preset});
          await engine.loadPage('saved');
          if(issue)throw Error(id+' failed to reopen. '+issue);
          const doc=frame.contentDocument;
          if(doc.querySelector('script,iframe,embed,object,[srcdoc],[onerror],[onclick]')||
             !doc.querySelector('#landing-css')?.sheet || !initial || initial!==doc.body.textContent.trim()){
            throw Error(id+' lost page content or isolation.');
          }
        }
      } finally {engine.destroy();}
      return catalog.length;
    });
    expect(count).toBe(52);
    expect(errors).toEqual([]);
  } finally {await server.close();}
});
