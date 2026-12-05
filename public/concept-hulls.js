// Concept-inspired physical mesh upgrades, shared by hangar and flight.
// Existing engine and weapon attachment coordinates are intentionally retained.
import {loft} from './fuselage.js';
import {GLASS_COLOR,isGlassColor} from './cockpit.js';
import {faceSource} from './hull-detail.js';
import {RENEGADE_OUTER_CANNONS} from './laser-mounts.js?v=renegade77';
import {SHIP_NOZZLES} from './ship-engines.js?v=13';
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
  // The old receiver stopped behind the barrel and the new swept leading
  // edge left the barrel suspended. The tapered hardpoint now spans the
  // actual wing chord, with a continuous receiver reaching the barrel.
  const wx=side*2.28*k,rootZ=scout?-2.66:-2.03;
  armor(out,wx,-.13,(rootZ+.13)/2,.23*k,.22,(.13-rootZ)/2,joint);
  armor(out,wx,-.105,(rootZ+.20)/2,.18*k,.18,(.20-rootZ)/2,alloy);
  armor(out,wx,-.12,.025,.17*k,.15,.23,edge);
  vent(out,wx,.088,rootZ+.40,.135*k,.20);
  // Raised fairing ties the engine bay to the wing root.
  armor(out,side*1.73*k,.14,-2.14,.20*k,.16,.68,joint);
  armor(out,side*1.73*k,.30,-2.14,.14*k,.045,.55,edge);
  for(const z of [-2.57,-2.36,-2.15])stripe(out,side*1.73*k,.349,z,.105*k,.023,black);
  // Recover the contrasting longitudinal mechanical rails and rear access caps.
  armor(out,side*.57*k,.38*k,-1.75,.10*k,.09,.63,edge);
  armor(out,side*e,.46*k,-2.53,.22*k,.055,.27,joint);
  armor(out,side*1.13*k,.29*k,.24,.20*k,.15*k,.53,alloy);
  stripe(out,side*1.13*k,.445*k,.24,.045,.32);
  // Thin swept fins preserve the original swept-wing silhouette.
  const x=side*1.18*k;
  const a=[x,.29,-2.08],b=[x+side*.18,1.10*k,-3.03],c=[x+side*.23,.26,-3.32];
  const left=[a,b,c].map(q=>[q[0]-.065,q[1],q[2]]);
  const right=[a,b,c].map(q=>[q[0]+.065,q[1],q[2]]);
  face(out,left,alloy,[-1,0,0]);face(out,right,alloy,[1,0,0]);
  for(let i=0;i<3;i++){const j=(i+1)%3;face(out,[left[i],left[j],right[j],right[i]],i===0?edge:joint);}
  face(out,[right[1],[right[1][0],right[1][1]-.12,right[1][2]-.04],right[2]],light);
 }
 out.push(...rearDorsalModules(out,type));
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
// Raptor's imported CC0 wing is swept differently from the procedural hull.
 // Find a genuine exterior point behind each existing receiver and connect
 // it with a solid tapered strut. Used also by the CPU fallback.
