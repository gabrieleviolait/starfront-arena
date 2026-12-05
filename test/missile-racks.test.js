import test from 'node:test';
import assert from 'node:assert/strict';
import {mountedMissileRack,hasMountedMissiles} from '../public/missile-racks.js';
import {conceptFighter} from '../public/concept-hulls.js';
import {MISSILE_MOUNTS} from '../public/missile-mounts.js';
import {MISSILE_FACES} from '../public/missile-visual.js';
import {titanGeometry} from '../public/titan-geometry.js';
import {turtleGeometry} from '../public/turtle-geometry.js';

function wings(){
 const vertices=[];
 for(const side of [-1,1]){
  const points=[[1,-.28,-2],[3,-.48,-2],[3,-.48,.5],[1,-.28,.5]];
  for(const index of [0,1,2,0,2,3]){
   const [x,y,z]=points[index];
   vertices.push(side*x,y,z,0,-1,0,.4,.4,.4);
  }
 }
 return vertices;
}

test('mounts a mirrored missile and a flush pylon below each wing',()=>{
 const {pylons,missiles}=mountedMissileRack(wings(),'assault',1);
 assert.equal(pylons.length,10);
 assert.equal(missiles.length,MISSILE_FACES.length*2);
 for(const [index,side] of [-1,1].entries()){
  const missile=missiles.slice(index*MISSILE_FACES.length,(index+1)*MISSILE_FACES.length);
  const localPoints=missile.flatMap(face=>face.points);
  assert.ok(localPoints.every(([x,y])=>side*x>1&&y<-.39));
  assert.ok(localPoints.every(point=>point.every(Number.isFinite)));
  const pylon=pylons.slice(index*5,(index+1)*5);
  assert.ok(pylon.every(({points})=>points.every(([x])=>side*x>1)));
  const [x,y]=pylon[0].points[2];
  assert.ok(Math.abs(y-(-.28-(Math.abs(x)-1)*.1+.035))<1e-8);
 }
});

test('rejects attachments without support on both sides',()=>{
 assert.deepEqual(mountedMissileRack(wings().slice(0,54),'assault',1),{pylons:[],missiles:[]});
});

test('missiles render only while alive and ready, including hangar previews',()=>{
 assert.equal(hasMountedMissiles({}),true);
 assert.equal(hasMountedMissiles({dead:0,missileCd:0}),true);
 assert.equal(hasMountedMissiles({dead:0,missileCd:3.2}),false);
 assert.equal(hasMountedMissiles({dead:1,missileCd:0}),false);
});

test('Titan and Turtle mount both missiles near the outer wing edges at each detail level',()=>{
 for(const [ship,geometry] of [['heavy',detail=>titanGeometry(detail,false)],['turtle',turtleGeometry]]){
  for(const detail of [true,false]){
   const vertices=geometry(detail);
   let halfSpan=0;
   for(let i=0;i<vertices.length;i+=9)halfSpan=Math.max(halfSpan,Math.abs(vertices[i]));
   const {pylons,missiles}=mountedMissileRack(vertices,ship,1);
   assert.equal(pylons.length,10,ship);
   assert.equal(missiles.length,MISSILE_FACES.length*2,ship);
   for(const pylon of [pylons.slice(0,5),pylons.slice(5)]){
    for(const {points} of pylon)assert.ok(points.every(([x])=>Math.abs(x)>halfSpan*.88&&Math.abs(x)<halfSpan),ship);
   }
  }
 }
});


test('Raven and Falcon retain symmetric attached inboard missile racks',()=>{
 for(const [ship,offset,previous] of [['assault',1.65,2.30],['falcon',1.35,1.88]]){
  assert.equal(MISSILE_MOUNTS[ship][0],offset);
  const {pylons,missiles}=mountedMissileRack(conceptFighter(ship),ship,1);
  assert.equal(pylons.length,10,ship);
  assert.equal(missiles.length,MISSILE_FACES.length*2,ship);
  for(const pylon of pylons)assert.ok(pylon.points.every(([x])=>Math.abs(x)<previous),ship);
 }
});
