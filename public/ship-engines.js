// Visual scale only. Flight physics use the unscaled simulation dimensions.
export const shipVisualScale=ship=>ship==='sentinel'?1.08:1;

// Each nozzle is [x, y, mouthZ, outerRadius, depth] in unscaled hull coordinates.
const pair=(x,y,z,radius,depth)=>[[-x,y,z,radius,depth],[x,y,z,radius,depth]];
export const SHIP_NOZZLES={
 sentinel:{
  asset:pair(.59,-.24,-3.65,.46,1.02),
  procedural:pair(2.7145,.05,-4.90,.71,.67),
  canvas:pair(1.35,.025,-3.53,.39,.62)
 },
 raptor:{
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

export function nozzleFaces(nozzles,sides=16){
 const angles=Array.from({length:sides},(_,i)=>i*Math.PI*2/sides);
 const faces=[];
 for(const [x,y,z,radius,depth] of nozzles){
  const rings=PROFILE.map(([offset,width])=>angles.map(a=>[
   x+Math.cos(a)*radius*width,y+Math.sin(a)*radius*width,z+offset*depth
  ]));
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i],color=PROFILE[i][2];
   for(let j=0;j<sides;j++){
    const next=(j+1)%sides;
    // Alternating metal segments give the casing seams and the liner visible tiles.
    const shade=(color===steel||color===liner)&&j%2===0?.73:1;
    faces.push({points:[a[j],b[j],b[next],a[next]],color:color.map(v=>v*shade)});
   }
  }
  faces.push({points:[...rings.at(-1)].reverse(),color:chamber});
 }
 return faces;
}
