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

function pursuitTrial(map,start,pursuerPosition){
 const world=makeWorld(map);world.disableHazards=true;
 const bot=spawn(world,'escape-bot','Bot','assault',true);
 const pursuer=spawn(world,'pursuer','Enemy','heavy');
 Object.assign(bot,{pos:start,yaw:0,pitch:0,roll:0,vel:[0,0,-38],protect:0,hp:SHIPS.assault.hp*.6,
  shield:18,damageAgo:0,shieldCd:100,hpCd:100,skillCd:100});
 Object.assign(pursuer,{pos:pursuerPosition,yaw:0,pitch:0,roll:0,vel:[0,0,0],
  anchored:true,protect:0,lockId:bot.id,lockTime:1});
 return {world,bot};
}

test('a bot fleeing rear laser fire or a rear lock boosts and alternates lateral steering',()=>{
 for(const [map,start,pursuer] of [
  ['space',[0,0,20],[0,0,108]],
  ['carrier',[-200,-154,75],[-200,-154,145]]
 ]){
  const {world,bot}=pursuitTrial(map,start,pursuer);
  if(map==='space'){
   const attacker=world.players.get('pursuer');
   Object.assign(attacker,{yaw:Math.PI,lockId:null,lockTime:0});
   world.shots.push({id:world.nextShot++,owner:attacker.id,pos:[start[0],start[1],start[2]+10],
    vel:[0,0,-500],damage:2,life:.5,missile:false});
  }
  let boosts=0,reversals=0,previousSide=0;
  let peak=0;
  for(let tick=0;tick<60;tick++){
   step(world);
   assert.ok(!bot.wallContact&&!bot.dead,map);
   if(bot.boosting)boosts++;
   peak=Math.max(peak,length(bot.vel));
   const lateral=Math.sin(bot.yaw);
   if(Math.abs(lateral)>.075){
    const side=Math.sign(lateral);
    if(previousSide&&previousSide!==side)reversals++;
    previousSide=side;
   }
  }
  assert.ok(boosts>=30,map+' boost ticks '+boosts);
  assert.ok(reversals>=2,map+' lateral reversals '+reversals);
  assert.ok(peak>SHIPS.assault.speed*1.35,map+' peak speed '+peak);
  assert.ok(start[2]-bot.pos[2]>200,map+' escape progress');
  if(map==='space'){
   assert.equal(world.players.get('pursuer').lockTime,0); // target memory does not imply firing readiness
   assert.ok(world.events.some(event=>event.type==='hit'&&event.id===bot.id));
  }
 }
});

test('a fleeing bot boosts through an open Leviathan corridor and releases before turning',()=>{
 const {world,bot}=pursuitTrial('carrier',[-200,0,70],[-200,0,150]);
 let boosted=false,slowedForTurn=false,arrived=false;
 for(let tick=0;tick<100&&!arrived;tick++){
  step(world);
  assert.ok(!bot.wallContact&&!bot.dead);
  const zone=zoneName(bot.pos);
  if(zone==='Tunnel babordo'&&bot.boosting)boosted=true;
  if(boosted&&zone==='Hangar Alpha'&&!bot.boosting&&Math.sin(bot.yaw)>.5)slowedForTurn=true;
  arrived=zone==='Tunnel trasversale';
 }
 assert.ok(boosted&&slowedForTurn&&arrived);
});

test('critically damaged Leviathan bot spends remaining booster reserve instead of cruising under rear pressure',()=>{
 const {world,bot}=pursuitTrial('carrier',[-200,-154,75],[-200,-154,145]);
 bot.hp=SHIPS.assault.hp*.35;bot.energy=11;
 let boosted=false;
 for(let tick=0;tick<18&&!bot.dead;tick++){
  step(world);boosted||=bot.boosting;
  assert.ok(!bot.wallContact);
 }
 assert.ok(boosted,'emergency reserve should be usable on a safe corridor');
 assert.ok(!bot.dead);
});
