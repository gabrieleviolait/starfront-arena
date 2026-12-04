import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,snapshot,SHIPS,SHIP_SKILLS,BARRAGE_RULES as R,barrageDamage,BARRAGE_ROWS,barrageOrigins,basis,dot,sub,length,TICK,cleanInput} from '../public/sim.js';
import {missileStorm,particleVisual,barrageBurst} from '../public/ship-destruction.js';
import {missileLaunchPattern} from '../public/audio.js';
function setup(ship='assault'){
 const w=makeWorld();w.disableHazards=true;
 const p=spawn(w,'p','P',ship);Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0});
 return {w,p};
}
function enemy(w,id,pos,team=null){const p=spawn(w,id,id,'turtle');Object.assign(p,{pos,team,anchored:true,protect:0,damageAgo:0});return p;}
function fire(w,p){setInput(w,p,{skill:true});setInput(w,p,{});step(w);}
test('all Missile Storm classes fire 18 fixed parallel missiles in five racks without lock or ordinary reload',()=>{
 for(const id of Object.keys(SHIPS).filter(id=>SHIP_SKILLS[id]===R)){
  const {w,p}=setup(id);assert.equal(SHIP_SKILLS[id],R);const damage=barrageDamage(id);
  p.missileCd=2;fire(w,p);assert.equal(w.shots.length,R.count);assert.equal(p.skillCd,30);
  assert.ok(Math.abs(p.missileCd-(2-TICK))<1e-8);
  const b=basis(0,0),origins=barrageOrigins(p,b);
  for(let i=0;i<R.count;i++){const s=w.shots[i];assert.deepEqual(s.pos,origins[i]);assert.equal(s.target,null);assert.equal(s.damage,damage.damage);assert.equal(s.splash,10);assert.equal(s.missile,true);assert.ok(Math.abs(dot(s.vel,b.f)-330)<1e-8);}
  assert.deepEqual(BARRAGE_ROWS,[2,4,6,4,2]);assert.equal(R.count,18);assert.equal(damage.total,R.count*damage.damage);
  assert.equal(w.shots.filter(s=>s.side===-1).length,9);assert.equal(w.shots.filter(s=>s.side===1).length,9);
  const state=snapshot(w);assert.equal(state.players[0].skillCd,30);assert.ok(state.shots.every(s=>s.skill==='barrage'));
  const e=state.events.find(e=>e.type==='fire');assert.equal(e.launchCount,R.count);assert.ok(dot(sub(e.stormOrigin,p.pos),b.f)>0);assert.deepEqual(e.stormBasis.f,b.f);
 }
});
test('18 unguided rounds expire at range and do not auto-repeat',()=>{
 const {w,p}=setup();fire(w,p);const starts=w.shots.map(s=>[...s.pos]);
 setInput(w,p,{skill:true});for(let i=0;i<18;i++)step(w);
 assert.equal(w.shots.length,0);const e=w.events.filter(e=>e.type==='skillExplosion');assert.equal(e.length,R.count);
 e.forEach((v,i)=>assert.ok(Math.abs(length(sub(v.pos,starts[i]))-R.range)<1e-6));
 p.skillCd=0;step(w);assert.equal(w.shots.length,0);
 setInput(w,p,{});fire(w,p);assert.equal(w.shots.length,R.count);
 assert.equal(cleanInput({skill:1}).skill,false);
});
test('proximity and reduced splash damage are missile hits; allies and owner are safe',()=>{
 for(const id of ['assault','raptor','falcon','renegade']){
 const {w,p}=setup(id);p.team='blue';const damage=barrageDamage(id);
 const direct=enemy(w,'direct',[0,0,-75],'red'),splash=enemy(w,'splash',[16,0,-75],'red'),ally=enemy(w,'ally',[0,0,-77],'blue');
 const before=ally.shield;fire(w,p);for(let i=0;i<15;i++)step(w);
 const hits=w.events.filter(e=>e.type==='hit');assert.ok(hits.some(e=>e.id===direct.id&&e.damage===damage.damage));assert.ok(hits.some(e=>e.id===splash.id&&e.damage>0&&e.damage<=R.splash));assert.ok(hits.every(e=>e.missile&&e.skill==='barrage'));assert.equal(ally.shield,before);assert.equal(p.shield,SHIPS[p.ship].shield);
 }
});
test('Missile Storm has no frontal disc and salvo audio supports all 18 pulses',()=>{
 const b=basis(.2,.3,.4),p=missileStorm([1,2,3],b,1,'pilot');
 assert.equal(p.owner,'pilot');assert.deepEqual(p.vel,[0,0,0]);
 assert.equal(particleVisual(p).opacity,0);assert.equal(particleVisual(p).radius,0);
 assert.ok(p.life>=1);assert.ok(barrageBurst([0,0,0]).length>10);
 assert.equal(missileLaunchPattern(6).pulses.length,6);
 const pattern=missileLaunchPattern(R.count);assert.equal(pattern.pulses.length,18);assert.ok(pattern.pulses.at(-1).delay<.3);assert.ok(pattern.pulses.every(p=>p.amplitude>0&&p.amplitude<.43));
});
import {stormChargeArcs,stormChargeStrength,stormCharges,shieldArcVertices,STORM_ARC_PALETTE} from '../public/shield-electric.js';
import {missileMounts} from '../public/missile-mounts.js';
import {shipVisualScale} from '../public/ship-engines.js';
test('overload routes follow the length of every hull and terminate at actual missile hardpoints',()=>{
 for(const id of Object.keys(SHIPS)){
  const scale=shipVisualScale(id),arcs=stormChargeArcs(id,.21,'pilot',1,1,scale),main=arcs.filter(a=>!a.branch);
  assert.equal(main.length,10);assert.equal(arcs.length,16);
  for(const {local} of missileMounts(id)){
   const mount=local.map(v=>v/scale);
   const anchored=main.filter(a=>length(sub(a.points.at(-1),mount))<1e-8);
   assert.equal(anchored.length,5);
   assert.ok(anchored.some(a=>Math.abs(a.points[0][2]-mount[2])>2));
   assert.ok(anchored.every(a=>a.points.every(p=>p.every(Number.isFinite))));
  }
  const vertices=shieldArcVertices(arcs,STORM_ARC_PALETTE);
  assert.ok(vertices.length>0&&vertices.length%27===0&&vertices.every(Number.isFinite));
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

test('multi-rack geometry remains symmetric and rotates with the ship',()=>{
 const {p}=setup('raptor');p.pos=[21,35,-48];
 const b=basis(.7,-.3,1.1),origins=barrageOrigins(p,b),radius=SHIPS[p.ship].radius,spacing=Math.max(1.7,radius*.65);
 const coords=origins.map(o=>{const d=sub(o,p.pos);return [dot(d,b.r),dot(d,b.u)+.15,dot(d,b.f)];});
 let offset=0;
 for(const [row,n] of BARRAGE_ROWS.entries()){
  const points=coords.slice(offset,offset+n);offset+=n;
  for(const [i,[x,y,z]] of points.entries()){
   assert.ok(Math.abs(x-(i-(n-1)/2)*spacing)<1e-8);
   assert.ok(Math.abs(y-(2-row)*spacing)<1e-8);
   assert.ok(Math.abs(z-(radius+1.6))<1e-8);
  }
 }
 assert.equal(offset,18);
});

test('Storm direct damage follows ordinary missile strength and original splash is restored',()=>{
 const expected={assault:[24,10,432],raptor:[42,10,756],falcon:[22,10,396],renegade:[28,10,504]};
 assert.equal(R.splash,10);
 for(const [id,ship] of Object.entries(SHIPS)){
  const value=barrageDamage(id);
  if(!expected[id]){assert.equal(value,null);continue;}
  assert.deepEqual([value.damage,value.splash,value.total],expected[id]);
  assert.equal(value.damage,Math.round(ship.missileDamage/2));
 }
});