export function raptorWeaponMounts(data){
 const s=surfaceSampler(data),out=[];
 for(const side of [-1,1]){
  const x=side*1.72;
  let root=null,best=Infinity;
  for(let z=-2.8;z<=.55;z+=.15)for(let ax=.65;ax<=2.25;ax+=.12){
   const xx=side*ax,y=s.sample(xx,z);
   if(y===null)continue;
   const cost=Math.hypot((xx-x)*1.5,z+.60)+Math.abs(y-.02)*.45;
   if(cost<best){best=cost;root=[xx,y-.12,z];}
  }
  if(!root)continue;
  const end=[x,-.10,.40],d=sub(end,root),len=Math.hypot(...d);
  if(len>1e-5){
   const axis=d.map(v=>v/len);
   let r=cross(axis,[0,1,0]);const rl=Math.hypot(...r);
   r=rl>1e-6?r.map(v=>v/rl):[1,0,0];
   const u=cross(r,axis);
   const ring=(q,w,h)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>q.map((v,i)=>v+r[i]*a+u[i]*b));
   const a=ring(root,.32,.24),b=ring(end,.30,.23);
   for(let j=0;j<4;j++){const k=(j+1)%4;face(out,[a[j],a[k],b[k],b[j]],joint,sub(a[j],root));}
   face(out,a,joint,axis.map(v=>-v));face(out,b,alloy,axis);
  }
  armor(out,root[0],root[1],root[2],.37,.19,.42,joint);
  armor(out,x,-.10,.33,.36,.25,1.06,alloy);
  armor(out,x,-.10,1.28,.24,.20,.34,joint);
  armor(out,x,-.10,1.53,.17,.15,.20,edge);
  vent(out,x,.15,.35,.22,.48);
  stripe(out,x,.215,.91,.16,.036);
 }
 return out;
}
// Reinforced Renegade dorsal shoulders and wingtip weapon receivers.
// Sample the original skin and bury the fairing roots into it, rather than
// placing rectangular modules above thin wings. All four laser muzzles stay
// independent of this purely cosmetic structure.
// Armoured aft collar, open at both ends, and solid load-bearing shoulder
// fairings. The nozzle coordinates are shared with the actual plasma renderer.
export function renegadeAftArmor(data,mode='asset'){
 const s=surfaceSampler(data),out=[];
 const shell=[.36,.40,.45],rim=[.51,.55,.59],edgePaint=[.43,.47,.52],inner=[.19,.23,.27];
 const [cx,cy,mouth,radius,depth]=SHIP_NOZZLES.renegade[mode][0];
 // Thick faceted mantle around the central afterburner; no disk is ever
 // placed across the exhaust. Start slightly forward of the flame plane.
 const sections=[[mouth+.035,1.10],[mouth+.12,1.26],[mouth+.36,1.34],[mouth+.68,1.32],[mouth+Math.max(1.0,depth+.20),1.16],[mouth+Math.max(1.34,depth+.43),.93]];
 const sides=16;
 const ring=(z,r)=>Array.from({length:sides},(_,i)=>{
  const a=i*2*Math.PI/sides;
  return [cx+Math.cos(a)*radius*r,cy+Math.sin(a)*radius*r,z];
 });
 const outer=sections.map(([z,r])=>ring(z,r));
 for(let k=0;k<outer.length-1;k++)for(let j=0;j<sides;j++){
  const n=(j+1)%sides,A=outer[k],B=outer[k+1],a=(j+.5)*2*Math.PI/sides;
  face(out,[A[j],A[n],B[n],B[j]],k===0?rim:j%4===0?edgePaint:shell,[Math.cos(a),Math.sin(a),0]);
 }
 const lip=ring(sections[0][0],1.025),back=ring(sections[1][0],1.045);
 for(let j=0;j<sides;j++){
  const n=(j+1)%sides;
  face(out,[outer[0][j],lip[j],lip[n],outer[0][n]],rim,[0,0,-1]);
  const a=(j+.5)*2*Math.PI/sides;
  face(out,[lip[j],back[j],back[n],lip[n]],inner,[-Math.cos(a),-Math.sin(a),0]);
 }
 // Upper and lower skins of the cross-fuselage fairings, sampled from the
 // actual hull. They fill the lateral gaps instead of floating above them.
 for(const side of [-1,1]){
  const engine=SHIP_NOZZLES.renegade[mode].find(n=>n[0]*side>0);
  const endX=Math.abs(engine[0]);
  const z0=mouth+.84;
  const rootY=s.sample(side*.45,z0)??cy+.40;
  const endZ=engine[2]+Math.max(.60,engine[4]);
  const endY=s.sample(side*endX,endZ)??engine[1]+engine[3]*.70;
  const stations=[[.28,z0+.20,.42,.55,rootY],[.72,z0+.12,.37,.69,rootY],[1.10,z0+.22,.31,.76,null],[Math.max(1.20,endX*.78),endZ+.04,.28,.64,null],[endX,endZ,.22,.48,endY]];
  const rings=[];
  for(const [x,z,h,l,known] of stations){
   const f=Math.min(1,x/endX),fallback=rootY+(endY-rootY)*f;
   const top=known??s.sample(side*x,z)??fallback;
   const y=top-.09,lower=Math.min(y-h,cy+.05);
   // Solid chamfered section in YZ, with buried roots and a tapered crown.
   rings.push([[side*x,lower,z-l*.70],[side*x,lower,z+l*.70],[side*x,y+h*.54,z+l],[side*x,y+h,z+l*.46],[side*x,y+h,z-l*.50],[side*x,y+h*.40,z-l]]);
  }
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<6;j++){
   const n=(j+1)%6,A=rings[k],B=rings[k+1];
   const ay=A[j][1]+A[n][1],az=A[j][2]+A[n][2];
   const my=A.reduce((sum,p)=>sum+p[1],0)/3,mz=A.reduce((sum,p)=>sum+p[2],0)/3;
   face(out,[A[j],A[n],B[n],B[j]],j===3?edgePaint:shell,[0,ay-my,az-mz]);
  }
  face(out,rings[0],inner,[-side,0,0]);face(out,rings.at(-1),shell,[side,0,0]);
  // Tie the dorsal side element to the central fuselage at two longitudinal
  // positions. Broad overlapping armor wedges leave no visible daylight.
  for(const [z,l] of [[-2.45,.42],[-1.78,.44]]){
   const x0=side*.50,x1=side*1.46;
   const y0=s.sample(x0,z)??rootY,y1=s.sample(x1,z)??endY;
   const mid=(y0+y1)/2;
   const P=[[x0,y0-.18,z-l],[x1,y1-.19,z-l*.76],[x1,y1-.19,z+l*.76],[x0,y0-.18,z+l]];
   const Q=[[x0,y0+.11,z-l*.85],[x1,y1+.22,z-l*.60],[x1,y1+.22,z+l*.60],[x0,y0+.11,z+l*.85]];
   face(out,Q,panelColor(),[0,1,0]);face(out,P,inner,[0,-1,0]);
   for(let j=0;j<4;j++){const n=(j+1)%4;face(out,[P[j],P[n],Q[n],Q[j]],shell,j===0?[0,0,-1]:j===2?[0,0,1]:[j===1?side:-side,0,0]);}
  }
 }
 return out;
 function panelColor(){return [.46,.50,.55];}
}
// Twin swept vertical stabilizers, canted outboard like a classic fighter.
// Roots penetrate the reinforced aft fairing; the exhaust remains clear.
export function renegadeTailFins(data,mode='asset',aft=renegadeAftArmor(data,mode)){
 const out=[],surface=surfaceSampler([...data,...aft]);
 const [,cy,mouth,radius]=SHIP_NOZZLES.renegade[mode][0];
 const x0=radius*1.12+.10,zRear=mouth+.23,zFront=mouth+1.48;
 const body=[.39,.44,.49],edgePaint=[.55,.59,.63],rootPaint=[.28,.32,.37];
 for(const side of [-1,1]){
  const x=side*x0;
  const back=surface.sample(x,zRear+.14)??cy+radius*.68;
  const front=surface.sample(x,zFront-.17)??cy+radius*.82;
  const root=Math.min(back,front)-.14,top=Math.max(back,front);
  // Two broad tapered saddles merge the fin into the thick engine fairing.
  armor(out,x,(root+top)/2+.035,(zRear+zFront)/2,.18,(top-root)/2+.085,(zFront-zRear)*.50,rootPaint);
  // Six-point swept silhouette, front +Z, tip displaced outboard.
  const profile=[
   [x,root,zRear],
   [x,root,zFront],
   [side*(x0+.055),front+.17,zFront-.10],
   [side*(x0+.37),top+1.03,mouth+.56],
   [side*(x0+.39),top+1.03,mouth+.20],
   [side*(x0+.13),back+.26,mouth+.14]
  ];
  const thickness=[.125,.125,.095,.043,.037,.075];
  const A=profile.map(([px,y,z],i)=>[px-thickness[i],y,z]);
  const B=profile.map(([px,y,z],i)=>[px+thickness[i],y,z]);
  // Use a triangulated side skin and fully closed chamfered perimeter.
  const sideSkin=(P,normal)=>{for(let j=1;j<P.length-1;j++)face(out,[P[0],P[j],P[j+1]],body,normal);};
  sideSkin(A,[-1,0,0]);sideSkin(B,[1,0,0]);
  for(let j=0;j<A.length;j++){
   const k=(j+1)%A.length,dy=profile[k][1]-profile[j][1],dz=profile[k][2]-profile[j][2];
   face(out,[A[j],A[k],B[k],B[j]],j===3?edgePaint:j===0?rootPaint:body,[0,dz,-dy]);
  }
  // Slim red identification stripe on the upper side of each stabilizer.
  // Non-emissive accent paint; not an extra lamp or weapon.
  const p=profile[3],q=profile[4],a=profile[2],d=profile[5];
  const mix=(u,v,t)=>u.map((n,k)=>n+(v[k]-n)*t);
  const corners=[mix(a,p,.77),mix(d,q,.77),mix(d,q,.89),mix(a,p,.89)];
  const stripe=corners.map(v=>[v[0]+side*.073,v[1],v[2]]);
  face(out,stripe,[.57,.085,.12],[side,0,0]);
 }
 return out;
}
export function renegadeReinforcement(data,mode='asset'){
 const s=surfaceSampler(data),out=renegadeAftArmor(data,mode);
 out.push(...renegadeTailFins(data,mode,out));
 const shell=[.39,.44,.49],panel=[.49,.53,.58],seam=[.21,.25,.30];
 const [outerX,outerY,outerZ,scale]=RENEGADE_OUTER_CANNONS;
 function bridge(a,b,w0,h0,w1,h1){
  const d=sub(b,a),len=Math.hypot(...d);if(len<1e-6)return;
  const axis=d.map(v=>v/len);
  let right=cross(axis,[0,1,0]),rl=Math.hypot(...right);
  right=rl>1e-8?right.map(v=>v/rl):[1,0,0];
  const up=cross(right,axis);
  const ring=(p,w,h)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>p.map((v,k)=>v+right[k]*x+up[k]*y));
  const A=ring(a,w0,h0),B=ring(b,w1,h1);
  for(let k=0;k<4;k++){const j=(k+1)%4;face(out,[A[k],A[j],B[j],B[k]],k===2?panel:shell,sub(A[k],a));}
  face(out,A,seam,axis.map(v=>-v));face(out,B,shell,axis);
 }
 for(const side of [-1,1]){
  // Continuous, swept triangular dorsal crests along the upper shoulders.
  // Search for a real root even on the simplified procedural/Canvas hull.
  const stations=[];
  for(const [z,rise,w] of [[-3.20,.12,.19],[-2.65,.53,.25],[-1.95,.68,.26],[-1.20,.27,.20],[-.72,.06,.12]]){
   let root=null;
   for(const ax of [1.32,1.16,1.48,1.02,1.64,.88]){
    const y=s.sample(side*ax,z);
    if(y!==null){root={x:side*ax,y,z,rise,w};break;}
   }
   if(root)stations.push(root);
  }
  const rings=stations.map(({x,y,z,rise,w})=>[
   [x-w,y-.13,z],[x+w,y-.13,z],[x+w*.74,y+.09,z],
   [x+side*w*.17,y+rise,z],[x-w*.74,y+.09,z]
  ]);
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<5;k++){
   const n=(k+1)%5,A=rings[j],B=rings[j+1];
   face(out,[A[k],A[n],B[n],B[k]],k===2||k===3?panel:shell,k===0?[0,-1,0]:[0,1,0]);
  }
  if(rings.length>1){face(out,rings[0],seam,[0,0,-1]);face(out,rings.at(-1),panel,[0,0,1]);}
  // Fill the rear shoulder gap with a tapered, flush structural spine.
  let rear=null,front=null;
  for(const ax of [1.85,1.65,1.45,1.25,1.05]){
   const y0=s.sample(side*ax,-2.8),y1=s.sample(side*ax,-1.45);
   if(y0!==null&&y1!==null){rear=[side*ax,y0-.045,-2.8];front=[side*ax,y1-.045,-1.45];break;}
  }
  if(rear&&front)bridge(rear,front,.26,.23,.22,.15);
  // Locate the original wingtip/wing skin; the receiver is a connected
  // armoured extension, and the barrel begins inside it.
  let root=null,best=Infinity;
  for(let z=-3.3;z<=-1.1;z+=.10)for(let ax=Math.max(2.4,s.width-1.4);ax<=s.width;ax+=.10){
   const y=s.sample(side*ax,z);if(y===null)continue;
   const cost=Math.hypot((ax-outerX)*1.5,z+2.55)+Math.abs(y-outerY)*.45;
   if(cost<best){best=cost;root=[side*ax,y-.10,z];}
  }
  if(root){
   const receiver=[side*outerX,outerY,outerZ-1.40*scale+.12];
   bridge(root,receiver,.27,.18,.27,.19);
   armor(out,side*outerX,outerY,receiver[2]-.26,.30,.23,.52,shell);
   // Sleeve terminates behind the forward cannon bore.
   armor(out,side*outerX,outerY,outerZ-.88,.23,.19,.43,panel);
  }
 }
 return out;
}
// Two low swept vertical stabilizers on the central aft deck above the
// Sentinel's twin boosters. No emissive material, no changes to hardpoints.
// A shared footprint is fitted to both sides of the actual base hull.
export function sentinelDorsalCrests(data,modules=[]){
 const s=surfaceSampler(data),out=[];
 const shell=[.38,.46,.54],bevel=[.51,.59,.65],root=[.24,.31,.38];
 // Taller clipped crown, short forward edge, confined to the low aft deck.
 const profile=[[0,.22,.10],[.17,.62,.105],[.46,.62,.095],[.83,.20,.075],[1,.035,.055]];
 let fit=null;
 for(const shift of [0,-.10,.12,.24,.36]){
  for(const x of [.64,.76,.53,.88]){
   for(const length of [.78,.62,.48,.36]){
    const z0=s.minZ+.30+shift;
    if(z0+length>s.minZ+1.20)continue;
    // Leave a clear gap to the generated upper/LED modules, even where
    // their base skin is flat. Test projected triangles conservatively.
    let blocked=false;
    for(let i=0;i+26<modules.length;i+=27){
     const xs=[modules[i],modules[i+9],modules[i+18]],zs=[modules[i+2],modules[i+11],modules[i+20]];
     if(Math.max(...zs)<z0-.05||Math.min(...zs)>z0+length+.10)continue;
     for(const side of [-1,1])if(Math.max(...xs)>=side*x-.16&&Math.min(...xs)<=side*x+.16)blocked=true;
     if(blocked)break;
    }
    if(blocked)continue;
    const rings=[-1,1].map(side=>profile.map(([t,h,w])=>{
     const z=z0+t*length,cx=side*x;
     const a=s.sample(cx-w,z),b=s.sample(cx+w,z),c=s.sample(cx,z);
     if(a===null||b===null||c===null)return null;
     return {cx,z,h,w,a,b,c};
    }));
    if(rings.some(r=>r.some(v=>!v)))continue;
    const heights=rings.flat().flatMap(v=>[v.a,v.b,v.c]);
    if(Math.max(...heights)-Math.min(...heights)>.27)continue;
    // Do not climb onto the raised deck: stop before a forward step.
    if(rings.some(r=>r.some(v=>Math.max(v.a,v.b,v.c)>Math.max(r[0].a,r[0].b,r[0].c)+.16)))continue;
    fit=rings;break;
   }
   if(fit)break;
  }
  if(fit)break;
 }
 if(!fit)return out;
 for(let sideIndex=0;sideIndex<2;sideIndex++){
  const side=sideIndex===0?-1:1;
  const rings=fit[sideIndex].map(({cx,z,h,w,a,b,c})=>{
   const crown=Math.max(a,b,c)+h;
   const lean=side*.035*(h/.62);
   const upperHalf=w*.40;
   return [[cx-w,a-.07,z],[cx+w,b-.07,z],
    [cx+lean+upperHalf,crown-.025,z],[cx+lean-upperHalf,crown,z]];
  });
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<4;j++){
   const k=(j+1)%4,A=rings[i],B=rings[i+1];
   const normals=[[0,-1,0],[1,0,0],[0,1,0],[-1,0,0]];
   face(out,[A[j],A[k],B[k],B[j]],j===2?bevel:j===0?root:shell,normals[j]);
  }
  face(out,rings[0],root,[0,0,-1]);
  face(out,rings.at(-1),shell,[0,0,1]);
 }
 return out;
}

