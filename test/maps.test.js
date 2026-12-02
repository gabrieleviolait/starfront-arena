import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAMBERS,PASSAGES,WALLS,clearPosition,lineClear,wallHit,moveInside,nextWaypoint,carrierSpawn,clipCamera} from '../public/maps.js';
import {SHIPS,makeWorld,spawn,setInput,step,TICK,snapshot,findLock} from '../public/sim.js';
test('the carrier connects nine chambers through flight tunnels and two deck shafts',()=>{
 assert.equal(CHAMBERS.length,9);
 assert.equal(PASSAGES.length,11);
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
test('the upper deck blocks flight, projectiles and the camera outside the shafts',()=>{
 const a=[60,0,0],b=[60,149,0];
 assert.ok(Math.abs(wallHit(a,b)*149-65)<1e-8);
 const flight=moveInside(a,b.map((x,i)=>x-a[i]),1,SHIPS.heavy.radius);
 assert.ok(flight.hit&&flight.pos[1]<=65-SHIPS.heavy.radius);
 assert.ok(clipCamera(a,b)[1]<65);
});
test('carrier walls stop boost motion and clip camera, including diagonal corner movement',()=>{const p=[-200,0,-200],v=[-190,40,-190];const m=moveInside(p,v,1,4.5);assert.ok(m.hit);assert.ok(clearPosition(m.pos,4.5));assert.ok(m.pos[0]>=-285.5);assert.ok(m.pos[2]>=-285.5);assert.ok(wallHit(p,[-400,0,-200])<1);assert.ok(clearPosition(clipCamera(p,[-400,0,-200]),1))});
test('carrier authoritative spawns, projectile wall occlusion and lock rejection',()=>{const w=makeWorld('carrier'),p=spawn(w,'p','P','assault'),q=spawn(w,'q','Q','heavy');Object.assign(p,{pos:[-200,0,-200],yaw:Math.PI/4,pitch:0,protect:0});Object.assign(q,{pos:[-100,0,-100],protect:0});assert.equal(findLock(w.players.values(),p),null);q.pos=[200,0,200];const hp=q.hp;w.shots.push({id:42,owner:p.id,pos:[-200,0,-200],vel:[1000,0,1000],life:1,damage:1000,missile:false});step(w,.4);assert.equal(w.shots.length,0);assert.equal(q.hp,hp);assert.equal(snapshot(w).map,'carrier');for(let i=0;i<100;i++){setInput(w,p,{boost:true,throttle:1});step(w,TICK);assert.ok(clearPosition(p.pos,SHIPS[p.ship].radius))}p.dead=.01;step(w,TICK);assert.ok(clearPosition(p.pos,SHIPS[p.ship].radius));assert.equal(p.map,'carrier')});
