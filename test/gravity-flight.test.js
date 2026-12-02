import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,drive,neutral,length,basis,gravitySpeedFactor,hasAtmosphericFlight,CLIMB_LOSS,DIVE_GAIN} from '../public/sim.js';
import {mapFlightClear} from '../public/maps.js';
const earth=['city','arctic','jungle','egypt'];
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b);
test('gravity affects only terrestrial maps and depends on actual forward inclination',()=>{
 for(const map of [...earth,'space','carrier']){
  assert.equal(hasAtmosphericFlight(map),earth.includes(map));
  for(let n=-90;n<=90;n++){
   const y=basis(.3,n*Math.PI/180,.7).f[1],f=gravitySpeedFactor(map,y);
   close(f,earth.includes(map)?1-y*(y>=0?CLIMB_LOSS:DIVE_GAIN):1);
   close(f,gravitySpeedFactor(map,basis(0,Math.PI-n*Math.PI/180).f[1]));
  }
  close(gravitySpeedFactor(map,0),1);
 }
});
function measure(map,ship,pitch,boost=false,throttle=1,dt=.05){
 const p=spawn(makeWorld(map),'p','P',ship);
 const origin=[...p.pos],s=SHIPS[ship];
 Object.assign(p,{yaw:0,pitch,roll:0,bank:0,vel:[0,0,0],boostBlend:boost?1:0});
 // Reuse a verified local clear volume to measure speed equilibrium without
 // reaching terrain or ceiling during long vertical runs.
 const f=basis(0,pitch).f,delta=(boost?s.boost:s.speed)*1.3*dt;
 assert.ok(mapFlightClear(map,origin,origin.map((v,k)=>v+f[k]*delta),s.radius));
 for(let i=0;i<Math.round(3/dt);i++){
  p.pos=[...origin];drive(p,{...neutral(),throttle,boost},dt);
  assert.ok(!p.wallContact);
 }
 return length(p.vel);
}
test('all seven classes retain horizontal speed, climb slower and dive faster with or without boost',()=>{
 for(const ship of Object.keys(SHIPS))for(const boost of [false,true]){
  const nominal=SHIPS[ship][boost?'boost':'speed'];
  const level=measure('city',ship,0,boost),up=measure('city',ship,Math.PI/2,boost),down=measure('city',ship,-Math.PI/2,boost);
  close(level,nominal,.3);close(up,nominal*.75,.3);close(down,nominal*1.3,.3);
  close(measure('space',ship,Math.PI/2,boost),nominal,.3);
  close(measure('space',ship,-Math.PI/2,boost),nominal,.3);
 }
});
test('braking in a dive does not immediately jump to the higher gravity equilibrium; stopped remains stationary',()=>{
 const p=spawn(makeWorld('city'),'p','P','assault'),s=SHIPS[p.ship];
 Object.assign(p,{pitch:-Math.PI/2,yaw:0,roll:0,bank:0,vel:[0,-s.minSpeed,0]});
 drive(p,{...neutral(),throttle:-1},1/120);
 assert.ok(length(p.vel)>s.minSpeed&&length(p.vel)<s.minSpeed*1.1);
 Object.assign(p,{stopped:true,vel:[0,0,0]});
 const pos=[...p.pos];for(let i=0;i<20;i++)drive(p,neutral(),.05);
 assert.deepEqual(p.pos,pos);assert.deepEqual(p.vel,[0,0,0]);
});
