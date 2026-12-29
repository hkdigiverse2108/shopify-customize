import assert from 'node:assert/strict';
import test from 'node:test';
import { projectRows } from '../src/engine/export/routes.js';
import { siteOptions } from '../src/engine/export/seo.js';
import { jsx } from '../src/engine/export/react/jsx.js';

const page=(id,folder,filename)=>({_id:id,id,folder,filename});
const car=page('a','Car','main.html');
const contact=page('b','Car','contact.html');

test('a React project contains only the selected folder and maps its entry to index',()=>{
  const pages=[car,contact,page('c','Private','private.html'),page('d','Car/Secret','draft.html')];
  const {rows,paths}=projectRows(car,pages,true,true);
  assert.deepEqual(rows.map(r=>r.file),['index.html','contact.html']);
  assert.equal(paths.get('car/main.html'),'index.html');
  assert.equal(projectRows(car,pages,false,true).rows.length,1);
  assert.equal(projectRows(car,pages,false,false).rows[0].file,'Car/main.html');
});
test('keep an explicit index and reject duplicate archive entries',()=>{
  const index=page('e','Car','index.html');
  const {rows}=projectRows(contact,[index],true,true);
  assert.deepEqual(rows.map(r=>r.file),['contact.html','index.html']);
  assert.throws(()=>projectRows(contact,[index,page('f','Car','index.html')],true,true));
});
test('all marketing is opt-in and configuration rejects markup',()=>{
  assert.deepEqual(siteOptions(),{base:'',pixel:''});
  assert.equal(siteOptions({site:'https://cars.example'}).base,'https://cars.example/');
  for(const site of ['http://cars.example','https://user@cars.example','https://cars.example/path'])assert.throws(()=>siteOptions({site}));
  assert.throws(()=>siteOptions({pixel:'<script>'}));
});
test('text is emitted as a string literal rather than interpolated JSX',()=>{
  const data='Hello {name} "</div>"';
  const output=jsx({nodeType:3,data});
  assert.equal(JSON.parse(output.slice(1,-1)),data);
  assert.equal(output.includes('</div>'),false);
});
