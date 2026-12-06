import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCENIC_GEOMETRY,SCENIC_LAYERS,SCENIC_PROFILES,scenicRing} from '../public/scenic-world.js';
import {createSpaceStructuresGL} from '../public/space-structures.js';
const source=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');

test('scenery profiles and placements are permanent, seeded and outside the supplied boundary',()=>{
 assert.deepEqual(Object.keys(SCENIC_PROFILES),['space','carrier','city','arctic','jungle','egypt','inferno']);
 assert.equal(SCENIC_LAYERS.sky,'direction');
 assert.equal(SCENIC_LAYERS.exterior,'world');
 const opts={seed:SCENIC_PROFILES.carrier.seed,count:100,inner:2500,outer:6000,minY:-400,maxY:900};
 const a=scenicRing(opts);
 assert.deepEqual(a,scenicRing(opts));
 assert.notDeepEqual(a,scenicRing({...opts,seed:1}));
 assert.ok(Object.isFrozen(a)&&Object.isFrozen(a[0].position));
 assert.equal(new Set(a.map(x=>x.id)).size,100);
 for(const {position:[x,y,z]} of a){
  assert.ok(Math.hypot(x,z)>=2500-1e-8&&Math.hypot(x,z)<=6000+1e-8);
  assert.ok(y>=-400&&y<=900);
 }
 assert.throws(()=>scenicRing({...opts,inner:7000}),RangeError);
 assert.deepEqual(scenicRing({...opts,count:0}),[]);
});

test('space landmarks retain all submitted geometry at all distances and quality levels',()=>{
 let next=0;
 const render=createSpaceStructuresGL(()=>++next),sample=(eye,q)=>{
  const draws=[];render((model,pos)=>draws.push([model,pos]),()=>true,eye,q);return draws;
 };
 const expected=sample([0,0,0],1);
 assert.ok(expected.length>7);
 assert.deepEqual(sample([0,0,10000],.7),expected);
 assert.deepEqual(sample([10000,300,-10000],1),expected);
});

test('active renderer keeps fixed planet and asteroid meshes and full star population',()=>{
 const s=source('render.js');
 assert.deepEqual(SCENIC_GEOMETRY,{planetMesh:2,rockMesh:3,canvasRockMesh:1});
 assert.match(s,/planetMeshes\[SCENIC_GEOMETRY\.planetMesh\]/);
 assert.match(s,/SCENIC_GEOMETRY\.rockMesh/);
 assert.doesNotMatch(s,/planetLOD\(|asteroidLOD\(|STAR_LOW_COUNT|quality<\.8\?22:rocks/);
 assert.match(s,/gl\.drawArrays\(gl\.POINTS,0,STAR_COUNT\)/);
 assert.match(s,/j<rocks\.length/);
});

test('auto mode changes resolution, not quality profile during flight',()=>{
 const line=source('game.js').split('\n').find(l=>l.startsWith('function performanceTick('));
 assert.ok(line.includes('setScale'));
 assert.ok(!line.includes('setQuality'));
});

test('terrain passes retain details without distance thresholds',()=>{
 const egypt=source('egypt-scene.js'),jungle=source('jungle-scene.js'),arctic=source('arctic-scene.js');
 assert.doesNotMatch(egypt,/b\.detail&&Math\.hypot/);
 assert.doesNotMatch(jungle,/detail&&Math\.hypot/);
 assert.match(arctic,/draw\(ice\)/);
 assert.match(arctic,/draw\(mesh,pos\)/);
 assert.doesNotMatch(arctic,/draw\(quality<\.8\?/);
});
