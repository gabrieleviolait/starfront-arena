import {TURTLE_NOZZLES} from './turtle-spec.js?v=2';
import {RAPTOR_NOZZLES} from './raptor-geometry.js?v=4';
import {TITAN_MOUNTS} from './titan-geometry.js?v=4';
// Visual scale only. Flight physics use the unscaled simulation dimensions.
export const shipVisualScale=ship=>ship==='sentinel'?1.15:1;

// Each nozzle is [x, y, mouthZ, outerRadius, depth] in unscaled hull coordinates.
const pair=(x,y,z,radius,depth)=>[[-x,y,z,radius,depth],[x,y,z,radius,depth]];

// Enlarge only the inner pair; preserve nozzle positions and the other four/six mounts.
const titanNozzles=TITAN_MOUNTS.map(([x,y,z,r])=>[x,y,z,r*1.15*(Math.abs(x)<1.2?1.20:1),.68]);
const turtleNozzles=TURTLE_NOZZLES.map(([x,y,z,r,d])=>[x,y,z,r*(Math.abs(x)<1.5?1.20:1),d]);
export const SHIP_NOZZLES={
 heavy:{procedural:titanNozzles,canvas:titanNozzles},
 turtle:{procedural:turtleNozzles,canvas:turtleNozzles},
 assault:{
  procedural:[[0,-.045,-4.23,.71,.83],...pair(1.35,-.035,-3.85,.37,.70)],
  canvas:[[0,-.035,-3.79,.65,.79],...pair(1.34,.025,-3.53,.34,.55)]
 },
 falcon:{
  procedural:[[0,-.06,-4.18,.56,.70],...pair(1.12,-.035,-3.75,.29,.58)],
  canvas:[[0,-.05,-3.75,.54,.73],...pair(1.12,.025,-3.53,.27,.54)]
 },
 interceptor:{
  // Both imported LODs share the same fuselage and wingtip mounting points.
  asset:[[0,-.19,-1.89,.22,.52],...pair(.43,-.23,-1.87,.17,.52),...pair(4.61,-.24,-1.13,.19,.42)],
  procedural:[[0,-.07,-4.04,.25,.46],...pair(.40,-.08,-4.03,.15,.41),...pair(2.63,-.28,-3.65,.17,.42)],
  canvas:[[0,-.03,-3.68,.24,.63],...pair(.39,-.06,-3.19,.15,.65),...pair(2.64,-.17,-3.65,.17,.42)]
 },
 sentinel:{
  asset:pair(.59,-.24,-3.65,.46,1.02),
  procedural:pair(2.7145,.05,-4.90,.71,.67),
  canvas:pair(1.35,.025,-3.53,.39,.62)
 },
 raptor:{
  // Twin nacelles, matching the real Raptor concept mesh in both renderers.
  procedural:RAPTOR_NOZZLES,
  canvas:RAPTOR_NOZZLES
 },
 renegade:{
  asset:[[0,-.25,-4.23,.54,.93],...pair(2.65,-.34,-3.86,.26,.56)],
  procedural:[[0,.01,-4.30,.56,.81],...pair(1.35,-.03,-3.70,.30,.53)],
  canvas:[[0,-.03,-3.84,.49,1.20],...pair(1.35,.025,-3.52,.25,.49)]
 }
};

export function nozzlePlumes(nozzles,ship){
 return nozzles.map(([x,y,z,radius])=>[x,y,z,ship==='heavy'?radius/1.15:radius*.68]);
}

// Layered thermal alloy, carbon seals, ceramic liner and heat-discoloured metal.
const housing=[.23,.27,.31],steel=[.48,.53,.58],flange=[.64,.69,.74];
const seal=[.075,.085,.10],liner=[.34,.265,.19],throat=[.065,.105,.14],chamber=[.025,.035,.045];
const collar=[.34,.40,.45],burnt=[.24,.19,.28],rib=[.42,.47,.51],recess=[.045,.055,.065];
const ENGINE_STYLES=Object.freeze({
 interceptor:{armour:.035,panels:4,case:[.25,.32,.38]},
 falcon:{armour:.055,panels:4,case:[.29,.35,.40]},
 assault:{armour:.075,panels:6,case:[.30,.36,.38]},
 raptor:{armour:.10,panels:6,case:[.20,.23,.27]},
 renegade:{armour:.10,panels:6,case:[.20,.23,.27]},
 sentinel:{armour:.12,panels:8,case:[.23,.34,.43]},
 heavy:{armour:.14,panels:8,case:[.27,.31,.35]},
 turtle:{armour:.16,panels:8,case:[.28,.30,.32]}
});
// Z points forward from the mouth. The surface turns into the recessed throat.
// Keep the original mouth coordinates and open aperture: plasma is independent.
const PROFILE=[
 [1,.75,housing],[.79,.83,housing],[.71,.96,collar],[.65,1,steel],
 [.57,1,steel],[.54,.91,seal],[.46,.91,housing],[.43,.97,collar],
 [.35,.97,collar],[.30,.90,seal],[.22,.90,housing],[.16,1,steel],
 [.065,1,steel],[.025,.98,flange],[0,.94,flange],[0,.78,collar],
 [.035,.75,burnt],[.095,.73,liner],[.18,.69,liner],[.24,.65,burnt],
 [.28,.65,seal],[.31,.59,throat],[.44,.55,throat],[.58,.51,chamber]
];

