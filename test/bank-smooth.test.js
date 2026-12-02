import test from 'node:test';
import assert from 'node:assert/strict';
import {bankResponse,bankHull,MAX_BANK,makeWorld,spawn,updateBank,neutral,SHIPS} from '../public/sim.js';

test('bank starts gently, reverses with continuous velocity and settles without overshoot',()=>{
 let s={bank:0,bankRate:0};
 const dt=1/120;
 s=bankResponse(s.bank,s.bankRate,1,dt);
 assert.ok(s.bank<.002&&s.bankRate>0);
 for(let i=0;i<60;i++)s=bankResponse(s.bank,s.bankRate,1,dt);
 const before=s;
 s=bankResponse(s.bank,s.bankRate,-1,dt);
 assert.ok(Math.abs(s.bank-before.bank)<.025);
 assert.ok(Math.abs(s.bankRate-before.bankRate)<.7);
 for(let i=0;i<360;i++){s=bankResponse(s.bank,s.bankRate,-1,dt);assert.ok(Math.abs(s.bank)<=1);}
 assert.equal(s.bank,-1);assert.equal(s.bankRate,0);
 for(let i=0;i<360;i++)s=bankResponse(s.bank,s.bankRate,0,dt);
 assert.equal(s.bank,0);assert.equal(s.bankRate,0);
});
test('bank response is independent of frame rate before settling',()=>{
 let a={bank:0,bankRate:0},b={...a};
 for(let i=0;i<30;i++)a=bankResponse(a.bank,a.bankRate,1,1/60);
 for(let i=0;i<60;i++)b=bankResponse(b.bank,b.bankRate,1,1/120);
 assert.ok(Math.abs(a.bank-b.bank)<1e-10);
 assert.ok(Math.abs(a.bankRate-b.bankRate)<1e-10);
});
test('manual roll progresses smoothly and collision hull changes continuously',()=>{
 const p=spawn(makeWorld(),'p','P','assault');
 Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0,bank:0,bankRate:0});
 let last=p.roll,previous=bankHull(p).radius;
 for(let i=0;i<120;i++){
  updateBank(p,{...neutral(),bank:1},1/120);
  assert.ok(p.roll<=last+1e-9&&Math.abs(p.roll-last)<.035);
  const h=bankHull(p);
  assert.ok(Math.abs(h.radius-previous)<.22);
  last=p.roll;previous=h.radius;
 }
 assert.ok(p.roll<-MAX_BANK*.97);
 assert.ok(Math.abs(previous-SHIPS.assault.radius*.64)<1e-8);
});
