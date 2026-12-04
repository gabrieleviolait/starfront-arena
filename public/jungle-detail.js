// Original procedural scenery. No external model or texture dependency.
export const JUNGLE_SUN=Object.freeze([-.49,.76,-.42]);
export const SHADOW_SIZE=256,SHADOW_EXTENT=1536;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function buildCanopyShadow(crowns,floor,size=SHADOW_SIZE,extent=SHADOW_EXTENT){
 const data=new Uint8Array(size*size),[sx,sy,sz]=JUNGLE_SUN,scale=size/(extent*2);
 for(const {p,r,seed} of crowns){
  const height=Math.max(0,p[1]-floor);
  const x=(p[0]-sx/sy*height+extent)*scale,z=(p[2]-sz/sy*height+extent)*scale;
  const radius=(r*1.12+height*.065)*scale;
  const rx=radius*1.05,rz=radius*.87;
  for(let j=Math.max(0,Math.floor(z-rz));j<Math.min(size,Math.ceil(z+rz));j++)for(let i=Math.max(0,Math.floor(x-rx));i<Math.min(size,Math.ceil(x+rx));i++){
   const dx=(i+.5-x)/rx,dz=(j+.5-z)/rz,d=Math.hypot(dx,dz);
   const edge=.77+.10*Math.sin(Math.atan2(dz,dx)*5+seed*19);
   const gaps=.83+.17*Math.sin(dx*9.5+seed*24)*Math.cos(dz*8.3-seed*13);
   const opacity=(1-smooth(edge,1,d))*(.53+.25*seed)*gaps;
   const k=j*size+i;data[k]=Math.round(255*(1-(1-data[k]/255)*(1-opacity)));
  }
 }
 return data;
}
// Intermediate vertices recess into the original convex timber volume.
export function barkPanels(a,b,c,d,centerA,centerB,seed,side){
 const width=Math.hypot(...a.map((v,i)=>v-b[i]));
 if(width<5)return [[a,b,c,d]];
 const ring=(u,v)=>{
  const p=lerp(lerp(a,b,u),lerp(d,c,u),v),axis=lerp(centerA,centerB,v);
  const depth=(u===0||u===1||v===0||v===1)?0:(.012+.028*(.5+.5*Math.sin(seed*31+side*2.7+v*7+u*19)));
  return lerp(p,axis,depth);
 };
 const us=[0,.29,.63,1],vs=[0,.37,.73,1],out=[];
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const p=ring(us[i],vs[j]),q=ring(us[i+1],vs[j]),r=ring(us[i+1],vs[j+1]),s=ring(us[i],vs[j+1]);
  out.push([p,q,r],[p,r,s]);
 }
 return out;
}
export function ridgeProfile(angle,seed){
 return .73+.17*Math.sin(angle*3+seed*13)+.09*Math.sin(angle*7+seed*27)+.05*Math.cos(angle*11+seed*4);
}
export function groundDetailAllowed(x,z,river,templeZ){
 return Math.abs(x-river(z))>69&&!(Math.abs(x)<185&&Math.abs(z-templeZ)<185)&&!(Math.abs(x)<42&&z>-440&&z<760);
}

// All fixtures derive from actual exposed temple wall coordinates, not arbitrary
// points in the flight volume. The mount sits just inside stone, flame faces aisle.
export function templeTorches(stones,templeZ){
 const solid=p=>stones.some(({min,max})=>p.every((v,k)=>v>min[k]+.001&&v<max[k]-.001));
 const out=[];
 for(const side of [-1,1])for(const [wall,offset] of [[26,-126],[26,-86],[26,86],[26,126],[66,-40],[66,40]]){
  const mount=[side*wall,-36,templeZ+offset],normal=[-side,0,0];
  const at=(depth,y=0)=>mount.map((v,k)=>v+normal[k]*depth+(k===1?y:0));
  if(!solid(at(-.35))||solid(at(.35))||solid(at(2.0,7)))continue;
  out.push({mount,normal,flame:at(1.7,7)});
 }
 return out;
}
export function torchLightGLSL(torches){
 // Analytic local lights, limited to the wall-facing half-space and nearby surface.
 const f=v=>Number(v).toFixed(3);
 return torches.map(({flame,normal})=>'lamp=max(lamp,torchGlow(p,vec3('+flame.map(f).join(',')+'),'+f(normal[0])+'));').join('\n ');
}
export function smoothTimberNormal(p,a,b,faceNormal){
 const axis=b.map((v,i)=>v-a[i]),d=axis.reduce((s,v)=>s+v*v,0)||1;
 const t=clamp(p.reduce((s,v,i)=>s+(v-a[i])*axis[i],0)/d,0,1);
 const r=p.map((v,i)=>v-a[i]-axis[i]*t),len=Math.hypot(...r)||1;
 const n=r.map((v,i)=>v/len*.72+faceNormal[i]*.28),nl=Math.hypot(...n)||1;
 return n.map(v=>v/nl);
}

