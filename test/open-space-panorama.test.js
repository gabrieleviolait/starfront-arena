import test from 'node:test';
import assert from 'node:assert/strict';
import {OPEN_SPACE_RADII,panoramaDirection,openSpaceTextures} from '../public/open-space-panorama.js';
import {createSpaceStructuresGL} from '../public/space-structures.js';
import {OPEN_SPACE_FLEET} from '../public/open-space-fleet.js';
import {SPACE_OBSTACLES} from '../public/space-obstacles.js';
import {readFileSync} from 'node:fs';
test('world-fixed shells create stronger parallax nearby without moving the infinite sky',()=>{
 const ray=[0,0,-1],eye=[1400,300,0];
 assert.deepEqual(panoramaDirection([0,0,0],ray,OPEN_SPACE_RADII.nebula),ray);
 const near=panoramaDirection(eye,ray,OPEN_SPACE_RADII.nebula),far=panoramaDirection(eye,ray,OPEN_SPACE_RADII.nebula*2);
 assert.ok(Math.abs(Math.hypot(...near)-1)<1e-12);
 assert.ok(Math.abs(Math.hypot(...far)-1)<1e-12);
 assert.ok(near[0]>far[0]&&far[0]>0);
 assert.deepEqual(near,panoramaDirection(eye,ray,OPEN_SPACE_RADII.nebula));
});
test('panorama textures are cached, POT, fully opaque sky and nonempty layered art',()=>{
 const t=openSpaceTextures();assert.equal(t,openSpaceTextures());
 assert.equal(t.sky.width,1024);assert.equal(t.sky.height,512);
 for(const {width,height,data} of Object.values(t)){
  assert.equal(width&(width-1),0);assert.equal(height&(height-1),0);assert.equal(data.length,width*height*4);
 }
 assert.ok(t.sky.data.every((v,i)=>i%4!==3||v===255));
 assert.deepEqual(Object.keys(t),['sky','cloud']);
 for(const l of [t.cloud]){assert.ok(l.data.some((v,i)=>i%4===3&&v>0));assert.ok(l.data.some((v,i)=>i%4===3&&v<5));}
});
test('landmark detail is independent of quality and distance',()=>{
 const draw=createSpaceStructuresGL(data=>data.length);
 const counts=(eye,q)=>{let calls=0;draw(()=>calls++,()=>true,eye,q);return calls;};
 assert.equal(counts([0,0,0],1),counts([1500,500,0],.6));
});

test('orbital scenery has full clearance, fixed non-overlapping poses and no collision registration',()=>{
 assert.equal(OPEN_SPACE_FLEET.length,11);assert.ok(Object.isFrozen(OPEN_SPACE_FLEET));
 assert.equal(SPACE_OBSTACLES.length,7);
 for(const a of OPEN_SPACE_FLEET){
  assert.ok(Object.isFrozen(a)&&Object.isFrozen(a.origin));
  assert.ok(!SPACE_OBSTACLES.includes(a));
  assert.ok(Math.hypot(a.origin[0],a.origin[2])-a.radius>1800);
  assert.ok(Math.hypot(...a.origin)+a.radius+1800<8500);
  for(const b of OPEN_SPACE_FLEET)if(a!==b)assert.ok(Math.hypot(...a.origin.map((v,i)=>v-b.origin[i]))>a.radius+b.radius,a.name+' / '+b.name);
 }
 let buffers=0;const fleetDraw=createSpaceStructuresGL(()=>++buffers,OPEN_SPACE_FLEET);
 const sample=(eye,q)=>{const a=[];fleetDraw((mesh,pos,axes,scale)=>a.push([mesh,pos,scale]),()=>true,eye,q);return a;};
 const expected=sample([0,0,0],1);assert.deepEqual(sample([1500,500,0],.5),expected);
 assert.equal(new Set(expected.map(x=>x[1])).size,11);
 assert.ok(buffers<expected.length,'reuse GPU geometry between instances');
 const s=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(s,/createSpaceStructuresGL\(mesh,OPEN_SPACE_FLEET\)/);
 assert.match(s,/createSpaceStructuresCanvas\(projectWall,fillWall,OPEN_SPACE_FLEET\)/);
});
