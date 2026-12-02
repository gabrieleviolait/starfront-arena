// Geometry sits against the deck or hull, leaving the middle of the flight path open.
export const LOWER_DECK_PROPS=[];
const steel=[.31,.38,.42],brass=[.57,.34,.15],socket=[.10,.14,.17];
const amber=[1,.47,.12],ice=[.19,.76,1];

function box(pos,size,color,lit=false){
 const [x,y,z]=pos,[a,b,c]=size;
 const p=(i,j,k)=>[x+i*a,y+j*b,z+k*c];
 const corners=[
  [p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],
  [p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1)],
  [p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1)],
  [p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1)],
  [p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)],
  [p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)],
 ];
 LOWER_DECK_PROPS.push({pos,faces:corners.map(points=>({points,color,lit}))});
}

// Each section is [x, y, z, radius]. Faceted rings form pipe bends and couplings.
function pipe(sections,color,lit=false,sides=8){
 const first=sections[0],last=sections.at(-1);
 const pos=first.slice(0,3).map((value,axis)=>(value+last[axis])/2);
 const rings=sections.map(([x,y,z,r])=>Array.from({length:sides},(_,i)=>{
  const angle=i*2*Math.PI/sides;
  return [x+r*Math.cos(angle),y+r*Math.sin(angle),z];
 }));
 const faces=[];
 for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
  const next=(j+1)%sides,back=rings[i-1],front=rings[i];
  faces.push({points:[back[j],back[next],front[next],front[j]],color,lit});
 }
 faces.push({points:[...rings[0]].reverse(),color,lit},{points:rings.at(-1),color,lit});
 LOWER_DECK_PROPS.push({pos,faces});
}

for(const side of [-1,1]){
 const x=-200+side*34;
 for(let z=-386;z<190;z+=48){
  const end=Math.min(z+48,190);
  pipe([[x,-134,z,1.9],[x,-134,end,1.9]],steel);
  pipe([[x,-140,z,1.15],[x,-140,end,1.15]],brass);
  pipe([[x,-134,z,2.4],[x,-134,z+2,2.4]],socket);
  const cableX=x-side*2.7;
  for(let lane=0;lane<2;lane++){
   const y=-145-lane*2.6;
   pipe([[cableX,y,z,.48],[cableX-side*.7,y-3.8,z+(end-z)*.32,.48],
    [cableX-side*1.1,y-4.9,z+(end-z)*.62,.48],[cableX,y,end,.48]],
    lane?[.26,.15,.13]:[.105,.12,.15],false,6);
  }
  box([x,-148,z+1],[2.5,4.4,1.15],socket);
  box([x-side*2.55,-149,z+1],[.21,.38,.76],ice,true);
 }
}

for(const x of [-281,-119]){
 // Engine housings and ring collars run along the walls of the aft chamber.
 pipe([[x,-189,213,5],[x,-189,223,13],[x,-189,305,13],[x,-189,320,7]],steel,false,12);
 for(const z of [228,249,270,291,306]){
  pipe([[x,-189,z,13.8],[x,-189,z+3.4,13.8]],socket,false,12);
  pipe([[x,-189,z+3.4,13.45],[x,-189,z+4.4,13.45]],amber,true,12);
 }
 pipe([[x,-189,320,6.8],[x,-189,321,6.6]],amber,true,12);
 for(const offset of [-9,9]){
  const a=x+offset;
  pipe([[a,-171,233,2],[a,-169,243,2],[a,-169,294,2],[a,-171,310,2]],brass);
 }
}
// Three auxiliary drive outlets built into the stern bulkhead.
for(const x of [-252,-200,-148]){
 const y=-158;
 box([x,y,338],[23,21,2],socket);
 pipe([[x,y,330,16],[x,y,334,20],[x,y,338,20]],steel,false,16);
 pipe([[x,y,328.7,13.4],[x,y,330,15.2]],amber,true,16);
 pipe([[x,y,327.5,10.6],[x,y,328.7,12.1]],socket,false,16);
 pipe([[x,y,326.5,6.1],[x,y,327.5,8.2]],[1,.70,.30],true,16);
 for(const side of [-1,1]){
  box([x+side*17,y-14,335],[1.7,3.8,2],brass);
 }
}

for(const x of [-266,-233,-167,-134]){
 box([x,-202,-532],[13,5.6,6],socket);
 box([x,-196,-534],[11,1.6,4.5],steel);
 box([x,-194.3,-534],[9,.17,3.8],[.08,.40,.56],true);
 for(const offset of [-6,-2,2,6]){
  box([x+offset,-194.1,-534],[1,.12,2],ice,true);
 }
}

const OUTLETS=[
 {pos:[-235,-148,133],side:1,period:0},
 {pos:[-165,-149,76],side:-1,period:3.8},
 {pos:[-235,-154,12],side:1,period:5.2},
 {pos:[-165,-145,-58],side:-1,period:0},
 {pos:[-233,-150,-127],side:1,period:4.6},
 {pos:[-165,-156,-196],side:-1,period:0},
 {pos:[-235,-149,-267],side:1,period:5.7},
 {pos:[-165,-151,-334],side:-1,period:3.9},
];
for(const {pos:[x,y,z],side,period} of OUTLETS){
 box([x,y,z],[2.2,4.6,4.6],socket);
 box([x+2.3*side,y,z],[.26,3.3,3.3],steel);
 for(const offset of [-2,2])box([x+2.7*side,y,z+offset],[.4,1.9,.45],period?amber:ice,true);
}

const jitter=(n)=>{
 const mixed=Math.imul(n^(n>>>16),0x45d9f3b);
 return ((mixed^(mixed>>>16))>>>0)/4294967296;
};

// Continuous shorts branch and change shape. Separate faults arc in a short volley.
export function lowerDeckArcs(time,visible){
 const arcs=[];
 for(const [index,{pos,side,period}] of OUTLETS.entries()){
  if(!visible(pos))continue;
  const phase=period?(time+index*.93)%period:0;
  if(period&&phase>.56)continue;
  const frame=Math.floor(time*22),seed=frame*313+index*7919;
  const intensity=period?(.45+.55*jitter(seed))*(1-phase*.75):.56+.31*jitter(seed);
  const [x,y,z]=pos;
  const start=[x+3.4*side,y,z-1.6],reach=period?15:9;
  const bolt=Array.from({length:7},(_,i)=>{
   const fraction=i/6;
   const variation=i>0&&i<6?1:0;
   return [start[0]+side*fraction*reach,
    y+fraction*4+(jitter(seed+i*183)-.5)*7*variation,
    start[2]+fraction*12+(jitter(seed+i*977)-.5)*5*variation];
  });
  arcs.push({points:bolt,intensity,period});
  const joint=bolt[3];
  arcs.push({points:[joint,[joint[0]+side*3,joint[1]-3,joint[2]-2],
   [joint[0]+side*7,joint[1]-6,joint[2]-1]],intensity:intensity*.55,period});
  if(!period)continue;
  const age=(phase*3)%1;
  for(let spark=0;spark<5;spark++){
   const launch=seed-frame*313+spark*935,v=[side*(4+jitter(launch+16)*14),4+jitter(launch+53)*11,(jitter(launch+29)-.5)*27];
   const point=t=>[start[0]+v[0]*t,y+v[1]*t-13*t*t,z+v[2]*t];
   arcs.push({points:[point(Math.max(0,age-.09)),point(age)],intensity:intensity*(1-age*.65),period});
  }
 }
 return arcs;
}
