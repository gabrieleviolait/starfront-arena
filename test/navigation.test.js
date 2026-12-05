import test from 'node:test';
import assert from 'node:assert/strict';
import {drawNavigation,globalPoint,navigationLayout} from '../public/navigation.js';
import {SPACE_RADIUS,CARRIER_BOUNDS} from '../public/maps.js';
import {SUN,CELESTIAL,SATELLITES,stationPosition} from '../public/space-scene.js';
test('global navigation uses actual map coordinates and fixed north',()=>{
 assert.equal(globalPoint([0,30,0],'space',124)[0],62);
 assert.equal(globalPoint([SPACE_RADIUS,0,0],'space',124)[0],119);
 assert.equal(globalPoint([0,0,-SPACE_RADIUS],'space',124)[1],5);
 assert.equal(globalPoint(CARRIER_BOUNDS.min,'carrier',124)[0],5);
 assert.equal(globalPoint(CARRIER_BOUNDS.max,'carrier',124)[0],119);
 const [,bow]=globalPoint(CARRIER_BOUNDS.min,'carrier',124);
 const [,stern]=globalPoint(CARRIER_BOUNDS.max,'carrier',124);
 assert.ok(bow>5&&bow<62&&stern>62&&stern<119);
 assert.deepEqual(globalPoint(CARRIER_BOUNDS.center,'carrier',124),[62,62]);
 for(const [w,h,touch] of [[1440,900,false],[1024,600,false],[390,844,true],[320,480,true]]){
  const p=navigationLayout(w,h,touch);
  assert.ok(p.x+p.size*2+p.gap<=w);
  assert.ok(p.y+p.size+13<=h);
 }
});
test('radar displays its horizontal diameter and plots contacts up to the radius on desktop and touch',()=>{
 for(const touch of [false,true]){
  const w=touch?390:1440,h=touch?844:900;
  const {size,x,y}=navigationLayout(w,h,touch);
  const contacts=[],labels=[];
  const ctx=new Proxy({
   fillRect(...rect){if(this.fillStyle==='#ffe264')contacts.push(rect)},
   fillText(label){labels.push(label)}
  },{get(target,key){return target[key]??(()=>{})}});
  const me={id:'me',pos:[0,0,0],yaw:0};
  const players=[me,{id:'edge',pos:[0,300,-450]},{id:'outside',pos:[0,0,-451]}];

  drawNavigation(ctx,me,players,'space',w,h,touch);

  assert.ok(labels.includes('RADAR Ø 900 u'));
  assert.deepEqual(contacts,[[x+size/2-2,y+2,4,4]]);
 }
});
test('space scenery remains outside the enlarged horizontal arena',()=>{
 assert.equal(CELESTIAL.length,6);
 for(const p of CELESTIAL)assert.ok(Math.hypot(p.pos[0],p.pos[2])-p.radius*(p.rings?2.2:1)>SPACE_RADIUS);
 assert.ok(Math.hypot(SUN[0],SUN[2])-340>SPACE_RADIUS);
 for(const t of [0,60,120,1000]){
  const p=stationPosition(t);
  assert.ok(Math.hypot(p[0],p[2])-85>SPACE_RADIUS);
 }
 for(const s of SATELLITES)assert.ok(Math.hypot(s.center[0],s.center[2])-s.orbit-4*s.scale>SPACE_RADIUS);
});

test('tracked radar target remains directional beyond the ordinary radar radius',()=>{
 const labels=[],lines=[];
 const ctx=new Proxy({fillText(label){labels.push(label)},setLineDash(value){lines.push(value)}},{get(target,key){return target[key]??(()=>{})}});
 const me={id:'me',pos:[0,0,0],yaw:0,lockId:'target',lockTime:0,lockRetained:true};
 const target={id:'target',pos:[0,0,550],yaw:0};
 drawNavigation(ctx,me,[me,target],'space',1440,900,false);
 assert.ok(labels.includes('550'));assert.ok(lines.some(x=>x.length===2));
});
