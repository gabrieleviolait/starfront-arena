// Continuous sphere versus the exposed triangular rock boundary, not the
// inflated internal tetrahedron planes. Exact face, edge and vertex contacts.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=a=>Math.hypot(a[0],a[1],a[2]),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function onTriangle(p,a,b,c,n){
 return dot(cross(sub(b,a),sub(p,a)),n)>=-1e-7&&dot(cross(sub(c,b),sub(p,b)),n)>=-1e-7&&dot(cross(sub(a,c),sub(p,c)),n)>=-1e-7;
}
function closest(p,a,b,c,n){
 const plane=sub(p,mul(n,dot(sub(p,a),n)));
 if(onTriangle(plane,a,b,c,n))return plane;
 let best=a,dist=Infinity;
 for(const [x,y] of [[a,b],[b,c],[c,a]]){
  const e=sub(y,x),q=add(x,mul(e,clamp(dot(sub(p,x),e)/(dot(e,e)||1),0,1))),d=len(sub(p,q));
  if(d<dist){dist=d;best=q;}
 }
 return best;
}
function firstRoot(a,b,c){
 if(a<1e-16)return Infinity;
 const disc=b*b-a*c;if(disc<0)return Infinity;
 const t=(-b-Math.sqrt(Math.max(0,disc)))/a;
 return t>=-1e-9?Math.max(0,t):Infinity;
}
export function sweepSphereTriangle(start,end,r,a,b,c,n,maxTime=1){
 const d=sub(end,start),q=closest(start,a,b,c,n),delta=sub(start,q),distance=len(delta);
 let best=maxTime,normal=null;
 const accept=(t,center,surface)=>{
  if(t<0||t>=best)return;
  const diff=sub(center,surface),l=len(diff),out=l>1e-8?mul(diff,1/l):n;
  // Tangent or separating motion must not trap a ship at a surface.
  if(dot(out,d)>=-1e-9)return;
  best=t;normal=out;
 };
 if(distance<r-1e-6){
  const out=distance>1e-8?mul(delta,1/distance):n;
  if(dot(out,d)<-1e-9||len(d)<1e-9)return {t:0,normal:out};
 }
 const h=dot(sub(start,a),n),dv=dot(d,n);
 if(dv<-1e-12){
  const t=(r-h)/dv;
  if(t>=0&&t<best){const center=add(start,mul(d,t)),p=sub(center,mul(n,r));if(onTriangle(p,a,b,c,n))accept(t,center,p);}
 }
 for(const [x,y] of [[a,b],[b,c],[c,a]]){
  const e=sub(y,x),ee=dot(e,e);
  if(ee>1e-12){
   const w=sub(start,x),wp=sub(w,mul(e,dot(w,e)/ee)),dp=sub(d,mul(e,dot(d,e)/ee));
   const t=firstRoot(dot(dp,dp),dot(wp,dp),dot(wp,wp)-r*r);
   if(t<best){const center=add(start,mul(d,t)),s=dot(sub(center,x),e)/ee;if(s>=0&&s<=1)accept(t,center,add(x,mul(e,s)));}
  }
  const w=sub(start,x),t=firstRoot(dot(d,d),dot(w,d),dot(w,w)-r*r);
  if(t<best)accept(t,add(start,mul(d,t)),x);
 }
 return {t:best,normal};
}
export function traceRockSurface(candidates,start,end,r,maxTime=1){
 let t=maxTime,normal=null;
 const lo=start.map((v,i)=>Math.min(v,end[i])-r),hi=start.map((v,i)=>Math.max(v,end[i])+r);
 for(const part of candidates){
  const min=part.min,max=part.max;
  if(lo[0]>max[0]||hi[0]<min[0]||lo[1]>max[1]||hi[1]<min[1]||lo[2]>max[2]||hi[2]<min[2])continue;
  // Detect center embedded in solid; ordinary overlaps use exposed surfaces.
  if(part.faces.every(f=>dot(f.normal,start)<f.d-1e-7))return {t:0,normal:null,hit:true};
  for(const f of part.faces){
   if(!f.visible)continue;
   const a=f.points[0];
   for(let i=1;i<f.points.length-1;i++){
    const hit=sweepSphereTriangle(start,end,r,a,f.points[i],f.points[i+1],f.normal,t);
    if(hit.normal&&hit.t<t){t=hit.t;normal=hit.normal;}
   }
  }
  if(t===0&&normal)return {t,normal,hit:true};
 }
 return {t,normal,hit:normal!==null};
}
