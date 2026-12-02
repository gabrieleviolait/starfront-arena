import {SPACE_RADIUS,SPACE_ALTITUDE} from './maps.js';
// Authoritative ambient encounters. No hazard positions are accepted from clients.
export const HAZARD_CONFIG={meteorMinDelay:18,meteorMaxDelay:35,cometMinDelay:45,cometMaxDelay:90,maxActive:2,meteorSpeedMin:55,meteorSpeedMax:80,cometSpeedMin:35,cometSpeedMax:55,spawnDistance:SPACE_RADIUS+200,safeRadiusFromPlayers:220,warningTime:1.5};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a);
const randomBetween=(a,b,rng)=>a+(b-a)*rng();
export function createHazards(rng=Math.random){return {objects:[],nextId:1,meteorAt:randomBetween(18,35,rng),cometAt:randomBetween(45,90,rng)}}
export function spawnHazard(w,kind,rng=Math.random){const h=w.hazards,c=HAZARD_CONFIG;if(w.map!=='space'||w.disableHazards||h.objects.length>=c.maxActive)return null;
const pilots=[...w.players.values()].filter(p=>!p.dead);if(!pilots.length)return null;
for(let attempt=0;attempt<12;attempt++){const angle=rng()*Math.PI*2,dir=[Math.cos(angle),0,Math.sin(angle)],side=[-dir[2],0,dir[0]],pilot=pilots[Math.floor(rng()*pilots.length)],offset=Math.max(-SPACE_RADIUS*.75,Math.min(SPACE_RADIUS*.75,dot(pilot.pos,side)+randomBetween(-100,100,rng))),y=Math.max(-SPACE_ALTITUDE+25,Math.min(SPACE_ALTITUDE-25,pilot.pos[1]+randomBetween(-50,50,rng)));const pos=add(add(mul(dir,-c.spawnDistance),mul(side,offset)),[0,y,0]);if(pilots.some(p=>len(sub(p.pos,pos))<c.safeRadiusFromPlayers))continue;
const speed=kind==='comet'?randomBetween(c.cometSpeedMin,c.cometSpeedMax,rng):randomBetween(c.meteorSpeedMin,c.meteorSpeedMax,rng);const obj={id:h.nextId++,kind,pos,vel:mul(dir,speed),radius:kind==='comet'?randomBetween(8,12,rng):randomBetween(6,10,rng),seed:rng(),age:0,life:2*c.spawnDistance/speed+1};h.objects.push(obj);return obj;}return null;}
// Swept relative spheres prevent tunneling even when a boosted ship crosses a hazard.
export function sweptImpact(a0,a1,b0,b1,radius){const p=sub(a0,b0),v=sub(sub(a1,a0),sub(b1,b0)),t=Math.max(0,Math.min(1,-dot(p,v)/(dot(v,v)||1)));return len(add(p,mul(v,t)))<=radius}
export function stepHazards(w,dt,previous,shipRadius,onImpact,rng=Math.random){if(w.map!=='space'||w.disableHazards)return;const h=w.hazards,c=HAZARD_CONFIG;for(const kind of ['meteor','comet']){const key=kind+'At';if(w.time>=h[key]){const made=spawnHazard(w,kind,rng);h[key]=w.time+(made?randomBetween(c[kind+'MinDelay'],c[kind+'MaxDelay'],rng):5);}}
for(const obj of h.objects){const old=obj.pos;obj.pos=add(old,mul(obj.vel,dt));obj.age+=dt;obj.life-=dt;if(obj.age<c.warningTime)continue;for(const p of w.players.values()){if(p.dead||p.protect>0)continue;if(sweptImpact(previous.get(p.id)||p.pos,p.pos,old,obj.pos,obj.radius+shipRadius(p)))onImpact(p,obj);}}
h.objects=h.objects.filter(o=>o.life>0);}
export function hazardSnapshot(w){return w.hazards.objects.map(({id,kind,pos,vel,radius,seed,age})=>({id,kind,pos,vel,radius,seed,age}))}
