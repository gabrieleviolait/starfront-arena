import test from 'node:test';import assert from 'node:assert/strict';import {makeWorld,spawn,setInput,step,snapshot,cleanInput,SHIPS,ATTACK_RANGES,LASER_SPEED,ARENA,length,TICK,REPAIR_HP,REPAIR_SHIELD,makeMatch,joinMatch,stepMatch,matchSnapshot,laserAim,findLock,add,sub,mul,unit,isRolling,shipRoll} from '../public/sim.js';
test('input validation and ship whitelist',()=>{let w=makeWorld(),p=spawn(w,'a','<Pilot>','constructor');assert.equal(p.ship,'assault');assert.equal(p.name,'Pilot');assert.equal(cleanInput({yaw:99,pitch:NaN,fire:'yes'}).yaw,1);assert.equal(cleanInput({pitch:NaN}).pitch,0);assert.equal(cleanInput({fire:'yes'}).fire,false)});
test('authoritative projectile damage, kills, respawn',()=>{const w=makeWorld(),a=spawn(w,'a','A','assault'),b=spawn(w,'b','B','interceptor');Object.assign(a,{pos:[0,0,0],yaw:0,anchored:true,protect:0});Object.assign(b,{pos:[0,0,-45],yaw:0,anchored:true,protect:0,hp:1,shield:0,damageAgo:0});setInput(w,a,{fire:true,throttle:-.47});for(let i=0;i<10;i++)step(w,TICK);assert.equal(a.kills,1);assert.equal(b.deaths,1);assert.ok(b.dead>0);assert.equal(snapshot(w).events.find(e=>e.type==='hit').amount,1);for(let i=0;i<70;i++)step(w,TICK);assert.equal(b.hp,SHIPS.interceptor.hp);assert.equal(b.dead,0);assert.ok(b.protect>0)});
test('missile hit reports the amount actually removed from shield and hull',()=>{
  const w=makeWorld(),a=spawn(w,'a','A','assault'),b=spawn(w,'b','B');
  Object.assign(a,{pos:[0,0,0],yaw:0,anchored:true,protect:0});
  Object.assign(b,{pos:[0,0,-45],yaw:0,anchored:true,protect:0,shield:8,hp:3,damageAgo:0});
  for(let i=0;i<32;i++){
    setInput(w,a,{missile:true});
    step(w,TICK);
  }
  const impact=snapshot(w).events.find(e=>e.type==='hit');
  assert.equal(impact?.missile,true);
  assert.equal(impact.owner,a.id);
  assert.equal(impact.damage,SHIPS.assault.missileDamage/2);
  assert.equal(impact.shield,8);
  assert.equal(impact.amount,11);
});

test('roll turns once, waits five seconds and requires a fresh press',()=>{
  const w=makeWorld(),p=spawn(w,'a','A');
  w.disableHazards=true;
  Object.assign(p,{pos:[0,0,0],vel:[0,0,-24],yaw:0});
  const roll={evasiveRoll:true};
  assert.equal(cleanInput({evasiveRoll:1}).evasiveRoll,false);
  setInput(w,p,roll);
  setInput(w,p,{});
  step(w,TICK);
  assert.equal(p.rollCd,5);
  assert.equal(isRolling(p),true);
  for(let n=0;n<6;n++)step(w,TICK);
  assert.ok(Math.abs(shipRoll(p)-Math.PI)<1e-8);
  assert.equal(p.yaw,0);
  setInput(w,p,roll);
  for(let n=0;n<6;n++)step(w,TICK);
  assert.equal(isRolling(p),false);
  assert.equal(shipRoll(p),0);
  for(let n=12;n<100;n++){
    setInput(w,p,roll);
    step(w,TICK);
  }
  assert.equal(p.rollCd,0);
  setInput(w,p,roll);
  step(w,TICK);
  assert.equal(p.rollCd,0);
  setInput(w,p,{});
  setInput(w,p,roll);
  step(w,TICK);
  assert.equal(p.rollCd,5);
});

