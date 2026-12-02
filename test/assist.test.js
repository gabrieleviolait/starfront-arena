import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,step,TICK,snapshot,rankPilots,ASSIST_WINDOW,makeMatch,joinMatch,stepMatch,matchSnapshot} from '../public/sim.js';
function setup(){
 const w=makeWorld();w.disableHazards=true;
 const a=spawn(w,'a','A'),b=spawn(w,'b','B'),c=spawn(w,'c','C'),v=spawn(w,'v','Victim');
 for(const [i,p] of [a,b,c,v].entries())Object.assign(p,{pos:[i===3?0:400+i*100,0,0],vel:[0,0,0],anchored:true,protect:0});
 return {w,a,b,c,v};
}
function damage(w,v,p,amount){
 w.shots.push({id:w.nextShot++,owner:p.id,pos:[v.pos[0],v.pos[1],v.pos[2]+8],vel:[0,0,-500],life:1,damage:amount,missile:false});
 step(w,TICK);
}
test('multiple contributors get exactly one assist, killer gets only kill, including shield hits',()=>{
 const {w,a,b,c,v}=setup();
 damage(w,v,a,5);damage(w,v,a,5);damage(w,v,b,5);damage(w,v,c,500);
 assert.ok(v.dead);assert.equal(c.kills,1);assert.equal(c.assists,0);
 assert.equal(a.assists,1);assert.equal(b.assists,1);assert.equal(v.assists,0);
 const state=snapshot(w);assert.equal(state.events.filter(e=>e.type==='assist').length,2);
 assert.equal(state.players.find(p=>p.id==='a').assists,1);
});
test('assist window expires, refreshed damage qualifies, protected hits do not',()=>{
 const {w,a,b,c,v}=setup();
 damage(w,v,a,5);damage(w,v,b,5);
 w.time+=ASSIST_WINDOW+.2;
 damage(w,v,b,5);v.protect=1;damage(w,v,a,5);v.protect=0;
 damage(w,v,c,500);assert.equal(a.assists,0);assert.equal(b.assists,1);assert.equal(c.kills,1);
});
test('environmental destruction awards assist without a kill',()=>{
 const {w,a,v}=setup();damage(w,v,a,5);
 w.disableHazards=false;w.hazards.objects.push({id:1,kind:'meteor',pos:[...v.pos],vel:[0,0,0],radius:10,age:3,life:20,seed:.5});
 step(w,TICK);assert.ok(v.dead);assert.equal(a.assists,1);assert.equal(a.kills,0);
 assert.ok(snapshot(w).events.some(e=>e.type==='assist'&&e.id===a.id));
});
test('ranking is based on weighted combat score and resets each round',()=>{
 assert.deepEqual(rankPilots([{id:'a',kills:2,assists:5,deaths:4},{id:'b',kills:3,assists:0,deaths:5},{id:'c',kills:2,assists:2,deaths:0}]).map(p=>p.id),['c','a','b']);
 const w=makeMatch('space',2),p=joinMatch(w,'a','A','assault','base',0);p.assists=4;
 stepMatch(w,600001);assert.equal(matchSnapshot(w,600001).match.standings.find(x=>x.id==='a').assists,4);
 stepMatch(w,w.match.endsAt+1);assert.ok(matchSnapshot(w,0).players.every(p=>p.assists===0));
});
