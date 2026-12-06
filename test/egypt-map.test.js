import test from 'node:test';
import assert from 'node:assert/strict';
import {EGYPT_EXTENT,EGYPT_FLOOR,EGYPT_CEILING,GREAT_PYRAMID,EGYPT_SOLIDS,EGYPT_PALMS,EGYPT_PYRAMIDS,EGYPT_SPAWN_COUNT,egyptSpawn,egyptClear,egyptWallHit,egyptZone,egyptWaypoint,moveEgypt,nile,nileHalf,NILE_BRIDGE_RAMP_LENGTH,nileBridgeRampHeight} from '../public/egypt-map.js';
import {buildEgyptScene,egyptFloorTiles} from '../public/egypt-scene.js';
import {MAPS,cleanMap,mapFlightClear,mapWallHit,mapCamera,altitudeLimits,mapSpawn,mapWaypoint,moveOnMap} from '../public/maps.js';
import {makeWorld,makeMatch,joinMatch,stepMatch,SHIPS,basis} from '../public/sim.js';
import {readFileSync} from 'node:fs';
const {x,z}=GREAT_PYRAMID,F=EGYPT_FLOOR;
test('sixth map is registered with consistent simulation and render geometry',()=>{
 assert.equal(Object.keys(MAPS).indexOf('egypt'),5);assert.equal(cleanMap('egypt'),'egypt');
 assert.ok(EGYPT_EXTENT*2>=3600&&EGYPT_CEILING>600);
 assert.ok(EGYPT_SOLIDS.length>150&&EGYPT_PALMS.length===71);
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
 assert.ok(batches.length>10&&batches.length<400);
 let vertices=0;
 for(const b of batches){assert.ok(b.vertices.length%30===0&&b.vertices.every(Number.isFinite));vertices+=b.vertices.length/10;}
 assert.ok(vertices>12000&&vertices<650000);
 assert.ok(faces.length>1000&&faces.every(f=>f.points.flat().every(Number.isFinite)));
 assert.ok(batches.some(b=>b.detail)&&batches.some(b=>b.scenic));
});

test('all three pyramids use physical fine courses rather than painted slopes',()=>{
 assert.deepEqual(EGYPT_PYRAMIDS.map(p=>p.courses.length),[70,40,40]);
 for(const p of EGYPT_PYRAMIDS){
  for(const [i,c] of p.courses.entries()){
   assert.ok(c.y1-c.y0<6&&c.y1>c.y0);
   if(i){assert.ok(c.half<p.courses[i-1].half);assert.ok(Math.abs(c.y0-p.courses[i-1].y1)<1e-7);}
   const riser=EGYPT_SOLIDS.some(s=>s.style==='pyramid'&&Math.abs(s.min[1]-c.y0)<1e-7&&Math.abs(s.max[1]-c.y1)<1e-7&&Math.abs(s.max[0]-(p.x+c.half))<1e-7&&s.faces.some(f=>f.normal[0]>.999));
   assert.ok(riser);
  }
 }
 const p=EGYPT_PYRAMIDS[1],c=p.courses[5],y=(c.y0+c.y1)*.5;
 assert.ok(!egyptClear([p.x+c.half-.5,y,p.z],0));
 assert.ok(egyptClear([p.x+c.half+.5,y,p.z],0));
 assert.ok(egyptWallHit([p.x+c.half+20,y,p.z],[p.x+c.half-2,y,p.z])<1);
});

test('pyramid paving replaces sand without any overlapping ground tiles or vertical offset',()=>{
 const tiles=egyptFloorTiles();
 assert.ok(tiles.some(t=>t.material===10)&&tiles.some(t=>t.material===0));
 const bounds=t=>[t.points[0][0],t.points[2][0],t.points[0][2],t.points[2][2]];
 let area=0;
 for(const [i,t] of tiles.entries()){
  assert.ok(t.points.every(p=>p[1]===F));
  const [a,b,c,d]=bounds(t);area+=(b-a)*(d-c);
  for(let j=0;j<i;j++){
   const [e,f,g,h]=bounds(tiles[j]);
   assert.ok(Math.min(b,f)<=Math.max(a,e)||Math.min(d,h)<=Math.max(c,g));
  }
 }
 assert.equal(area,24000**2);
 assert.equal(tiles.length,49);
 const batches=buildEgyptScene(true),ground=batches.filter(b=>b.floorBatch);
 assert.ok(batches.some(b=>b.scenic&&!b.floorBatch),'exterior scenery is separate from the floor');
 assert.equal(ground.length,1);
 assert.equal(ground[0].vertices.length,tiles.length*60);
 const faces=buildEgyptScene(false);
 assert.ok(!faces.some(f=>f.n[1]<-.999&&f.points.every(p=>Math.abs(p[1]-F)<1e-7)));
 assert.ok(!faces.some(f=>f.points.every(p=>Math.abs(p[1]-(F+.025))<1e-7)));
});

