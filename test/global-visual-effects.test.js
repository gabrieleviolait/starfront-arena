import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,basis,laserMuzzleOrigins} from '../public/sim.js';
import {damageSeverity,createDamageSmoke,DAMAGE_TRAIL_LIMIT} from '../public/ship-destruction.js';
import {lightSource,lightRayEnd,raySphereBlocks,flareElements,createFlareResponse,scenicLightBlocked} from '../public/optical-flare.js';
import {damageFaultArcs,shieldArcVertices,DAMAGE_ARC_PALETTE} from '../public/shield-electric.js';
import {atmospherePreset,horizonCloudTransmission} from '../public/horizon-materials.js';
import {combatVisualEvent,combatGlowVisual,BLAST_GLOW_KIND,LASER_GLOW_KIND} from '../public/combat-vfx.js';
test('damage emitters only affect damaged visible living pilots and clear their bounded trail',()=>{
 const ship='assault',p={id:'a',ship,hp:SHIPS[ship].hp,dead:0,deaths:0,pos:[0,0,0],vel:[0,0,0]};
 const d=createDamageSmoke(),mounts=[[1,0,-4],[-1,0,-4]],b=basis(0,0,0);
 assert.equal(damageSeverity(p),0);
 d.advance([p],.1,'space',0);
 for(let i=0;i<30;i++)d.emit(p,mounts,b,1,.1,'space');
 assert.equal(d.advance([p],.01,'space',.01).length,0);
 p.hp=10;
 assert.ok(damageSeverity(p)>0);
 for(let i=0;i<200;i++)d.emit(p,mounts,b,1,.1,'space');
 const trail=d.advance([p],.01,'space',.02);
 assert.ok(trail.length>0&&trail.length<=DAMAGE_TRAIL_LIMIT);
 assert.ok(trail.some(p=>p.kind==='smoke')&&trail.some(p=>p.kind==='spark'));
 assert.equal(d.advance([p],.01,'space',.03,()=>false).length,0);
 d.emit(p,mounts,b,1,.1,'space');p.dead=1;
 assert.equal(damageSeverity(p),0);
 assert.equal(d.advance([p],.01,'space',.04).length,0);
});
test('optical ghosts use existing light direction and avoid offscreen sources and the reticle',()=>{
 const eye=[0,0,0],source=lightSource('egypt',eye,[1,2,3],[2,3,4]);
 assert.ok(source[1]>0);
 const end=lightRayEnd('egypt',eye,source);
 assert.ok(end[1]<680&&end[1]>0);
 assert.ok(raySphereBlocks(eye,[0,0,100],[0,0,20],2));
 assert.ok(!raySphereBlocks(eye,[0,0,100],[6,0,20],2));
 assert.ok(!raySphereBlocks(eye,[0,0,100],[0,0,110],2));
 assert.equal(flareElements('egypt',{x:-10,y:100,z:100},800,600).length,0);
 assert.equal(flareElements('egypt',{x:400,y:300,z:100},800,600).length,0);
 const elements=flareElements('egypt',{x:650,y:120,z:100},800,600);
 assert.ok(elements.length>0&&elements.length<=4&&elements.every(e=>e.opacity>0&&e.opacity<.25));
});
test('default cloud atmospheres remain identical and alternate profiles are bounded',()=>{
 assert.equal(atmospherePreset('arctic').cloudStrength,.60);
 assert.equal(atmospherePreset('jungle').cloudStrength,.74);
 assert.equal(atmospherePreset('egypt').cloudStrength,.31);
 assert.deepEqual(atmospherePreset('egypt','invalid'),atmospherePreset('egypt'));
 assert.ok(atmospherePreset('jungle','storm').cloudStrength<=1);
 assert.ok(atmospherePreset('egypt','sandstorm').cloudStrength<.31);
});
test('hull flashes need real hull damage and explosions have a distinct shader',()=>{
 const p={id:'a',ship:'assault',pos:[0,0,0],yaw:0,pitch:0,roll:0},q={...p,id:'b',pos:[10,0,0]};
 const event={type:'hit',id:'a',owner:'b',pos:p.pos,shield:0,amount:8};
 const result=combatVisualEvent(event,[p,q],laserMuzzleOrigins,s=>SHIPS[s].radius);
 assert.equal(result.length,1);assert.equal(result[0].style,'hull');assert.ok(result[0].pos[0]>0);
 assert.ok(combatGlowVisual(result[0]).radius>0);
 assert.equal(combatVisualEvent({...event,amount:0},[p,q],laserMuzzleOrigins,s=>SHIPS[s].radius).length,0);
 assert.notEqual(BLAST_GLOW_KIND,LASER_GLOW_KIND);
});

test('cloud transmission stays bounded and flare recovers gradually after hard occlusion',()=>{
 const eye=[0,0,0],source=[0,6000,0];
 let minimum=1,maximum=0;
 for(let t=0;t<400;t+=7){
  const n=horizonCloudTransmission('jungle',eye,[0,1,0],t);
  assert.ok(n>0&&n<=1);minimum=Math.min(minimum,n);maximum=Math.max(maximum,n);
 }
 assert.ok(maximum>minimum);
 assert.equal(horizonCloudTransmission('space',eye,[0,1,0],0),1);
 const response=createFlareResponse();
 const a=response('space',.016,true,eye,source,0),b=response('space',.016,true,eye,source,.016);
 assert.ok(a>0&&b>a&&b<1);
 assert.equal(response('space',.016,false,eye,source,.032),0);
 assert.ok(response('space',.016,true,eye,source,.048)<b);
});
test('exterior fjord ridge blocks a low light ray but not a high one',()=>{
 assert.ok(scenicLightBlocked('arctic',[0,0,0],[4500,0,0]));
 assert.ok(!scenicLightBlocked('arctic',[0,1200,0],[4500,1500,0]));
 assert.ok(!scenicLightBlocked('egypt',[0,0,0],[4500,0,0]));
});
test('intermittent electrical faults are bounded and anchored to physical mounts',()=>{
 const mounts=[[1.35,0,-3.83,.3],[-1.35,0,-3.83,.3]];
 assert.equal(damageFaultArcs(mounts,1,'pilot',0).length,0);
 const frames=Array.from({length:300},(_,i)=>damageFaultArcs(mounts,i/60,'pilot',.8));
 assert.ok(frames.some(a=>a.length===0)&&frames.some(a=>a.length===2));
 const arcs=frames.find(a=>a.length);
 assert.ok(arcs.every(a=>a.points.every(p=>p.every(Number.isFinite)&&p[2]<-3.8&&p[2]>-5)));
 const vertices=shieldArcVertices(arcs,DAMAGE_ARC_PALETTE);
 assert.ok(vertices.length>0&&vertices.length<4000&&vertices.every(Number.isFinite));
});
