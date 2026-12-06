import test from 'node:test';
import assert from 'node:assert/strict';
import {combatVisualEvent,advanceCombatVisuals,combatGlowVisual,engineGlowProfile,COMBAT_VFX_LIMIT} from '../public/combat-vfx.js';
import {laserMuzzleOrigins,SHIPS} from '../public/sim.js';
const p={id:'a',ship:'heavy',pos:[0,0,0],yaw:0,pitch:0,roll:0},q={...p,id:'b',pos:[20,0,0]};
const radius=ship=>SHIPS[ship]?.radius;
test('shield glow requires shield absorption or an actual barrier block and follows visible target',()=>{
 const base={type:'hit',id:'a',owner:'b',pos:[0,0,0]};
 assert.equal(combatVisualEvent({...base,shield:0},[p,q],laserMuzzleOrigins,radius).length,0);
 assert.equal(combatVisualEvent({...base,shield:4,pos:undefined},[p,q],laserMuzzleOrigins,radius).length,0);
 const fx=combatVisualEvent({...base,shield:4},[p,q],laserMuzzleOrigins,radius);
 assert.equal(fx.length,1);assert.ok(fx[0].pos[0]>0);
 const before=fx[0].pos[0];
 advanceCombatVisuals(fx,.05,[{...p,pos:[4,0,0]},q],laserMuzzleOrigins);
 assert.equal(fx[0].pos[0],before+4);
 advanceCombatVisuals(fx,.05,[q],laserMuzzleOrigins);assert.equal(fx.length,0);
 assert.equal(combatVisualEvent({...base,type:'barrierBlock'},[p,q],laserMuzzleOrigins,radius)[0].style,'barrier');
});
test('all physical laser mounts emit glow, missiles do not; visual buffer is bounded and expires',()=>{
 for(const ship of Object.keys(SHIPS)){
  const pilot={...p,ship};
  const e={type:'fire',id:'a',pos:pilot.pos};
  const fx=combatVisualEvent(e,[pilot],laserMuzzleOrigins,radius);
  assert.deepEqual(fx.map(v=>v.pos),laserMuzzleOrigins(pilot));
  assert.equal(combatVisualEvent({...e,missile:true},[pilot],laserMuzzleOrigins,radius).length,0);
 }
 const fx=Array.from({length:COMBAT_VFX_LIMIT+10},()=>combatVisualEvent({type:'kill',ship:'heavy',blast:[0,0,0]},[],laserMuzzleOrigins,radius)[0]);
 advanceCombatVisuals(fx,.01,[],laserMuzzleOrigins);assert.equal(fx.length,COMBAT_VFX_LIMIT);
 const start=combatGlowVisual(fx[0]);advanceCombatVisuals(fx,.2,[],laserMuzzleOrigins);const later=combatGlowVisual(fx[0]);
 assert.ok(later.radius>start.radius&&later.opacity<start.opacity);
 advanceCombatVisuals(fx,1,[],laserMuzzleOrigins);assert.equal(fx.length,0);
});
test('engine halo strengthens with boost and vanishes from the front',()=>{
 assert.equal(engineGlowProfile(1,1,-1).opacity,0);
 const idle=engineGlowProfile(0,0,1),boost=engineGlowProfile(1,1,1);
 assert.ok(boost.radius>idle.radius&&boost.opacity>idle.opacity);
});