// Reserve the footprint of every existing ruin, including the small shrine.
export function jungleFloorDetailAllowed(x,z,river,templeZ,stones,padding=6){
 return groundDetailAllowed(x,z,river,templeZ)&&!stones.some(({min,max})=>x>=min[0]-padding&&x<=max[0]+padding&&z>=min[2]-padding&&z<=max[2]+padding);
}

// Vegetation follows actual exterior terrace faces, never bridges an entrance.
// Only narrow decorative leaves and stems, without new collision objects.
export function ruinVines(stones,templeZ,detailed=true){
 const out=[],greens=[[.17,.33,.10],[.24,.43,.13],[.12,.29,.12],[.31,.47,.16]];
 let seed=501391;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const {min,max,style} of stones){
  if(style!=='stone'&&style!=='trim')continue;
  const [x0,y0,z0]=min,[x1,y1,z1]=max,w=x1-x0,d=z1-z0,h=y1-y0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  const main=Math.abs(cx)<1&&Math.abs(cz-templeZ)<1&&y0>=53&&y1<=154&&w>90&&d>75;
  const shrine=Math.abs(cx+455)<1&&Math.abs(cz-85)<1&&y1<=-20&&w>100&&d>85;
  if((!main&&!shrine)||h<10)continue;
  for(const axis of [0,2])for(const side of [-1,1]){
   const lane=axis===0?2:0,span=max[lane]-min[lane],plane=side>0?max[axis]:min[axis];
   const groups=detailed?4:2;
   for(let i=0;i<groups;i++){
    const u=(i+.28+rng()*.44)/groups;
    const start=min[lane]+span*(.10+.80*u),length=h*(.55+rng()*.39);
    const count=Math.max(4,Math.ceil(length/1.6)),phase=rng()*6.28,spread=.55+rng()*1.05;
    const at=(t,lift=.25)=>{const p=[0,y1-.35-length*t,0];p[axis]=plane+side*lift;p[lane]=start+Math.sin(phase+t*6.8)*spread+Math.sin(t*12+phase)*.3;return p;};
    for(let k=0;k<count;k++){
     const a=at(k/count),b=at((k+1)/count),q=[...a],r=[...b];q[lane]+=.12;r[lane]+=.12;
     out.push({points:[a,b,r,q],color:[.20,.26,.085],material:3});
     for(const leafSide of [-1,1]){
      if(rng()<.13)continue;
      const t=(k+.2+rng()*.50)/count,p=at(t,.32),len=.9+rng()*1.6,wide=.28+rng()*.43;
      const tip=[...p],mid=[...p],l=[...p],r=[...p];
      tip[lane]+=leafSide*len;tip[1]-=.35+len*.34;tip[axis]+=side*(.35+rng()*.25);
      mid[lane]+=leafSide*len*.48;mid[1]-=len*.12;mid[axis]+=side*.38;
      l[lane]+=leafSide*len*.42;l[1]+=wide*.70;l[axis]+=side*.16;
      r[lane]+=leafSide*len*.67;r[1]-=wide;r[axis]+=side*.10;
      const color=greens[Math.floor(rng()*greens.length)];
      for(const [a,b,c,tint] of [[p,l,mid,1],[l,tip,mid,1.08],[p,mid,r,.85],[mid,tip,r,.91]])out.push({points:[a,b,c],color:color.map(v=>v*tint),material:3});
     }
    }
   }
  }
 }
 return out;
}