export function conceptModules(data,type,mode='asset'){
 // Renegade uses dedicated integrated crests instead of bolt-on vent boxes.
 if(type==='renegade')return renegadeReinforcement(data,mode);
 if(!['heavy','raptor','sentinel'].includes(type))return [];
 const out=[],s=surfaceSampler(data),depth=s.maxZ-s.minZ;
 const layouts=type==='heavy'?[[.53,.28,.50,.23,.72],[.53,.48,.46,.20,.63],[.78,.41,.38,.16,.54]]:
 type==='raptor'?[[.34,.31,.30,.23,.70],[.56,.42,.24,.14,.53],[.22,.67,.15,.10,.38]]:
 [[.45,.33,.43,.27,.73],[.68,.44,.38,.23,.54],[.28,.52,.33,.20,.58]];
 for(const side of [-1,1])for(const [xf,zf,ww,h,ll] of layouts){
  // On thin swept imported wings, shrink the footprint and search nearby
  // instead of silently omitting every module.
  let fit=null;
  for(const dz of [0,-.08,.08,-.16,.16]){
   for(const dx of [0,-.10,.10,-.18]){
    for(const scale of [1,.75,.50]){
     const x=side*(xf+dx)*s.width,z=s.minZ+(zf+dz)*depth,w=ww*scale,l=ll*scale,y=s.sample(x,z);
     if(y===null)continue;
     const samples=[s.sample(x-w*.55,z-l*.55),s.sample(x+w*.55,z-l*.55),s.sample(x-w*.55,z+l*.55),s.sample(x+w*.55,z+l*.55)];
     if(samples.some(v=>v===null||Math.abs(v-y)>.62))continue;
     fit={x,z,w,l,y,samples};break;
    }
    if(fit)break;
   }
   if(fit)break;
  }
  if(!fit)continue;
  const {x,z,w,l,y,samples}=fit;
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
 if(type==='sentinel')out.push(...sentinelDorsalCrests(data,out));
 return out;
}

// Dedicated rear service structures. Anchor to the actual mesh, not a guessed
// floating Y coordinate. All additions are behind the cockpit, above the hull,
// and forward of the plasma mouths; no gameplay hardpoints change.
export function rearDorsalModules(data,type){
 if(!['heavy','assault','falcon','turtle'].includes(type))return [];
 const s=surfaceSampler(data),out=[],heavy=type==='heavy',scout=type==='falcon',turtle=type==='turtle';
 const paint=turtle?[.30,.37,.42]:heavy?[.37,.43,.48]:scout?[.50,.55,.61]:[.40,.46,.51];
 const frame=[.53,.58,.62],carbon=[.09,.12,.15],rib=[.34,.40,.45];
 function mount(x,z,w,l,rise,color=paint){
  // Sample both the chamfered footprint and its centre. Shrink if the
  // surface falls away near a swept edge; bury the feet into the skin.
  for(const scale of [1,.85,.7]){
   const W=w*scale,L=l*scale,ys=[s.sample(x,z),s.sample(x-W*.65,z-L*.70),s.sample(x+W*.65,z-L*.70),s.sample(x-W*.65,z+L*.70),s.sample(x+W*.65,z+L*.70)];
   if(ys.some(y=>y===null))continue;
   const lo=Math.min(...ys)-.055,hi=Math.max(...ys)+rise;
   if(hi-lo>1.0)continue;
   armor(out,x,(lo+hi)/2,z,W,(hi-lo)/2,L,color);
   return {x,z,w:W,l:L,y:hi};
  }
  return null;
 }
 // Small mechanical fasteners and ribs use inexpensive closed boxes.
 function micro(x,y,z,w,h,l,color){
  const p=(a,b,c)=>[x+a*w,y+b*h,z+c*l];
  for(const [normal,points] of [
   [[0,1,0],[p(-1,1,-1),p(-1,1,1),p(1,1,1),p(1,1,-1)]],
   [[0,-1,0],[p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)]],
   [[1,0,0],[p(1,-1,-1),p(1,1,-1),p(1,1,1),p(1,-1,1)]],
   [[-1,0,0],[p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)]],
   [[0,0,-1],[p(-1,-1,-1),p(-1,1,-1),p(1,1,-1),p(1,-1,-1)]],
   [[0,0,1],[p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)]]
  ])face(out,points,color,normal);
 }
 function grille(x,y,z,w,l,count=5){
  // Dark recessed tray enclosed by raised metal rails. The crossbars are
  // actual bevelled solids, not painted lines on the hull.
  armor(out,x,y+.012,z,w,.025,l,carbon);
  const yy=y+.041;
  for(const side of [-1,1]){
   micro(x+side*w*.84,yy,z,w*.14,.028,l*.83,frame);
   micro(x,yy,z+side*l*.83,w*.70,.028,l*.095,frame);
  }
  for(let i=0;i<count;i++){
   const p=(i+.5)/count*1.40-.70;
   micro(x,yy,z+p*l,w*.66,.025,l*.045,rib);
  }
 }
 function hatch(x,y,z,w,l){
  armor(out,x,y+.023,z,w,.035,l,joint);
  armor(out,x,y+.055,z,w*.82,.023,l*.82,paint);
  for(const side of [-1,1])for(const end of [-1,1]){
   micro(x+side*w*.66,y+.080,z+end*l*.59,.026,.014,.028,edge);
  }
  stripe(out,x,y+.080,z+l*.48,w*.35,.016,carbon);
 }
 if(turtle){
  // Super-heavy aft deck: a stepped service spine on the existing armour.
  const spine=mount(0,-4.95,.86,.64,.27);
  if(spine){
   const {x,y,z,w,l}=spine;
   armor(out,x,y+.095,z,w*.65,.125,l*.78,frame);
   hatch(x,y+.22,z+l*.33,w*.48,l*.25);
   grille(x,y+.22,z-l*.36,w*.46,l*.32,5);
  }
  const apu=mount(0,-3.50,.52,.45,.28,joint);
  if(apu){
   armor(out,0,apu.y+.06,apu.z,apu.w*.75,.10,apu.l*.76,paint);
   grille(0,apu.y+.16,apu.z,apu.w*.56,apu.l*.53,5);
  }
  for(const side of [-1,1]){
   const bank=mount(side*1.04,-5.30,.30,.45,.13,joint);
   if(bank)grille(bank.x,bank.y,bank.z,bank.w*.72,bank.l*.78,6);
   // Main pod aft service casing; leave the existing forward cyan strip visible.
   const pod=mount(side*4.12,-4.70,.57,.45,.19);
   if(pod){
    grille(pod.x,pod.y,pod.z-pod.l*.28,pod.w*.72,pod.l*.40,6);
    hatch(pod.x,pod.y,pod.z+pod.l*.38,pod.w*.57,pod.l*.23);
   }
   const outer=mount(side*6.02,-3.65,.32,.38,.10,joint);
   if(outer)grille(outer.x,outer.y,outer.z,outer.w*.68,outer.l*.70,4);
  }
 }else if(heavy){
  // A broad central service spine linking the aft keel to the dorsal deck.
  const spine=mount(0,-3.78,.65,.76,.27);
  if(spine){
   const {x,y,z,w,l}=spine;
   armor(out,x,y+.075,z,w*.57,.105,l*.73,frame);
   hatch(x,y+.180,z+l*.20,w*.38,l*.28);
   grille(x,y+.180,z-l*.40,w*.40,l*.28,4);
  }
  // Avionics/APU hump forward of the spine, between the existing weapon pods.
  const apu=mount(0,-2.70,.43,.37,.31,joint);
  if(apu){
   armor(out,0,apu.y+.07,apu.z,apu.w*.75,.10,apu.l*.73,paint);
   grille(0,apu.y+.17,apu.z,apu.w*.52,apu.l*.52,4);
  }
  for(const side of [-1,1]){
   // Independent cooling banks on the rear keel shoulders.
   const bank=mount(side*.94,-4.04,.24,.46,.10,joint);
   if(bank)grille(bank.x,bank.y,bank.z,bank.w*.72,bank.l*.73,6);
   // Reinforced fairing and maintenance hatch on each main engine pod.
   const pod=mount(side*3.05,-4.33,.55,.48,.20);
   if(pod){
    grille(pod.x,pod.y,pod.z-pod.l*.28,pod.w*.72,pod.l*.40,5);
    hatch(pod.x,pod.y,pod.z+pod.l*.38,pod.w*.57,pod.l*.23);
   }
  }
 }else{
  const spine=mount(0,scout?-3.12:-3.06,scout?.25:.37,scout?.59:.70,scout?.11:.20);
  if(spine){
   const {x,y,z,w,l}=spine;
   armor(out,x,y+.035,z,w*.57,scout?.045:.075,l*.76,frame);
   // Twin narrow thermal ducts on Raven; cleaner compact vents on Falcon.
   for(const side of [-1,1]){
    grille(x+side*w*.58,y,z-l*.15,w*.30,l*.48,scout?3:5);
   }
   hatch(x,y+(scout?.08:.11),z+l*.44,w*.38,l*.18);
  }
  for(const side of [-1,1]){
   // Low swept fairings join the central afterburner to the two nacelles.
   const f=mount(side*(scout?.57:.76),-3.10,scout?.12:.17,scout?.43:.52,scout?.075:.13,joint);
   if(f){
    armor(out,f.x,f.y+.020,f.z,f.w*.70,.040,f.l*.76,paint);
    if(!scout)grille(f.x,f.y+.060,f.z,f.w*.56,f.l*.46,3);
    else stripe(out,f.x,f.y+.061,f.z,f.w*.42,f.l*.25,carbon);
   }
  }
 }
 return out;
}
