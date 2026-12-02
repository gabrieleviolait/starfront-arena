import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCTIC_CEILING,FJORD_BRIDGE,ICE_TUNNELS,ICE_FLOES,arcticSpawn,arcticClear,arcticHeight,
  arcticAltitude,floePosition,arcticWallHit,moveArctic} from '../public/arctic-map.js';
import {arcticScene,arcticVertices} from '../public/arctic-scene.js';
import {MAPS,mapCamera} from '../public/maps.js';
import {findLock,laserAim,makeWorld,spawn,step,SHIPS} from '../public/sim.js';

test('Fiordo Boreale has clear spawns, fly-through tunnels and a solid bridge deck',()=>{
  assert.equal(MAPS.arctic.name,'Fiordo Boreale');
  for(let n=0;n<12;n++){
    for(let time=0;time<600;time+=13)assert.ok(arcticClear(arcticSpawn(n).pos,4.5,time));
  }
  for(const a of ICE_TUNNELS){
    const start=[a.x,a.floor+32,a.z0-35],end=[a.x,a.floor+32,a.z1+35];
    assert.equal(arcticWallHit(start,end,4.5),1);
    const center=[a.x,a.floor+32,(a.z0+a.z1)*.5];
    const [floor,roof]=arcticAltitude(center,4.5,0);
    assert.ok(floor<center[1]&&roof>center[1]&&roof<ARCTIC_CEILING);
    assert.ok(arcticWallHit(center,[a.x,ARCTIC_CEILING,center[2]])<1);
  }
  const {y,z}=FJORD_BRIDGE;
  assert.equal(arcticWallHit([0,y-34,z-100],[0,y-34,z+100],4.5),1);
  assert.ok(arcticWallHit([0,y,z-100],[0,y,z+100])<1);
  assert.equal(arcticWallHit([0,y+35,z-100],[0,y+35,z+100],4.5),1);
  assert.ok(mapCamera('arctic',[0,y-31,z],[0,y+23,z])[1]<y-8);
});

test('terrain and drifting ice block fast movement and line of sight at simulation time',()=>{
  const floe=ICE_FLOES[0],time=38,pos=floePosition(floe,time);
  assert.notDeepEqual(pos,floePosition(floe,0));
  const [x,y,z]=pos;
  const start=[x-170,y+28,z],target=[x+170,y+28,z];
  assert.ok(arcticWallHit(start,target,0,time)<1);
  const moved=moveArctic(start,[400,0,0],.9,4.5,time);
  assert.ok(moved.hit&&moved.vel[0]<390&&arcticClear(moved.pos,4.5,time+.9));

  const world=makeWorld('arctic');
  world.time=time;
  const p=spawn(world,'p','P'),q=spawn(world,'q','Q');
  Object.assign(p,{pos:start,yaw:Math.PI/2,protect:0,anchored:true});
  Object.assign(q,{pos:target,protect:0,anchored:true});
  assert.equal(findLock(world.players.values(),p,undefined,time),null);
  assert.equal(laserAim(p,world.players.values(),undefined,time).wall,true);
  world.shots.push({id:9,owner:p.id,pos:start,vel:[2000,0,0],life:.5,damage:1000,missile:false});
  step(world,.2);
  assert.equal(q.hp,SHIPS[q.ship].hp);
  assert.equal(world.shots.length,0);
  assert.ok(world.events.some(e=>e.type==='wallhit'));

  const high=[-804,390,-831];
  const result=moveArctic(high,[0,-1200,0],.4,4.5);
  assert.ok(result.hit&&result.pos[1]>=arcticHeight(result.pos[0],result.pos[2])+4.5);
});

test('the Arctic scene contains finite geometry in both detail modes',()=>{
  const scene=arcticScene();
  for(const name of ['water','land','coarse','ice','bridge','markers','forest','forestCoarse','horizon']){
    const vertices=arcticVertices(scene[name]);
    assert.ok(vertices.length>0&&vertices.length%27===0&&vertices.every(Number.isFinite),name);
  }
  assert.equal(scene.floes.length,ICE_FLOES.length);
});
