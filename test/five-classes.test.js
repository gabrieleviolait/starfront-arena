import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,snapshot,setInput,step,TICK} from '../public/sim.js';
import {PROFILES,radarValues} from '../public/ship-radar.js';
import {LASER_MUZZLES} from '../public/laser-mounts.js';
test('eight distinct classes with strike and shield specialties',()=>{assert.equal(Object.keys(SHIPS).length,8);const r=SHIPS.raptor,s=SHIPS.sentinel;for(const [k,v] of Object.entries(SHIPS)){assert.ok(PROFILES[k]);assert.equal(radarValues(k).length,6);if(k!=='raptor')assert.ok(r.missileDamage>v.missileDamage);if(k==='turtle')continue;if(k!=='raptor'&&k!=='heavy'){assert.ok(r.damage>v.damage);assert.ok(r.damage/r.rate>v.damage/v.rate)}if(k==='heavy')assert.equal(s.shield,v.shield);else if(k!=='sentinel')assert.ok(s.shield>v.shield)}assert.ok(s.hp<SHIPS.heavy.hp);assert.ok(r.hp+r.shield<SHIPS.assault.hp+SHIPS.assault.shield);const w=makeWorld();for(const k of Object.keys(SHIPS)){const p=spawn(w,k,k,k);assert.equal(p.ship,k);assert.equal(p.hp,SHIPS[k].hp);assert.equal(p.shield,SHIPS[k].shield)}assert.equal(snapshot(w).players.length,8)});
test('the tuned laser cadence holds under sustained fire at 20 Hz',()=>{
  const oldInterval={interceptor:.14,assault:.23,heavy:.35,sentinel:.30,falcon:.22};
  for(const [ship,interval] of Object.entries(oldInterval)){
    const w=makeWorld(),p=spawn(w,'a','A',ship);
    Object.assign(p,{pos:[0,0,0],yaw:0,anchored:true});
    w.disableHazards=true;
    const duration=30;
    for(let i=0;i<=duration/TICK;i++){
      setInput(w,p,{fire:true});
      step(w,TICK);
    }
    const salvosPerSecond=(w.nextShot-1)/LASER_MUZZLES[ship].length/duration;
    const gain=salvosPerSecond*interval-1;
    assert.ok(gain>.04&&gain<(ship==='falcon'?.18:.12),ship+' gain '+gain);
    assert.ok(Math.abs(salvosPerSecond-1/SHIPS[ship].rate)<=2/duration,ship);
  }
});

test('Raptor authoritative laser uses class damage',()=>{const w=makeWorld(),p=spawn(w,'a','A','raptor');Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,protect:0});setInput(w,p,{fire:true,throttle:-1});step(w,TICK);assert.equal(w.shots.length,2);assert.ok(w.shots.every(s=>s.damage===19.5));assert.equal(w.shots.reduce((sum,s)=>sum+s.damage,0),SHIPS.raptor.damage)});

test('Raptor shoots faster than Turtle and leads guided missile damage',()=>{const {interceptor:v,assault:a,heavy:h,raptor:r,sentinel:s}=SHIPS;const dps=x=>x.damage/x.rate;assert.equal(r.damage,39);assert.equal(r.rate,.27);assert.ok(r.damage<SHIPS.turtle.damage&&r.rate<SHIPS.turtle.rate);assert.ok(dps(r)<dps(SHIPS.turtle));assert.ok(r.missileDamage>SHIPS.turtle.missileDamage);assert.ok(v.speed>a.speed&&v.turn>a.turn);assert.ok(h.hp>Math.max(v.hp,a.hp,r.hp,s.hp));assert.equal(s.shield,h.shield);assert.ok(r.hp+r.shield<a.hp+a.shield)});

test('Falcon and Sentinel retain distinct roles',()=>{const {interceptor:v,assault:a,heavy:h,sentinel:s,falcon:f}=SHIPS;assert.ok(v.speed>f.speed&&f.speed>a.speed);assert.ok(v.turn>f.turn&&f.turn>a.turn);assert.ok(f.hp>v.hp&&f.hp<a.hp);assert.ok(s.speed>h.speed&&s.boost>h.boost&&s.turn>h.turn);assert.equal(s.shield,h.shield);assert.ok(s.speed>=68&&s.boost>=135&&s.turn>=1.5)});

test('Titan and Sentinel reinforced hulls and shields match spawn and radar',()=>{const w=makeWorld();for(const [ship,hp,shield] of [['heavy',200,185],['sentinel',135,185]]){assert.equal(SHIPS[ship].hp,hp);assert.equal(SHIPS[ship].shield,shield);const p=spawn(w,ship,ship,ship);assert.equal(p.hp,hp);assert.equal(p.shield,shield);assert.equal(radarValues(ship)[4].value,hp);assert.equal(radarValues(ship)[5].value,shield)}assert.ok(SHIPS.sentinel.turn>SHIPS.heavy.turn);assert.ok(SHIPS.heavy.hp+SHIPS.heavy.shield>SHIPS.sentinel.hp+SHIPS.sentinel.shield)});

test('Viper has 70 hull and 50 shield while retaining its interceptor speed',()=>{const v=SHIPS.interceptor;assert.equal(v.hp,70);assert.equal(v.shield,50);assert.equal(v.speed,106);assert.equal(v.boost,197);assert.equal(v.damage,15);assert.equal(v.rate,.13);});

test('Viper remains fastest, Falcon closes the gap, Raven gains shield',()=>{const v=SHIPS.interceptor,f=SHIPS.falcon,a=SHIPS.assault;assert.deepEqual([v.speed,v.boost,f.speed,f.boost,a.shield],[106,197,102,191,105]);assert.ok(v.speed>f.speed&&v.boost>f.boost&&v.turn>f.turn);assert.equal(v.speed,Math.max(...Object.values(SHIPS).map(s=>s.speed)));assert.equal(v.boost,Math.max(...Object.values(SHIPS).map(s=>s.boost)));const p=spawn(makeWorld(),'r','Raven','assault');assert.equal(p.shield,105);assert.equal(radarValues('assault')[5].value,105);assert.equal(radarValues('falcon')[0].value,102);assert.equal(radarValues('interceptor')[1].value,197)});

test('Falcon has exactly 90 theoretical laser DPS with unchanged per-shot and missile damage',()=>{const f=SHIPS.falcon;assert.equal(f.damage,17);assert.equal(f.missileDamage,44);assert.ok(Math.abs(f.damage/f.rate-90)<1e-10);assert.ok(Math.abs(radarValues('falcon')[3].value-90)<1e-10)});

test('all eight classes retain their current maximum speed and shield values',()=>{
 const expected={interceptor:[106,197,50],assault:[86,160,105],heavy:[62,117,185],raptor:[84,159,85],sentinel:[78,144,185],falcon:[102,191,85],renegade:[82,157,90],turtle:[48,89,260]};
 for(const [id,values] of Object.entries(expected)){
  const s=SHIPS[id];assert.deepEqual([s.speed,s.boost,s.shield],values);
  assert.equal(spawn(makeWorld(),'p','P',id).shield,s.shield);
 }
});
