import {INFERNO_EXTENT,INFERNO_ROCKS,INFERNO_LAKE,lavaRiver,lavaWidth} from './inferno-map.js';
const localizeHUD=value=>globalThis.StarfrontI18n?.t(value)??value;
import {CONTACT_COLORS,contactState} from './contact-colors.js?v=14';
import {SPACE_RADIUS,CARRIER_BOUNDS,VOLUMES,PASSAGES} from './maps.js?v=8';
import {DOME_ROOM} from './carrier-dome.js';
import {CITY_EXTENT,CITY_BUILDINGS,CITY_BRIDGES} from './city-map.js';
import {ARCTIC_EXTENT,FJORD_BRIDGE,ICE_TUNNELS,ICE_FLOES,arcticCoast,floePosition} from './arctic-map.js?v=2';
import {JUNGLE_EXTENT,JUNGLE_LANDMARKS,jungleRiver} from './jungle-map.js?v=2';
import {SPACE_OBSTACLES} from './space-obstacles.js';
// North-up map: +X east, -Z north. Altitude is shown separately.
const carrierExtent=Math.max(CARRIER_BOUNDS.max[0]-CARRIER_BOUNDS.min[0],CARRIER_BOUNDS.max[2]-CARRIER_BOUNDS.min[2])/2;
const carrierShafts=PASSAGES.filter(p=>p.id.endsWith('-shaft'));
export function globalPoint(pos,map,size){
 const extent=map==='inferno'?INFERNO_EXTENT:map==='jungle'?JUNGLE_EXTENT:map==='arctic'?ARCTIC_EXTENT:map==='carrier'?carrierExtent:map==='city'?CITY_EXTENT:SPACE_RADIUS;
 const center=map==='carrier'?CARRIER_BOUNDS.center:[0,0,0];
 const k=size/2-5;
 return [size/2+(pos[0]-center[0])/extent*k,size/2+(pos[2]-center[2])/extent*k];
}
export function navigationLayout(w,h,touch,bottom=12){
 if(touch){
  const size=Math.round(Math.min(64,Math.max(38,h*.17),w*.12)),gap=8;
  return {size,x:(w-size*2-gap)/2,y:h-bottom-size-12,gap};
 }
 const size=Math.min(h<640?96:124,Math.max(44,Math.floor((w-52)/2)));
 return {size,x:h<740?Math.min(250,w-size*2-24):24,y:Math.max(65,h-size-128),gap:12};
}
export function drawNavigation(ctx,me,players,map,w,h,touch,time=0,bottom){
 const {size,x,y,gap}=navigationLayout(w,h,touch,bottom),radius=size/2,rx=x+radius,ry=y+radius,range=map==='carrier'?230:map==='city'?540:450;
 ctx.save();ctx.lineWidth=1;ctx.font=(touch?'8':'10')+'px monospace';ctx.textAlign='center';
 ctx.fillStyle='#071422e8';ctx.strokeStyle='#6297b5a0';ctx.beginPath();ctx.arc(rx,ry,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
 for(let i=1;i<3;i++){ctx.beginPath();ctx.arc(rx,ry,radius*i/3,0,Math.PI*2);ctx.stroke()}
 ctx.beginPath();ctx.moveTo(rx-radius,ry);ctx.lineTo(rx+radius,ry);ctx.moveTo(rx,ry-radius);ctx.lineTo(rx,ry+radius);ctx.stroke();
 const sin=Math.sin(me.yaw),cos=Math.cos(me.yaw),scale=(radius-4)/range;
 for(const p of players){
  if(p.id===me.id||p.dead)continue;
  const dx=p.pos[0]-me.pos[0],dz=p.pos[2]-me.pos[2];
  if(Math.hypot(dx,dz)>range)continue;
  const px=(dx*cos+dz*sin)*scale,py=(-dx*sin+dz*cos)*scale;
  ctx.fillStyle=CONTACT_COLORS[contactState(me,p)];ctx.fillRect(rx+px-2,ry+py-2,4,4);
 }
 const tracked=players.find(p=>p.id===me.lockId&&!p.dead&&!p.protect&&contactState(me,p)!=='ally');
 if(tracked&&!me.dead&&!me.stopped){
  const dx=tracked.pos[0]-me.pos[0],dz=tracked.pos[2]-me.pos[2],dy=tracked.pos[1]-me.pos[1];
  const px=(dx*cos+dz*sin)*scale,py=(-dx*sin+dz*cos)*scale,dist=Math.hypot(px,py);
  const k=Math.min(1,(radius-10)/Math.max(dist,.001)),tx=rx+px*k,ty=ry+py*k;
  const color=me.lockTime>=1?'#ff5267':'#ffad65';
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.5;
  ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash([]);
  ctx.translate(tx,ty);ctx.rotate(Math.atan2(py,px)+Math.PI/2);
  ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(5,0);ctx.lineTo(0,6);ctx.lineTo(-5,0);ctx.closePath();ctx.stroke();
  if(dist>radius-10){ctx.beginPath();ctx.moveTo(-4,-8);ctx.lineTo(0,-12);ctx.lineTo(4,-8);ctx.stroke();}
  ctx.restore();
  ctx.fillStyle=color;ctx.fillText(String(Math.round(Math.hypot(dx,dy,dz))),tx,Math.max(y+9,ty-10));
 }
 ctx.fillStyle='#b8f5ff';ctx.beginPath();ctx.moveTo(rx,ry-5);ctx.lineTo(rx+3,ry+4);ctx.lineTo(rx-3,ry+4);ctx.closePath();ctx.fill();ctx.fillStyle='#b3d2e6';ctx.fillText('RADAR Ø '+(range*2)+' u',rx,y+size+13,touch?size+5:undefined);
 const gx=x+size+gap;ctx.translate(gx,y);ctx.fillStyle='#071422e8';ctx.fillRect(0,0,size,size);ctx.strokeStyle='#6297b5a0';ctx.strokeRect(.5,.5,size-1,size-1);ctx.save();ctx.beginPath();ctx.rect(1,1,size-2,size-2);ctx.clip();
 ctx.strokeStyle='#34546970';for(let i=1;i<4;i++){const v=size*i/4;ctx.beginPath();ctx.moveTo(v,0);ctx.lineTo(v,size);ctx.moveTo(0,v);ctx.lineTo(size,v);ctx.stroke()}
 if(map==='carrier'){
  for(const onDeck of [false,true]){
   ctx.fillStyle=onDeck?(me.pos[1]<-90?'#98613c':'#38677e'):'#192e3d';
   for(const v of VOLUMES){
    if((me.pos[1]>=v.min[1]&&me.pos[1]<=v.max[1])!==onDeck)continue;
    if(v.polygon){
     ctx.beginPath();
     v.polygon.forEach(([x,z],i)=>{
      const p=globalPoint([x,0,z],map,size);
      if(i)ctx.lineTo(...p);
      else ctx.moveTo(...p);
     });
     ctx.closePath();
     ctx.fill();
     continue;
    }
    const [left,top]=globalPoint(v.min,map,size),[right,bottom]=globalPoint(v.max,map,size);
    if(v===DOME_ROOM){
     if(onDeck){
      ctx.beginPath();
      ctx.ellipse((left+right)/2,(top+bottom)/2,(right-left)/2,(bottom-top)/2,0,0,Math.PI*2);
      ctx.fill();
     }
     continue;
    }
    ctx.fillRect(left,top,right-left,bottom-top);
   }
  }
  ctx.strokeStyle='#e6ac58';
  for(const shaft of carrierShafts){
   const [sx,sy]=globalPoint(shaft.center,map,size);
   ctx.strokeRect(sx-2.5,sy-2.5,5,5);
  }
 }else if(map==='city'){
  for(const {x,z,w,d,top} of CITY_BUILDINGS){
   const a=globalPoint([x-w/2,0,z-d/2],map,size),b=globalPoint([x+w/2,0,z+d/2],map,size);
   ctx.fillStyle=top>=me.pos[1]?'#335f78':'#213646';ctx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
  }
  ctx.fillStyle='#627082';
  for(const {spans} of CITY_BRIDGES)for(const span of spans){
   const a=globalPoint(span.min,map,size),b=globalPoint(span.max,map,size);
   ctx.fillRect(a[0],a[1],b[0]-a[0],Math.max(1,b[1]-a[1]));
  }
 }else if(map==='arctic'){
  drawFjord(ctx,size,time);
 }else if(map==='inferno'){
  drawInfernoRadar(ctx,size,me.pos[1]);
 }else if(map==='jungle'){
  drawJungle(ctx,size);
  }else{
   ctx.strokeStyle='#6bafcbbb';ctx.beginPath();ctx.arc(radius,radius,radius-5,0,Math.PI*2);ctx.stroke();
   drawSpace(ctx,size,me.pos[1]);
  }
 ctx.fillStyle='#a1bed1';ctx.fillText('N',radius,10);
 const [px,py]=globalPoint(me.pos,map,size);ctx.translate(px,py);ctx.rotate(me.yaw);ctx.strokeStyle='#7edff5';ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,-13);ctx.stroke();ctx.fillStyle='#e3fbff';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,5);ctx.lineTo(0,3);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();ctx.restore();ctx.fillStyle='#b3d2e6';ctx.fillText(localizeHUD(touch?'MAPPA':'MAPPA GLOBALE'),radius,size+13);ctx.restore();
}