test('roll breaks inbound missile locks immediately and laser damage still applies',()=>{
  const w=makeWorld(),p=spawn(w,'a','A');
  w.disableHazards=true;
  Object.assign(p,{pos:[0,0,0],vel:[0,0,-24],yaw:0,protect:0,damageAgo:0});
  const incoming=(id,missile,z)=>({id,owner:'b',pos:[0,0,z],vel:[0,0,100],speed:100,life:5,damage:12,missile,target:missile?p.id:null});
  const missile=incoming(1,true,-6);
  w.shots.push(missile,incoming(2,false,-6));
  setInput(w,p,{evasiveRoll:true});
  step(w,TICK);
  assert.equal(p.shield,SHIPS.assault.shield-12);
  const state=snapshot(w);
  assert.deepEqual(state.events.filter(e=>e.type==='evade'),[{type:'evade',id:p.id}]);
  assert.equal(state.shots.find(s=>s.id===missile.id).target,null);
  for(let n=0;n<12;n++)step(w,TICK);
  assert.equal(isRolling(p),false);
  missile.pos=[0,0,p.pos[2]-6];
  w.shots.push(incoming(3,true,p.pos[2]-6));
  step(w,TICK);
  assert.equal(p.shield,SHIPS.assault.shield-24);
  assert.deepEqual(w.shots.map(s=>s.id),[missile.id]);
});

test('laser reticle follows the fired bolt and clips against carrier walls',()=>{
  const w=makeWorld(),p=spawn(w,'a','A');
  Object.assign(p,{pos:[0,0,0],yaw:.4,pitch:.2,roll:.3,anchored:true});
  setInput(w,p,{fire:true});
  step(w,TICK);
  const shot=w.shots[0], direction=unit(shot.vel);
  const target=spawn(w,'b','B');
  Object.assign(target,{pos:add(shot.pos,mul(direction,40)),protect:0});
  const aim=laserAim(p,w.players.values());
  assert.equal(aim.target,target);
  assert.ok(length(sub(aim.pos,add(target.pos,mul(direction,-SHIPS[target.ship].radius))))<1e-8);
  target.protect=1;
  assert.equal(laserAim(p,w.players.values()).target,null);

  const carrier=makeWorld('carrier'),pilot=spawn(carrier,'a','A'),behindWall=spawn(carrier,'b','B');
  Object.assign(pilot,{pos:[0,0,0],yaw:0,pitch:0,roll:0});
  Object.assign(behindWall,{pos:[0,0,-200],protect:0});
  const blocked=laserAim(pilot,carrier.players.values());
  assert.equal(blocked.wall,true);
  assert.equal(blocked.target,null);
  assert.ok(Math.abs(blocked.pos[2]+80)<1e-8);

  pilot.pos=[-200,0,-289.5];
  const blockedMuzzle=laserAim(pilot,carrier.players.values());
  assert.equal(blockedMuzzle.wall,true);
  assert.equal(blockedMuzzle.pos[2],-290);
});

test('class attack ranges govern the lock threshold and the exact distance a laser can cover',()=>{
  const w=makeWorld(),p=spawn(w,'a','A','assault'),target=spawn(w,'b','B');
  Object.assign(p,{pos:[0,0,0],yaw:0,anchored:true,protect:0});
  Object.assign(target,{anchored:true,protect:0});
  for(const ship of Object.keys(SHIPS)){
    p.ship=ship;
    const range=ATTACK_RANGES[ship];
    assert.ok(range.laser>=477&&range.missile>=575&&range.missile>range.laser);
    const sight=laserAim(p,[p]);
    assert.ok(Math.abs(length(sub(sight.pos,sight.origin))-range.laser)<1e-8);
    target.pos=[0,0,-range.missile];
    assert.equal(findLock([p,target],p),target);
    target.pos=[0,0,-range.missile-1];
    assert.equal(findLock([p,target],p),null);
  }

  p.ship='assault';
  const range=ATTACK_RANGES.assault.laser, origin=laserAim(p,[p]).origin;
  for(const extra of [-4,6]){
    p.cd=0;
    target.pos=add(origin,[0,0,-range-extra]);
    setInput(w,p,{fire:true});
    step(w,TICK);
    assert.ok(Math.abs(length(w.shots[0].vel)-LASER_SPEED)<1e-8);
    setInput(w,p,{});
    for(let i=0;i<Math.ceil(range/LASER_SPEED/TICK);i++)step(w,TICK);
    const impacts=snapshot(w).events.filter(e=>e.type==='hit');
    assert.equal(impacts.length,extra<0?1:0);
  }
});

test('fast laser hits a ship crossing the beam between two simulation ticks',()=>{
  const w=makeWorld(),p=spawn(w,'a','A'),b=spawn(w,'b','B','interceptor');
  Object.assign(p,{pos:[0,0,0],yaw:0,anchored:true,protect:0});
  Object.assign(b,{pos:[-4.75,0,-12.5],yaw:Math.PI/2,vel:[190,0,0],boostBlend:1,protect:0,damageAgo:0});
  w.shots.push({id:1,owner:p.id,pos:[0,0,0],vel:[0,0,-LASER_SPEED],life:1,damage:13,missile:false});
  setInput(w,b,{throttle:1,boost:true});
  step(w,TICK);
  assert.ok(b.pos[0]>SHIPS.interceptor.radius);
  assert.equal(snapshot(w).events.find(e=>e.type==='hit')?.amount,13);
});

