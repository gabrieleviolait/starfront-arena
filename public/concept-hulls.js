// Concept-inspired physical mesh upgrades, shared by hangar and flight.
// Existing engine and weapon attachment coordinates are intentionally retained.
import {loft} from './fuselage.js';
import {GLASS_COLOR,isGlassColor} from './cockpit.js';
import {faceSource} from './hull-detail.js';
const alloy=[.56,.59,.63],edge=[.76,.79,.81],dark=[.16,.19,.22],joint=[.24,.27,.30],black=[-2,.12,0],trim=[-2,.58,0],light=[-4,0,0];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function face(out,points,color,normal){
 let q=points;
 if(normal&&dot(cross(sub(q[1],q[0]),sub(q[2],q[0])),normal)<0)q=[...q].reverse();
 faceSource(q,color,out);
}
// Real beveled armour, flat upper plate and chamfered perimeter.
function armor(out,x,y,z,w,h,l,col=alloy){
 const rings=[[-l,w*.78,h*.72],[-l*.78,w,h],[l*.78,w,h],[l,w*.78,h*.72]].map(([zz,a,b])=>
 [[-a*.78,-b],[a*.78,-b],[a,-b*.62],[a,b*.62],[a*.78,b],[-a*.78,b],[-a,b*.62],[-a,-b*.62]].map(([xx,yy])=>[x+xx,y+yy,z+zz]));
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8,a=rings[i][j],b=rings[i][k],c=rings[i+1][k],d=rings[i+1][j];
  face(out,[a,b,c,d],j===3||j===5?edge:j===0?joint:col,[a[0]-x,a[1]-y,0]);
 }
 face(out,rings[0],joint,[0,0,-1]);face(out,rings.at(-1),col,[0,0,1]);
}
function stripe(out,x,y,z,w,l,color=light){
 face(out,[[x-w,y,z-l],[x-w,y,z+l],[x+w,y,z+l],[x+w,y,z-l]],color,[0,1,0]);
}
function vent(out,x,y,z,w,l){
 armor(out,x,y,z,w,.055,l,joint);
 const yy=y+.059;
 stripe(out,x,yy,z,w*.73,l*.77,black);
 for(let i=0;i<5;i++)stripe(out,x,yy+.005,z+l*(i-2)*.28,w*.68,l*.038,trim);
}
function wing(out,side,stations){
 const rings=stations.map(([x,front,back,y,h])=>[
 [side*x,y,front],[side*x,y+h*.78,front*.82+back*.18],[side*x,y+h,front*.30+back*.70],
 [side*x,y,back],[side*x,y-h*.55,front*.24+back*.76],[side*x,y-h*.62,front*.78+back*.22]
 ]);
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<6;j++){
  const k=(j+1)%6,a=rings[i][j],b=rings[i][k],c=rings[i+1][k],d=rings[i+1][j];
  face(out,[a,b,c,d],j===1?alloy:j===0||j===2?edge:joint,[0,j<3?1:-1,0]);
 }
 face(out,rings[0],joint,[-side,0,0]);face(out,rings.at(-1),edge,[side,0,0]);
}
function fighterCanopy(out,lightweight){
 // Long, dark glazed canopy with a raised sill and separate metal frames.
 const rings=[[-1.42,.16,.07,.63],[-1.04,.37,.19,.71],[-.50,.49,.30,.79],[.23,.47,.29,.74],[.92,.34,.21,.56],[1.55,.18,.10,.39],[1.91,.045,.026,.26]].map(([z,w,h,y])=>[z,w*(lightweight?.82:1),h*(lightweight?.87:1),y*(lightweight?.82:1)]);
 loft(out,rings.map(([z,w,h,y])=>[z,w*1.15,h*.67,y-.045]),joint,{sides:12,exponent:.75});
 loft(out,rings,GLASS_COLOR,{sides:16,exponent:.77});
 for(const i of [0,2,5]){
  const a=rings[i],b=rings[i+1],row=t=>a.map((v,k)=>(v+(b[k]-v)*t)*(k===1||k===2?1.04:1));
  loft(out,[row(0),row(.085)],edge,{sides:16,exponent:.77,caps:false});
 }
}
export function conceptFighter(type){
 if(type!=='assault'&&type!=='falcon')return null;
 const scout=type==='falcon',out=[],k=scout?.83:1,e=1.35*k;
 const profile=scout?[[-3.85,.56,.35],[-2.8,.74,.50],[-1.5,.78,.57],[.45,.62,.48],[1.8,.48,.34],[3.25,.25,.16],[4.92,.025,.025]]:
 [[-3.85,.75,.49],[-2.8,1.04,.70],[-1.5,1.08,.83],[.45,.87,.69],[1.75,.65,.49],[3.1,.30,.21],[4.15,.025,.025]];
 loft(out,profile,alloy,{sides:12,exponent:.70});
 fighterCanopy(out,scout);
 for(const side of [-1,1]){
  const stations=scout?[[.58*k,1.55,-2.8,0,.20],[1.37*k,.54,-3.0,-.025,.22],[2.35*k,-2.02,-3.23,-.10,.13],[3.25*k,-2.85,-3.50,-.18,.025]]:
   [[.70,1.2,-2.70,0,.24],[1.48,.65,-2.88,-.02,.23],[2.80,-1.55,-2.94,-.09,.15],[3.62,-2.18,-2.88,-.18,.035]];
  wing(out,side,stations);
  // Long coaxial engine nacelles. Mouth is aligned with existing nozzle.
  loft(out,[[-3.70,.40*k,.39*k,-.035],[-3.32,.48*k,.46*k,.01],[-2.67,.52*k,.48*k,.03],[-1.83,.48*k,.39*k,.06],[-1.00,.33*k,.26*k,.06],[-.44,.13*k,.12*k,.03],[-.20,.04,.04,.01]],alloy,{x:side*e,sides:16,exponent:.82});
  for(const z of [-3.02,-2.24])loft(out,[[z-.07,.515*k,.475*k,.03],[z+.045,.51*k,.47*k,.03]],joint,{x:side*e,sides:16,caps:false});
  armor(out,side*e,.39*k,-1.60,.28*k,.11,.44,edge);
  vent(out,side*e,.50*k,-1.68,.22*k,.28);
  // Angular equipment rails and protective wing-mounted hardpoint housings.
  armor(out,side*2.28*k,-.13,-1.15,.16*k,.18,.76,joint);
  armor(out,side*1.13*k,.29*k,.24,.20*k,.15*k,.53,alloy);
  stripe(out,side*1.13*k,.445*k,.24,.045,.32);
  // Thin swept fins preserve the original swept-wing silhouette.
  const x=side*1.18*k;
  const a=[x,.29,-2.08],b=[x+side*.18,.95*k,-3.03],c=[x+side*.23,.26,-3.32];
  face(out,[a,b,c],alloy);face(out,[c,b,a],alloy);
  face(out,[b,[x+side*.20,.87*k,-3.07],c],light);
 }
 return out;
}
// Add mounted three-dimensional modules to the existing heavy or imported
// CC0 hull. Sample the original surface, so components are not floating.
function surfaceSampler(data){
 const ts=[];let width=0,minZ=Infinity,maxZ=-Infinity;
 for(let i=0;i<data.length;i+=9){width=Math.max(width,Math.abs(data[i]));minZ=Math.min(minZ,data[i+2]);maxZ=Math.max(maxZ,data[i+2]);}
 for(let i=0;i+26<data.length;i+=27){
  const a=Array.from(data.slice(i,i+3)),b=Array.from(data.slice(i+9,i+12)),c=Array.from(data.slice(i+18,i+21));
  const d=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
  if(Math.abs(d)<1e-8)continue;
  ts.push({a,b,c,d,glass:isGlassColor(...data.slice(i+6,i+9))});
 }
 function sample(x,z){
  let y=-Infinity,glass=false;
  for(const t of ts){
   const {a,b,c,d}=t,u=((x-a[0])*(c[2]-a[2])-(z-a[2])*(c[0]-a[0]))/d,v=((b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]))/d;
   if(u<0||v<0||u+v>1)continue;
   const h=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
   if(h>y){y=h;glass=t.glass;}
  }
  return Number.isFinite(y)&&!glass?y:null;
 }
 return {width,minZ,maxZ,sample};
}
export function conceptModules(data,type){
 if(!['heavy','raptor','sentinel'].includes(type))return [];
 const out=[],s=surfaceSampler(data),depth=s.maxZ-s.minZ;
 const layouts=type==='heavy'?[[.53,.28,.50,.23,.72],[.53,.48,.46,.20,.63],[.78,.41,.38,.16,.54]]:
 type==='raptor'?[[.34,.31,.30,.23,.70],[.56,.42,.24,.14,.53],[.22,.67,.15,.10,.38]]:
 [[.45,.33,.43,.27,.73],[.68,.44,.38,.23,.54],[.28,.52,.33,.20,.58]];
 for(const side of [-1,1])for(const [xf,zf,w,h,l] of layouts){
  const x=side*xf*s.width,z=s.minZ+zf*depth,y=s.sample(x,z);
  if(y===null)continue;
  const samples=[s.sample(x-w*.55,z-l*.55),s.sample(x+w*.55,z-l*.55),s.sample(x-w*.55,z+l*.55),s.sample(x+w*.55,z+l*.55)];
  if(samples.some(v=>v===null||Math.abs(v-y)>.62))continue;
  const base=Math.min(y,...samples),top=Math.max(y,...samples)+h*.38,cy=(base+top)/2;
  armor(out,x,cy,z,w,(top-base)/2+.035,l,joint);
  armor(out,x,top+.035,z,w*.79,.09,l*.82,alloy);
  vent(out,x,top+.13,z,w*.60,l*.58);
  if(type==='sentinel'){
   for(let j=0;j<4;j++)stripe(out,x+(j-1.5)*w*.32,top+.19,z+l*.53,w*.095,l*.08);
   const yy=top-.035,xx=x+side*w*.88;
   face(out,[[xx,yy-.06,z-l*.45],[xx,yy+.06,z-l*.45],[xx,yy+.06,z+l*.45],[xx,yy-.06,z+l*.45]],light,[side,0,0]);
  }else stripe(out,x,top+.133,z+l*.73,w*.54,.035);
 }
 return out;
}
