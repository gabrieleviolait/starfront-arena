// Permanent render-only Nile groves and isolated desert oases.
const tau=Math.PI*2;
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
export const EGYPT_OASES=Object.freeze([
 {x:-2950,z:650,rx:205,rz:132,phase:.7},
 {x:2800,z:-650,rx:170,rz:118,phase:2.1},
 {x:-1150,z:-3100,rx:215,rz:146,phase:4.3},
 {x:-900,z:3100,rx:190,rz:120,phase:5.7}
].map(Object.freeze));
const shape=(a,phase)=>1+.105*Math.sin(a*3+phase)+.055*Math.cos(a*5-phase);
function point(o,a,r,y){const k=r*shape(a,o.phase);return [o.x+Math.cos(a)*o.rx*k,y,o.z+Math.sin(a)*o.rz*k];}
export function oasisRadius(o,x,z){
 const u=(x-o.x)/o.rx,v=(z-o.z)/o.rz;
 return Math.hypot(u,v)/shape(Math.atan2(v,u),o.phase);
}
export function egyptOasisClear(x,z,rx,rz){
 return EGYPT_OASES.every(o=>Math.abs(x-o.x)>rx+o.rx*1.9+100||Math.abs(z-o.z)>rz+o.rz*1.9+100);
}
// The CPU and GLSL share the same four irregular elliptical shorelines.
export const egyptOasisGLSL=EGYPT_OASES.map(o=>`oasis=min(oasis,oasisRadius(p.xz,vec2(${o.x.toFixed(1)},${o.z.toFixed(1)}),vec2(${o.rx.toFixed(1)},${o.rz.toFixed(1)}),${o.phase.toFixed(3)}));`).join('\n ');
export function egyptOasisGround(floor){
 const out=[];
 for(const o of EGYPT_OASES)for(const [r,color,material] of [[1.48,[.48,.49,.28],14],[1.20,[.34,.40,.22],14],[1.04,[.42,.51,.36],14],[1,[.075,.29,.28],13]]){
  const ring=Array.from({length:48},(_,i)=>point(o,i*tau/48,r,floor));
  // Fan instead of a potentially concave polygon.
  for(let i=0;i<48;i++)out.push({points:[[o.x,floor,o.z],ring[(i+1)%48],ring[i]],color,material});
 }
 return out;
}
export function egyptRemotePlants(floor,nile,nileHalf){
 const r=rng(628504),palms=[],shrubs=[];
 // Four long banks; the first crowns start well beyond the flight boundary.
 for(const sign of [-1,1])for(const side of [-1,1])for(let i=0;i<34;i++){
  const z=sign*(2350+i*78+(r()-.5)*65);
  const x=nile(z)+side*(nileHalf(z)+42+r()*47);
  const h=32+r()*37;
  palms.push({x,z,y:floor,h,phase:r()*tau,lean:(r()-.5)*7,kind:'nile'});
  if(i%2===0)shrubs.push({x:x+side*(12+r()*27),z:z+10,y:floor,h:4+r()*8,w:7+r()*8,phase:r()*tau,kind:'nile'});
 }
 for(const o of EGYPT_OASES){
  const count=16;
  for(let i=0;i<count;i++){
   const a=(i+(r()-.5)*.8)*tau/count;
   const [x,y,z]=point(o,a,1.14+r()*.43,floor),h=32+r()*42;
   palms.push({x,y,z,h,phase:r()*tau,lean:(r()-.5)*10,kind:'oasis'});
  }
  for(let i=0;i<42;i++){
   const a=r()*tau,[x,y,z]=point(o,a,1.045+r()*.63,floor);
   shrubs.push({x,y,z,h:3+r()*13,w:5+r()*13,phase:r()*tau,kind:'oasis'});
  }
 }
 return {palms,shrubs};
}
export function egyptRemoteVegetation(floor,nile,nileHalf){
 const {palms,shrubs}=egyptRemotePlants(floor,nile,nileHalf),out=[];
 const push=(points,color,material)=>out.push({points,color,material});
 for(const p of palms){
  const {x,y,z,h,phase,lean}=p,r=h*.046,top=[x+lean,y+h,z],mid=[x+lean*.35,y+h*.54,z];
  const ring=(c,w,i)=>[c[0]+Math.cos(i*tau/5)*w,c[1],c[2]+Math.sin(i*tau/5)*w];
  for(const [a,b,ra,rb] of [[[x,y,z],mid,r,r*.79],[mid,top,r*.79,r*.55]])for(let i=0;i<5;i++)
   push([ring(a,ra,i),ring(b,rb,i),ring(b,rb,i+1),ring(a,ra,i+1)],[.39,.28,.16],4);
  // Drooping date-palm silhouettes with broad, folded fronds.
  for(let i=0;i<8;i++){
   const a=phase+i*tau/8,dx=Math.cos(a),dz=Math.sin(a),l=h*(.36+.07*Math.sin(i*2.7+phase)),w=l*.15;
   const root=top,crest=[top[0]+dx*l*.48,top[1]+l*.18,top[2]+dz*l*.48],tip=[top[0]+dx*l,top[1]-l*.25,top[2]+dz*l];
   const edge=s=>[crest[0]+s*dz*w,crest[1]-w*.38,crest[2]-s*dx*w];
   const c=[.20+.075*Math.sin(i+phase),.34+.055*Math.cos(i*2+phase),.115];
   for(const s of [-1,1]){push([root,edge(s),crest],c,5);push([crest,edge(s),tip],c.map(v=>v*(s===1?.84:1.04)),5);}
  }
 }
 for(const {x,y,z,h,w,phase} of shrubs){
  const color=[.26+.055*Math.sin(phase),.37+.07*Math.cos(phase),.145];
  // Three uneven foliage lobes; shorter grassy blades at their foot.
  for(let k=0;k<3;k++){
   const a=phase+k*tau/3,cx=x+Math.cos(a)*w*.45,cz=z+Math.sin(a)*w*.45;
   const top=[cx+w*.10,y+h*(.78+.21*Math.sin(k+phase)),cz];
   const ring=i=>[cx+Math.cos(i*tau/5+a)*w*.62,y+.2,cz+Math.sin(i*tau/5+a)*w*.62];
   for(let i=0;i<5;i++)push([ring(i),top,ring(i+1)],color.map(v=>v*(.83+.18*Math.sin(i+phase))),5);
  }
  for(let i=0;i<5;i++){
   const a=phase+i*tau/5,dx=Math.cos(a),dz=Math.sin(a);
   push([[x-dz*.6,y,z+dx*.6],[x+dz*.6,y,z-dx*.6],[x+dx*w*.64,y+h*.65,z+dz*w*.64]],[.37,.43,.20],5);
  }
 }
 return out;
}
