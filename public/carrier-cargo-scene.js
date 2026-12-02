import {CARGO_ROOT,CARGO_WINGS,CARGO_FLOOR,CARGO_CEILING,CARGO_MOUTHS,CARGO_MOUTH_HEIGHT,CONTAINER_HEIGHT} from './carrier-cargo.js';

const wallSteel=[.23,.29,.33],deckSteel=[.15,.20,.23],ceilingSteel=[.24,.30,.34];
const frameSteel=[.36,.42,.45],recess=[.095,.13,.16],hazard=[.96,.58,.17];
const freightColors=[[.63,.24,.13],[.15,.39,.45],[.62,.45,.17],[.31,.40,.26],[.32,.42,.52]];
const scale=(color,k)=>color.map(value=>value*k);
const face=(list,points,normal,color,lit=false)=>list.push({points,normal,color,lit});

function cargoShell({side,polygon},trim){
 const shell=[];
 const base=polygon.map(([x,z])=>[x,CARGO_FLOOR,z]);
 const roof=polygon.map(([x,z])=>[x,CARGO_CEILING,z]);
 face(shell,side>0?base.reverse():base,[0,1,0],deckSteel);
 face(shell,side<0?roof.reverse():roof,[0,-1,0],ceilingSteel);
 const accent=side<0?[.97,.59,.22]:[.22,.81,.94];
 for(const [index,[x,z]] of polygon.entries()){
  const [u,v]=polygon[(index+1)%polygon.length];
  const dx=u-x,dz=v-z,length=Math.hypot(dx,dz);
  const normal=[-side*dz/length,0,side*dx/length];
  function band(list,t0,t1,y0,y1,color,offset=0,lit=false){
   const point=(t,y)=>[side*Math.max(CARGO_ROOT,side*(x+dx*t+normal[0]*offset)),y,z+dz*t+normal[2]*offset];
   const points=[point(t0,y0),point(t1,y0),point(t1,y1),point(t0,y1)];
   face(list,side>0?points:points.reverse(),normal,color,lit);
  }
  if(index===polygon.length-1){
   const along=value=>(value-z)/dz;
   let start=0;
   for(const [left,right] of [...CARGO_MOUTHS].reverse()){
    const before=along(right),after=along(left),h=CARGO_MOUTH_HEIGHT;
    band(shell,start,before,CARGO_FLOOR,CARGO_CEILING,wallSteel);
    band(shell,before,after,CARGO_FLOOR,-h,wallSteel);
    band(shell,before,after,h,CARGO_CEILING,wallSteel);
    for(const [low,high] of [[-h-3,-h-1],[h+1,h+3]]){
     band(trim,before,after,low,high,accent,.16,true);
    }
    for(const [a,b] of [[before-3/length,before-1/length],[after+1/length,after+3/length]]){
     band(trim,a,b,-h,h,accent,.16,true);
    }
    start=after;
   }
   band(shell,start,1,CARGO_FLOOR,CARGO_CEILING,wallSteel);
   continue;
  }
  band(shell,0,1,CARGO_FLOOR,CARGO_CEILING,wallSteel);
  band(trim,0,1,13,28,recess,.12);
  band(trim,0,1,23,24.3,accent,.25,true);
  band(trim,0,1,-53,-44,recess,.13);
  const segments=Math.max(2,Math.round(length/40));
  for(let i=0;i<segments;i++){
   const t=(i+.5)/segments,half=2.6/length;
   band(trim,t-half,t+half,CARGO_FLOOR,CARGO_CEILING,frameSteel,.19);
   band(trim,t-half,t-half+.8/length,CARGO_FLOOR,CARGO_CEILING,recess,.28);
   band(trim,t-7/length,t+7/length,-41,-38,accent,.23,true);
  }
 }
 return shell;
}

