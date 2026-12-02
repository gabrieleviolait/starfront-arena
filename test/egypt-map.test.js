import test from 'node:test';
import assert from 'node:assert/strict';
import {EGYPT_EXTENT,EGYPT_FLOOR,EGYPT_CEILING,GREAT_PYRAMID,EGYPT_SOLIDS,EGYPT_PALMS,EGYPT_SPAWN_COUNT,egyptSpawn,egyptClear,egyptWallHit,egyptZone,egyptWaypoint,moveEgypt,nile} from '../public/egypt-map.js';
import {buildEgyptScene} from '../public/egypt-scene.js';
import {MAPS,cleanMap,mapFlightClear,mapWallHit,mapCamera,altitudeLimits,mapSpawn,mapWaypoint,moveOnMap} from '../public/maps.js';
import {makeWorld,makeMatch,joinMatch,stepMatch,SHIPS,basis} from '../public/sim.js';
import {readFileSync} from 'node:fs';
const {x,z}=GREAT_PYRAMID,F=EGYPT_FLOOR;
test('sixth map is registered with consistent simulation and render geometry',()=>{
 assert.equal(Object.keys(MAPS).length,6);assert.equal(cleanMap('egypt'),'egypt');
 assert.ok(EGYPT_EXTENT*2>=3600&&EGYPT_CEILING>600);
 assert.ok(EGYPT_SOLIDS.length>150&&EGYPT_PALMS.length>40);
 for(const s of EGYPT_SOLIDS)for(const {points,normal} of s.faces){
  assert.ok(points.flat().every(Number.isFinite));
  assert.ok(Math.abs(Math.hypot(...normal)-1)<1e-8);
  assert.ok(s.planes.every(q=>points.every(p=>q[0]*p[0]+q[1]*p[1]+q[2]*p[2]<=q[3]+1e-7)));
 }
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/value="egypt">06/);
});
test('four real pyramid passages, upper gallery and central hall admit even Titan',()=>{
 const r=SHIPS.heavy.radius,lower=[x,F+64,z],upper=[x,F+165,z];
 for(const s of [-1,1]){
  for(const entry of [[x+s*360,F+64,z],[x,F+64,z+s*360]]){
   assert.ok(mapFlightClear('egypt',entry,lower,r));
   assert.ok(mapFlightClear('egypt',lower,entry,r));
  }
  assert.ok(mapFlightClear('egypt',[x,F+165,z+s*235],upper,r));
 }
 assert.ok(mapFlightClear('egypt',lower,upper,r));
 assert.equal(egyptZone(lower),'Grande sala di Khemet');
 assert.equal(egyptZone(upper),'Camera del Faraone');
 const bounds=altitudeLimits('egypt',upper,r);
 assert.ok(bounds[1]<F+210&&bounds[0]<upper[1]);
});
test('solid pyramid walls stop ships, projectiles and camera, and bot routing finds clear path',()=>{
 const a=[x,F+64,z],b=[x+150,F+64,z+150],r=4.5;
 assert.ok(!egyptClear(b,r));
 assert.ok(mapWallHit('egypt',a,b)<1);
 const camera=mapCamera('egypt',a,b);
 assert.ok(egyptClear(camera,.5));
 const moved=moveOnMap('egypt',a,[200,0,200],1,r);
 assert.ok(moved.hit&&egyptClear(moved.pos,r));
 const target=[x+370,F+64,z+350],way=mapWaypoint('egypt',a,target,8.5);
 assert.ok(mapFlightClear('egypt',a,way,8.5)&&Math.hypot(...way.map((v,i)=>v-a[i]))>10);
});
test('temple, Nile bridge and Sphinx underpass have open flight lanes',()=>{
 for(const [a,b] of [[[170,F+52,800],[170,F+52,470]],[[nile(-850),F+25,-920],[nile(-850),F+25,-780]],[[-160,F+15,830],[-160,F+15,1250]]])assert.ok(mapFlightClear('egypt',a,b,4.5),JSON.stringify([a,b]));
});
test('spawn candidates are safe and private simulation runs without nonfinite state',()=>{
 for(let i=0;i<EGYPT_SPAWN_COUNT;i++){
  const {pos,yaw,pitch}=mapSpawn('egypt',i),{f}=basis(yaw,pitch);
  assert.ok(egyptClear(pos,6.5),String(i));
  assert.ok(mapFlightClear('egypt',pos,pos.map((v,j)=>v+f[j]*30),6.5),String(i));
 }
 const world=makeMatch('egypt',7);
 joinMatch(world,'local','Pilot','heavy','base',100);
 for(let i=0;i<40;i++)stepMatch(world,100+i*50);
 assert.equal(world.map,'egypt');
 assert.ok([...world.players.values()].every(p=>p.pos.every(Number.isFinite)&&egyptClear(p.pos,0)));
});
test('WebGL scene batches and Canvas fallback contain bounded finite geometry',()=>{
 const batches=buildEgyptScene(true),faces=buildEgyptScene(false);
 assert.ok(batches.length>10&&batches.length<250);
 let vertices=0;
 for(const b of batches){assert.ok(b.vertices.length%30===0&&b.vertices.every(Number.isFinite));vertices+=b.vertices.length/10;}
 assert.ok(vertices>12000&&vertices<350000);
 assert.ok(faces.length>1000&&faces.every(f=>f.points.flat().every(Number.isFinite)));
 assert.ok(batches.some(b=>b.detail)&&batches.some(b=>b.scenic));
});
