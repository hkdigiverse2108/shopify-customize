import { test, expect } from '@playwright/test';
import { createServer } from 'vite';

test('all 79 inserted components expose property data and serialize reversible changes', async ({ page }) => {
  test.setTimeout(90000);
  const server = await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});
  const runtime = [];
  page.on('pageerror',err => runtime.push(err.message));
  try {
    await server.listen();
    const url = server.resolvedUrls.local[0] + 'engine-check';
    await page.route(url,route => route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><main><iframe sandbox="allow-same-origin"></iframe></main>'}));
    await page.route('https://**/*',route => route.abort());
    await page.goto(url);
    const report = await page.evaluate(async () => {
      const { attach } = await import('/src/engine/session.js');
      const { catalog } = await import('/src/features/components/catalog.js');
      const frame = document.querySelector('iframe');
      const doc = frame.contentDocument;
      doc.body.innerHTML = '<main><h1>Title</h1></main><footer></footer>';
      const controller = new AbortController();
      const state = {}, errors = [];
      const engine = attach(doc,controller.signal,(key,data) => {state[key] = data;},() => {});
      engine.start();
      const run = engine.dispatch;
      const initial = engine.serialize();
      let tested = 0, providers = 0, fields = 0;
      // Representative input for each initially visible field. Common controls
      // are exercised once, with the provider-specific cases handled below.
      function sample(key,f) {
        const overrides = {
          video_id:'abcdefghijk', currency_code:'EUR', tweet:'https://twitter.com/demo',
          business:'me@example.com', bbox:'1,2,3,4', rel:'noopener', action:'https://example.com/',
          cite:'https://example.com/', 'box-shadow':'0 2px 6px red','text-shadow':'0 2px 6px red',
          '--bs-breadcrumb-divider':'/'
        };
        if (f.kind === 'HtmlListSelect') return key === 'elements/font-icon' ? 'la la-coffee' : 'bell';
        if (f.attr === 'outerHTML') return '<svg viewBox="0 0 32 32"><circle cx="10" cy="12" r="3"/></svg>';
        if (f.key === 'src' && f.kind === 'Text') return 'https://example.com/';
        if (f.key.startsWith('series')) return '2,3,4';
        if (Object.hasOwn(overrides,f.key)) return overrides[f.key];
        return f.choices?.find(([v]) => v && v !== f.value)?.[0] ?? {
          Text:'sample', Textarea:'sample', Checkbox:!f.value, Toggle:!f.value, Number:'2', CssUnit:'14px',
          Color:'#ff9911', Image:'/alpine.jpg', Video:'/alpine.jpg', Tags:'hey', Link:'https://example.org',
          Font:'Arial', Range:String(f.min??0)
        }[f.kind];
      }
      const fixtures = {
        embed:'youtu.be/abcdefghijk',youtube:'www.youtube.com/watch?v=abcdefghijk',vimeo:'vimeo.com/1234567',
        dailymotion:'dai.ly/example',flickr:'www.flickr.com',smugmug:'smugmug.com',scribd:'scribd.com',
        twitter:'x.com',soundcloud:'soundcloud.com',slideshare:'slideshare.net',spotify:'open.spotify.com',
        imgur:'imgur.com',issuu:'issuu.com',mixcloud:'mixcloud.com',ted:'ted.com',animoto:'animoto.com',
        tumblr:'tumblr.com',kickstarter:'kickstarter.com',reverbnation:'reverbnation.com',reddit:'reddit.com',
        speakerdeck:'speakerdeck.com',screencast:'screencast.com',amazon:'amazon.in',someecards:'someecards.com',
        tiktok:'tiktok.com',pinterest:'pin.it',wolfram:'wolframalpha.com',anghami:'anghami.com'
      };
      for (const [key,label] of Object.values(catalog.Components).flat()) {
        try {
          if (!run('insert',{item:{type:'Components',id:key,label},position:'after'})) throw Error('Insert failed');
          const id = state.inspection.id;
          const model = run('properties',{id});
          if (model.error) throw Error(model.error);
          const expected = key.startsWith('embeds/') ? 'embeds/embed' : key === 'elements/slider' ? 'elements/carousel' : key;
          if (expected !== model.component) errors.push(key + ' resolved to ' + model.component);
          if (key.startsWith('embeds/') && model.provider !== key.slice(7)) errors.push(key + ' provider lost');
          const before = engine.serialize();
          if (key.startsWith('embeds/')) {
            const change = value => run('property',{id,field:model.fields.find(f => f.key === 'url').id,value});
            const url = new URL('https://' + fixtures[model.provider]).href;
            for (const invalid of ['https://youtube.com.example.org/video','http://127.0.0.1/', 'https://user@youtube.com/']) {
              if (change(invalid) === true || engine.serialize() !== before) throw Error('Accepted invalid source');
            }
            if (change(url) !== true || !engine.serialize().includes('data-url="' + url + '"')) throw Error('Provider URL');
            if (['embed','youtube','vimeo'].includes(model.provider) && !run('properties',{id}).previewUrl) throw Error('Missing preview');
            run('undo');
            if (before !== engine.serialize()) throw Error('Provider undo');
            providers++;
          } else {
            for (const f of model.fields.filter(f => !f.common || key === 'html/heading')) {
              const value = sample(key,f);
              if (value == null) continue;
              const history = state.history;
              const result = run('property',{id,field:f.id,value});
              if (result !== true) throw Error(f.label + ' · ' + result);
              if (history !== state.history) run('undo');
              if (before !== engine.serialize()) throw Error(f.label + ' · undo changed source');
              fields++;
            }
          }
          const field = model.fields.find(f => f.key === 'title' && f.common);
          const ok = run('property',{id,field:field.id,value:'Property test'});
          if (ok !== true || !engine.serialize().includes('title="Property test"')) throw Error(String(ok));
          run('undo');
          if (before !== engine.serialize()) errors.push(key + ' undo');
          run('redo');
          if (!engine.serialize().includes('title="Property test"')) errors.push(key + ' redo');
          run('undo');
          run('undo');
          if (initial !== engine.serialize()) errors.push(key + ' snapshot mismatch');
          tested++;
        } catch (error) {
          errors.push(key + ' ' + error.message);
          break;
        }
      }
      controller.abort();
      return {errors,tested,providers,fields};
    });
    expect(report.errors).toEqual([]);
    expect(report.tested).toBe(79);
    expect(report.providers).toBe(28);
    expect(report.fields).toBeGreaterThanOrEqual(287);
    expect(runtime).toEqual([]);
  } finally { await server.close(); }
});
