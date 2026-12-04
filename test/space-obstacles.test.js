import test from 'node:test';
import assert from 'node:assert/strict';
import {SPACE_OBSTACLES,spaceLocalPoint} from '../public/space-obstacles.js';
import {createSpaceStructuresGL} from '../public/space-structures.js';
import {mapCamera,mapFlightClear,mapLineClear,mapSpawnCandidates,mapWallHit,mapWaypoint,moveSpace} from '../public/maps.js';
import {SHIPS,add,basis,findLock,makeWorld,mul,spawn,step,sub} from '../public/sim.js';

const radius=SHIPS.heavy.radius;
const pos=(shape,...p)=>spaceLocalPoint(shape,p);

test('all asteroid tunnels clear the Titan while the rock around them stops flight and weapons',()=>{
 for(const shape of SPACE_OBSTACLES.filter(s=>s.type==='rock')){
  const a=pos(shape,0,0,-160),b=pos(shape,0,0,160);
  for(const [from,to] of [[a,b],[b,a]]){
   assert.ok(mapLineClear('space',from,to));
   assert.ok(mapFlightClear('space',from,to,radius));
   assert.equal(moveSpace(from,sub(to,from),1,radius).hit,false);
  }
  const c=pos(shape,65,0,-160),d=pos(shape,65,0,160);
  assert.ok(mapWallHit('space',c,d)<1);
  const flight=moveSpace(c,sub(d,c),1,radius);
  assert.ok(flight.obstacle);
  assert.ok(mapFlightClear('space',flight.pos,flight.pos,radius));
 }
});

test('ships and stations provide cover, camera clipping and a navigable route around their hulls',()=>{
 for(const shape of SPACE_OBSTACLES.filter(s=>s.type!=='rock')){
  const a=pos(shape,0,100,0),b=pos(shape,0,-100,0),d=sub(b,a);
  const hit=mapWallHit('space',a,b);
  assert.ok(hit>0&&hit<1);
  assert.ok(!mapLineClear('space',a,b));
  const flight=moveSpace(a,d,1,radius);
  assert.ok(flight.obstacle&&mapFlightClear('space',flight.pos,flight.pos,radius));
  assert.ok(Math.hypot(...sub(mapCamera('space',a,b),a))<hit*Math.hypot(...d));
  let bot=a;
  for(let leg=0;leg<4&&!mapFlightClear('space',bot,b,radius+4);leg++){
   const next=mapWaypoint('space',bot,b,radius+4);
   assert.notDeepEqual(next,bot);
   assert.ok(mapFlightClear('space',bot,next,radius+4));
   bot=next;
  }
  assert.ok(mapFlightClear('space',bot,b,radius+4));
 }
});

test('Open Space cover stops authoritative laser and missile hits and prevents targeting',()=>{
 const ship=SPACE_OBSTACLES.find(s=>s.type==='ship');
 const world=makeWorld('space'),pilot=spawn(world,'pilot','Pilot'),target=spawn(world,'target','Target');
 const a=pos(ship,120,0,0),b=pos(ship,-120,0,0),[x,y,z]=sub(b,a);
 Object.assign(pilot,{pos:a,anchored:true,protect:0,yaw:Math.atan2(x,-z),pitch:Math.atan2(y,Math.hypot(x,z))});
 Object.assign(target,{pos:b,anchored:true,protect:0});
 assert.equal(findLock(world.players.values(),pilot),null);
 const hp=target.hp,shield=target.shield;
 world.shots.push({id:1,owner:pilot.id,pos:a,vel:[x,y,z],life:2,damage:1000,missile:false});
 world.shots.push({id:2,owner:pilot.id,pos:a,vel:[x,y,z],life:2,damage:1000,missile:true});
 step(world,1);
 assert.equal(target.hp,hp);
 assert.equal(target.shield,shield);
 assert.equal(world.shots.length,0);
 assert.equal(world.events.filter(e=>e.type==='wallhit').length,2);
});

test('Open Space has clear departures and finite render geometry for all seven landmarks',()=>{
 for(const {pos,yaw} of mapSpawnCandidates('space',0,true)){
  const end=add(pos,mul(basis(yaw,0).f,SHIPS.interceptor.minSpeed));
  assert.ok(mapFlightClear('space',pos,end,radius+2));
 }
 const models=new Set();
 const draw=createSpaceStructuresGL(data=>{
  assert.ok(data.length>0&&data.length%27===0&&data.every(Number.isFinite));
  return data.length;
 });
 draw((_,origin)=>models.add(origin),()=>true,[0,0,0],1);
 assert.equal(models.size,7);
});

test('volumetric asteroids have irregular rock surfaces and three real clear routes',()=>{
 for(const shape of SPACE_OBSTACLES.filter(s=>s.type==='rock')){
  assert.ok(shape.rockGrid&&shape.passages.length===3);
  assert.ok(shape.parts.filter(p=>p.faces.some(f=>f.visible)).length>300);
  for(const part of shape.parts)for(const face of part.faces){
   assert.ok(Number.isFinite(face.d)&&Math.abs(Math.hypot(...face.normal)-1)<1e-8);
   for(const p of face.points)assert.ok(Math.abs(face.normal.reduce((sum,v,i)=>sum+v*p[i],0)-face.d)<1e-6);
  }
  for(const route of shape.passages){
   const a=spaceLocalPoint(shape,route.a),b=spaceLocalPoint(shape,route.b);
   assert.ok(mapFlightClear('space',a,b,radius),route.name+' forward');
   assert.ok(mapFlightClear('space',b,a,radius),route.name+' reverse');
  }
 }
});

test('asteroid main tunnels tolerate off-axis flight at game tick speeds',()=>{
 for(const shape of SPACE_OBSTACLES.filter(s=>s.type==='rock')){
  for(const ship of Object.values(SHIPS))for(const [x,y] of [[0,0],[8,0],[-8,0],[0,8],[0,-8],[8,8],[-8,-8]]){
   for(const direction of [-1,1]){
    let p=pos(shape,x,y,-160*direction);
    const end=pos(shape,x,y,160*direction),vel=mul(sub(end,p),ship.boost/320);
    let elapsed=0;
    while(elapsed<320/ship.boost-1e-9){
     const dt=Math.min(.05,320/ship.boost-elapsed),m=moveSpace(p,vel,dt,ship.radius);
     assert.equal(m.obstacle,false,shape.rockSeed+' '+ship.name+' '+x+','+y);
     p=m.pos;elapsed+=dt;
    }
    assert.ok(Math.hypot(...sub(p,end))<1e-6);
   }
  }
 }
});