function drawSpace(ctx,size,altitude){
 const scale=(size/2-5)/SPACE_RADIUS;
 for(const {origin,type,axes,min,max,radius} of SPACE_OBSTACLES){
  const [x,y]=globalPoint(origin,'space',size);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-Math.atan2(axes.f[0],axes.f[2]));
  ctx.globalAlpha=altitude>=min[1]-35&&altitude<=max[1]+35?1:.50;
  ctx.strokeStyle=type==='station'?'#86c2ea':type==='rock'?'#c29778':'#ddd4b0';
  const span=Math.max(2,radius*scale);
  ctx.beginPath();
  if(type==='station'){
   ctx.moveTo(-span,0);ctx.lineTo(span,0);ctx.moveTo(0,-span*.62);ctx.lineTo(0,span*.62);
  }else if(type==='ship')ctx.rect(-Math.max(1,span*.38),-span,Math.max(2,span*.76),span*2);
  else ctx.arc(0,0,span*.72,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
 }
}

function drawJungle(ctx,size){
 const point=(x,z)=>globalPoint([x,0,z],'jungle',size);
 const a=point(-JUNGLE_EXTENT,-JUNGLE_EXTENT),b=point(JUNGLE_EXTENT,JUNGLE_EXTENT);
 ctx.fillStyle='#213e30';ctx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
 ctx.strokeStyle='#64a7a5';ctx.lineWidth=(b[0]-a[0])*52/JUNGLE_EXTENT;
 ctx.beginPath();ctx.moveTo(...point(jungleRiver(-JUNGLE_EXTENT),-JUNGLE_EXTENT));
 for(let z=-JUNGLE_EXTENT+56;z<=JUNGLE_EXTENT;z+=56)ctx.lineTo(...point(jungleRiver(z),z));
 ctx.stroke();
 ctx.fillStyle='#d5bc79';
 for(const {x,z,w,d} of JUNGLE_LANDMARKS){
  const [left,top]=point(x-w/2,z-d/2),[right,bottom]=point(x+w/2,z+d/2);
  ctx.fillRect(left,top,right-left,Math.max(1.4,bottom-top));
 }
}

