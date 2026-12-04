// The presentation never changes the simulation or delays the server once
// the hangar is covered. Reveal only after a real pilot frame has rendered.
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function launchDurations(reduced=false){return reduced?{approach:100,reveal:100}:{approach:640,reveal:720};}
export function launchVisual(phase,elapsed,reduced=false){
 const duration=launchDurations(reduced),t=ease(elapsed/(phase==='reveal'?duration.reveal:duration.approach));
 if(phase==='approach')return {cover:ease((t-.18)/.82),ui:1-t,orbit:reduced?0:t};
 if(phase==='wait'||phase==='prepare')return {cover:1,ui:0,orbit:1};
 if(phase==='reveal')return {cover:1-t,ui:1,orbit:0};
 return {cover:0,ui:1,orbit:0};
}
export function launchOrbit(orbit,amount){
 const k=clamp(amount);
 return {...orbit,azimuth:orbit.azimuth+angleDelta(0,orbit.azimuth)*k*.85,elevation:orbit.elevation+(.24-orbit.elevation)*k,fit:(orbit.fit??1)*(1-.18*k)};
}
