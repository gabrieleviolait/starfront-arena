import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,step,setInput,TICK,snapshot,ATTACK_RANGES,basis,turtleMuzzleOrigins} from '../public/sim.js';
import {turtleGeometry} from '../public/turtle-geometry.js';
import {hullDetailVertices} from '../public/hull-detail.js';
import {titanGeometry} from '../public/titan-geometry.js';
import {TURTLE_RADIUS,TURTLE_MUZZLES,TURTLE_NOZZLES} from '../public/turtle-spec.js';
import {SHIP_MATERIALS,COCKPIT_TINTS} from '../public/ship-materials.js';
import {shipLamps} from '../public/ship-lights.js';
import {rearDorsalModules} from '../public/concept-hulls.js';
import {SHIP_NOZZLES,nozzlePlumes} from '../public/ship-engines.js';
import {shieldEnvelope} from '../public/shield-electric.js';
import {radarValues} from '../public/ship-radar.js';
import {mapFlightClear,MAPS} from '../public/maps.js';
function bounds(mesh){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<mesh.length;i+=9)for(let k=0;k<3;k++){min[k]=Math.min(min[k],mesh[i+k]);max[k]=Math.max(max[k],mesh[i+k]);}return max.map((v,k)=>v-min[k]);}
test('Turtle leads durability and laser firepower and is slowest in every handling metric',()=>{
 const t=SHIPS.turtle;
 assert.equal(t.hp,320);
 assert.equal(t.shield,260);
 for(const [id,p] of Object.entries(SHIPS))if(id!=='turtle'){
  for(const k of ['hp','shield','radius'])assert.ok(t[k]>p[k],k);
  for(const k of ['speed','boost','turn','minSpeed','response','boostResponse'])assert.ok(t[k]<p[k],k);
  assert.ok(t.damage/t.rate>=p.damage/p.rate&&t.damage>=p.damage);
 }
 assert.equal(t.missileDamage,76);
 assert.equal(SHIPS.raptor.missileDamage,84);
 assert.deepEqual(ATTACK_RANGES.turtle,{laser:627,missile:630});
 assert.equal(t.damage,68);assert.equal(t.rate,.29);
 assert.deepEqual(radarValues('turtle').slice(3).map(v=>v.ratio),[1,1,1]);
 assert.ok(SHIP_MATERIALS.turtle&&COCKPIT_TINTS.turtle);
});
test('Turtle mesh is bigger in all axes and uses six matching nozzles, lights and shield envelope',()=>{
 const mesh=turtleGeometry(),base=titanGeometry(),dim=bounds(mesh),old=bounds(base);
 assert.ok(mesh.every(Number.isFinite)&&mesh.length%27===0);
 const panels=hullDetailVertices(mesh,'turtle');assert.ok(panels.length>0&&panels.every(Number.isFinite));
 for(let k=0;k<3;k++)assert.ok(dim[k]>old[k]*1.18);
 for(let i=0;i<mesh.length;i+=9)assert.ok(Math.hypot(...mesh.slice(i,i+3))<=TURTLE_RADIUS+.01);
 assert.equal(TURTLE_MUZZLES.length,8);assert.equal(TURTLE_NOZZLES.length,6);
 assert.equal(SHIP_NOZZLES.turtle.procedural.length,6);
 assert.equal(shipLamps('turtle','procedural').length,4);assert.equal(shipLamps('turtle','canvas').length,4);
 assert.ok(shieldEnvelope('turtle').every((v,k)=>v>shieldEnvelope('heavy')[k]));
});
test('eight parallel Turtle lasers can hit a centered heavy target beyond the previous range',()=>{
 const w=makeWorld();w.disableHazards=true;const a=spawn(w,'a','A','turtle'),b=spawn(w,'b','B','heavy');
 Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0});
 Object.assign(b,{pos:[0,-.759,-610],anchored:true,protect:0});
 const origins=turtleMuzzleOrigins(a,basis(0,0,0));
 setInput(w,a,{fire:true});step(w,TICK);
 assert.deepEqual(w.shots.map(s=>s.damage),[9,9,9,9,8,8,8,8]);
 assert.equal(w.shots.reduce((n,s)=>n+s.damage,0),68);
 assert.ok(origins.slice(0,4).every(p=>Math.abs(p[0])>3));assert.ok(origins.slice(4).every(p=>p[1]>1.8));
 setInput(w,a,{});
 for(let i=0;i<27;i++)step(w,TICK);
 assert.equal(b.shield,SHIPS.heavy.shield-68);
 assert.equal(snapshot(w).players.find(p=>p.id==='a').ship,'turtle');
});
test('Turtle fires 100 eight-bolt salvos in 29 seconds of sustained fire',()=>{
 const w=makeWorld();w.disableHazards=true;
 const pilot=spawn(w,'a','A','turtle');
 Object.assign(pilot,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true});
 for(let tick=0;tick<29/TICK;tick++){
  setInput(w,pilot,{fire:true});
  step(w,TICK);
 }
 assert.equal(w.nextShot-1,100*8);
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

test('Turtle aft dorsal deck has mounted mechanical geometry within the existing envelope',()=>{
 for(const detailed of [false,true]){
  const mesh=turtleGeometry(detailed),m=rearDorsalModules(mesh,'turtle');
  assert.ok(m.length>10000&&m.length%27===0&&m.length/27<2600);
  assert.ok(m.every(Number.isFinite));
  const points=[];for(let i=0;i<m.length;i+=9){points.push(m.slice(i,i+3));assert.ok(Math.abs(Math.hypot(...m.slice(i+3,i+6))-1)<1e-5);}
  assert.ok(points.some(([x,y,z])=>Math.abs(x)<.7&&y>2&&z<-4.4));
  for(const side of [-1,1])assert.ok(points.some(([x,y,z])=>Math.abs(x-side*4.12)<.6&&y>1.5&&z<-4.3));
  assert.ok(points.every(p=>Math.hypot(...p)<=TURTLE_RADIUS+.01));
 }
});
test('Turtle only enlarges both central nozzle diameters and keeps all six anchors',()=>{
 for(const model of ['procedural','canvas']){
  const nozzles=SHIP_NOZZLES.turtle[model],plumes=nozzlePlumes(nozzles,'turtle');
  assert.equal(nozzles.length,6);
  for(let i=0;i<6;i++){
   const [x,y,z,r,d]=TURTLE_NOZZLES[i],factor=Math.abs(x)<1.5?1.20:1;
   assert.deepEqual(nozzles[i].slice(0,3),[x,y,z]);
   assert.equal(nozzles[i][4],d);
   assert.ok(Math.abs(nozzles[i][3]-r*factor)<1e-10);
   assert.ok(Math.abs(plumes[i][3]-r*factor*.68)<1e-10);
  }
 }
});
