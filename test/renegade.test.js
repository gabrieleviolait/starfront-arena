import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,spawn,makeWorld,FLIGHT_VERSION,ATTACK_RANGES} from '../public/sim.js';
import {SHIP_NOZZLES} from '../public/ship-engines.js';
import {shipLamps} from '../public/ship-lights.js';
import {SHIP_MATERIALS,COCKPIT_TINTS} from '../public/ship-materials.js';
import {PROFILES} from '../public/ship-radar.js';
import {PLASMA_PROFILES} from '../public/plasma.js';
import {readFileSync} from 'node:fs';
test('Renegade is a seventh independent selectable and networked class',()=>{
 assert.ok(Number.isInteger(FLIGHT_VERSION)&&FLIGHT_VERSION>=51);assert.equal(Object.keys(SHIPS).length,8);
 const p=spawn(makeWorld(),'r','R','renegade');
 assert.equal(p.ship,'renegade');assert.equal(p.hp,105);assert.equal(p.shield,90);
 assert.ok(SHIPS.renegade.turn<SHIPS.raptor.turn&&SHIPS.renegade.damage<SHIPS.raptor.damage);
 for(const lookup of [SHIP_MATERIALS,COCKPIT_TINTS,PROFILES,PLASMA_PROFILES,ATTACK_RANGES])assert.ok(lookup.renegade);
 for(const mode of ['asset','procedural','canvas']){
  assert.equal(SHIP_NOZZLES.renegade[mode].length,3);
  assert.equal(shipLamps('renegade',mode).length,4);
 }
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/data-ship="renegade"><b>07 \/ RENEGADE/);
 const renderer=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(renderer,/\['renegade','raven',9.4\]/);
 assert.match(renderer,/if\(legacy\)\{/);
});

test('Raptor and Renegade revised flight balance',()=>{const r=SHIPS.raptor,n=SHIPS.renegade;assert.deepEqual([r.speed,r.boost,r.turn,r.shield,r.hp,r.damage],[84,159,1.68,85,92,39]);assert.deepEqual([n.speed,n.boost,n.turn,n.shield,n.hp,n.damage],[82,157,1.62,90,105,32]);});

import {LASER_MUZZLES,RENEGADE_OUTER_CANNONS} from '../public/laser-mounts.js';
import {laserCannonFaces,appendLaserCannonVertices} from '../public/laser-cannon-geometry.js';
import {renegadeReinforcement,renegadeAftArmor,renegadeTailFins} from '../public/concept-hulls.js';
import {decodeGLB} from '../public/asset-loader.js';
import {markImportedCockpit} from '../public/cockpit.js';
test('Renegade has four real shared laser muzzles and integrated dorsal and wingtip structure',()=>{
 const raw=readFileSync(new URL('../public/assets/cc0/raven.glb',import.meta.url));
 const source=markImportedCockpit(decodeGLB(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),9.4,true).vertices,'raptor').vertices;
 const added=renegadeReinforcement(source);
 assert.ok(added.length>0&&added.length%27===0&&added.every(Number.isFinite));
 assert.equal(LASER_MUZZLES.renegade.length,4);
 const [x,y,z,scale]=RENEGADE_OUTER_CANNONS;
 for(const side of [-1,1]){
  assert.ok(LASER_MUZZLES.renegade.some(m=>m[0]===side*x&&m[1]===y&&m[2]===z));
  const barrel=appendLaserCannonVertices([],laserCannonFaces(side*x,y,z,'renegade',true,scale));
  assert.ok(barrel.length>0&&barrel.every(Number.isFinite));
  let receiver=false,crest=false;
  for(let j=0;j<added.length;j+=9){receiver ||= Math.abs(added[j]-side*x)<.4&&added[j+2]<z;crest ||= added[j]*side>0&&Math.abs(added[j])<2&&added[j+1]>.5&&added[j+2]<-1;}
  assert.ok(receiver&&crest);
 }
 assert.equal(SHIPS.renegade.damage/4,8);
 assert.equal(ATTACK_RANGES.renegade.laser,513);assert.equal(ATTACK_RANGES.renegade.missile,603);
});

test('Renegade aft armor is thick, connected on both sides and leaves the exhaust open',()=>{
 const raw=readFileSync(new URL('../public/assets/cc0/raven.glb',import.meta.url));
 const source=decodeGLB(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),9.4,true).vertices;
 for(const mode of ['asset','procedural','canvas']){
  const v=renegadeAftArmor(source,mode),[cx,cy,z,r]=SHIP_NOZZLES.renegade[mode][0];
  assert.ok(v.length>0&&v.length%27===0&&v.every(Number.isFinite));
  const pts=[];for(let i=0;i<v.length;i+=9)pts.push(v.slice(i,i+3));
  const lip=pts.filter(p=>Math.abs(p[2]-z-.035)<1e-6);
  assert.ok(lip.length>0&&lip.every(p=>Math.hypot(p[0]-cx,p[1]-cy)>=r));
  assert.ok(pts.some(p=>Math.hypot(p[0]-cx,p[1]-cy)>r*1.25&&p[2]<z+.5));
  for(const side of [-1,1]){
   assert.ok(pts.some(p=>Math.abs(p[0]-side*.50)<.01&&p[2]>-3&&p[2]<-1));
   assert.ok(pts.some(p=>Math.abs(p[0]-side*1.46)<.01&&p[2]>-3&&p[2]<-1));
  }
 }
});

test('Renegade twin swept tail fins are raised, symmetrical and clear of all exhaust mouths',()=>{
 const raw=readFileSync(new URL('../public/assets/cc0/raven.glb',import.meta.url));
 const source=decodeGLB(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),9.4,true).vertices;
 for(const mode of ['asset','procedural','canvas']){
  const v=renegadeTailFins(source,mode),[,cy,z,r]=SHIP_NOZZLES.renegade[mode][0];
  assert.ok(v.length>0&&v.length%27===0&&v.every(Number.isFinite));
  const points=[];for(let i=0;i<v.length;i+=9)points.push(v.slice(i,i+3));
  assert.ok(points.every(p=>p[2]>z&&Math.abs(p[0])<1.6));
  for(const side of [-1,1]){
   const wing=points.filter(p=>p[0]*side>0);
   assert.ok(wing.some(p=>p[1]>cy+r+0.65&&Math.abs(p[0])>r*1.12+.30));
   assert.ok(wing.some(p=>p[1]<cy+r+.15));
   assert.ok(wing.some(p=>p[2]>z+1.3));
  }
  assert.ok(points.every(p=>Math.abs(p[0])>.2));
 }
});
