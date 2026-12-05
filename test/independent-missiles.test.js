import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,setInput,step,TICK,basis,missileLaunchOrigins,snapshot} from '../public/sim.js';
import {guideMissile} from '../public/missile-guidance.js';
import {mapLineClear, mapWallHit} from '../public/maps.js';
import {createMissileTrails,TRAIL_LIMIT} from '../public/missile-trails.js';
import {MISSILE_FACES,MISSILE_NOZZLE,MISSILE_EXHAUST_LENGTH,missileVisualScale,missileFaceColor} from '../public/missile-visual.js';
test('every ship launches two distinct wing missiles with the original total damage',()=>{
 for(const ship of Object.keys(SHIPS)){
  const w=makeWorld();w.disableHazards=true;const a=spawn(w,'a','A',ship),b=spawn(w,'b','B','heavy');
  Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,lockId:'b',lockTime:1,protect:0});
  Object.assign(b,{pos:[0,0,-200],anchored:true,protect:0});
  const mounts=missileLaunchOrigins(a,basis(0,0,0));assert.equal(mounts.length,2);
  setInput(w,a,{missile:true});step(w,TICK);
  assert.equal(w.shots.length,2);assert.ok(w.shots[0].pos[0]*w.shots[1].pos[0]<0);
  assert.ok(w.shots[0].vel[0]*w.shots[1].vel[0]<0);
  assert.equal(w.shots.reduce((n,s)=>n+s.damage,0),SHIPS[ship].missileDamage);
  assert.notEqual(w.shots[0].id,w.shots[1].id);
  assert.deepEqual(snapshot(w).shots.map(s=>s.side),[-1,1]);
 }
});
test('individual seeker loses target outside its own angular limit without affecting the other missile',()=>{
 const target={id:'b',pos:[0,0,-100],vel:[0,0,0],protect:0,dead:0};
 const a={pos:[-5,0,0],vel:[0,0,150],speed:150,target:'b'},b={pos:[5,0,0],vel:[0,0,-150],speed:150,target:'b'};
 for(let i=0;i<12;i++){guideMissile(a,target,.05);guideMissile(b,target,.05);}
 assert.equal(a.target,null);assert.equal(b.target,'b');
});
test('trail independently persists after missile removal, is bounded and clears at scene change',()=>{
 const t=createMissileTrails(),a={id:1,owner:'a',pos:[-5,0,0],vel:[0,0,-200],missile:true},b={...a,id:2,pos:[5,0,0]};
 t.update([a,b],.05,'city',1);a.pos=[-5,0,-21];b.pos=[5,0,-21];
 const q=t.update([a,b],.05,'city',1.05);assert.equal(q.length,6);assert.ok(q.every(p=>p.a[0]===p.b[0]));
 assert.equal(t.update([],.05,'city',1.1).length,6);
 assert.equal(t.update([],.05,'space',0).length,0);
 const points=MISSILE_FACES.flatMap(f=>f.points);assert.ok(Math.max(...points.map(p=>p[2]))-MISSILE_NOZZLE>11);
 assert.ok(MISSILE_EXHAUST_LENGTH>12&&TRAIL_LIMIT<=500);
});

test('one wing can hit a wall at launch while the other hits the target for half damage',()=>{
 const w=makeWorld('carrier');w.disableHazards=true;const a=spawn(w,'a','A','assault'),b=spawn(w,'b','B','heavy');
 Object.assign(a,{pos:[-301.55,-196.5,215],yaw:Math.PI,pitch:0,roll:0,anchored:true,protect:0,lockId:'b',lockTime:1});
 Object.assign(b,{pos:[-292.9,-196.5,265],anchored:true,protect:0});
 assert.deepEqual(missileLaunchOrigins(a,basis(a.yaw,0,0)).map(m=>mapLineClear('carrier',a.pos,m.pos)),[true,false]);
 setInput(w,a,{missile:true});step(w,TICK);assert.equal(w.shots.length,1);
 setInput(w,a,{});
 for(let i=0;i<60;i++)step(w,TICK);
 const events=snapshot(w).events;assert.equal(events.filter(e=>e.type==='wallhit'&&e.missile).length,1);
 const hits=events.filter(e=>e.type==='hit'&&e.missile);
 assert.equal(hits.length,1);assert.equal(hits[0].amount,SHIPS.assault.missileDamage/2);assert.equal(hits[0].side,-1);
});
test('separate flight paths permit one mid-flight wall impact and one enemy hit',()=>{
 const w=makeWorld('carrier');w.disableHazards=true;const a=spawn(w,'a','A','assault'),b=spawn(w,'b','B','heavy');
 Object.assign(a,{pos:[-295,-196.5,215],yaw:Math.PI,anchored:true,protect:0});
 Object.assign(b,{pos:[-292.9,-196.5,265],anchored:true,protect:0});
 const first={id:1,owner:'a',side:-1,pos:[-292.9,-196.5,245],vel:[0,0,150],speed:150,life:2,damage:24,missile:true,target:'b'};
 const second={...first,id:2,side:1,pos:[-300.9,-196.5,215],vel:[-150,0,0],target:null};
 assert.ok(mapLineClear('carrier',first.pos,b.pos));assert.ok(mapWallHit('carrier',second.pos,[-310,-196.5,215])<1);
 w.shots.push(first,second);
 for(let i=0;i<10;i++)step(w,TICK);
 const e=snapshot(w).events;assert.equal(e.filter(x=>x.type==='hit'&&x.shotId===1).length,1);
 assert.equal(e.filter(x=>x.type==='wallhit'&&x.shotId===2).length,1);
 assert.equal(b.shield,SHIPS.heavy.shield-24);
});


test('missile skins paint only shell and fins, and Viper is visually smaller',()=>{
 const finishes=['base','woodland','urban','naval','desert','total-black','white','hunger','frenzy','chaoz','beast'];
 for(const id of finishes){
  const paint=MISSILE_FACES.map(f=>missileFaceColor(f,id));
  assert.ok(paint.every(rgb=>rgb.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
  for(const [i,f] of MISSILE_FACES.entries())if(f.part==='hardware')assert.deepEqual(paint[i],f.color);
  if(id!=='base')assert.ok(paint.some((rgb,i)=>rgb.some((v,j)=>v!==MISSILE_FACES[i].color[j])),id);
 }
 assert.equal(missileVisualScale('interceptor'),.72);
 assert.equal(missileVisualScale('assault'),1);
});
test('guided missiles carry independent validated cosmetic loadout through snapshots',()=>{
 const w=makeWorld();w.disableHazards=true;
 const a=spawn(w,'a','A','interceptor',false,'woodland',0,'naval'),b=spawn(w,'b','B','heavy');
 Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,lockId:'b',lockTime:1,protect:0});
 Object.assign(b,{pos:[0,0,-200],anchored:true,protect:0});
 setInput(w,a,{missile:true});step(w,TICK);
 const s=snapshot(w);assert.equal(s.players.find(p=>p.id==='a').livery,'woodland');assert.equal(s.players.find(p=>p.id==='a').missileLivery,'naval');
 assert.equal(s.shots.length,2);assert.ok(s.shots.every(x=>x.ship==='interceptor'&&x.missileLivery==='naval'));
});
