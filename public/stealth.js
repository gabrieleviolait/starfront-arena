// Authoritative stealth timing is expressed in simulation seconds.
export const STEALTH_RULES=Object.freeze({id:'stealth',duration:12,cooldown:40,transition:1.6,revealTransition:.8,ownOpacity:.28});
export const isStealthed=p=>p?.stealthActive===true&&!p.dead;
export const isCloaked=p=>isStealthed(p)&&p.stealthHidden!==false;
const clamp01=n=>Math.max(0,Math.min(1,n));
export function stealthAmount(p,time){
 if(!p||p.dead)return 0;
 if(isStealthed(p))return clamp01((time-p.stealthSince)/STEALTH_RULES.transition);
 if(p.stealthRevealAt==null)return 0;
 return clamp01((p.stealthRevealFrom||0)-(time-p.stealthRevealAt)/STEALTH_RULES.revealTransition);
}
// In hull-local space +Z is the nose: retreating the same boundary
// reverses the wipe, so decloaking begins at the front.
export function stealthHullOpacity(z,amount,own=false){
 if(amount<=0)return 1;
 const edge=-7+14*amount,mask=clamp01((z-edge+.45)/.9);
 const visible=amount>=1?0:mask*mask*(3-2*mask);
 return (own?STEALTH_RULES.ownOpacity:0)+(own?1-STEALTH_RULES.ownOpacity:1)*visible;
}
export function snapshotForViewer(state,viewer){
 const hidden=new Set(state.players.filter(p=>p.id!==viewer&&isCloaked(p)&&stealthAmount(p,state.time)>=1).map(p=>p.id));
 if(!hidden.size)return state;
 const roster=state.players.map(({id,name,ship,bot,team,kills,assists,deaths})=>({id,name,ship,bot,team,kills,assists,deaths}));
 const events=state.events.flatMap(e=>{
  if(!hidden.has(e.id))return [e];
  // The shooter still receives a hit confirmation, but no cloaked coordinates.
  if(e.type==='hit'&&e.owner===viewer){const {pos,...safe}=e;return [safe];}
  return [];
 });
 return {...state,roster,players:state.players.filter(p=>!hidden.has(p.id)),events};
}

// One serialization per broadcast when no full cloak needs a private view.
// When cloaked, preserve the existing per-viewer filtering and event redaction.
export function createSnapshotSerializer(state,encode=JSON.stringify){
 const privateViews=state.players.some(p=>isCloaked(p)&&stealthAmount(p,state.time)>=1);
 let shared;
 return viewer=>privateViews?encode(snapshotForViewer(state,viewer)):(shared??=encode(state));
}
