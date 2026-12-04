import {isStealthed} from './stealth.js?v=1';
import {basis,sub,length,mul,dot} from './sim.js?v=57';
// The forward HUD uses red for actionable weapons; radar uses red for threats.
export const CONTACT_COLORS=Object.freeze({ally:'#62f5a1',enemy:'#ffe264',threat:'#ff5267',ready:'#ff5267'});
export function contactState(me,p){
 const myTeam=me.teamId??me.team,otherTeam=p.teamId??p.team;
 if(myTeam!=null&&myTeam!==''&&otherTeam===myTeam)return 'ally';
 if(p.lockId===me.id&&p.lockTime>0)return 'threat';
 const delta=sub(p.pos,me.pos),dist=length(delta);
 if(!p.stopped&&dist>0&&dist<=180){
  const direction=mul(delta,1/dist),forward=basis(me.yaw||0,me.pitch||0,me.roll||0).f;
  if(dot(direction,forward)<-.55&&dot(mul(direction,-1),basis(p.yaw||0,p.pitch||0,p.roll||0).f)>.92)return 'threat';
 }
 return 'enemy';
}
export function missileLocked(me,p){
 return !!p&&p.id!==me.id&&!me.dead&&!me.stopped&&!p.dead&&!p.protect&&!isStealthed(p)&&me.lockId===p.id&&me.lockTime>=1&&contactState(me,p)!=='ally';
}
export function missileReady(me,p){return missileLocked(me,p)&&Number.isFinite(me.missileCd)&&me.missileCd<=0;}
export function hudContactState(me,p,rearView=false){
 const state=contactState(me,p);
 if(state==='ally')return state;
 if(rearView)return state;
 return missileLocked(me,p)?'ready':'enemy';
}
