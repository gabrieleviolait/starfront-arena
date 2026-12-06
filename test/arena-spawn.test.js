import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,mapFlightClear} from '../public/maps.js';
import {makeMatch,joinMatch,stepMatch,step,TICK,SHIPS,basis,add,mul,sub,length} from '../public/sim.js';
import {spawnZone,selectArenaSpawn} from '../public/arena-spawn.js';
const live=w=>[...w.players.values()];
function safe(w,p){
 const s=SHIPS[p.ship];
 assert.ok(mapFlightClear(w.map,p.pos,add(p.pos,mul(basis(p.yaw,p.pitch).f,s.minSpeed)),s.radius+1,w.time),w.map+' '+p.id);
}
test('all seven maps deploy opposing teams in separated home sectors and clear departures',()=>{
 for(const map of Object.keys(MAPS)){
  const w=makeMatch(map,12,'tdm');joinMatch(w,'human','H','turtle','base',0);
  for(const p of live(w)){assert.equal(spawnZone(map,p.pos,p.team),2,map+' '+p.team+' '+p.pos);safe(w,p);}
  for(const p of live(w))for(const q of live(w))if(p!==q)assert.ok(length(sub(p.pos,q.pos))>SHIPS[p.ship].radius+SHIPS[q.ship].radius,map+' overlap');
  stepMatch(w,600000);stepMatch(w,610000);
  for(const p of live(w)){assert.equal(spawnZone(map,p.pos,p.team),2);safe(w,p);}
 }
});
test('FFA spreads every initial pilot across clear positions on all maps',()=>{
 for(const map of Object.keys(MAPS)){
  const w=makeMatch(map,12,'ffa');joinMatch(w,'human','H','turtle','base',0);
  for(const p of live(w)){safe(w,p);assert.equal(p.team,null);for(const q of live(w))if(p!==q)assert.ok(length(sub(p.pos,q.pos))>SHIPS[p.ship].radius+SHIPS[q.ship].radius+10,map+' proximity');}
 }
});
test('team respawn selects a safe home position away from a camping opponent',()=>{
 for(const map of Object.keys(MAPS)){
  const w=makeMatch(map,12,'tdm');const p=joinMatch(w,'human','H','turtle','base',0);
  const old=[...p.pos],enemy=live(w).find(q=>q.team!==p.team);
  Object.assign(enemy,{pos:old,anchored:true,vel:[0,0,0]});
  for(const q of live(w))q.anchored=true;
  Object.assign(p,{hp:0,dead:TICK/2,wreckGrounded:true,vel:[0,0,0]});
  step(w);
  assert.equal(p.dead,0,map);assert.equal(spawnZone(map,p.pos,p.team),2,map);safe(w,p);
  assert.ok(length(sub(p.pos,enemy.pos))>40,map);
 }
});
