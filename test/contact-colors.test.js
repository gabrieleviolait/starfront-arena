import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTACT_COLORS,contactState,hudContactState,missileReady,missileLocked} from '../public/contact-colors.js';
const me={id:'me',pos:[0,0,0],yaw:0,pitch:0,roll:0,lockId:'a',lockTime:1,missileCd:0};
const a={id:'a',pos:[0,0,-100],yaw:0,pitch:0,roll:0};
const tail={id:'tail',pos:[0,0,90],yaw:0,pitch:0,roll:0};
test('forward HUD reserves red for a completed missile lock, including cooldown',()=>{
 assert.equal(hudContactState(me,a),'ready');assert.ok(missileReady(me,a));
 for(const state of [{lockTime:.99},{stopped:true},{dead:1},{lockId:'other'}]){
  assert.equal(hudContactState({...me,...state},a),'enemy');
 }
 assert.equal(hudContactState({...me,missileCd:.1},a),'ready');
 assert.ok(missileLocked({...me,missileCd:.1},a));
 assert.ok(!missileReady({...me,missileCd:.1},a));
 assert.equal(hudContactState(me,{...a,protect:1}),'enemy');
 assert.equal(hudContactState(me,{...a,dead:1}),'enemy');
 assert.equal(hudContactState(me,tail),'enemy');
 assert.equal(hudContactState(me,{...tail,lockId:'me',lockTime:.5}),'enemy');
});
test('radar and rear view retain red for threats and green for allies',()=>{
 assert.equal(contactState(me,tail),'threat');
 assert.equal(hudContactState(me,tail,true),'threat');
 assert.equal(contactState(me,a),'enemy');
 assert.equal(hudContactState(me,a,true),'enemy');
 const ally={...a,team:'blue',lockId:'me',lockTime:1};
 assert.equal(hudContactState({...me,team:'blue'},ally),'ally');
 assert.equal(contactState({...me,team:'blue'},ally),'ally');
 assert.equal(CONTACT_COLORS.ready,CONTACT_COLORS.threat);
});