export function nozzleFaces(nozzles,sides=16,detailed=false,ship='assault'){
 const faces=[],style=ENGINE_STYLES[ship]||ENGINE_STYLES.assault;
 for(const [x,y,z,radius,depth] of nozzles){
  const segments=radius<.25?Math.min(sides,8):sides;
  const angles=Array.from({length:segments},(_,i)=>i*Math.PI*2/segments);
  const point=(a,r,zz)=>[x+Math.cos(a)*radius*r,y+Math.sin(a)*radius*r,z+zz*depth];
  const add=(points,color)=>faces.push({points,color});
  // Angular armour varies by class, but tapers to the unchanged circular mouth.
  const rings=PROFILE.map(([offset,width],i)=>angles.map(a=>{
   const armour=i<12?style.armour*Math.sin(Math.PI*offset)*(.5+.5*Math.cos(a*4)):0;
   return point(a,width+armour,offset);
  }));
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i],material=PROFILE[i][2];
   const color=material===housing?style.case:material;
   for(let j=0;j<segments;j++){
    const next=(j+1)%segments;
    const shade=material===steel||material===liner||material===burnt?(j%2===0?.78:1):1;
    add([a[j],b[j],b[next],a[next]],color.map(v=>v*shade));
   }
  }
  add([...rings.at(-1)].reverse(),chamber);
  // Individual external actuator / heat-sink cassettes: recessed dark plates,
  // raised metallic end flanges and three slots, all behind the nozzle mouth.
  const strip=(a,b,r0,r1,back,front,color)=>{
   const A=point(a,r0,back),B=point(b,r0,back),C=point(b,r1,front),D=point(a,r1,front);
   add([A,B,C,D],color);
  };
  const radial=(a,b,inner,outer,zz,color)=>add([
   point(a,inner,zz),point(a,outer,zz),point(b,outer,zz),point(b,inner,zz)
  ].reverse(),color);
  const count=radius<.25?4:style.panels;
  for(let j=0;j<count;j++){
   const a=j*2*Math.PI/count,w=Math.PI/count*.53;
   const rr=1.05+style.armour;
   // Faceted boxes around the outer collar, with real raised side walls.
   const back=.20,front=.48;
   strip(a-w,a+w,rr,rr,back,front,recess);
   strip(a-w,a+w,1.005,rr,.15,back,rib);
   strip(a-w,a+w,rr,1.005,front,.54,style.case);
   add([point(a-w,1.005,.15),point(a-w,rr,back),point(a-w,rr,front),point(a-w,1.005,.54)],style.case);
   add([point(a+w,1.005,.54),point(a+w,rr,front),point(a+w,rr,back),point(a+w,1.005,.15)],style.case);
   for(let k=0;k<3;k++){
    const at=.235+k*.072;
    strip(a-w*.83,a+w*.83,rr+.009,rr+.009,at,at+.025,k===0?steel:rib);
   }
   // Ceramic liner petals with shaded joints, outside the hot central bore.
   radial(a-w*.73,a+w*.73,.66,.72,.10,burnt);
   radial(a-w*.73,a-w*.48,.66,.72,.098,seal);
  }
  // Central afterburner: a segmented outer retaining collar, independent
  // of the hot aperture, with lighter narrow clamps on the Falcon.
  if((ship==='assault'||ship==='falcon'||ship==='renegade')&&Math.abs(x)<.01){
   const n=ship==='falcon'?6:8,w=Math.PI/n*.55;
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n;
    radial(a-w,a+w,.94,1.015,.035,steel);
    strip(a-w,a+w,1.015,1.045,.035,.15,collar);
    strip(a-w,a+w,1.045,1.005,.15,.23,flange);
   }
  }
  if(ship==='sentinel'){
   // Compact segmented armour protecting the outer lip, leaving the bore open.
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4,w=.13;
    radial(a-w,a+w,.94,1.055,.035,steel);
    strip(a-w,a+w,1.055,1.095,.035,.16,collar);
    strip(a-w,a+w,1.095,1.035,.16,.24,flange);
   }
  }
  if(detailed){
   // Inset fasteners on the annular rear face (never across the exhaust).
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4,w=.068;
    radial(a-w,a+w,.80,.91,-.012,seal);
    radial(a-w*.55,a+w*.55,.82,.89,-.018,flange);
   }
  }
 }
 return faces;
}
