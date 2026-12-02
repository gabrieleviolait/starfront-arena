import {GLASS_COLOR} from './cockpit.js';
// Original lightweight aerospace-inspired geometry. Front +Z; no gameplay hitbox changes.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const d=Math.hypot(...v);return d>1e-10?v.map(x=>x/d):[0,1,0]};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const M=[.55,.61,.67],A=[.70,.74,.78],D=[.13,.17,.22],G=[.045,.14,.23],R=[.31,.37,.43];
function tri(out,a,b,c,col,na,nb,nc){const v=cross(sub(b,a),sub(c,a));if(Math.hypot(...v)<1e-9)return;const n=norm(v);for(const [p,q] of [[a,na],[b,nb],[c,nc]])out.push(...p,...(q||n),...col)}
function quad(o,a,b,c,d,col){tri(o,a,b,c,col);tri(o,a,c,d,col)}
// Loft with elliptic/superelliptic cross-sections and continuous vertex normals.
// sections = [z, half-width, half-height, vertical center]; caps remain hard.
export function loft(out,sections,col,{x=0,sides=16,exponent=.82,caps=true}={}){
 const power=v=>Math.sign(v)*Math.pow(Math.abs(v),exponent);
 const rings=sections.map(([z,w,h,y=0])=>Array.from({length:sides},(_,j)=>{const a=j*Math.PI*2/sides;return [x+w*power(Math.cos(a)),y+h*power(Math.sin(a)),z]}));
 const normals=rings.map((ring,i)=>ring.map((p,j)=>norm(cross(sub(ring[(j+1)%sides],ring[(j+sides-1)%sides]),sub(rings[Math.min(i+1,rings.length-1)][j],rings[Math.max(0,i-1)][j])))));
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides,a=rings[i][j],b=rings[i][k],c=rings[i+1][k],d=rings[i+1][j],na=normals[i][j],nb=normals[i][k],nc=normals[i+1][k],nd=normals[i+1][j];tri(out,a,b,c,col,na,nb,nc);tri(out,a,c,d,col,na,nc,nd)}
 if(caps)for(const i of [0,rings.length-1]){const [z,,,y=0]=sections[i],center=[x,y,z];for(let j=0;j<sides;j++){const k=(j+1)%sides;if(i===0)tri(out,center,rings[i][k],rings[i][j],col);else tri(out,center,rings[i][j],rings[i][k],col)}}
}
// Tapered wing root and airfoil-inspired cross section, with a solid trailing edge.
function wing(out,side,stations,col){
 const ring=([x,y,front,rear,h])=>[[side*x,y,front],[side*x,y+h*.76,front*.70+rear*.30],[side*x,y+h,front*.32+rear*.68],[side*x,y,rear],[side*x,y-h*.55,front*.30+rear*.70],[side*x,y-h*.66,front*.72+rear*.28]];
 const rr=stations.map(ring);
 for(let i=0;i<rr.length-1;i++)for(let j=0;j<6;j++){const k=(j+1)%6;const q=[rr[i][j],rr[i][k],rr[i+1][k],rr[i+1][j]];quad(out,...(side===1?q.reverse():q),col)}
 for(const i of [0,rr.length-1])for(let j=1;j<5;j++){const q=[rr[i][0],rr[i][j],rr[i][j+1]];tri(out,...((i===0)===(side===1)?q:q.reverse()),col)}
}
function nozzle(out,x,y,z,r){
 // Annular, open nozzle: outer metal collar and inward-facing dark throat.
 const sides=24,ring=(zz,rr,j)=>[x+rr*Math.cos(j*2*Math.PI/sides),y+rr*Math.sin(j*2*Math.PI/sides),zz];
 for(let j=0;j<sides;j++){const k=(j+1)%sides;const a=ring(z,r,j),b=ring(z,r,k),c=ring(z+.22,r*1.14,k),d=ring(z+.22,r*1.14,j);quad(out,a,b,c,d,A);quad(out,b,a,ring(z,r*.73,j),ring(z,r*.73,k),R);quad(out,ring(z,r*.73,k),ring(z,r*.73,j),ring(z+.40,r*.53,j),ring(z+.40,r*.53,k),D)}
}
const PROFILES={
 interceptor:{width:.77,height:.50,nose:4.85,span:2.70,engine:1.1205,accent:[.19,.67,.91]},
 assault:{width:1.08,height:.70,nose:4.35,span:3.60,engine:1.35,accent:[.86,.42,.13]},
 falcon:{width:.76,height:.53,nose:4.95,span:2.70,engine:1.1205,accent:[.76,.61,.27]},
 raptor:{width:1.12,height:.66,nose:4.60,span:3.48,engine:1.35,accent:[.80,.13,.20]},
 sentinel:{width:1.25,height:.84,nose:3.90,span:3.75,engine:1.35,accent:[.17,.54,.88]}
};
// Distinct pressurized canopy shapes. Collar and frame rings are part of the same mesh.
export function cockpitGeometry(out,type,w=1,h=.7){
 const heavy=type==='heavy',light=type==='falcon'||type==='interceptor',armored=type==='raptor'||type==='sentinel';
 const sides=heavy?16:light?24:20,exponent=heavy?.50:armored?.68:.95;
 const section=heavy?[[.18,.68,.17,1.08],[.68,.96,.37,1.10],[1.35,.95,.39,1.10],[2.04,.77,.27,1.05],[2.60,.46,.13,.98]]:
 [[-1.42,.19,.075,.82],[-1.02,light?.36:.43,.19,.91],[-.50,light?.51:.59,light?.34:.32,1.02],[.20,light?.49:.56,.31,.98],[.85,.40,.22,.85],[1.45,.24,.105,.63],[1.89,.065,.028,.44]].map(([z,x,y,c])=>[z,x*w,y*h,c*h]);
 const collar=section.map(([z,x,y,c])=>[z,x*1.14,y*.75,c-(heavy?.075:h*.095)]);
 loft(out,collar,R,{sides,exponent});
 loft(out,section,GLASS_COLOR,{sides,exponent});
 // Thin metallic perimeter collars; bridge and strike craft get additional protective hoops.
 const bands=heavy?[0,1,3]:armored?[0,2,5]:type==='assault'?[0,2,5]:[0,5];
 for(const i of bands){const a=section[i],b=section[i+1];if(!b)continue;const band=(heavy?.11:.055)/Math.max(.01,b[0]-a[0]);const row=t=>a.map((v,k)=>v+(b[k]-v)*t).map((v,k)=>k===1||k===2?v*1.045:v);
  loft(out,[row(0),row(Math.min(.35,band))],heavy?[.42,.48,.54]:[.40,.46,.51],{sides,exponent,caps:false});
 }
 return out;
}
export function fighterGeometry(type){
 const p=PROFILES[type]||PROFILES.assault,o=[],w=p.width,h=p.height,z=p.nose,e=p.engine,s=p.span;
 loft(o,[[-3.72,w*.52,h*.60],[-3.28,w*.82,h*.82],[-2.2,w,h],[-.65,w*1.01,h*.96],[.85,w*.86,h*.82],[2.0,w*.66,h*.56],[z*.78,w*.32,h*.27],[z,w*.055,h*.065]],M);
 // Canopy nested in the upper fuselage, with metal collar and tapered glass.
 cockpitGeometry(o,type,w,h);
 for(const side of [-1,1]){
  const sweep=type==='falcon'||type==='interceptor',forward=sweep?1.58:1.22;
  wing(o,side,[[w*.55,-.04,forward,-2.80,.25],[e,-.035,forward-.28,-2.97,.23],[s*.70,-.09,-.55,-3.15,.135],[s,-.16,sweep?-2.65:-1.98,-3.48,.045]],M);
  // Rounded nacelles blended into wing roots, in the same position as exhaust effects.
  loft(o,[[-3.80,.37,.36,-.02],[-3.42,.49,.43,-.02],[-2.70,.53,.44,-.015],[-1.55,.48,.36,.02],[-.35,.35,.23,.06],[.72,.16,.12,.04],[1.12,.045,.045,.02]],R,{x:side*e});
  loft(o,[[-3.02,.37,.12,.34],[-2.35,.39,.17,.37],[-1.32,.26,.12,.31],[-.80,.08,.04,.22]],A,{x:side*e,sides:12});
  nozzle(o,side*e,-.02,-3.83,.34);
  // Short fin and localized identification stripe.
  wing(o,side,[[s*.67,-.04,-1.62,-2.44,.027],[s*.91,-.09,-2.13,-2.72,.025]],p.accent);
  if(type==='assault'||type==='raptor')loft(o,[[-1.85,.19,.16,-.18],[-.65,.24,.20,-.18],[1.12,.18,.12,-.18],[1.8,.075,.075,-.18]],D,{x:side*s*.60,sides:12});
 }
 return new Float32Array(o);
}
// Reconcile coincident normals only across gentle creases. Keep hard armour edges,
// topology, positions, colors and both imported Viper LOD triangle counts unchanged.
export function smoothFuselage(data,threshold=.88){
 const out=new Float32Array(data),groups=new Map();
 for(let i=0;i<out.length;i+=9){const key=[0,1,2].map(k=>Math.round(out[i+k]*10000)).join(',');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)}
 for(const ids of groups.values()){
  if(ids.length<2)continue;
  const unique=[];for(const i of ids){const n=norm(Array.from(data.slice(i+3,i+6)));if(!unique.some(q=>dot(n,q)>.9999))unique.push(n)}
  for(const i of ids){const n=norm(Array.from(data.slice(i+3,i+6))),sum=[0,0,0];for(const q of unique)if(dot(n,q)>=threshold)q.forEach((v,k)=>sum[k]+=v);const s=norm(sum);out.set(s,i+3)}
 }
 return out;
}
