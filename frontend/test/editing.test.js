// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store Stage 2 — product catalog.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createHistory } from '../src/engine/undo.js';
import { matchNode } from '../src/engine/matching.js';
import { dimensions } from '../src/engine/resize.js';
import { accepts } from '../src/engine/placement.js';

test('undo restores the checkpoint revision and branching invalidates the old future', () => {
  let current = 0;
  const events = [];
  const history = createHistory((key, state) => events.push([key, state]));
  function set(value) {
    const old = current;
    history.record({label: 'Edit', before: old, after: value,
      undo: () => { current = old; }, redo: () => { current = value; }});
    current = value;
  }
  set(1);
  history.checkpoint();
  set(2);
  assert.equal(history.travel(true), 1);
  assert.equal(current, 1);
  assert.equal(history.state().dirty, false);
  assert.equal(history.travel(false), 2);
  assert.equal(current, 2);
  history.travel(true);
  history.travel(true);
  set(3);
  assert.equal(history.state().dirty, true);
  assert.equal(history.state().redo, false);
  assert.equal(history.travel(false), undefined);
  assert.deepEqual(events.at(-1), ['history', history.state()]);
});

test('history retains only the last 100 completed changes', () => {
  let undone = 0;
  const history = createHistory(() => {});
  for (let i = 0; i < 102; i++) history.record({undo: () => undone++});
  for (let i = 0; i < 103; i++) history.travel(true);
  assert.equal(undone, 100);
  assert.equal(history.state().undo, false);
  assert.equal(history.state().dirty, true);
});

test('eight handles apply scaled deltas on the correct axes and constrain sizes', () => {
  const start = { width: 100, height: 150 };
  const results = { nw:[90,130], n:[100,130], ne:[110,130], e:[110,150], se:[110,170], s:[100,170], sw:[90,170], w:[90,150] };
  for (const [dir, [width, height]] of Object.entries(results)) {
    assert.deepEqual(dimensions(start, dir, 10, 20), {width, height});
  }
  assert.deepEqual(dimensions(start, 'sw', 800, 9800), {width:12, height:6000});
});

test('widget attribute and form control type beat CSS, then tag and generic fallback', () => {
  const match = (localName, classes = [], attrs = {}) => matchNode({
    localName, attributes: Object.entries(attrs).map(([name,value]) => ({name,value})),
    classList: classes, getAttribute: () => classes.join(' ')
  });
  assert.equal(match('input',['btn'],{ type:'radio' }).key, 'html/radiobutton');
  assert.equal(match('div',['row'],{'data-component-maps':''}).resize, 'css');
  assert.equal(match('a',['btn','btn-primary']).key, 'html/btn');
  assert.equal(match('div',['col-xl-9']).key, 'html/gridcolumn');
  assert.equal(match('img').resize, 'attribute');
  assert.equal(match('custom').key, '_base');
});

test('drop rules protect structural parents, links, forms and descendants', () => {
  const node = localName => ({localName, closest: list => list.split(',').includes(localName),
    matches: list => list.split(',').includes(localName), querySelector: () => null, contains: () => false});
  for (const [outer, inner, valid] of [
    ['ul','li',true], ['ul','div',false], ['div','tr',false], ['tr','td',true], ['table','tr',false],
    ['form','form',false], ['button','a',false], ['p','div',false], ['h1','img',true], ['div','section',true]
  ]) assert.equal(accepts(node(outer),node(inner)),valid);
  assert.equal(accepts(node('div'), {...node('div'), contains: () => true}),false);
});

test('original 273 catalog keys resolve to inert insertion templates', () => {
  const base = new URL('../src/features/components/', import.meta.url);
  const json = path => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
  const sections = readdirSync(new URL('markup/sections/', base)).map(file => json('markup/sections/' + file).entries);
  const templateSets = {
    components: json('markup/components.json').entries, blocks: json('markup/blocks.json').entries, sections: Object.assign({}, ...sections)
  };
  let count = 0;
  for (const [group, templates] of Object.entries(templateSets)) {
    const keys = Object.values(json('catalog/' + group + '.json')).flat().map(([key]) => key);
    assert.deepEqual(Object.keys(templates).sort(), keys.sort());
    for (const [key, html] of Object.entries(templates)) {
      count++;
      assert.match(html, /^<[a-z]/i, key);
      assert.doesNotMatch(html, /<(?:script|iframe|object|embed|style|link|base|meta)\b|\son\w+\s*=|javascript:|\ssrc="(?:https?:)?\/\//i, key);
    }
  }
  assert.equal(count, 273);
});

test('store components save markers without embedded catalog data or scripts',()=>{
  const {items}=JSON.parse(readFileSync(new URL('../src/features/components/catalog/shop.json',import.meta.url),'utf8'));
  assert.equal(items.length,13);
  for(const [i,item] of items.entries()){
    assert.ok(item.html.includes('data-store="'+['list','detail','card','price','add','cart','checkout','faq','review','content','subscriber','inquiry','tracking'][i]+'"'));
    assert.doesNotMatch(item.html,/<script|on\w+=|pricePaise|stock|<img/i);
  }
});
