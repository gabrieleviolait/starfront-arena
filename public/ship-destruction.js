import {add,sub,mul,unit,clamp,SHIPS} from './sim.js?v=9';
import {wallHit} from './maps.js';

const randomBetween=(lo,hi)=>lo+(hi-lo)*Math.random();
const scatter=()=>Array.from({length:3},()=>randomBetween(-1,1));
const palette={
  flash:[1,.77,.43], fire:[1,.38,.085], smoke:[.22,.215,.21],
  spark:[1,.60,.23], metal:[.32,.29,.26]
};

function particle(kind,pos,vel,life,radius,options={}){
  return {kind,pos,vel,life,radius,age:0,seed:Math.random(),drag:0,rise:0,growth:0,...options};
}

export function sparks(pos,count=4,scale=1,deck=false){
  return Array.from({length:count},()=>{
    const dir=scatter();
    if(deck)dir[1]=Math.abs(dir[1])*.56+.07;
    return particle('spark',pos,mul(unit(dir),randomBetween(12,39)*scale),
      randomBetween(.15,.55),randomBetween(.025,.065)*scale,{drag:2.5,rise:deck?-12:0});
  });
}

export function destructionBurst(pos,velocity,scale){
  const drift=mul(velocity,.16);
  const particles=[particle('flash',pos,drift,.24,2.4*scale,{growth:7*scale})];
  for(let i=0;i<8;i++){
    const dir=unit(scatter());
    particles.push(particle('fire',add(pos,mul(dir,randomBetween(.4,1.7)*scale)),
      add(drift,mul(dir,randomBetween(3,14)*scale)),randomBetween(.27,.65),
      randomBetween(.95,1.65)*scale,{drag:3.2,growth:3.6*scale}));
  }
  for(let i=0;i<7;i++){
    const dir=unit(scatter());
    particles.push(particle('smoke',add(pos,mul(dir,randomBetween(.4,1.5)*scale)),
      add(mul(drift,.55),mul(dir,randomBetween(3,13)*scale)),randomBetween(.95,1.7),
      randomBetween(.79,1.5)*scale,{drag:1.75,rise:2.6,growth:1.8*scale}));
  }
  for(let i=0;i<13;i++){
    const dir=unit(scatter());
    particles.push(particle('metal',add(pos,mul(dir,randomBetween(.4,2)*scale)),
      add(drift,mul(dir,randomBetween(11,38)*scale)),randomBetween(.7,1.65),
      randomBetween(.15,.54)*scale,{drag:.28,rise:-17}));
  }
  particles.push(...sparks(pos,23,scale).map(p=>({...p,vel:add(p.vel,drift)})));
  return particles;
}

export function missileStorm(pos,frame,scale=1,owner=null){
 // Invisible timer for the ship-mounted weapon overload; no frontal disc.
 return particle('storm',[...pos],[0,0,0],1.15,0,{frame,owner,scale});
}
export function barrageBurst(pos){
 const particles=[particle('flash',pos,[0,0,0],.22,2.1,{growth:25})];
 for(let i=0;i<5;i++){
  const dir=unit(scatter());
  particles.push(particle('fire',add(pos,mul(dir,1.3)),mul(dir,randomBetween(9,17)),randomBetween(.24,.50),randomBetween(.65,1.1),{drag:2.5,growth:6}));
  particles.push(particle('smoke',pos,mul(dir,randomBetween(5,9)),randomBetween(.55,.95),.85,{drag:2,growth:3}));
 }
 return [...particles,...sparks(pos,7,.8)];
}
export function deckBurst(pos,scale){
  const dust=Array.from({length:7},()=>{
    const [x,,z]=scatter();
    return particle('smoke',pos,[x*7,.7,z*7],randomBetween(.55,1.05),.42*scale,
      {drag:2.2,rise:1.55,growth:1.55*scale});
  });
  return [...dust,...sparks(pos,16,scale,true)];
}

export function advanceParticles(particles,dt,map,inPlace=false){
  const indoors=map==='carrier',out=inPlace?particles:[];
  let write=0;
  for(let i=0;i<particles.length;i++){
    const p=particles[i];
    p.age+=dt;
    if(p.age>=p.life)continue;
    const next=[p.pos[0]+p.vel[0]*dt,p.pos[1]+p.vel[1]*dt,p.pos[2]+p.vel[2]*dt];
    if(indoors&&(p.kind==='metal'||p.kind==='spark')){
      const hit=wallHit(p.pos,next);
      if(hit<1){
        if(p.kind==='spark')continue;
        p.pos=add(p.pos,mul(sub(next,p.pos),Math.max(0,hit-.01)));
        p.vel=[0,0,0];p.rise=0;p.life=Math.min(p.life,p.age+.38);
        out[write++]=p;continue;
      }
    }
    const drag=Math.exp(-p.drag*dt);
    p.pos=next;p.vel=[p.vel[0]*drag,p.vel[1]*drag,p.vel[2]*drag];
    if(indoors)p.vel[1]+=p.rise*dt;
    out[write++]=p;
  }
  out.length=write;
  return out;
}

