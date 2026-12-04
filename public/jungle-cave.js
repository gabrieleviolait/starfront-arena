// Downstream river cave: the entrance opens in the south ridge, beyond the
// gameplay boundary. The river continues under an irregular limestone arch.
export const JUNGLE_CAVE=Object.freeze({x:302,halfWidth:91,archBase:50,archHeight:128,nearZ:2780,farZ:3270,backZ:3450});
export function caveOpening(x,y,z,floor){
 const c=JUNGLE_CAVE,dx=(x-c.x)/c.halfWidth,dy=Math.max(0,(y-floor-c.archBase)/c.archHeight);
 return z>=c.nearZ&&z<=c.farZ&&y>=floor-.5&&dx*dx+dy*dy<1;
}
// Real recessed interior, capped in darkness; no collision or navigation changes.
export function jungleCaveInterior(floor){
 const c=JUNGLE_CAVE,out=[],rings=[];
 for(const [z,w,h] of [[3140,1.04,1],[3260,.92,.91],[3370,.78,.73],[3450,.57,.56]]){
  const ring=[[c.x-c.halfWidth*w,floor,z]];
  for(let i=0;i<=16;i++){const a=Math.PI-i*Math.PI/16;ring.push([c.x+Math.cos(a)*c.halfWidth*w,floor+(c.archBase+Math.sin(a)*c.archHeight)*h,z]);}
  ring.push([c.x+c.halfWidth*w,floor,z]);rings.push(ring);
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<rings[j].length-1;i++){
  const color=[.085,.102,.088].map(v=>v*(1-j*.20)*(.82+.18*Math.sin(i*1.8)));
  out.push({points:[rings[j][i],rings[j][i+1],rings[j+1][i+1],rings[j+1][i]],color,material:9});
 }
 const end=rings.at(-1),center=[c.x,floor+42,c.backZ];
 for(let i=0;i<end.length-1;i++)out.push({points:[center,end[i],end[i+1]],color:[.019,.031,.029],material:9});
 return out;
}
// Canvas-only mouth traces the actual front surface by projecting the ridge
// triangles onto XY, avoiding an artificial floating black rectangle.
export function jungleCaveMouth(ridges,floor){
 const c=JUNGLE_CAVE,faces=ridges.filter(f=>f.points.some(p=>p[2]>c.nearZ-200&&p[2]<c.farZ+200&&Math.abs(p[0]-c.x)<350));
 function surface(x,y){
  let z=Infinity;
  for(const {points:[a,b,d]} of faces){
   const u=b[0]-a[0],v=b[1]-a[1],q=d[0]-a[0],r=d[1]-a[1],det=u*r-v*q;
   if(Math.abs(det)<1e-8)continue;
   const m=((x-a[0])*r-(y-a[1])*q)/det,n=(u*(y-a[1])-v*(x-a[0]))/det;
   if(m<-.00001||n<-.00001||m+n>1.00001)continue;
   const zz=a[2]+m*(b[2]-a[2])+n*(d[2]-a[2]);
   if(zz>c.nearZ-180&&zz<c.farZ+70)z=Math.min(z,zz);
  }
  return [x,y,Number.isFinite(z)?z-3:3050];
 }
 const out=[],center=surface(c.x,floor+38),outline=[surface(c.x-c.halfWidth,floor+.2)];
 for(let i=0;i<=20;i++){const a=Math.PI-i*Math.PI/20;outline.push(surface(c.x+Math.cos(a)*c.halfWidth,floor+c.archBase+Math.sin(a)*c.archHeight));}
 outline.push(surface(c.x+c.halfWidth,floor+.2));
 for(let i=0;i<outline.length-1;i++)out.push({points:[center,outline[i],outline[i+1]],color:[.043,.061,.048],material:10});
 return out;
}
