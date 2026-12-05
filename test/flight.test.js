import test from 'node:test';
import assert from 'node:assert/strict';
import {SPACE_RADIUS,SPACE_ALTITUDE,altitudeLimits,moveSpace,clearPosition} from '../public/maps.js';
import {makeWorld,spawn,drive,neutral,SHIPS,basis,cross,sub,dot,length,add,mul,weaponOrigin,laserMuzzleOrigins,laserAim,shipRoll} from '../public/sim.js';
import {mouseAxes,smoothAxes} from '../public/flight-controls.js';
import {laserSightCenter,laserSightStatus} from '../public/laser-sight.js';
test('expanded arena and local altitude limits',()=>{
 assert.equal(SPACE_RADIUS,1500);
 assert.equal(SPACE_ALTITUDE,550);
 assert.equal(moveSpace([890,340,0],[190,190,20],1,4.5).hit,false);
 const m=moveSpace([1490,540,0],[190,190,20],1,4.5);
 assert.ok(m.hit);
 assert.ok(Math.abs(Math.hypot(m.pos[0],m.pos[2])-1495.5)<1e-8);
 assert.equal(m.pos[1],545.5);
 assert.equal(m.vel[1],0);
 assert.deepEqual(altitudeLimits('space',[0,0,0],4.5),[-545.5,545.5]);
 assert.deepEqual(altitudeLimits('carrier',[-200,0,-200],4.5),[-50.5,50.5]);
 assert.deepEqual(altitudeLimits('carrier',[50,0,-200],4.5),[-27.5,27.5]);
 assert.deepEqual(altitudeLimits('carrier',[60,150,0],4.5),[98.5,199.5]);
 assert.deepEqual(altitudeLimits('carrier',[60,0,0],4.5),[-60.5,60.5]);
 assert.deepEqual(altitudeLimits('carrier',[0,80,-200],4.5),[-27.5,199.5]);
 const [shaftFloor,domeRoof]=altitudeLimits('carrier',[0,80,0],4.5);
 assert.equal(shaftFloor,-60.5);
 assert.ok(domeRoof>450);
});
test('forward only: brake to minimum, no reverse thrust or obsolete axes',()=>{const p=spawn(makeWorld(),'a','A','assault');Object.assign(p,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0});for(let i=0;i<20;i++)drive(p,{...neutral(),strafe:1,lift:1,roll:1,throttle:1},.05);assert.equal(p.vel[0],0);assert.equal(p.vel[1],0);assert.equal(p.roll,0);for(let i=0;i<80;i++){drive(p,{...neutral(),throttle:-1,boost:true},.05);assert.ok(dot(p.vel,basis(p.yaw,p.pitch).f)>=-1e-9)}assert.ok(Math.abs(length(p.vel)-SHIPS.assault.minSpeed)<.01);const pos=[...p.pos];for(let i=0;i<20;i++)drive(p,{...neutral(),throttle:-1},.05);assert.ok(p.pos[2]<pos[2]-8);for(let i=0;i<20;i++)drive(p,{...neutral(),yaw:.4,pitch:.4,throttle:1},.05);assert.ok(p.pos[0]>0&&p.pos[1]>0&&p.roll<0)});
test('freehand cursor dead zone, direction, saturation and time-independent response',()=>{assert.equal(mouseAxes(2,2,100)[0],0);const aim=mouseAxes(80,-80,100);assert.ok(aim[0]>0&&aim[1]>0&&Math.hypot(...aim)<=1+1e-9);let a=[0,0],b=[0,0];for(let i=0;i<60;i++)a=smoothAxes(a,aim,1/60);for(let i=0;i<30;i++)b=smoothAxes(b,aim,1/30);assert.ok(Math.abs(a[0]-b[0])<1e-8);assert.ok(a[0]>.6)});

test('all classes maintain minimum forward speed in free space even during sustained braking',()=>{for(const ship of Object.keys(SHIPS)){const p=spawn(makeWorld(),'a','A',ship);Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,vel:[0,0,0]});for(let i=0;i<80;i++){drive(p,{...neutral(),throttle:-1,yaw:.5,pitch:.1},.05);assert.ok(dot(p.vel,basis(p.yaw,p.pitch).f)>=SHIPS[ship].minSpeed-1e-8)}assert.ok(length(p.vel)>0)}});

test('all classes use faster minimum forward speeds',()=>{assert.deepEqual(
  Object.fromEntries(Object.entries(SHIPS).map(([type,ship])=>[type,ship.minSpeed])
  ),
  {interceptor:30,assault:24,heavy:18,raptor:21,sentinel:20,falcon:27,renegade:25,turtle:12})
});

test('laser sight marks targets within firing range and keeps the camera focused along the weapon axis',()=>{
  const w=makeWorld(),p=spawn(w,'a','A'),target=spawn(w,'b','B');
  Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0});
  Object.assign(target,{pos:[0,-.2,-28],protect:1});
  const straight=basis(0,0);
  const idle=laserSightStatus(p,w.players.values(),straight);
  assert.equal(idle.state,'clear');
  const focus=laserSightCenter(p,straight);

  target.protect=0;
  for(const z of [-28,-310]){
    target.pos=[0,-.2,z];
    const hit=laserSightStatus(p,w.players.values(),straight);
    assert.deepEqual(hit,{origin:idle.origin,state:'target'});
    assert.deepEqual(laserSightCenter(p,straight),focus);
  }

  target.pos=[0,-.2,-650];
  assert.equal(laserSightStatus(p,w.players.values(),straight).state,'clear');

  p.map='carrier';
  assert.deepEqual(laserSightStatus(p,w.players.values(),straight),{origin:idle.origin,state:'wall'});

  p.map='space';
  Object.assign(p,{yaw:.48,pitch:-.22,roll:.13});
  const turned=basis(p.yaw,p.pitch,shipRoll(p));
  const pastTarget=laserSightStatus(p,w.players.values(),turned);
  assert.equal(pastTarget.state,'clear');
  // The reticle follows the central axis, not an individual offset cannon.
  assert.ok(length(cross(sub(laserSightCenter(p,turned),weaponOrigin(p,turned)),turned.f))<1e-8);
  const muzzles=laserMuzzleOrigins(p,turned);
  assert.ok(muzzles.some(origin=>length(sub(origin,pastTarget.origin))<1e-8));
  const clear=laserAim(p,w.players.values(),turned);
  assert.equal(clear.rays.length,muzzles.length);
  for(const [index,ray] of clear.rays.entries()){
    assert.deepEqual(ray.origin,muzzles[index]);
    assert.ok(length(cross(sub(ray.pos,ray.origin),turned.f))<1e-8);
  }
  target.pos=add(muzzles[0],mul(turned.f,120));
  assert.equal(laserSightStatus(p,w.players.values(),turned).state,'target');
});
