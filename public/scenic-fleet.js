// Fixed external formation. Geometry is original and render-only.
// Camera position and graphics quality never alter fleet identity or trajectory.
import {scenicRing,SCENIC_PROFILES} from './scenic-world.js?v=1';
const tau=Math.PI*2;
export const CARRIER_FLEET=Object.freeze(scenicRing({seed:SCENIC_PROFILES.carrier.seed,count:18,inner:1850,outer:2850,minY:460,maxY:1150}).map((v,i)=>Object.freeze({
 ...v,type:i%6===0?'capital':i%3===0?'escort':'frigate',scale:i%6===0?105:i%3===0?37:61,phase:v.yaw
})));
export function fleetPose(ship,time){
 const a=time*.014+ship.phase;
 return {position:[ship.position[0]+Math.sin(a)*65,ship.position[1]+Math.sin(a*.7)*22,ship.position[2]+Math.cos(a)*65],yaw:ship.yaw+Math.sin(a)*.09};
}
const dark=[.22,.28,.36],steel=[.48,.57,.65],light=[.63,.69,.74],blue=[.27,.79,1],warm=[1,.37,.11];
export function fleetGeometry(type){
 const faces=[],glow=[],emit=(points,color,list=faces)=>list.push({points,color});
 const box=(x,y,z,w,h,d,c,list=faces)=>{
  const p=(a,b,e)=>[x+a*w,y+b*h,z+e*d];
  for(const q of [[p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],[p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1)],[p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1)],[p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)],[p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)],[p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)]])emit(q,c,list);
 };
 const width=type==='capital'?.55:type==='escort'?.28:.39;
 const stations=[[-1.95,.06,.065],[-1.32,width*.55,.14],[.04,width,.23],[1.18,width*.95,.20],[1.62,width*.69,.13]];
 const ring=([z,w,h])=>[[-w,0,z],[-w*.72,h,z],[w*.72,h,z],[w,0,z],[w*.72,-h,z],[-w*.72,-h,z]];
 for(let k=0;k<stations.length-1;k++){
  const a=ring(stations[k]),b=ring(stations[k+1]);
  for(let i=0;i<6;i++)emit([a[i],b[i],b[(i+1)%6],a[(i+1)%6]],i===1?light:i===4?dark:steel);
 }
 for(const i of [0,stations.length-1]){const a=ring(stations[i]);emit(i===0?a:[...a].reverse(),dark);}
 box(0,.22,.38,width*.46,.10,.65,dark);
 box(0,.35,.61,width*.29,.13,.30,steel);
 box(0,.50,.70,width*.14,.06,.13,light);
 box(0,.61,.72,.018,.13,.018,steel);
 for(const side of [-1,1]){
  const x=side*width*.84;
  box(x,0,.91,width*.26,.15,.55,dark);
  box(x,0,1.51,width*.21,.13,.10,steel);
  box(x,0,1.622,width*.13,.081,.013,blue,glow);
  box(x,.17,.22,width*.17,.04,.42,light);
  box(x,.20,-.26,.025,.025,.035,side===1?blue:warm,glow);
  for(let j=0;j<5;j++)box(side*width*.74,.235,-.56+j*.19,.035,.012,.023,blue,glow);
 }
 if(type==='capital'){
  for(const side of [-1,1]){
   box(side*width*1.22,-.045,.65,.17,.075,.80,steel);
   box(side*width*1.36,-.045,1.43,.10,.058,.04,blue,glow);
  }
 }
 return {faces,glow};
}
// Convert local geometry to world space for the Canvas panorama, using the
// same yaw convention as the renderer's basis(). No screen-facing cards.
export function fleetWorldPoint(p,ship,pose){
 const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
 return [pose.position[0]+ship.scale*(p[0]*c+p[2]*s),pose.position[1]+ship.scale*p[1],pose.position[2]+ship.scale*(p[0]*s-p[2]*c)];
}