test('paired missiles intercept a boosted crossing or turning fighter beyond the old lock range',()=>{
  for(const [distance,yaw,turn] of [[340,Math.PI/2,0],[320,0,.8]]){
    const w=makeWorld();
    w.disableHazards=true;
    const p=spawn(w,'a','A','assault'),target=spawn(w,'b','B','interceptor');
    Object.assign(p,{pos:[0,0,0],yaw:0,vel:[0,0,0],anchored:true,protect:0,lockId:target.id,lockTime:1});
    Object.assign(target,{pos:[0,0,-distance],yaw,vel:[190*Math.sin(yaw),0,-190*Math.cos(yaw)],boostBlend:1,protect:0,damageAgo:0});
    setInput(w,p,{missile:true});
    setInput(w,target,{throttle:1,boost:true});
    step(w,TICK);
    assert.equal(w.shots.length,2);
    assert.ok(w.shots[0].pos[0]<0&&w.shots[1].pos[0]>0);
    assert.ok(w.shots.every(s=>s.target===target.id));
    assert.equal(snapshot(w).events.filter(e=>e.type==='fire').length,1);

    setInput(w,p,{});
    const impacts=[];
    for(let j=1;j<60;j++){
      setInput(w,target,{throttle:1,boost:true,yaw:j>4?turn:0});
      step(w,TICK);
      impacts.push(...snapshot(w).events.filter(e=>e.type==='hit'));
    }
    assert.equal(impacts.length,2);
    assert.ok(impacts.every(e=>e.missile&&e.id===target.id));
    assert.equal(impacts.reduce((sum,e)=>sum+e.amount,0),SHIPS.assault.missileDamage);
  }
});

test('missiles reach a Viper flying away on boost from the longest lock range',()=>{
  const w=makeWorld();
  w.disableHazards=true;
  const p=spawn(w,'a','A','raptor'),target=spawn(w,'b','B','interceptor');
  const range=ATTACK_RANGES[p.ship].missile, speed=SHIPS[target.ship].boost;
  Object.assign(p,{pos:[0,0,500],yaw:0,pitch:0,anchored:true,protect:0,lockId:target.id,lockTime:1});
  Object.assign(target,{pos:[0,0,500-range],yaw:0,pitch:0,vel:[0,0,-speed],boostBlend:1,protect:0,damageAgo:0});

  for(let i=0;i<160;i++){
    setInput(w,p,{missile:i===0});
    setInput(w,target,{throttle:1,boost:true});
    step(w,TICK);
  }

  const hits=snapshot(w).events.filter(e=>e.type==='hit'&&e.missile&&e.id===target.id);
  assert.equal(hits.length,2);
  assert.equal(hits.reduce((sum,e)=>sum+e.amount,0),SHIPS[p.ship].missileDamage);
});

test('boundaries, boost energy, snapshots',()=>{const w=makeWorld(),p=spawn(w,'a','A');p.pos=[ARENA-1,0,0];p.yaw=Math.PI/2;for(let i=0;i<100;i++){setInput(w,p,{throttle:1,boost:true});step(w,TICK)}assert.ok(Math.hypot(p.pos[0],p.pos[2])<=ARENA+1e-8);assert.ok(p.energy>=0&&p.energy<=100);assert.equal(snapshot(w).players.length,1);assert.ok(!('input'in snapshot(w).players[0]))});

test('missile requires continuous lock and follows assigned target',()=>{const w=makeWorld(),a=spawn(w,'a','A','assault'),b=spawn(w,'b','B','assault');Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,protect:0});Object.assign(b,{pos:[0,0,-140],yaw:0,pitch:0,protect:0});function tick(n,missile=true){for(let i=0;i<n;i++){setInput(w,a,{throttle:-.47,missile});setInput(w,b,{throttle:-.47});step(w,TICK)}}tick(5);assert.equal(w.shots.length,0);assert.ok(a.lockTime>0&&a.lockTime<1);b.pos=[140,0,0];tick(1);assert.equal(a.lockTime,0);assert.equal(a.lockId,null);b.pos=[0,0,-140];tick(5);assert.equal(w.shots.length,0);tick(12);const shot=w.shots.find(x=>x.missile);assert.ok(shot);assert.equal(shot.target,'b');assert.ok(a.missileCd>0);const speed=length(shot.vel);b.pos=[25,0,-140];tick(1,false);// A sharp terminal correction can temporarily reduce speed.
assert.ok(length(shot.vel)>=132&&length(shot.vel)<=300);assert.ok(shot.vel[0]>0);assert.equal(snapshot(w).shots.find(x=>x.id===shot.id).target,'b')});

