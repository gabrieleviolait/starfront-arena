import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,step,setInput,TICK,snapshot,ATTACK_RANGES,basis,turtleMuzzleOrigins} from '../public/sim.js';
import {turtleGeometry} from '../public/turtle-geometry.js';
import {hullDetailVertices} from '../public/hull-detail.js';
import {titanGeometry} from '../public/titan-geometry.js';
import {TURTLE_RADIUS,TURTLE_MUZZLES,TURTLE_NOZZLES} from '../public/turtle-spec.js';
import {SHIP_MATERIALS,COCKPIT_TINTS} from '../public/ship-materials.js';
import {shipLamps} from '../public/ship-lights.js';
import {SHIP_NOZZLES} from '../public/ship-engines.js';
import {shieldEnvelope} from '../public/shield-electric.js';
import {radarValues} from '../public/ship-radar.js';
import {mapFlightClear,MAPS} from '../public/maps.js';
function bounds(mesh){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<mesh.length;i+=9)for(let k=0;k<3;k++){min[k]=Math.min(min[k],mesh[i+k]);max[k]=Math.max(max[k],mesh[i+k]);}return max.map((v,k)=>v-min[k]);}
test('Turtle leads durability and firepower and is slowest in every handling metric',()=>{
 const t=SHIPS.turtle;
 for(const [id,p] of Object.entries(SHIPS))if(id!=='turtle'){
  for(const k of ['hp','shield','radius'])assert.ok(t[k]>p[k],k);
  for(const k of ['speed','boost','turn','minSpeed','response','boostResponse'])assert.ok(t[k]<p[k],k);
  assert.ok(t.damage/t.rate>=p.damage/p.rate&&t.damage>=p.damage&&t.missileDamage>=p.missileDamage);
 }
 assert.deepEqual(radarValues('turtle').slice(3).map(v=>v.ratio),[1,1,1]);
 assert.ok(SHIP_MATERIALS.turtle&&COCKPIT_TINTS.turtle);
});
test('Turtle mesh is bigger in all axes and uses six matching nozzles, lights and shield envelope',()=>{
 const mesh=turtleGeometry(),base=titanGeometry(),dim=bounds(mesh),old=bounds(base);
 assert.ok(mesh.every(Number.isFinite)&&mesh.length%27===0);
 const panels=hullDetailVertices(mesh,'turtle');assert.ok(panels.length>0&&panels.every(Number.isFinite));
 for(let k=0;k<3;k++)assert.ok(dim[k]>old[k]*1.18);
 for(let i=0;i<mesh.length;i+=9)assert.ok(Math.hypot(...mesh.slice(i,i+3))<=TURTLE_RADIUS+.01);
 assert.equal(TURTLE_MUZZLES.length,6);assert.equal(TURTLE_NOZZLES.length,6);
 assert.equal(SHIP_NOZZLES.turtle.procedural.length,6);
 assert.equal(shipLamps('turtle','procedural').length,4);assert.equal(shipLamps('turtle','canvas').length,4);
 assert.ok(shieldEnvelope('turtle').every((v,k)=>v>shieldEnvelope('heavy')[k]));
});
test('six parallel authoritative laser bolts share damage and hit a centered heavy target',()=>{
 const w=makeWorld();w.disableHazards=true;const a=spawn(w,'a','A','turtle'),b=spawn(w,'b','B','heavy');
 Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0});
 Object.assign(b,{pos:[0,-.759,-150],anchored:true,protect:0});
 const origins=turtleMuzzleOrigins(a,basis(0,0,0));
 setInput(w,a,{fire:true});step(w,TICK);
 assert.equal(w.shots.length,6);assert.equal(w.shots.reduce((n,s)=>n+s.damage,0),52);
 assert.ok(origins.slice(0,4).every(p=>Math.abs(p[0])>3));assert.ok(origins.slice(4).every(p=>p[1]>1.8));
 setInput(w,a,{});
 for(let i=0;i<12;i++)step(w,TICK);
 assert.equal(b.shield,SHIPS.heavy.shield-52);
 assert.equal(snapshot(w).players.find(p=>p.id==='a').ship,'turtle');
});
test('super-heavy spawn is safe across all six maps and all twelve slots',()=>{
 for(const map of Object.keys(MAPS)){
  const w=makeWorld(map);
  for(let slot=0;slot<12;slot++){
   const p=spawn(w,'p'+slot,'P','turtle',false,'base',slot);
   assert.ok(mapFlightClear(map,p.pos,p.pos,TURTLE_RADIUS,w.time),map+' slot '+slot);
  }
 }
});
