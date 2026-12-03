import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,TICK,makeWorld,spawn,drive,neutral,basis,dot,length,angleDelta,wrapAngle} from '../public/sim.js';
import {chaseFrame,smoothChaseOffset,chaseDistance} from '../public/render.js';
import {blendSteering,smoothAxes} from '../public/flight-controls.js';

test('all six classes complete vertical loops in both directions with continuous orientation',()=>{
 for(const type of Object.keys(SHIPS))for(const direction of [-1,1]){
  const p=spawn(makeWorld(),'loop','Loop',type);
  Object.assign(p,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,bank:0});
  const dt=2*Math.PI/SHIPS[type].turn/240;
  let previous=basis(0,0),turned=0,inverted=false,backwards=false,down=false,up=false;
  for(let i=0;i<240;i++){
   const prior=p.pitch;
   const b=drive(p,{...neutral(),pitch:direction,throttle:-1},dt);
   turned+=angleDelta(p.pitch,prior);
   assert.ok(dot(previous.f,b.f)>.99&&dot(previous.u,b.u)>.99);
   assert.ok(dot(p.vel,b.f)>=SHIPS[type].minSpeed-1e-8);
   inverted ||= b.u[1]<-.99;
   backwards ||= b.f[2]>.99;
   down ||= b.f[1]<-.99;
   up ||= b.f[1]>.99;
   previous=b;
  }
  assert.ok(inverted&&backwards&&down&&up);
  assert.ok(Math.abs(turned-direction*2*Math.PI)<1e-7);
  assert.ok(Math.abs(p.pitch)<1e-7);
 }
});
test('neutral input holds inverted pitch and network correction uses shortest arc',()=>{
 const p=spawn(makeWorld(),'loop','Loop','assault');
 Object.assign(p,{pos:[0,0,0],yaw:0,pitch:Math.PI,roll:0,bank:0,vel:[0,0,0]});
 drive(p,neutral(),.05);
 assert.ok(Math.abs(angleDelta(p.pitch,Math.PI))<1e-9);
 assert.ok(basis(p.yaw,p.pitch,p.roll).u[1]<-.99);
 assert.ok(Math.abs(angleDelta(-Math.PI+.02,Math.PI-.02)-.04)<1e-9);
 assert.ok(Math.abs(wrapAngle(2*Math.PI+.2)-.2)<1e-9);
});
test('changing pitch remains continuous when display frames cross fixed flight ticks',()=>{
 for(const hz of [30,60,144]){
  const ship=spawn(makeWorld(),'loop','Loop','assault');
  Object.assign(ship,{yaw:0,pitch:Math.PI-.02,roll:0,bank:0,anchored:true});
  const dt=1/hz;
  let elapsed=0,aim=[0,0],previous=ship.pitch,steering=neutral();
  for(let frame=1;frame<=hz*3;frame++){
   aim=smoothAxes(aim,[0,Math.sin(frame*dt*6)*.85],dt);
   const input={...neutral(),pitch:aim[1]};
   let remaining=dt;
   while(elapsed+remaining>=TICK){
    const slice=TICK-elapsed;
    drive(ship,blendSteering(steering,input,elapsed,slice),TICK);
    remaining=Math.max(0,remaining-slice);
    elapsed=0;
   }
   steering=blendSteering(steering,input,elapsed,remaining);
   elapsed+=remaining;
   const displayed={...ship};
   drive(displayed,steering,elapsed);
   assert.ok(Math.abs(angleDelta(displayed.pitch,previous)-input.pitch*SHIPS.assault.turn*dt)<1e-10);
   previous=displayed.pitch;
  }
 }
});
test('camera axes stay finite and orthonormal throughout a loop, including clipped sight',()=>{
 for(let i=0;i<=360;i++){
  const b=basis(.2,i*Math.PI/180,.1);
  for(const focus of [b.f,b.u,[0,0,0]]){
   const c=chaseFrame(b,focus,[0,0,0]);
   for(const axis of [c.forward,c.right,c.up])assert.ok(Math.abs(length(axis)-1)<1e-8);
   assert.ok(Math.abs(dot(c.forward,c.right))<1e-8&&Math.abs(dot(c.forward,c.up))<1e-8);
  }
 }
});

test('relative chase offset stays stable during high-speed vertical translation and smooth turns',()=>{
 for(const hz of [30,60,144]){
  let offset=null;const dt=1/hz,desired=[0,-17,4];
  for(let i=0;i<2*hz;i++){
   const ship=[0,i*dt*197,0];offset=smoothChaseOffset(offset,desired,dt);
   assert.deepEqual(offset,desired);
   const eye=ship.map((v,k)=>v+offset[k]);assert.ok(length(eye.map((v,k)=>v-ship[k]-desired[k]))<1e-10);
  }
  const next=smoothChaseOffset(offset,[0,-10,12],dt);
  assert.ok(length(next.map((v,k)=>v-offset[k]))<Math.hypot(7,8));
 }
});

test('boost pulls the chase camera smoothly back on every ship without changing rear or hangar view',()=>{
 for(const type of Object.keys(SHIPS)){
  const p={ship:type,id:'pilot',boostBlend:0};
  const base=chaseDistance(p);
  assert.equal(base,type==='turtle'?25:type==='heavy'?21:17);
  let prev=base;
  for(let i=1;i<=100;i++){
   p.boostBlend=i/100;
   const distance=chaseDistance(p);
   assert.ok(distance>prev&&distance-prev<base*.01);
   prev=distance;
  }
  assert.ok(Math.abs(prev-base*1.45)<1e-10);
  assert.equal(chaseDistance(p,true),base);
  for(const flags of [{dead:1},{stopped:true},{id:'preview'}])assert.equal(chaseDistance({...p,...flags}),base);
  let offset=null;
  for(let i=100;i>=0;i--){
   p.boostBlend=i/100;
   const desired=[0,-chaseDistance(p),5.3];
   const old=offset;
   offset=smoothChaseOffset(offset,desired,1/60);
   if(old)assert.ok(length(offset.map((v,k)=>v-old[k]))<base*.01);
   const pos=[0,(100-i)*SHIPS[type].boost/60,0];
   const eye=pos.map((v,k)=>v+offset[k]);
   assert.ok(length(eye.map((v,k)=>v-pos[k]-offset[k]))<1e-9);
  }
  for(let i=0;i<120;i++)offset=smoothChaseOffset(offset,[0,-base,5.3],1/60);
  assert.ok(Math.abs(offset[1]+base)<1e-6);
 }
});
