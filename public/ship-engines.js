import {TURTLE_NOZZLES} from './turtle-spec.js?v=1';
import {RAPTOR_NOZZLES} from './raptor-geometry.js?v=2';
// Visual scale only. Flight physics use the unscaled simulation dimensions.
export const shipVisualScale=ship=>ship==='sentinel'?1.15:1;

// Each nozzle is [x, y, mouthZ, outerRadius, depth] in unscaled hull coordinates.
const pair=(x,y,z,radius,depth)=>[[-x,y,z,radius,depth],[x,y,z,radius,depth]];

export const SHIP_NOZZLES={
 turtle:{procedural:TURTLE_NOZZLES,canvas:TURTLE_NOZZLES},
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

export function nozzlePlumes(nozzles){
 return nozzles.map(([x,y,z,radius])=>[x,y,z,radius*.68]);
}

const housing=[.28,.32,.36],steel=[.53,.56,.60],flange=[.70,.73,.77];
const seal=[.105,.12,.14],liner=[.43,.31,.23],throat=[.085,.15,.20],chamber=[.055,.066,.08];
// Z is measured forward from the mouth, so the profile folds back into the nozzle.
const PROFILE=[
 [1,.75,housing],[.70,.92,housing],[.64,1,steel],[.50,1,steel],
 [.46,.91,seal],[.33,.91,housing],[.21,1,steel],[.045,1,steel],
 [0,.94,flange],[0,.76,flange],[.08,.72,liner],[.32,.56,liner],
 [.37,.53,throat],[.44,.50,chamber]
];

export function nozzleFaces(nozzles,sides=16,detailed=false){
 const faces=[];
 for(const [x,y,z,radius,depth] of nozzles){
  const segments=radius<.25?Math.min(sides,8):sides;
  const angles=Array.from({length:segments},(_,i)=>i*Math.PI*2/segments);
  const rings=PROFILE.map(([offset,width])=>angles.map(a=>[
   x+Math.cos(a)*radius*width,y+Math.sin(a)*radius*width,z+offset*depth
  ]));
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i],color=PROFILE[i][2];
   for(let j=0;j<segments;j++){
    const next=(j+1)%segments;
    // Alternating metal segments give the casing seams and the liner visible tiles.
    const shade=(color===steel||color===liner)&&j%2===0?.73:1;
    faces.push({points:[a[j],b[j],b[next],a[next]],color:color.map(v=>v*shade)});
   }
  }
  faces.push({points:[...rings.at(-1)].reverse(),color:chamber});
  if(detailed){
   // Recessed mouth fasteners and dark expansion joints within the existing rim.
   const point=(a,r,zz)=>[x+Math.cos(a)*radius*r,y+Math.sin(a)*radius*r,zz];
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4,w=.068,zz=z-.009;
    faces.push({points:[point(a-w,.78,zz),point(a-w,.91,zz),point(a+w,.91,zz),point(a+w,.78,zz)].reverse(),color:[.20,.23,.26]});
    faces.push({points:[point(a-w*.55,.80,zz-.004),point(a-w*.55,.89,zz-.004),point(a+w*.55,.89,zz-.004),point(a+w*.55,.80,zz-.004)].reverse(),color:flange});
   }
  }
 }
 return faces;
}
