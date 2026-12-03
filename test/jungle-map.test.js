import test from 'node:test';
import assert from 'node:assert/strict';
import {JUNGLE_FLOOR,TEMPLE_Z,JUNGLE_STONE,JUNGLE_LANDMARKS,jungleClear} from '../public/jungle-map.js';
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

test('the small jungle shrine has four wider solid terraces supporting every column',()=>{
 const x=-455,z=85;
 for(let i=0;i<4;i++){
  const w=104-i*10,d=79-i*10,y=JUNGLE_FLOOR+i*14;
  assert.ok(JUNGLE_STONE.some(s=>s.style==='stone'&&s.min[0]===x-w&&s.max[0]===x+w&&s.min[2]===z-d&&s.max[2]===z+d&&s.min[1]===y&&s.max[1]===y+11));
  assert.ok(JUNGLE_STONE.some(s=>s.style==='trim'&&s.min[0]===x-w-2&&s.max[0]===x+w+2&&s.min[2]===z-d-2&&s.max[2]===z+d+2&&s.min[1]===y+11&&s.max[1]===y+14));
 }
 const columns=JUNGLE_STONE.filter(s=>s.style==='carving'&&s.min[1]===-20&&s.max[1]===32&&s.min[2]===49&&s.max[2]===63);
 assert.equal(columns.length,4);
 const top=JUNGLE_STONE.find(s=>s.style==='trim'&&s.min[0]===x-76&&s.max[0]===x+76&&s.max[1]===-20&&s.min[2]===z-51);
 assert.ok(top);
 for(const c of columns){
  for(const k of [0,2]){assert.ok(c.min[k]-top.min[k]>=8);assert.ok(top.max[k]-c.max[k]>=8);}
  for(const px of [c.min[0]+.1,c.max[0]-.1])for(const pz of [c.min[2]+.1,c.max[2]-.1])assert.equal(jungleClear([px,-21,pz]),false);
 }
 assert.equal(jungleClear([x-70,-25,56]),false);
 assert.ok(mapWallHit('jungle',[x-80,-25,56],[x-70,-25,56])<1);
 assert.deepEqual(JUNGLE_LANDMARKS.find(l=>l.x===x),{x,z,w:212,d:162});
});
