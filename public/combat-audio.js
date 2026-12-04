// Original, physically inspired cockpit/air-combat effects. No external
// recordings, musical reward notes, or samples from commercial games.
// Each strike excites a band-limited noise transient, an inharmonic metal
// resonator bank and a low-frequency pressure/body resonance.
const burst=(delay,duration,amp,low,high,body,metal)=>({delay,duration,amp,low,high,body,metal});
const profiles={
 hit:{duration:.19,peak:.50,layers:[burst(0,.085,.78,650,6500,185,.75),burst(.019,.15,.38,340,2700,145,.65)]},
 hitMissile:{duration:.56,peak:.72,layers:[burst(0,.32,1,55,3200,88,.43),burst(.024,.18,.64,900,7400,220,.76),burst(.13,.41,.42,35,1050,53,.12)]},
 shieldHit:{duration:.27,peak:.66,layers:[burst(0,.11,.84,420,6200,240,.48),burst(.013,.24,.68,130,2600,125,.65)]},
 damage:{duration:.35,peak:.82,layers:[burst(0,.12,1,480,8100,115,1),burst(.012,.28,.73,75,2400,74,.68),burst(.068,.14,.29,750,4500,210,.62)]},
 damageHeavy:{duration:.73,peak:.93,layers:[burst(0,.42,1,40,4200,57,.76),burst(.024,.23,.82,550,7500,145,1),burst(.13,.54,.48,30,1250,43,.35),burst(.22,.19,.28,650,4200,180,.7)]},
 kill:{duration:1.04,peak:.88,layers:[burst(0,.55,1,40,3200,68,.48),burst(.035,.24,.65,700,7800,175,.72),burst(.16,.42,.55,75,2400,84,.58),burst(.30,.70,.44,25,950,39,.14)]},
 death:{duration:1.65,peak:.98,layers:[burst(0,.55,1,25,4700,49,.95),burst(.025,.31,.89,390,8000,118,1),burst(.12,.45,.72,45,3000,66,.85),burst(.31,.44,.60,60,2200,80,.72),burst(.48,1.14,.55,22,900,35,.18),burst(.73,.41,.32,400,3200,132,.55)]},
 remoteExplosion:{duration:.94,peak:.75,layers:[burst(0,.48,1,40,2300,64,.32),burst(.065,.30,.48,350,4200,115,.38),burst(.23,.69,.36,24,750,39,.12)]}
};
export const COMBAT_SOUND_KINDS=Object.freeze(Object.keys(profiles));
export const COMBAT_SOUND_LIMITS=Object.freeze({hit:.065,hitMissile:.12,shieldHit:.09,damage:.085,damageHeavy:.13,kill:.25,death:.35,remoteExplosion:.22});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function randomGenerator(seed){
 let x=(seed|0)||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
}
function mode(freq,decay,gain,rate){
 const r=Math.exp(-1/(rate*decay)),theta=2*Math.PI*freq/rate;
 // Recurrence is a damped sine excited by the initial shock, not a pitch sweep.
 return {a:2*r*Math.cos(theta),b:-r*r,y1:Math.sin(theta)*gain,y2:0};
}
function ring(m){const y=m.y1;m.y1=m.a*m.y1+m.b*m.y2;m.y2=y;return y;}
export function synthesizeCombatSound(kind,rate=24000,seed=1){
 const profile=profiles[kind];if(!profile)return null;
 rate=Math.round(clamp(rate,8000,48000));
 const out=new Float32Array(Math.ceil(profile.duration*rate)),random=randomGenerator(seed);
 for(const layer of profile.layers){
  const offset=Math.round(layer.delay*rate),count=Math.min(out.length-offset,Math.ceil(layer.duration*rate));
  const high=Math.min(layer.high*(.92+random()*.16),rate*.45),low=Math.min(layer.low,high*.8);
  const a=1-Math.exp(-2*Math.PI*high/rate),b=1-Math.exp(-2*Math.PI*low/rate);
  const detune=.89+random()*.22;
  const body=mode(layer.body*detune,layer.duration*.23,.32,rate);
  const rings=[1,1.43,2.17,3.31].map((ratio,i)=>mode(Math.min(rate*.43,(420+layer.body*1.6)*ratio*detune),layer.duration*(.25-i*.038),layer.metal*(.19/(1+i*.7)),rate));
  let fast=0,slow=0,pressure=0,crackle=0;
  for(let i=0;i<count;i++){
   const t=i/rate,progress=i/count,w=random()*2-1;
   fast+=a*(w-fast);slow+=b*(w-slow);
   pressure+=.08*(w-pressure);
   // Fast shock, irregular structural chatter, and a naturally decaying tail.
   if(random()<.0025*(1-progress))crackle=(random()*2-1)*.52;
   crackle*=.82;
   const attack=Math.min(1,(i+1)/(rate*.0015));
   const tail=Math.min(1,(count-i)/(rate*.014));
   const env=attack*tail*Math.exp(-progress*4.8);
   let metal=0;for(const m of rings)metal+=ring(m);
   const sample=(fast-slow)*.95+pressure*.24+crackle*layer.metal;
   out[offset+i]+=layer.amp*(sample*env+(ring(body)+metal)*attack*tail);
  }
 }
 // Remove any residual DC and normalize to an intentionally different peak
 // per effect; a laser confirmation must not be as loud as a hull breakup.
 let mean=0;for(const x of out)mean+=x;mean/=out.length;
 let peak=0;for(let i=0;i<out.length;i++){out[i]-=mean;out[i]*=Math.min(1,i/(rate*.001), (out.length-1-i)/(rate*.014));peak=Math.max(peak,Math.abs(out[i]));}
 if(peak>0)for(let i=0;i<out.length;i++)out[i]*=profile.peak/peak;
 out[0]=0;out[out.length-1]=0;
 return out;
}
export function createCombatSamples(ac,bus){
 const cache=new Map(),sequence=new Map(),live=new Map();
 const rate=Math.min(24000,Math.max(8000,ac.sampleRate||24000));
 function sample(kind,index){
  const key=kind+':'+index;
  if(!cache.has(key)){
   const pcm=synthesizeCombatSound(kind,rate,0x53ac+COMBAT_SOUND_KINDS.indexOf(kind)*7919+index*1777);
   const buffer=ac.createBuffer(1,pcm.length,rate);buffer.getChannelData(0).set(pcm);cache.set(key,buffer);
  }
  return cache.get(key);
 }
 function preload(){
  for(const kind of COMBAT_SOUND_KINDS)for(let i=0;i<2;i++)sample(kind,i);
 }
 function play(kind,t,level=1){
  if(!Object.hasOwn(profiles,kind))return false;
  const critical=['death','damageHeavy','damage','shieldHit'].includes(kind);
  if(live.size>=12){
   if(!critical)return true;
   const victim=[...live].find(([,v])=>!v.critical)?.[0]??live.keys().next().value;
   try{victim.stop(t);}catch{}
   live.delete(victim);
  }
  const index=(sequence.get(kind)||0)%2;sequence.set(kind,index+1);
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=sample(kind,index);gain.gain.value=clamp(level,0,1)*.9;
  source.connect(gain);gain.connect(bus);live.set(source,{critical});
  source.onended=()=>{live.delete(source);source.disconnect();gain.disconnect();};
  source.start(t);return true;
 }
 return {preload,play};
}
