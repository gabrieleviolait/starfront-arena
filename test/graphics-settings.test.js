import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('Graphics quality and FPS are available only in the shared settings menu',async()=>{
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 const settings=html.match(/<details id="settings"[\s\S]*?<\/details>/)?.[0];
 assert.ok(settings);
 for(const id of ['quality','fps','fps-limit']){
  assert.equal(html.split('id="'+id+'"').length-1,1);
  assert.ok(settings.includes('id="'+id+'"'));
 }
 for(const value of ['auto','low','high'])assert.ok(settings.includes('value="'+value+'"'));
 for(const n of [0,60,90,120,144,180])assert.ok(settings.includes('value="'+n+'"'));
 assert.match(settings,/<option value="0" selected>/);
 assert.ok(!html.includes('<div class="graphics">'));
});