function drawFjord(ctx,size,time){
 const point=(x,z)=>globalPoint([x,0,z],'arctic',size);
 const a=point(-ARCTIC_EXTENT,-ARCTIC_EXTENT),b=point(ARCTIC_EXTENT,ARCTIC_EXTENT);
 ctx.fillStyle='#15394e';ctx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
 for(const side of [-1,1]){
  ctx.beginPath();
  ctx.moveTo(...point(side*ARCTIC_EXTENT,-ARCTIC_EXTENT));
  for(let z=-ARCTIC_EXTENT;z<=ARCTIC_EXTENT;z+=84)ctx.lineTo(...point(arcticCoast(z,side),z));
  ctx.lineTo(...point(side*ARCTIC_EXTENT,ARCTIC_EXTENT));
  ctx.closePath();ctx.fillStyle='#3d6170';ctx.fill();ctx.strokeStyle='#6b9bae';ctx.stroke();
 }
 const bridge=FJORD_BRIDGE;
 ctx.beginPath();ctx.moveTo(...point(bridge.minX,bridge.z));ctx.lineTo(...point(bridge.maxX,bridge.z));
 ctx.strokeStyle='#f0bd85';ctx.lineWidth=1.5;ctx.stroke();
 ctx.strokeStyle='#9ce1eb';ctx.lineWidth=2;
 for(const tunnel of ICE_TUNNELS){
  ctx.beginPath();ctx.moveTo(...point(tunnel.x,tunnel.z0));ctx.lineTo(...point(tunnel.x,tunnel.z1));ctx.stroke();
 }
 ctx.fillStyle='#96c9d6';
 for(const floe of ICE_FLOES){
  const [x,,z]=floePosition(floe,time);
  const [px,py]=point(x,z);
  const scale=(size*.5-5)/ARCTIC_EXTENT*.75;
  ctx.beginPath();ctx.ellipse(px,py,floe.rx*scale,floe.rz*scale,0,0,Math.PI*2);ctx.fill();
 }
}

function drawInfernoRadar(ctx,size,alt){
 const point=(x,z)=>globalPoint([x,0,z],'inferno',size),k=(size/2-5)/INFERNO_EXTENT;
 ctx.fillStyle='#322726';ctx.fillRect(5,5,size-10,size-10);
 ctx.strokeStyle='#e65d25';ctx.lineWidth=2*lavaWidth(0)*k;ctx.beginPath();for(let z=-INFERNO_EXTENT;z<=INFERNO_EXTENT;z+=50){const p=point(lavaRiver(z),z);if(z===-INFERNO_EXTENT)ctx.moveTo(...p);else ctx.lineTo(...p);}ctx.stroke();
 ctx.fillStyle='#f17a29';ctx.beginPath();ctx.ellipse(...point(0,0),INFERNO_LAKE.rx*k,INFERNO_LAKE.rz*k,0,0,Math.PI*2);ctx.fill();
 for(const rock of INFERNO_ROCKS){const p=point(rock.center[0],rock.center[2]);ctx.fillStyle=rock.max[1]>=alt?'#7b625c':'#594442';ctx.beginPath();ctx.ellipse(...p,(rock.max[0]-rock.min[0])*.5*k,(rock.max[2]-rock.min[2])*.5*k,0,0,Math.PI*2);ctx.fill();}
}
