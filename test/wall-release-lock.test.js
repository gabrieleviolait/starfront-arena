import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,drive,neutral,SHIPS,TICK,bankHull,findLock,LOCK_TIME,LOCK_DOT,step,setInput,snapshot} from '../public/sim.js';
import {mapFlightClear,clearPosition} from '../public/maps.js';
test('carrier impact releases the hull from the wall without crossing it',()=>{
 const p=spawn(makeWorld('carrier'),'p','P','assault');
 Object.assign(p,{pos:[-286.5,0,-260],vel:[-100,0,0],yaw:-Math.PI/2,pitch:0,roll:0,bank:0});
 drive(p,{...neutral(),throttle:1},TICK);
 assert.ok(p.wallContact&&p.impactSpeed>12);assert.ok(p.wallReleaseTime>0);
 assert.ok(p.vel[0]>0);const x=p.pos[0];
 for(let i=0;i<3;i++){drive(p,{...neutral(),throttle:1,yaw:1},TICK);assert.ok(clearPosition(p.pos,SHIPS.assault.radius));}
 assert.ok(p.pos[0]>x);
 for(let i=0;i<32;i++){drive(p,{...neutral(),yaw:1,throttle:.4},TICK);const h=bankHull(p);for(const o of h.offsets){const q=p.pos.map((v,k)=>v+o[k]);assert.ok(mapFlightClear(p.map,q,q,h.radius));}}
 assert.ok(p.pos[0]>-280);
});
test('lock prefers weapon axis rather than nearest physical enemy, rejects peripheral targets',()=>{
 const w=makeWorld(),p=spawn(w,'p','P'),a=spawn(w,'a','A'),b=spawn(w,'b','B');
 Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0,lockId:'a'});
 Object.assign(a,{pos:[18,-.2,-90],protect:0});Object.assign(b,{pos:[0,-.2,-220],protect:0});
 assert.equal(findLock([a,b,p],p),b);
 b.protect=1;assert.equal(findLock([a,b,p],p),a);
 a.pos=[35,-.2,-90];assert.equal(findLock([a,b,p],p),null);
 assert.equal(LOCK_DOT,.96);
});
test('missile locks in seven 20Hz ticks, switching target resets progress',()=>{
 const w=makeWorld();w.disableHazards=true;
 const p=spawn(w,'p','P'),a=spawn(w,'a','A'),b=spawn(w,'b','B');
 for(const [q,pos] of [[p,[0,0,0]],[a,[0,-.2,-180]],[b,[40,-.2,-180]]])Object.assign(q,{pos,yaw:0,pitch:0,roll:0,anchored:true,protect:0});
 assert.equal(LOCK_TIME,.35);
 for(let i=0;i<4;i++){setInput(w,p,{missile:true});step(w);}
 assert.equal(p.lockId,'a');assert.ok(p.lockTime>.5&&p.lockTime<1);
 a.pos=[35,-.2,-180];b.pos=[0,-.2,-180];
 setInput(w,p,{missile:true});step(w);assert.equal(p.lockId,'b');assert.ok(p.lockTime<.2);
 for(let i=0;i<5;i++){setInput(w,p,{missile:true});step(w);}
 assert.equal(w.shots.filter(s=>s.missile).length,0);
 setInput(w,p,{missile:true});step(w);assert.ok(w.shots.some(s=>s.missile&&s.target==='b'));
 assert.ok('wallReleaseTime' in snapshot(w).players[0]);
});
