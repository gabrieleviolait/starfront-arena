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
  band(trim,0,1,-48,-47.1,frameSteel,.19);
  band(trim,0,1,43,47,frameSteel,.15);
  band(trim,0,1,45,45.55,[.67,.77,.83],.21,true);
  const segments=Math.max(2,Math.round(length/40));
  for(let i=0;i<segments;i++){
   const t=(i+.5)/segments,half=2.6/length;
   band(trim,t-half,t+half,CARGO_FLOOR,CARGO_CEILING,frameSteel,.19);
   band(trim,t-half,t-half+.8/length,CARGO_FLOOR,CARGO_CEILING,recess,.28);
   band(trim,t-7/length,t+7/length,-41,-38,accent,.23,true);
   const gap=.40/segments;
   band(trim,t-gap,t+gap,-33,8,scale(wallSteel,.75),.10);
   band(trim,t-gap,t+gap,8,9.1,frameSteel,.18);
   for(let k=0;k<5;k++)band(trim,t-gap,t+gap,-27+k*2,-26.55+k*2,recess,.20);
   band(trim,t-gap,t-gap+1.4/length,-31,6,frameSteel,.18);
   band(trim,t+gap-1.4/length,t+gap,-31,6,frameSteel,.18);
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

export function containerMesh(container,paletteOffset=0){
 const {min:[x0,y0,z0],max:[x1,y1,z1],levels,index}=container;
 const faces=[];
 for(let level=0;level<levels;level++){
  const bottom=y0+level*CONTAINER_HEIGHT,top=bottom+CONTAINER_HEIGHT;
  const color=freightColors[(index+paletteOffset+level)%freightColors.length].map(v=>v*.83);
  function panel(a,b,normal,shade,slats,doors=false){
   const steel=scale(frameSteel,shade),painted=scale(color,shade);
   // All relief is recessed into the existing physical box: ribs at 0,
   // painted valleys at -0.75, door fittings at -0.08.
   const point=(t,y,depth=0)=>[a[0]+(b[0]-a[0])*t+normal[0]*depth,bottom+(top-bottom)*y,a[1]+(b[1]-a[1])*t+normal[2]*depth];
   function plate(t0,t1,v0,v1,col,depth=0){
    face(faces,[point(t0,v0,depth),point(t1,v0,depth),point(t1,v1,depth),point(t0,v1,depth)],normal,col);
   }
   function slope(t0,t1,d0,d1,col){
    const pts=[point(t0,.10,d0),point(t1,.10,d1),point(t1,.90,d1),point(t0,.90,d0)];
    const along=[pts[1][0]-pts[0][0],0,pts[1][2]-pts[0][2]],l=Math.hypot(along[0],along[2]);
    face(faces,pts,[-along[2]/l,0,along[0]/l],col);
   }
   plate(0,1,0,.10,steel);plate(0,1,.90,1,steel);
   plate(0,.055,.10,.90,steel);plate(.945,1,.10,.90,steel);
   if(doors){
    plate(.055,.945,.10,.90,scale(painted,.85),-.75);
    for(const t of [.09,.45,.55,.91])plate(t-.012,t+.012,.12,.88,scale(painted,1.12),-.10);
   }else for(let i=0;i<slats;i++){
    const start=.055+.89*i/slats,end=.055+.89*(i+1)/slats,w=end-start;
    const l=start+w*.20,m=start+w*.72,n=start+w*.87;
    slope(start,l,0,-.75,scale(painted,.75));
    plate(l,m,.10,.90,scale(painted,.87),-.75);
    slope(m,n,-.75,0,scale(painted,1.14));
    plate(n,end,.10,.90,scale(painted,1.03));
    // Close the recess at its top and bottom, avoiding gaps at grazing angles.
    for(const [y,ny] of [[.10,1],[.90,-1]]){
     const pts=[point(start,y,0),point(l,y,-.75),point(m,y,-.75),point(n,y,0)];
     const crossY=(pts[1][2]-pts[0][2])*(pts[2][0]-pts[0][0])-(pts[1][0]-pts[0][0])*(pts[2][2]-pts[0][2]);
     face(faces,crossY*ny>=0?pts:pts.reverse(),[0,ny,0],scale(steel,.76));
    }
   }
   if(doors){
    // Door seam, recessed locking rods, latches and a freight data plate.
    plate(.485,.515,.10,.90,recess,-.02);
    for(const t of [.20,.36,.64,.80]){
     plate(t-.009,t+.009,.13,.86,scale(steel,1.24),-.035);
     for(const y of [.23,.76])plate(t-.034,t+.034,y-.018,y+.018,steel,-.015);
    }
    for(const t of [.36,.64])plate(t-.07,t+.07,.43,.48,scale(steel,1.30),-.008);
   }else{
    // Serial plate in a recessed valley, with graphic barcode and status stripe.
    const start=.055+.89*(2/slats),w=.89/slats,l=start+w*.24,m=start+w*.68;
    plate(l,m,.54,.75,[.12,.17,.19],-.57);
    for(let i=0;i<5;i++){const a=l+(m-l)*(.10+i*.15);plate(a,a+(m-l)*.055,.59,.70,[.73,.78,.75],-.54);}
    plate(l,m,.76,.79,hazard,-.55);
   }
   for(const t of [0,.945])for(const y of [0,.90])plate(t,t+.055,y,y+.10,scale(steel,.74),-.012);
  }
  panel([x0,z1],[x1,z1],[0,0,1],.92,4,true);
  panel([x1,z0],[x0,z0],[0,0,-1],.78,4,true);
  panel([x0,z0],[x0,z1],[-1,0,0],.85,10);
  panel([x1,z1],[x1,z0],[1,0,0],1,10);
  if(level===levels-1){
   for(let i=0;i<12;i++){
    const a=z0+(z1-z0)*i/12,b=z0+(z1-z0)*(i+1)/12,split=a+(b-a)*.78;
    for(const [lo,hi,k] of [[a,split,.85],[split,b,.52]])face(faces,[[x0,y1,hi],[x1,y1,hi],[x1,y1,lo],[x0,y1,lo]],[0,1,0],scale(color,k));
   }
  }
 }
 // Underside stays at the original bounds.
 face(faces,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],recess);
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
