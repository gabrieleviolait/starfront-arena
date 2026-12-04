import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFreeFlight,setInput,step,snapshot,SHIPS} from '../public/sim.js';
import {MAPS} from '../public/maps.js';
test('local free flight supports every map, with one pilot and no match lifecycle',()=>{
 for(const map of Object.keys(MAPS)){
  const w=makeFreeFlight(map,'local','Pilot','assault','base');
  assert.equal(w.map,map);assert.equal(w.players.size,1);assert.equal(w.match,undefined);
  const p=w.players.get('local');assert.equal(p.bot,false);assert.equal(p.chaoz,false);
  w.time=36000;
  for(let i=0;i<20;i++){setInput(w,p,{throttle:1,boost:true});step(w);}
  assert.equal(w.players.size,1);assert.equal(w.match,undefined);assert.equal(snapshot(w).match,undefined);
  assert.equal(p.hp,SHIPS.assault.hp);assert.equal(p.dead,0);assert.ok(w.time>36000);
 }
});
test('ambient meteor impacts do not kill the explorer',()=>{
 const w=makeFreeFlight('space','local','Pilot','assault','base'),p=w.players.get('local');
 Object.assign(p,{pos:[0,0,0],anchored:true,protect:0});
 w.hazards.objects.push({id:1,kind:'meteor',pos:[0,0,0],vel:[0,0,0],radius:10,age:3,life:5,seed:1});
 step(w);assert.equal(p.dead,0);assert.equal(p.hp,SHIPS.assault.hp);
});
