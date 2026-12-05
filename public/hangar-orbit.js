import {add,sub,mul,cross,unit,basis,clamp} from './sim.js?v=51';
export const DEFAULT_ORBIT=Object.freeze({azimuth:2.43,elevation:.48});
// Rotate the preview reference frame slowly: the camera follows the ship's yaw,
// so distant scenery drifts without changing the user-selected inspection angle.
export function hangarSceneYaw(t,reduced=false){return reduced?0:.20*Math.sin(t*.24)}
export function moveOrbit(orbit,dx,dy){return {azimuth:(orbit.azimuth-dx*.009)%(Math.PI*2),elevation:clamp(orbit.elevation+dy*.009,-1.30,1.30)}}
export function orbitFrame(ship,orbit,width,height,focal){
 const b=basis(ship.yaw,0,0),distance=(ship.ship==='turtle'?27:ship.ship==='heavy'||ship.ship==='sentinel'?23:19)*(orbit.fit??1);
 const az=orbit.azimuth,el=orbit.elevation,ce=Math.cos(el);
 const offset=add(add(mul(b.r,Math.sin(az)*ce*distance),mul([0,1,0],Math.sin(el)*distance)),mul(b.f,-Math.cos(az)*ce*distance));
 const forward=unit(mul(offset,-1)),right=unit(cross(forward,[0,1,0])),up=unit(cross(right,forward));
 // Translate the camera parallel to its image plane to center the model in the actual preview region.
 const sx=clamp(orbit.x??0,-1.8,1.8)*distance*(width/Math.max(1,height))/focal;
 const sy=clamp(orbit.y??0,-1.8,1.8)*distance/focal;
 const eye=sub(add(ship.pos,offset),add(mul(right,sx),mul(up,sy)));
 return {eye,forward,right,up};
}
// Frame the desktop model closer in its bay. Responsive layouts supply their
// own model-only rectangle and reserve the existing space for touch controls.
export function orbitRegion(a,c,separate=false){
 const fit=separate
  ?Math.max(1,.80*c.height/Math.max(1,Math.min(a.width,a.height)))
  :a.width?clamp(c.height/Math.max(1,a.width)*.39,.82,1.65):1;
 return {fit,x:c.width?2*(a.left+a.width/2-c.left)/c.width-1:0,
 y:c.height?1-2*(a.top+a.height/2-(separate?0:Math.min(32,a.height*.09))-c.top)/c.height:0};
}
export function setupHangarOrbit(root,reset,isActive){
 const stage=root.querySelector('.orbit-preview-space');
 let orbit={...DEFAULT_ORBIT},drag=null;
 function stop(e){if(!drag||(e&&e.pointerId!==drag.id))return;const id=drag.id;drag=null;root.classList.remove('orbit-dragging');if(root.hasPointerCapture?.(id))root.releasePointerCapture(id)}
 root.addEventListener('pointerdown',e=>{if(!isActive()||drag||e.button!==0||e.target.closest('a,button,select,input,label,.match-mode-control,.orbit-development')||(stage?.offsetHeight&&!stage.contains(e.target)))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};root.setPointerCapture(e.pointerId);root.classList.add('orbit-dragging');e.preventDefault()});
 root.addEventListener('pointermove',e=>{if(!isActive()||drag?.id!==e.pointerId)return;orbit=moveOrbit(orbit,e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,stop);
 window.addEventListener('blur',()=>stop());
 root.addEventListener('keydown',e=>{if(!isActive()||e.target!==root)return;const d={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[e.key];if(d){e.preventDefault();orbit=moveOrbit(orbit,...d)}});
 reset.addEventListener('click',()=>{stop();orbit={...DEFAULT_ORBIT}});
 return {stop,frame(canvas){
  const area=stage?.getBoundingClientRect(),separate=!!(area?.width&&area?.height);
  const a=separate?area:root.getBoundingClientRect(),c=canvas.getBoundingClientRect();
  return {...orbit,...orbitRegion(a,c,separate)};
 }};

}