export function particleVisual(p){
  if(p.kind==='storm')return {radius:0,opacity:0,color:[1,.19,.12]};
  const age=clamp(p.age/p.life,0,1), left=1-age;
  const opacity=p.kind==='smoke'?.9*Math.min(1,.60+age*8)*left**1.18
    : p.kind==='metal'?Math.min(1,left*4):left**1.5;
  const color=p.kind==='fire'?[1,.22+.38*left,.045+.17*left]
    : p.kind==='metal'?palette.metal.map((v,i)=>v+left*[.35,.095,.028][i])
    : palette[p.kind];
  return {radius:p.radius+p.growth*p.age,opacity,color};
}

export function createWreckSmoke(){
  const emitters=new Map();
  let trail=[];
  return {
    advance(players,dt,map){
      if(players.some(p=>p.id==='preview')){
        emitters.clear();
        trail=[];
      }
      for(const [id,emitter] of emitters){
        if(!players.some(p=>p.id===id&&p.dead&&p.deaths===emitter.deaths))emitters.delete(id);
      }
      advanceParticles(trail,dt,map,true);if(trail.length>180)trail.splice(0,trail.length-180);
      return trail;
    },
    emit(p,mounts,basis,scale,dt,map){
      if(!mounts.length)return;
      let emitter=emitters.get(p.id);
      if(!emitter||emitter.deaths!==p.deaths){
        emitter={deaths:p.deaths,carry:1,index:0};
        emitters.set(p.id,emitter);
      }
      emitter.carry+=dt*(p.wreckGrounded?13:19);
      while(emitter.carry>=1){
        emitter.carry--;
        const offset=emitter.index++%5===4?1:0;
        const [x,y,z]=mounts[(p.deaths+offset)%mounts.length];
        const from=add(p.pos,add(add(mul(basis.r,x*scale),mul(basis.u,(y+.2)*scale)),mul(basis.f,(z-.23)*scale)));
        const velocity=add(add(mul(p.vel,.32),mul(basis.f,randomBetween(-6,-3))),mul(scatter(),1.7));
        const indoor=map==='carrier';
        if(indoor)velocity[1]+=p.wreckGrounded?3.5:6;
        trail.push(particle('smoke',from,velocity,randomBetween(1.05,1.65),
          randomBetween(.72,1.02)*scale,{drag:1.45,rise:indoor?4.7:0,growth:1.35*scale}));
        if(emitter.index%6===1){
          trail.push(particle('fire',from,velocity,.35,.47*scale,{drag:2.4,rise:2,growth:.9*scale}));
          trail.push(...sparks(from,2,.48,indoor));
        }
      }
    }
  };
}

// Separate client-only damage trail: never evict existing destruction particles.
export const DAMAGE_TRAIL_LIMIT=120;
export function damageSeverity(p){
 const max=SHIPS[p.ship]?.hp;
 return !max||p.dead||p.id==='preview'||!Number.isFinite(p.hp)?0:clamp((.55-p.hp/max)/.55,0,1);
}
export function createDamageSmoke(){
 const emitters=new Map();let trail=[],scene=null,clock=0;
 return {
  advance(players,dt,map,time,visible=()=>true){
   if(scene!==map||time<clock-.25||players.some(p=>p.id==='preview')){emitters.clear();trail=[];}
   scene=map;clock=time;
   const owners=new Map();
   for(const p of players)if(damageSeverity(p)>0&&visible(p))owners.set(p.id,p);
   for(const id of emitters.keys())if(!owners.has(id))emitters.delete(id);
   // Remove trails as soon as the owner cloaks, dies or respawns, using
   // a single player lookup instead of scanning the roster per particle.
   let write=0;
   for(const p of trail){const owner=owners.get(p.owner);if(owner&&owner.deaths===p.deaths)trail[write++]=p;}
   trail.length=write;
   advanceParticles(trail,Math.max(0,Math.min(dt,.1)),map,true);
   return trail;
  },
  emit(p,mounts,basis,scale,dt,map){
   const severity=damageSeverity(p);if(!severity||!mounts.length)return;
   let state=emitters.get(p.id);
   if(!state||state.deaths!==p.deaths){state={deaths:p.deaths,carry:0,index:0};emitters.set(p.id,state);}
   state.carry+=Math.min(.1,Math.max(0,dt))*(2+severity*7);
   while(state.carry>=1){
    state.carry--;const index=state.index++;
    const [x,y,z]=mounts[index%mounts.length];
    const from=add(p.pos,add(add(mul(basis.r,x*scale),mul(basis.u,(y+.25)*scale)),mul(basis.f,(z-.35)*scale)));
    const vel=add(mul(p.vel||[0,0,0],.30),mul(basis.f,-4));
    const owner={owner:p.id,deaths:p.deaths};
    trail.push(particle('smoke',from,vel,.75+severity*.45,.34*scale,{...owner,drag:1.6,growth:.65*scale,rise:map==='carrier'?2:0}));
    if(index%3===0)trail.push(...sparks(from,2,.48+severity*.3,map==='carrier').map(v=>({...v,...owner,vel:add(v.vel,mul(vel,.3))})));
    if(index%5===0&&severity>.35)trail.push(particle('fire',from,vel,.22,.28*scale,{...owner,drag:2,growth:.5}));
   }
   if(trail.length>DAMAGE_TRAIL_LIMIT)trail.splice(0,trail.length-DAMAGE_TRAIL_LIMIT);
  }
 };
}
