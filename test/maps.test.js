import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAMBERS,PASSAGES,WALLS,clearPosition,lineClear,wallHit,moveInside,nextWaypoint,carrierSpawn,clipCamera,mapFlightClear,altitudeLimits,zoneName} from '../public/maps.js';
import {SHIPS,makeWorld,spawn,setInput,step,TICK,snapshot,findLock} from '../public/sim.js';
import {DOME_BASE,DOME_ROOM} from '../public/carrier-dome.js';
import {CARGO_FLOOR,CARGO_WINGS} from '../public/carrier-cargo.js';
test('the carrier connects fourteen chambers through flight tunnels, cargo doors and five deck shafts',()=>{
 assert.equal(CHAMBERS.length,14);
 assert.equal(PASSAGES.length,15);
 for(let i=0;i<4*CHAMBERS.length;i++)assert.ok(clearPosition(carrierSpawn(i).pos,SHIPS.heavy.radius));
 for(const [a,b] of [
  [[-200,0,-200],[200,0,-200]],[[-200,0,200],[200,0,200]],
  [[-200,0,-200],[-200,0,200]],[[200,0,-200],[200,0,200]],[[-200,0,0],[200,0,0]],
  [[-152,0,-200],[-152,0,-438]],[[152,0,-200],[152,0,-438]],
  [[-200,0,-438],[200,0,-438]],[[0,149,0],[0,149,-200]],
  [[0,0,0],[0,149,0]],[[0,0,-200],[0,149,-200]],
 ]){
  assert.ok(lineClear(a,b));
  const flight=moveInside(a,b.map((x,j)=>x-a[j]),1,SHIPS.heavy.radius);
  assert.equal(flight.hit,false);
  assert.ok(Math.hypot(...flight.pos.map((x,j)=>x-b[j]))<1e-8);
 }
 assert.ok(!lineClear([-200,0,-200],[200,0,200]));
 for(const from of CHAMBERS)for(const to of CHAMBERS){
  let pos=from.center;
  for(let leg=0;leg<PASSAGES.length&&!lineClear(pos,to.center);leg++){
   const next=nextWaypoint(pos,to.center);
   assert.notDeepEqual(next,pos);
   assert.ok(lineClear(pos,next));
   pos=next;
  }
  assert.ok(lineClear(pos,to.center),from.id+' → '+to.id);
 }
 assert.ok(WALLS.length>0);
});
test('both swept cargo wings give the Titan two entrances and solid container cover',()=>{
 const radius=SHIPS.heavy.radius;
 for(const {side,name,containers} of CARGO_WINGS){
  const points=[[200,0,-200],[328,12,-200],[430,16,32],[532,16,226],[328,12,200],[200,0,200]];
  const route=points.map(([x,y,z])=>[side*x,y,z]);
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i];
   assert.ok(mapFlightClear('carrier',a,b,radius));
   assert.ok(mapFlightClear('carrier',b,a,radius));
   assert.equal(moveInside(a,b.map((value,axis)=>value-a[axis]),1,radius).hit,false);
  }
  assert.equal(zoneName(route[3]),name);
  assert.ok(!clearPosition([side*620,0,-210],radius));
  assert.ok(wallHit(route[3],[side*730,16,226])<1);
  assert.ok(wallHit([side*270,0,-258],[side*328,0,-258])<1);
  const {min,max}=containers[0],x=(min[0]+max[0])/2,z=(min[2]+max[2])/2;
  const a=[x,CARGO_FLOOR+18,min[2]-16],b=[x,CARGO_FLOOR+18,min[2]+10];
  assert.ok(clearPosition(a,radius));
  assert.equal(wallHit(a,b),16/26);
  assert.ok(moveInside(a,[0,0,26],1,radius).hit);
  assert.ok(clearPosition(clipCamera(a,b),1));
  assert.equal(altitudeLimits('carrier',[x,18,z],radius)[0],max[1]+radius);
 }
});
test('the dome spans the hull, is reachable through its hatch and blocks flight, rays and camera',()=>{
 const bridge=[0,149,0],hatch=[0,DOME_BASE+46,0];
 const radius=SHIPS.heavy.radius;
 for(const [a,b] of [[bridge,hatch],[hatch,bridge],[hatch,DOME_ROOM.center]]){
  assert.ok(mapFlightClear('carrier',a,b,radius));
  assert.equal(moveInside(a,b.map((value,i)=>value-a[i]),1,radius).hit,false);
 }
 assert.equal(zoneName([0,240,0]),'Pozzo della Corona');
 assert.equal(zoneName(DOME_ROOM.center),'Osservatorio della Corona');
 const port=[-273,DOME_BASE+14,-105],starboard=[261,DOME_BASE+14,-105];
 const bow=[-6,DOME_BASE+14,-521],stern=[-6,DOME_BASE+14,311];
 assert.ok(mapFlightClear('carrier',port,starboard,radius));
 assert.ok(mapFlightClear('carrier',bow,stern,radius));
 assert.ok(!clearPosition([285,DOME_BASE+12,-540],radius));
 const roof=[DOME_ROOM.center[0],DOME_ROOM.max[1]+50,DOME_ROOM.center[2]];
 assert.ok(wallHit(DOME_ROOM.center,roof)<1);
 assert.ok(clearPosition(clipCamera(DOME_ROOM.center,roof),1));
 assert.ok(moveInside(DOME_ROOM.center,[0,230,0],1,radius).hit);
 const [floor,ceiling]=altitudeLimits('carrier',DOME_ROOM.center,radius);
 assert.equal(floor,DOME_BASE+radius);
 assert.ok(Math.abs(ceiling-(DOME_ROOM.max[1]-radius))<.1);
 assert.ok(wallHit(DOME_ROOM.center,[DOME_ROOM.center[0],220,DOME_ROOM.center[2]])<1);
 assert.ok(altitudeLimits('carrier',hatch,radius)[0]<DOME_BASE);
});
test('the lower route is flyable from stern to bow in both directions and the window seals the hull',()=>{
 const route=[
  [-200,0,230],[-200,-154,230],[-200,-154,265],[-200,-154,-468],
  [-200,-154,-438],[-200,0,-438],
 ];
 const radius=SHIPS.heavy.radius;
 for(const path of [route,[...route].reverse()])for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  assert.ok(mapFlightClear('carrier',a,b,radius));
  const flight=moveInside(a,b.map((x,j)=>x-a[j]),1,radius);
  assert.equal(flight.hit,false);
  assert.ok(Math.hypot(...flight.pos.map((x,j)=>x-b[j]))<1e-8);
 }
 assert.equal(zoneName(route[2]),'Sala motori ausiliari');
 assert.equal(zoneName(route[3]),'Comando panoramico');
 assert.equal(zoneName([-200,-154,0]),'Tunnel di servizio');
 assert.deepEqual(altitudeLimits('carrier',[-200,-154,0],radius),[-185+radius,-123-radius]);
 const outside=[-200,-154,-590];
 assert.ok(wallHit(route[3],outside)<1);
 assert.ok(clearPosition(clipCamera(route[3],outside),1));
 assert.ok(moveInside(route[3],[0,0,-190],1,radius).hit);
});
test('the upper deck blocks flight, projectiles and the camera outside the shafts',()=>{
 const a=[60,0,0],b=[60,149,0];
 assert.ok(Math.abs(wallHit(a,b)*149-65)<1e-8);
 const flight=moveInside(a,b.map((x,i)=>x-a[i]),1,SHIPS.heavy.radius);
 assert.ok(flight.hit&&flight.pos[1]<=65-SHIPS.heavy.radius);
 assert.ok(clipCamera(a,b)[1]<65);
});
test('carrier walls stop boost motion and clip camera, including diagonal corner movement',()=>{const p=[-200,0,-260],v=[-190,40,-190];const m=moveInside(p,v,1,4.5);assert.ok(m.hit);assert.ok(clearPosition(m.pos,4.5));assert.ok(m.pos[0]>=-285.5);assert.ok(m.pos[2]>=-285.5);assert.ok(wallHit(p,[-400,0,-260])<1);assert.ok(clearPosition(clipCamera(p,[-400,0,-260]),1))});
test('carrier authoritative spawns, projectile wall occlusion and lock rejection',()=>{const w=makeWorld('carrier'),p=spawn(w,'p','P','assault'),q=spawn(w,'q','Q','heavy');Object.assign(p,{pos:[-200,0,-200],yaw:Math.PI/4,pitch:0,protect:0});Object.assign(q,{pos:[-100,0,-100],protect:0});assert.equal(findLock(w.players.values(),p),null);q.pos=[200,0,200];const hp=q.hp;w.shots.push({id:42,owner:p.id,pos:[-200,0,-200],vel:[1000,0,1000],life:1,damage:1000,missile:false});step(w,.4);assert.equal(w.shots.length,0);assert.equal(q.hp,hp);assert.equal(snapshot(w).map,'carrier');for(let i=0;i<100;i++){setInput(w,p,{boost:true,throttle:1});step(w,TICK);assert.ok(clearPosition(p.pos,SHIPS[p.ship].radius))}p.dead=.01;step(w,TICK);assert.ok(clearPosition(p.pos,SHIPS[p.ship].radius));assert.equal(p.map,'carrier')});
