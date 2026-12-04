import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,snapshot,SHIPS,SHIP_SKILLS,BARRAGE_RULES as R,barrageOrigins,basis,dot,sub,length,TICK,cleanInput} from '../public/sim.js';
import {missileStorm,stormVisual,barrageBurst} from '../public/ship-destruction.js';
import {missileLaunchPattern} from '../public/audio.js';
function setup(ship='assault'){
 const w=makeWorld();w.disableHazards=true;
 const p=spawn(w,'p','P',ship);Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0});
 return {w,p};
}
function enemy(w,id,pos,team=null){const p=spawn(w,id,id,'turtle');Object.assign(p,{pos,team,anchored:true,protect:0,damageAgo:0});return p;}
function fire(w,p){setInput(w,p,{skill:true});setInput(w,p,{});step(w);}
test('all classes fire six fixed parallel missiles without lock or ordinary reload',()=>{
 for(const id of Object.keys(SHIPS)){
  const {w,p}=setup(id);assert.equal(SHIP_SKILLS[id],R);
  p.missileCd=2;fire(w,p);assert.equal(w.shots.length,6);assert.equal(p.skillCd,30);
  assert.ok(Math.abs(p.missileCd-(2-TICK))<1e-8);
  const b=basis(0,0),origins=barrageOrigins(p,b);
  for(let i=0;i<6;i++){const s=w.shots[i];assert.deepEqual(s.pos,origins[i]);assert.equal(s.target,null);assert.equal(s.missile,true);assert.ok(Math.abs(dot(s.vel,b.f)-330)<1e-8);}
  const gap=length(sub(origins[1],origins[0]));
  for(let i=2;i<6;i++)assert.ok(Math.abs(length(sub(origins[i],origins[i-1]))-gap)<1e-8);
  const state=snapshot(w);assert.equal(state.players[0].skillCd,30);assert.ok(state.shots.every(s=>s.skill==='barrage'));
  const e=state.events.find(e=>e.type==='fire');assert.equal(e.launchCount,6);assert.ok(dot(sub(e.stormOrigin,p.pos),b.f)>0);assert.deepEqual(e.stormBasis.f,b.f);
 }
});
test('six unguided rounds expire at range and do not auto-repeat',()=>{
 const {w,p}=setup();fire(w,p);const starts=w.shots.map(s=>[...s.pos]);
 setInput(w,p,{skill:true});for(let i=0;i<18;i++)step(w);
 assert.equal(w.shots.length,0);const e=w.events.filter(e=>e.type==='skillExplosion');assert.equal(e.length,6);
 e.forEach((v,i)=>assert.ok(Math.abs(length(sub(v.pos,starts[i]))-R.range)<1e-6));
 p.skillCd=0;step(w);assert.equal(w.shots.length,0);
 setInput(w,p,{});fire(w,p);assert.equal(w.shots.length,6);
 assert.equal(cleanInput({skill:1}).skill,false);
});
test('proximity and reduced splash damage are missile hits; allies and owner are safe',()=>{
 const {w,p}=setup();p.team='blue';
 const direct=enemy(w,'direct',[0,0,-75],'red'),splash=enemy(w,'splash',[16,0,-75],'red'),ally=enemy(w,'ally',[0,0,-77],'blue');
 const before=ally.shield;fire(w,p);for(let i=0;i<15;i++)step(w);
 const hits=w.events.filter(e=>e.type==='hit');assert.ok(hits.some(e=>e.id===direct.id&&e.damage===R.damage));assert.ok(hits.some(e=>e.id===splash.id&&e.damage>0&&e.damage<=R.splash));assert.ok(hits.every(e=>e.missile&&e.skill==='barrage'));assert.equal(ally.shield,before);assert.equal(p.shield,SHIPS[p.ship].shield);
});
test('missile storm visual expands then fades in launch plane, and salvo audio has six pulses',()=>{
 const b=basis(.2,.3,.4),p=missileStorm([1,2,3],b,1);assert.deepEqual(p.frame,b);assert.deepEqual(p.vel,[0,0,0]);
 const start=stormVisual(p);p.age=.22;const middle=stormVisual(p);p.age=p.life;const end=stormVisual(p);
 assert.ok(middle.radius>start.radius&&middle.opacity>.8);assert.ok(p.life>=1);assert.equal(end.opacity,0);assert.ok(end.radius<middle.radius||end.radius< p.radius*1.4);
 assert.ok(barrageBurst([0,0,0]).length>10);assert.equal(missileLaunchPattern(6).pulses.length,6);
});

test('storm effect stays luminous through launch and fades with a contracting ring',()=>{
 const p=missileStorm([0,0,0],basis(0,0),1,'pilot');assert.equal(p.owner,'pilot');
 p.age=p.life*.4;const peak=stormVisual(p);assert.ok(peak.radius>15&&peak.opacity===1);
 p.age=p.life*.9;const tail=stormVisual(p);assert.ok(tail.radius<peak.radius&&tail.opacity<.2);
});

import {stormChargeArcs,stormChargeStrength,stormCharges,shieldEnvelope,shieldArcVertices,STORM_ARC_PALETTE} from '../public/shield-electric.js';
test('Missile Storm creates vertical branched crimson arcs on all hulls, with finite batched geometry',()=>{
 for(const id of Object.keys(SHIPS)){
  const arcs=stormChargeArcs(id,.21,'pilot',1,1),main=arcs.filter(a=>!a.branch),[sx,sy,sz]=shieldEnvelope(id);
  assert.equal(main.length,8);assert.equal(arcs.length,24);
  assert.ok(main.every(a=>Math.max(...a.points.map(p=>p[1]))-Math.min(...a.points.map(p=>p[1]))>sy*.45));
  assert.ok(arcs.every(a=>a.points.every(p=>p.every(Number.isFinite)&&Math.abs(p[0])<=sx*1.1&&Math.abs(p[1])<=sy*1.1&&Math.abs(p[2])<=sz)));
  const vertices=shieldArcVertices(arcs,STORM_ARC_PALETTE);
  assert.ok(vertices.length>0&&vertices.length%27===0&&vertices.every(Number.isFinite));
  assert.ok(STORM_ARC_PALETTE.every(([,c])=>c[0]>c[1]&&c[1]>c[2]));
 }
 assert.deepEqual(stormChargeArcs('assault',.2,'pilot',0),[]);
 assert.notDeepEqual(stormChargeArcs('assault',.2,'pilot'),stormChargeArcs('assault',.4,'pilot'));
});
test('overload tracks the existing storm owner and fades independently of the blue shield',()=>{
 const p=missileStorm([0,0,0],basis(0,0),1,'pilot');
 assert.equal(stormCharges([p]).get('pilot').strength,1);
 p.age=p.life*.85;assert.ok(stormCharges([p]).get('pilot').strength<.3);
 p.age=p.life;assert.equal(stormCharges([p]).size,0);
 assert.equal(stormChargeStrength(1.15),0);
});
