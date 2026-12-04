import {add,sub,mul,dot,laserAim,weaponOrigin} from './sim.js?v=57';

const SIGHT_DISTANCE=120;

export function laserSightCenter(p,b){
 return add(weaponOrigin(p,b),mul(b.f,SIGHT_DISTANCE));
}

export function laserSightStatus(p,players,b,time){
 const {origin,pos,target,wall}=laserAim(p,players,b,time);
 const wallInRange=wall&&dot(sub(pos,origin),b.f)<=SIGHT_DISTANCE;
 return {origin,state:target?'target':wallInRange?'wall':'clear'};
}
