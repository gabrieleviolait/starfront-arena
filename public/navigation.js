import {SPACE_RADIUS,VOLUMES} from './maps.js';
// North-up map: +X east, -Z north. Altitude is shown separately.
export function globalPoint(pos,map,size){const extent=map==='carrier'?300:SPACE_RADIUS;const k=size/2-5;return [size/2+pos[0]/extent*k,size/2+pos[2]/extent*k]}
export function navigationLayout(w,h,touch){const size=Math.min(touch?76:h<640?96:124,Math.max(44,Math.floor((w-52)/2)));return {size,x:touch?Math.max(8,(w-size*2-12)/2,h<650?112:8):h<740?Math.min(250,w-size*2-24):24,y:touch?Math.max(160,h-size-245):Math.max(65,h-size-128),gap:12}}
export function drawNavigation(ctx,me,players,map,w,h,touch){
 const {size,x,y,gap}=navigationLayout(w,h,touch),radius=size/2,rx=x+radius,ry=y+radius,range=map==='carrier'?230:450;
 ctx.save();ctx.lineWidth=1;ctx.font=(touch?'8':'10')+'px monospace';ctx.textAlign='center';
 ctx.fillStyle='#071422e8';ctx.strokeStyle='#6297b5a0';ctx.beginPath();ctx.arc(rx,ry,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
 for(let i=1;i<3;i++){ctx.beginPath();ctx.arc(rx,ry,radius*i/3,0,Math.PI*2);ctx.stroke()}
 ctx.beginPath();ctx.moveTo(rx-radius,ry);ctx.lineTo(rx+radius,ry);ctx.moveTo(rx,ry-radius);ctx.lineTo(rx,ry+radius);ctx.stroke();
 const sin=Math.sin(me.yaw),cos=Math.cos(me.yaw);
 for(const p of players){if(p.id===me.id||p.dead)continue;const dx=p.pos[0]-me.pos[0],dz=p.pos[2]-me.pos[2];const px=(dx*cos+dz*sin)/range*radius,py=(-dx*sin+dz*cos)/range*radius;if(Math.hypot(px,py)>radius-4)continue;ctx.fillStyle='#ff8b7b';ctx.fillRect(rx+px-2,ry+py-2,4,4)}
 ctx.fillStyle='#b8f5ff';ctx.beginPath();ctx.moveTo(rx,ry-5);ctx.lineTo(rx+3,ry+4);ctx.lineTo(rx-3,ry+4);ctx.closePath();ctx.fill();ctx.fillStyle='#b3d2e6';ctx.fillText('RADAR · '+range+'u',rx,y+size+13);
 const gx=x+size+gap;ctx.translate(gx,y);ctx.fillStyle='#071422e8';ctx.fillRect(0,0,size,size);ctx.strokeStyle='#6297b5a0';ctx.strokeRect(.5,.5,size-1,size-1);ctx.save();ctx.beginPath();ctx.rect(1,1,size-2,size-2);ctx.clip();
 ctx.strokeStyle='#34546970';for(let i=1;i<4;i++){const v=size*i/4;ctx.beginPath();ctx.moveTo(v,0);ctx.lineTo(v,size);ctx.moveTo(0,v);ctx.lineTo(size,v);ctx.stroke()}
 if(map==='carrier'){for(const v of VOLUMES){const a=globalPoint(v.min,map,size),b=globalPoint(v.max,map,size);ctx.fillStyle='#25475b';ctx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}}else{ctx.strokeStyle='#6bafcbbb';ctx.beginPath();ctx.arc(radius,radius,radius-5,0,Math.PI*2);ctx.stroke()}
 ctx.fillStyle='#a1bed1';ctx.fillText('N',radius,10);
 const [px,py]=globalPoint(me.pos,map,size);ctx.translate(px,py);ctx.rotate(me.yaw);ctx.strokeStyle='#7edff5';ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,-13);ctx.stroke();ctx.fillStyle='#e3fbff';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,5);ctx.lineTo(0,3);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();ctx.restore();ctx.fillStyle='#b3d2e6';ctx.fillText('MAPPA GLOBALE',radius,size+13);ctx.restore();
}
