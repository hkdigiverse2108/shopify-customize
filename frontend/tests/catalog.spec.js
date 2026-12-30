// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store Stage 2 — product catalog.
import { test, expect } from '@playwright/test';
import { createServer } from 'vite';

// Load the same source modules as Vite. No test helpers are exposed by the production app.
test('every palette item supports insertion, cloning, removal and restoration in a browser DOM', async ({ page }) => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
  try {
    await server.listen();
    const url = server.resolvedUrls.local[0] + 'test-palette';
    await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Palette test</title>' }));
    await page.goto(url);
    const results = await page.evaluate(async () => {
      const { catalog } = await import('/src/features/components/catalog.js');
      const { makeNode, uniqueIds } = await import('/src/engine/fragments.js');
      const { slot } = await import('/src/engine/placement.js');
      const { placement } = await import('/src/engine/undo.js');
      const doc = document.implementation.createHTMLDocument();
      const initial = '<main></main><footer></footer>';
      doc.body.innerHTML = initial;
      const errors = [];
      let count = 0;
      for (const type of ['Components', 'Sections', 'Blocks']) {
        for (const [id, label] of Object.values(catalog[type]).flat()) {
          const node = makeNode(doc, { id, type, label });
          const dest = node && slot(doc.querySelector('main'), node, 'after', true);
          if (!dest) {
            errors.push([id, 'No insertion target']);
            continue;
          }
          const undo = placement(node);
          dest.parent.insertBefore(node, dest.next);
          const redo = placement(node);
          const copy = uniqueIds(node.cloneNode(true), doc);
          node.after(copy);
          const ids = [...doc.querySelectorAll('[id]')].map(el => el.id);
          if (ids.includes('') || ids.length !== new Set(ids).size) errors.push([id, 'Invalid or duplicate ID']);
          if (doc.querySelector('script,iframe,style,embed,object,[onclick],[onerror]')) errors.push([id, 'Active content']);
          copy.remove();
          undo();
          if (doc.body.innerHTML !== initial) errors.push([id, 'Undo']);
          redo();
          if (node.nextElementSibling !== doc.body.lastChild) errors.push([id, 'Redo']);
          undo();
          count++;
        }
      }
      return { count, errors };
    });
    expect(results.errors).toEqual([]);
    expect(results.count).toBe(280);
  } finally {
    await server.close();
  }
});
