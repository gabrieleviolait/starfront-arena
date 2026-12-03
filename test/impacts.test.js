import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,TICK,snapshot,SHIPS,predictWreck} from '../public/sim.js';
test('carrier impact damage consumes shield first and is cooldown limited',()=>{const w=makeWorld('carrier'),p=spawn(w,'p','P','assault');Object.assign(p,{pos:[-286.5,0,-260],vel:[-100,0,0],yaw:-Math.PI/2,pitch:0,protect:0});setInput(w,p,{throttle:1});step(w,TICK);assert.ok(p.shield<SHIPS.assault.shield);assert.equal(p.hp,SHIPS.assault.hp);const impact=snapshot(w).events.find(e=>e.type==='impact'&&e.id==='p');assert.ok(impact);assert.equal(impact.amount,SHIPS.assault.shield-p.shield);const shield=p.shield;p.vel=[-100,0,0];step(w,TICK);assert.equal(p.shield,shield);p.impactCd=0;p.shield=0;p.hp=1;p.vel=[-100,0,0];step(w,TICK);assert.ok(p.dead>0);assert.equal(p.hp,0);assert.ok(snapshot(w).events.some(e=>e.type==='kill'&&e.owner===null))});
test('spawn protection and nonphysical open-space boundaries prevent impact damage',()=>{const w=makeWorld('carrier'),p=spawn(w,'p','P','assault');Object.assign(p,{pos:[-286.5,0,-260],vel:[-100,0,0],yaw:-Math.PI/2,pitch:0,protect:1});setInput(w,p,{throttle:1});step(w,TICK);assert.equal(p.shield,SHIPS.assault.shield);const q=spawn(makeWorld(),'q','Q','assault');assert.equal(q.hp,SHIPS.assault.hp)});

test('a destroyed carrier ship descends to the deck and rests there before respawn',()=>{
  const w=makeWorld('carrier');
  const p=spawn(w,'p','P','assault');
  Object.assign(p,{pos:[-286.5,50,-200],vel:[-100,0,0],yaw:-Math.PI/2,protect:0,hp:1,shield:0});
  setInput(w,p,{throttle:1,boost:true,fire:true});
  step(w,TICK);
  const killed=snapshot(w);
  assert.ok(killed.events.some(e=>e.type==='kill'&&e.id===p.id));
  assert.equal(p.boosting,false);
  assert.ok(p.dead>3);
  const predicted=predictWreck(killed.players[0],TICK/2);
  assert.ok(predicted.pos[1]<p.pos[1]);
  assert.equal(predicted.dead,p.dead);

  let contacts=0, groundedTicks=0, respawned=false;
  for(let i=0;i<140&&!respawned;i++){
    const lastY=p.pos[1];
    step(w,TICK);
    const state=snapshot(w);
    contacts+=state.events.filter(e=>e.type==='wreckImpact').length;
    respawned=state.events.some(e=>e.type==='spawn'&&e.id===p.id);
    assert.equal(state.shots.length,0);
    if(!respawned){
      assert.ok(p.pos[1]<=lastY);
      assert.ok(p.pos[1]>-55);
      assert.equal(p.hp,0);
      if(state.players[0].wreckGrounded){
        groundedTicks++;
        assert.ok(Math.abs(p.pos[1]+54)<.1);
        assert.deepEqual(p.vel,[0,0,0]);
      }
    }
  }
  assert.equal(contacts,1);
  assert.ok(groundedTicks>=10);
  assert.ok(respawned);
  assert.equal(p.wreckGrounded,undefined);
  assert.equal(p.dead,0);
  assert.equal(p.hp,SHIPS.assault.hp);
});
