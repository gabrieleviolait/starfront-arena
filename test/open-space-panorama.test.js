import test from 'node:test';
import assert from 'node:assert/strict';
import {OPEN_SPACE_RADII,panoramaDirection,openSpaceTextures} from '../public/open-space-panorama.js';
import {createSpaceStructuresGL} from '../public/space-structures.js';
test('world-fixed shells create stronger parallax nearby without moving the infinite sky',()=>{
 const ray=[0,0,-1],eye=[1400,300,0];
 assert.deepEqual(panoramaDirection([0,0,0],ray,OPEN_SPACE_RADII.belt),ray);
 const near=panoramaDirection(eye,ray,OPEN_SPACE_RADII.belt),far=panoramaDirection(eye,ray,OPEN_SPACE_RADII.nebula);
 assert.ok(Math.abs(Math.hypot(...near)-1)<1e-12);
 assert.ok(Math.abs(Math.hypot(...far)-1)<1e-12);
 assert.ok(near[0]>far[0]&&far[0]>0);
 assert.deepEqual(near,panoramaDirection(eye,ray,OPEN_SPACE_RADII.belt));
});
test('panorama textures are cached, POT, fully opaque sky and nonempty layered art',()=>{
 const t=openSpaceTextures();assert.equal(t,openSpaceTextures());
 assert.equal(t.sky.width,1024);assert.equal(t.sky.height,512);
 for(const {width,height,data} of Object.values(t)){
  assert.equal(width&(width-1),0);assert.equal(height&(height-1),0);assert.equal(data.length,width*height*4);
 }
 assert.ok(t.sky.data.every((v,i)=>i%4!==3||v===255));
 for(const l of [t.cloud,t.belt]){assert.ok(l.data.some((v,i)=>i%4===3&&v>0));assert.ok(l.data.some((v,i)=>i%4===3&&v<5));}
});
test('landmark detail is independent of quality and distance',()=>{
 const draw=createSpaceStructuresGL(data=>data.length);
 const counts=(eye,q)=>{let calls=0;draw(()=>calls++,()=>true,eye,q);return calls;};
 assert.equal(counts([0,0,0],1),counts([1500,500,0],.6));
});