import {egyptPalmInstances,isNileBridgeSolid,nileBridgeDetails,nilePierFaces} from '../public/egypt-scene.js';
test('palm instances share authoritative trunk bases and have independent fallback batches',()=>{
 const p=egyptPalmInstances();assert.equal(p.length,EGYPT_PALMS.length);
 assert.equal(EGYPT_SOLIDS.filter(s=>s.style==='palm').length,p.length);
 assert.ok(p.every((q,i)=>q.id===i&&q.base[1]===F&&q.base.every(Number.isFinite)&&q.height>20&&q.height<90));
 const batches=buildEgyptScene(true);assert.equal(new Set(batches.filter(b=>b.palmIndex!==null).map(b=>b.palmIndex)).size,p.length);
});
test('bridge details and shaped piers preserve the original collision envelope and underpass',()=>{
 const piers=EGYPT_SOLIDS.filter(s=>isNileBridgeSolid(s)&&s.min[1]===F&&Math.abs(s.max[1]-F-55)<1e-6);
 assert.equal(piers.length,8);
 for(const s of piers)for(const f of nilePierFaces(s))assert.ok(f.points.every(p=>p.every((v,k)=>v>=s.min[k]-1e-8&&v<=s.max[k]+1e-8)));
 assert.ok(nileBridgeDetails().length>20&&nileBridgeDetails().every(f=>f.points.flat().every(Number.isFinite)));
 for(const z of [-850,830])assert.ok(mapFlightClear('egypt',[nile(z),F+25,z-70],[nile(z),F+25,z+70],4.5));
});

test('Nile bridge has solid arch segments and the central lower corridor remains open',()=>{
 const arches=EGYPT_SOLIDS.filter(s=>s.style==='bridgeArch');
 assert.equal(arches.length,72);
 assert.ok(arches.every(s=>s.min[1]>=F+40-1e-8&&s.max[1]<=F+55+1e-8));
 for(const z of [-850,830]){
  const xx=nile(z);
  assert.ok(mapFlightClear('egypt',[xx,F+25,z-70],[xx,F+25,z+70],SHIPS.heavy.radius));
  assert.ok(!egyptClear([xx-61,F+51,z],0));
 }
 const batches=buildEgyptScene(true);
 assert.ok(batches.some(b=>b.persistent&&b.vertices.some((v,i)=>i%10===9&&v===12)));
 assert.ok(batches.filter(b=>b.vertices.some((v,i)=>i%10===9&&(v===4||v===5))).every(b=>b.persistent));
});

test('both Nile crossings have four solid continuous approaches with clear walking surfaces',()=>{
 const ramps=EGYPT_SOLIDS.filter(s=>s.style==='bridgeRamp'),walls=EGYPT_SOLIDS.filter(s=>s.style==='bridgeParapet');
 assert.equal(ramps.length,4);assert.equal(walls.length,8);
 assert.equal(nileBridgeRampHeight(0),0);assert.equal(nileBridgeRampHeight(1),65);
 assert.ok(65/NILE_BRIDGE_RAMP_LENGTH<=.2);
 for(const z of [-850,830])for(const side of [-1,1]){
  const inner=nile(z)+side*(nileHalf(z)+65),outer=inner+side*NILE_BRIDGE_RAMP_LENGTH;
  for(const t of [.05,.25,.5,.75,.95]){
   const xx=outer+(inner-outer)*t,y=F+nileBridgeRampHeight(t);
   assert.ok(!egyptClear([xx,y-.25,z],0));
   assert.ok(egyptClear([xx,y+2,z],.5),JSON.stringify([xx,y,z]));
  }
  assert.ok(egyptClear([inner,F+67,z],.5));
 }
 assert.ok(egyptClear([x+24,F+50,z+100],.5),'old steep gallery wedge removed');
});
