import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,step,botPassageRoute,length,sub,SHIPS} from '../public/sim.js';
import {mapCombatPassages,mapFlightClear,zoneName} from '../public/maps.js';

test('tactical passage selection validates both the approach and the entire exit path',()=>{
 const w=makeWorld('carrier'),p=spawn(w,'bot','Bot','assault',true);
 Object.assign(p,{pos:[-165,0,-200],yaw:Math.PI/2,pitch:0});
 const target=spawn(w,'target','Target','heavy');
 Object.assign(target,{pos:[200,0,-200],anchored:true,protect:100});
 const route=botPassageRoute(p,target,0);
 assert.ok(route);
 assert.ok(mapFlightClear(p.map,p.pos,route.entry,SHIPS[p.ship].radius+3));
 assert.ok(mapFlightClear(p.map,route.entry,route.exit,SHIPS[p.ship].radius+3));
 assert.ok(length(sub(route.exit,route.entry))>=28);
 assert.ok(route.exit[0]>route.entry[0]);
});
test('all covered arena candidates use real passage coordinates and open space has no forced routes',()=>{
 assert.deepEqual(mapCombatPassages('space'),[]);
 for(const map of ['carrier','city','arctic','jungle','egypt']){
  const pairs=mapCombatPassages(map);
  assert.ok(pairs.length,map);
  assert.ok(pairs.some(([a,b])=>mapFlightClear(map,a,b,SHIPS.assault.radius+3)),map);
 }
});
test('a cornered combat bot moves away from its starting corner rather than maintaining an invalid escape',()=>{
 const w=makeWorld('carrier');
 const p=spawn(w,'bot','Bot','assault',true),target=spawn(w,'enemy','Enemy','heavy');
 Object.assign(p,{pos:[-282,42,-280],yaw:-Math.PI/2,pitch:.25,vel:[-1,0,0],protect:0,wallContact:true,damageAgo:0,shield:30,skillCd:30});
 Object.assign(target,{pos:[-200,12,-220],anchored:true,vel:[0,0,0],protect:0,lockId:p.id,lockTime:1,skillCd:30});
 const start=[...p.pos];
 let best=0;
 for(let i=0;i<100&&!p.dead;i++){step(w);best=Math.max(best,length(sub(p.pos,start)));}
 assert.ok(best>35,JSON.stringify({best,pos:p.pos,zone:zoneName(p.pos),dead:p.dead}));
});