test('manual recovery: separate cooldowns, no overheal, no held-key repeats',()=>{const w=makeWorld(),p=spawn(w,'a','A','assault');const tick=(input={},n=1)=>{for(let j=0;j<n;j++){setInput(w,p,{throttle:-.32/.68,...input});step(w,TICK)}};tick({repairHp:true,repairShield:true});assert.equal(p.hpCd,0);assert.equal(p.shieldCd,0);tick();p.hp=35;p.shield=10;p.damageAgo=0;tick({repairHp:true,repairShield:true});assert.equal(p.hp,64);assert.equal(p.shield,10+Math.round(SHIPS.assault.shield*REPAIR_SHIELD));assert.equal(p.hpCd,27);assert.equal(p.shieldCd,18);assert.equal(snapshot(w).events.filter(x=>x.type==='repair').length,2);tick();tick({repairHp:true,repairShield:true});assert.equal(p.hp,64);assert.equal(p.shield,10+Math.round(SHIPS.assault.shield*REPAIR_SHIELD));tick({repairHp:true,repairShield:true},610);assert.equal(p.hp,64);assert.equal(p.hpCd,0);tick();p.hp=110;p.shield=80;p.damageAgo=0;tick({repairHp:true,repairShield:true});assert.equal(p.hp,115);assert.equal(p.shield,SHIPS.assault.shield);assert.equal(p.hpCd,27);assert.equal(p.shieldCd,18);const state=snapshot(w).players[0];assert.equal(state.hpCd,27);assert.equal(state.shieldCd,18);assert.equal(cleanInput({repairHp:1,repairShield:'true'}).repairHp,false);assert.equal(cleanInput({repairShield:'true'}).repairShield,false)});
test('boost lasts ten seconds, then overheats for three seconds despite key cycling',()=>{const w=makeWorld(),p=spawn(w,'a','A','interceptor');Object.assign(p,{pos:[0,0,0],yaw:0,vel:[0,0,0]});const tick=(input,n)=>{for(let j=0;j<n;j++){setInput(w,p,input);step(w,TICK)}};tick({boost:true},20);assert.ok(length(p.vel)>SHIPS.interceptor.speed);assert.ok(p.energy<100);const ticksToOverheat=10/TICK;tick({boost:true},ticksToOverheat-21);assert.equal(p.boosting,true);assert.equal(p.boostOverheat,0);tick({boost:true},1);assert.equal(p.boostOverheat,3);assert.equal(p.energy,0);assert.equal(p.boosting,false);assert.equal(snapshot(w).players[0].boostOverheat,3);for(let i=0;i<60;i++){tick({boost:i%2===0},1);assert.equal(p.boosting,false)}assert.equal(p.boostOverheat,0);assert.ok(Math.abs(p.energy-60)<1e-6);tick({boost:true},1);assert.equal(p.boosting,true);assert.ok(p.energy<60);tick({},1);assert.equal(p.boostOverheat,0);assert.ok(p.energy>58);p.dead=.01;step(w,TICK);assert.equal(p.boostOverheat,0);assert.equal(p.energy,100)});

test('private training keeps its own six bots and starts the next match at 0/0',()=>{
  const training=makeMatch('carrier',7);
  const player=joinMatch(training,'local','Private pilot','raptor','woodland',100);
  const otherTraining=makeMatch('space',7);
  joinMatch(otherTraining,'local','Other pilot','sentinel','base',300);
  assert.equal(training.players.size,7);
  assert.equal([...training.players.values()].filter(p=>p.bot).length,6);
  player.kills=2;
  stepMatch(training,600099);
  assert.equal(matchSnapshot(training,600099).match.phase,'playing');
  stepMatch(training,600100);
  assert.equal(matchSnapshot(training,600100).match.standings[0].kills,2);
  assert.equal(matchSnapshot(otherTraining,600100).match.remainingMs,200);
  stepMatch(training,610100);
  const restarted=matchSnapshot(training,610100);
  assert.equal(restarted.match.round,2);
  assert.equal(restarted.players.length,7);
  assert.ok(restarted.players.every(p=>p.kills===0&&p.deaths===0));
  assert.equal(restarted.map,'carrier');
  assert.equal(restarted.players.find(p=>p.id==='local').livery,'woodland');
});
