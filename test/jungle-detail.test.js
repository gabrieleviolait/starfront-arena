import test from 'node:test';
import assert from 'node:assert/strict';
import {JUNGLE_FLOOR,JUNGLE_CROWNS,TEMPLE_Z,jungleRiver} from '../public/jungle-map.js';
import {buildCanopyShadow,SHADOW_SIZE,barkPanels,ridgeProfile,groundDetailAllowed} from '../public/jungle-detail.js';
import {buildScene,createJungleGL} from '../public/jungle-scene.js';
test('canopy shadow is deterministic and covers only part of the terrain',()=>{
 const a=buildCanopyShadow(JUNGLE_CROWNS,JUNGLE_FLOOR),b=buildCanopyShadow(JUNGLE_CROWNS,JUNGLE_FLOOR);
 assert.equal(a.length,SHADOW_SIZE**2);assert.deepEqual(a,b);assert.ok(a.some(v=>v>100));assert.ok(a.some(v=>v===0));
});
test('bark subdivision keeps physical corners and never protrudes',()=>{
 const a=[-3,0,2],b=[3,0,2],c=[3,12,2],d=[-3,12,2];
 const panels=barkPanels(a,b,c,d,[0,0,0],[0,12,0],.45,0);
 assert.equal(panels.length,18);
 for(const p of panels.flat()){assert.ok(p[0]>=-3&&p[0]<=3&&p[1]>=0&&p[1]<=12&&p[2]<=2&&p[2]>=0);}
 for(const corner of [a,b,c,d])assert.ok(panels.flat().some(p=>p.every((v,i)=>v===corner[i])));
 assert.ok(panels.flat().some(p=>p[2]<2));
});
test('mountain profiles and ground detail exclusions are bounded',()=>{
 for(let i=0;i<100;i++){const r=ridgeProfile(i/100*2*Math.PI,.4);assert.ok(r>.4&&r<1.1);}
 assert.equal(groundDetailAllowed(jungleRiver(0),0,jungleRiver,TEMPLE_Z),false);
 assert.equal(groundDetailAllowed(0,TEMPLE_Z,jungleRiver,TEMPLE_Z),false);
 assert.equal(groundDetailAllowed(0,500,jungleRiver,TEMPLE_Z),false);
 assert.equal(groundDetailAllowed(-900,900,jungleRiver,TEMPLE_Z),true);
});
test('jungle static batches contain finite geometry and localized groups',()=>{
 const batches=buildScene(true);
 assert.ok(batches.filter(b=>!b.scenic).length>20);assert.ok(batches.some(b=>b.scenic));
 let triangles=0;
 for(const b of batches){assert.equal(b.vertices.length%30,0);assert.ok(b.vertices.every(Number.isFinite));triangles+=b.vertices.length/30;}
 assert.ok(triangles>10000&&triangles<750000,'triangles: '+triangles);
 const canvas=buildScene(false);assert.ok(canvas.length>1000&&canvas.length<100000);
});

test('jungle WebGL keeps in-frame geometry across flight distances',()=>{
 const draws=[];
 let buffer,nextBuffer=0;
 const gl=new Proxy({
  TRIANGLES:4,TRIANGLE_STRIP:5,
  createBuffer:()=>++nextBuffer,
  bindBuffer:(_,value)=>{buffer=value;},
  drawArrays:(mode,_,count)=>{if(mode===4)draws.push({buffer,count});},
 },{get:(target,key)=>target[key]??(()=>{})});
 const draw=createJungleGL(gl,()=>({}),'highp');
 const camera={eye:[0,100,0],right:[1,0,0],up:[0,1,0],forward:[0,0,1],aspect:16/9,focal:1.38};
 const depth=[1,-1];
 draw(0,depth,camera,1,()=>true);
 const near=draws.splice(0);
 assert.ok(near.length>20);
 for(const eye of [[0,100,-500],[0,200,-1400],[0,100,-500],[0,100,0]]){
  draw(0,depth,{...camera,eye},.7,()=>true);
  assert.deepEqual(draws.splice(0),near);
 }
 draw(0,depth,camera,1,()=>false);
 assert.equal(draws.length,1);
});

import {JUNGLE_STONE} from '../public/jungle-map.js';
import {templeTorches,torchLightGLSL,smoothTimberNormal} from '../public/jungle-detail.js';
test('every torch is backed by physical stone and faces open gallery space',()=>{
 const torches=templeTorches(JUNGLE_STONE,TEMPLE_Z);
 assert.equal(torches.length,12);
 const solid=p=>JUNGLE_STONE.some(({min,max})=>p.every((v,k)=>v>min[k]+.001&&v<max[k]-.001));
 for(const {mount,normal,flame} of torches){
  assert.ok(solid(mount.map((v,k)=>v-normal[k]*.35)));
  assert.ok(!solid(flame));assert.ok(!solid(mount.map((v,k)=>v+normal[k]*.35)));
  assert.ok(Math.abs(flame[0]-mount[0])<2);
 }
 assert.equal(torchLightGLSL(torches).split('torchGlow(').length-1,12);
});
test('smoothed timber normals are finite and unit length',()=>{
 const n=smoothTimberNormal([2,4,0],[0,0,0],[0,8,0],[1,0,0]);
 assert.ok(n.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...n)-1)<1e-8);assert.ok(n[0]>.99);
});

import {ruinVines} from '../public/jungle-detail.js';
test('climbing vines are deterministic, finite and attached to outer terraces',()=>{
 const hi=ruinVines(JUNGLE_STONE,TEMPLE_Z,true),lo=ruinVines(JUNGLE_STONE,TEMPLE_Z,false);
 assert.ok(hi.length>lo.length&&lo.length>100&&hi.length<10000);
 assert.deepEqual(hi,ruinVines(JUNGLE_STONE,TEMPLE_Z,true));
 assert.ok(hi.every(f=>f.material===3&&f.points.flat().every(Number.isFinite)));
 assert.ok(hi.some(f=>f.points[0][0]<-300)&&hi.some(f=>Math.abs(f.points[0][0])<170));
 assert.ok(hi.every(f=>f.points.every(p=>p[1]>=53||p[0]<-340&&Math.abs(p[2]-85)<90)));
});
