import {add,sub,mul,unit,clamp} from './sim.js?v=9';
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
 return particle('storm',[...pos],[0,0,0],1.15,Math.max(.85,scale)*13,{frame,owner,scale});
}
export function stormVisual(p){
 const t=clamp(p.age/p.life,0,1),zoom=t<.30?.45+.85*(1-(1-t/.30)**3):1.30-.36*((t-.30)/.70);
 const fade=t<.08?Math.max(.60,t/.08):t<.42?1:Math.max(0,1-(t-.42)/.58)**1.4;
 return {radius:p.radius*zoom,opacity:fade};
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

export function advanceParticles(particles,dt,map){
  const indoors=map==='carrier';
  return particles.filter(p=>{
    p.age+=dt;
    if(p.age>=p.life)return false;
    const next=add(p.pos,mul(p.vel,dt));
    if(indoors&&(p.kind==='metal'||p.kind==='spark')){
      const hit=wallHit(p.pos,next);
      if(hit<1){
        if(p.kind==='spark')return false;
        p.pos=add(p.pos,mul(sub(next,p.pos),Math.max(0,hit-.01)));
        p.vel=[0,0,0];
        p.rise=0;
        p.life=Math.min(p.life,p.age+.38);
        return true;
      }
    }
    const drag=Math.exp(-p.drag*dt);
    p.pos=next;
    p.vel=mul(p.vel,drag);
    if(indoors)p.vel[1]+=p.rise*dt;
    return true;
  });
}

export function particleVisual(p){
  if(p.kind==='storm')return {...stormVisual(p),color:[1,.19,.12]};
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
      trail=advanceParticles(trail,dt,map).slice(-180);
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