function routeMarks(side,trim){
 const path=[[305,-200],[353,-200],[462,-36],[575,166],[585,217],[534,240],[346,200],[305,200]];
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],length=Math.hypot(u-x,v-z);
  const nx=(z-v)/length,nz=(u-x)/length;
  for(const distance of [-14,14]){
   for(let start=3;start+7<length;start+=18){
    const p=(along,out)=>[(x+(u-x)*along/length+nx*out)*side,CARGO_FLOOR+.18,z+(v-z)*along/length+nz*out];
    const points=[p(start,distance-.65),p(start+7,distance-.65),p(start+7,distance+.65),p(start,distance+.65)];
    face(trim,side<0?points:points.reverse(),[0,1,0],hazard,true);
   }
  }
 }
 for(const [x,z,w,d] of [[349,-201,14,2],[374,-140,12,2],[401,-73,12,2],
  [440,-14,12,2],[481,57,12,2],[522,127,12,2],[558,198,12,2],[467,211,12,2],[375,199,12,2]]){
  const p=(a,b)=>[side*(x+a*w),CARGO_CEILING-.25,z+b*d];
  const points=[p(-1,-1),p(1,-1),p(1,1),p(-1,1)];
  face(trim,side>0?points:points.reverse(),[0,-1,0],[.76,.86,.92],true);
 }
}

function containerMesh(container,paletteOffset){
 const {min:[x0,y0,z0],max:[x1,y1,z1],levels,index}=container;
 const faces=[];
 for(const [bottom,top,level] of Array.from({length:levels},(_,i)=>[
  y0+i*CONTAINER_HEIGHT,y0+(i+1)*CONTAINER_HEIGHT,i,
 ])){
  const color=freightColors[(index+paletteOffset+level)%freightColors.length];
  function panel(a,b,normal,shade,slats,doors=false){
   const steel=scale(frameSteel,shade);
   const painted=scale(color,shade);
   const point=(t,y)=>[a[0]+(b[0]-a[0])*t,bottom+(top-bottom)*y,a[1]+(b[1]-a[1])*t];
   function plate(t0,t1,y0,y1,col){
    face(faces,[point(t0,y0),point(t1,y0),point(t1,y1),point(t0,y1)],normal,col);
   }
   plate(0,1,0,.09,steel);
   plate(0,1,.90,1,steel);
   plate(0,.06,.09,.90,steel);
   plate(.94,1,.09,.90,steel);
   for(let i=0;i<slats;i++){
    const start=.06+.88*i/slats,end=.06+.88*(i+1)/slats,width=end-start;
    plate(start,end-width*.24,.09,.90,scale(painted,i%2?.87:1));
    plate(end-width*.24,end,.09,.90,doors?steel:scale(painted,.48));
   }
  }
  panel([x0,z1],[x1,z1],[0,0,1],.86,3,true);
  panel([x1,z0],[x0,z0],[0,0,-1],.71,3,true);
  panel([x0,z0],[x0,z1],[-1,0,0],.78,10);
  panel([x1,z1],[x1,z0],[1,0,0],1,10);
  if(level===levels-1){
   for(let i=0;i<8;i++){
    const a=z0+(z1-z0)*i/8,b=z0+(z1-z0)*(i+1)/8;
    const split=a+(b-a)*.80;
    for(const [lo,hi,k] of [[a,split,.89],[split,b,.62]]){
     face(faces,[[x0,y1,hi],[x1,y1,hi],[x1,y1,lo],[x0,y1,lo]],[0,1,0],scale(color,k));
    }
   }
  }
 }
 return faces;
}

export const CARGO_SCENES=CARGO_WINGS.map(wing=>{
 const trim=[];
 const shell=cargoShell(wing,trim);
 routeMarks(wing.side,trim);
 const freight=wing.containers.map(container=>{
  const delta=container.max.map((value,i)=>value-container.min[i]);
  const center=container.min.map((value,i)=>value+delta[i]/2);
  return {center,radius:Math.hypot(...delta)/2,faces:containerMesh(container,wing.side<0?0:2)};
 });
 const x=wing.side*CARGO_ROOT,h=CARGO_MOUTH_HEIGHT;
 const portals=CARGO_MOUTHS.map(([a,b])=>[[x,-h,a],[x,-h,b],[x,h,b],[x,h,a]]);
 return {side:wing.side,shell,trim,freight,portals};
});
