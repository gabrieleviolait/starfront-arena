import test from 'node:test';
import assert from 'node:assert/strict';
import {cityClear,citySpawn,cityWallHit,moveCity} from '../public/city-map.js';
import {mapCamera,mapLineClear} from '../public/maps.js';
import {SHIPS,makeWorld,spawn,step,findLock,laserAim,snapshot} from '../public/sim.js';

test('city spawn slots and passages clear the largest hull',()=>{
 const radius=Math.max(...Object.values(SHIPS).map(ship=>ship.radius));
 for(let slot=0;slot<12;slot++){
  const {pos,yaw}=citySpawn(slot);
  const ahead=[pos[0]+Math.sin(yaw)*65,pos[1],pos[2]-Math.cos(yaw)*65];
  assert.ok(cityClear(pos,radius));
  assert.equal(cityWallHit(pos,ahead,radius),1);
 }
 for(const [a,b] of [
  [[30,107,-368],[30,107,-520]], // Blast opening through the central tower.
  [[0,131,160],[0,131,61]], // Missing span of the elevated crossing.
  [[-100,113,570],[-100,113,499]] // Open space between the crane legs.
 ]){
  assert.ok(cityClear(a,radius)&&cityClear(b,radius));
  assert.equal(cityWallHit(a,b,radius),1);
 }
});

test('a tower blocks flight, camera, tracking and projectiles',()=>{
 const start=[203,112,530],behind=[203,112,335];
 const contact=moveCity(start,[0,8,-400],.5,5);
 assert.equal(contact.hit,true);
 assert.ok(cityClear(contact.pos,5));
 assert.equal(contact.vel[2],0);
 assert.equal(contact.vel[1],8);
 assert.equal(mapLineClear('city',start,behind),false);
 assert.ok(cityClear(mapCamera('city',start,behind),.6));

 const world=makeWorld('city');
 const attacker=spawn(world,'attack','Attack','assault');
 const defender=spawn(world,'defend','Defend','assault');
 Object.assign(attacker,{pos:start,yaw:0,pitch:0,protect:0,anchored:true,vel:[0,0,0]});
 Object.assign(defender,{pos:behind,protect:0,anchored:true,vel:[0,0,0]});
 assert.equal(findLock(world.players.values(),attacker),null);
 assert.equal(laserAim(attacker,world.players.values()).wall,true);
 world.shots.push({id:42,owner:attacker.id,pos:start,vel:[0,0,-2000],life:1,damage:1000,missile:false});
 step(world,.12);
 assert.equal(world.shots.length,0);
 assert.equal(defender.hp,SHIPS[defender.ship].hp);
 assert.equal(snapshot(world).map,'city');
});
