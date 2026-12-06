import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JUNGLE_FLOOR} from '../public/jungle-map.js';
import {jungleRidges,jungleExterior} from '../public/scenic-terrain.js';
import {jungleWaterfallFaces,waterfallCanvasFaces,waterfallCanvasColor,waterfallSceneryClear} from '../public/jungle-waterfall.js';
import {sceneFrag} from '../public/jungle-light.js';
import {buildScene} from '../public/jungle-scene.js';

test('both renderers retain explicit finite upstream waterfall geometry',()=>{
 const source=jungleWaterfallFaces(jungleRidges(JUNGLE_FLOOR),JUNGLE_FLOOR);
 assert.ok(source.length>=8);
 const high=buildScene(true);let water=0;
 for(const {vertices} of high)for(let i=9;i<vertices.length;i+=10)if(vertices[i]===8)water++;
 assert.equal(water,source.length*3);
 const low=buildScene(false).filter(f=>f.material===8);
 assert.equal(low.length,source.length*16);
 assert.match(sceneFrag,/if\(material>7\.5&&material<8\.5\)/);
 assert.ok(low.every(f=>f.points.flat().every(Number.isFinite)));
 const pieces=waterfallCanvasFaces(source[0]);assert.equal(pieces.length,16);
 const p=pieces[0].points[0],a=waterfallCanvasColor(p,0),b=waterfallCanvasColor(p,1);
 assert.notDeepEqual(a,b);assert.ok([...a,...b].every(v=>v>=0&&v<=1));
});
test('upstream scenic hills cannot intrude into the watercourse',()=>{
 assert.equal(waterfallSceneryClear(392,-3333,270,285),false);
 assert.equal(waterfallSceneryClear(-900,-3300,140,150),true);
 assert.equal(waterfallSceneryClear(315,3300,200,200),true);
 assert.ok(jungleExterior(JUNGLE_FLOOR).length<50000);
});
test('updated jungle render dependency paths are revalidated',()=>{
 const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
 for(const p of ['jungle-waterfall.js','jungle-scene.js','jungle-light.js','scenic-terrain.js'])assert.ok(read('_headers').replaceAll('\r','').includes('/'+p+'\n  Cache-Control: no-cache'));
 assert.match(read('render.js'),/jungle-scene\.js\?v=jungle-water5/);
 assert.match(read('jungle-scene.js'),/jungle-light\.js\?v=jungle-water5/);
});
