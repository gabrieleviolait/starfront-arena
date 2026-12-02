import test from 'node:test';
import assert from 'node:assert/strict';
import {JUNGLE_FLOOR,JUNGLE_CROWNS,TEMPLE_Z,jungleRiver} from '../public/jungle-map.js';
import {buildCanopyShadow,SHADOW_SIZE,barkPanels,ridgeProfile,groundDetailAllowed} from '../public/jungle-detail.js';
import {buildScene} from '../public/jungle-scene.js';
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
test('jungle static batches contain finite geometry and near-detail groups',()=>{
 const batches=buildScene(true);
 assert.ok(batches.some(b=>b.detail));assert.ok(batches.some(b=>b.scenic));
 let triangles=0;
 for(const b of batches){assert.equal(b.vertices.length%30,0);assert.ok(b.vertices.every(Number.isFinite));triangles+=b.vertices.length/30;}
 assert.ok(triangles>10000&&triangles<750000,'triangles: '+triangles);
 const canvas=buildScene(false);assert.ok(canvas.length>1000&&canvas.length<100000);
});
