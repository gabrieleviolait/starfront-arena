import test from 'node:test';
import assert from 'node:assert/strict';
import {JUNGLE_FLOOR,TEMPLE_Z,jungleClear} from '../public/jungle-map.js';
import {MAPS,altitudeLimits,mapCamera,mapFlightClear,mapSpawn,mapWallHit,moveOnMap} from '../public/maps.js';
import {SHIPS,makeWorld,spawn,step,snapshot,findLock,ATTACK_RANGES} from '../public/sim.js';

const radius=Math.max(...Object.values(SHIPS).map(ship=>ship.radius));
const routes=[
 [[0,-38,-430],[0,-38,-23]],
 [[-191,-38,TEMPLE_Z],[194,-38,TEMPLE_Z]],
 [[0,175,-295],[0,175,-159]],
 [[-250,9,575],[-250,9,427]],
 [[271,-29,316],[271,-29,215]],
];

test('Selva del Sole has safe spawns and full-width routes through its landmarks',()=>{
 assert.equal(Object.keys(MAPS)[4],'jungle');
 for(let slot=0;slot<12;slot++)assert.ok(jungleClear(mapSpawn('jungle',slot).pos,radius));
 for(const [a,b] of routes){
  assert.ok(jungleClear(a,radius));
  assert.ok(mapFlightClear('jungle',a,b,radius));
  const moved=moveOnMap('jungle',a,b.map((v,i)=>v-a[i]),1,radius);
  assert.equal(moved.hit,false);
  assert.deepEqual(moved.pos,b);
 }
});

test('jungle geometry blocks movement, weapons and camera at the same walls',()=>{
 const a=[0,-38,-104],b=[94,-38,-104];
 const hit=mapWallHit('jungle',a,b);
 assert.ok(hit>0&&hit<.4);
 const moved=moveOnMap('jungle',a,[900,0,20],.25,radius);
 assert.ok(moved.hit&&jungleClear(moved.pos,radius));
 assert.ok(moved.pos[0]<26-radius&&moved.pos[2]>a[2]);
 const camera=mapCamera('jungle',a,b);
 assert.ok(camera[0]<26&&mapWallHit('jungle',a,camera)===1);
 assert.deepEqual(altitudeLimits('jungle',a,radius),[-68+radius,-10-radius]);
 const floor=moveOnMap('jungle',[0,0,650],[0,-100,0],2,radius);
 assert.ok(floor.hit&&floor.pos[1]>=JUNGLE_FLOOR+radius);
 assert.ok(mapWallHit('jungle',[-225,35,266],[-110,35,266])<1);
 assert.ok(mapWallHit('jungle',[232,-29,316],[232,-29,215])<1);

 const world=makeWorld('jungle'),p=spawn(world,'p','P'),q=spawn(world,'q','Q');
 Object.assign(p,{pos:a,yaw:Math.PI/2,protect:0});
 Object.assign(q,{pos:[200,-38,-104],protect:0});
 assert.ok(jungleClear(q.pos,radius)&&200<ATTACK_RANGES[p.ship].missile);
 assert.equal(findLock(world.players.values(),p),null);
 world.shots.push({id:42,owner:p.id,pos:[...a],vel:[1000,0,0],life:1,damage:1000,missile:false});
 step(world,.1);
 assert.equal(world.shots.length,0);
 assert.equal(snapshot(world).map,'jungle');
});
