import {EGYPT_SOLIDS,EGYPT_PALMS,EGYPT_FLOOR,GREAT_PYRAMID,EGYPT_PYRAMIDS,nile,nileHalf,egyptRandom} from './egypt-map.js?v=2';
import {skyVert,sceneVert,egyptSkyFrag,egyptSceneFrag} from './egypt-light.js?v=4';
const sun=[-.48,.76,-.438],tau=Math.PI*2;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const palette={
 pyramid:[[.79,.71,.55],9],limestone:[[.83,.72,.53],1],stone:[[.72,.59,.39],1],
 temple:[[.74,.56,.31],2],column:[[.84,.68,.44],3],statue:[[.77,.62,.40],2],gold:[[.89,.66,.29],6],palm:[[.36,.24,.13],4],dune:[[.85,.64,.34],8]
};
// Partition the ground into disjoint quads. The limestone floor replaces
// the sand instead of sitting a fraction of a unit above it.
export function egyptFloorTiles(){
 const F=EGYPT_FLOOR,G=GREAT_PYRAMID,edges=[-312,-88,-36,36,88,312];
 const xs=[-6200,...edges.map(v=>G.x+v),6200],zs=[-6200,...edges.map(v=>G.z+v),6200],tiles=[];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1];
  const x=Math.abs((x0+x1)/2-G.x),z=Math.abs((z0+z1)/2-G.z);
  const paved=x<312&&z<312&&(x<36||z<36||x<88&&z<88);
  tiles.push({points:[[x0,F,z0],[x0,F,z1],[x1,F,z1],[x1,F,z0]],material:paved?10:0,color:paved?[.72,.65,.51]:[.78,.59,.32]});
 }
 return tiles;
}
export function buildEgyptScene(detailed=true){
 const faces=[],batches=new Map(),rand=egyptRandom(6026001);
 function face(points,color,material,normal,detail=false){
  const n=normal||cross(sub(points[1],points[0]),sub(points[2],points[0])),len=Math.hypot(...n);
  if(len<1e-8)return;
  const nn=n.map(v=>v/len),center=[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
  if(!detailed){faces.push({points,n:nn,center,material,fill:color.map(v=>v*(material===7?1:.52+.55*Math.max(0,dot(nn,sun))))});return;}
  const scenic=material===0||material===10,key=scenic?'floor':Math.floor(center[0]/420)+','+Math.floor(center[2]/420)+','+detail;
  if(!batches.has(key))batches.set(key,{vertices:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],detail,scenic});
  const b=batches.get(key);
  for(const p of points)for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],p[k]);b.max[k]=Math.max(b.max[k],p[k]);}
  for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]])b.vertices.push(...p,...nn,...color,material);
 }
 const F=EGYPT_FLOOR,G=GREAT_PYRAMID;
 if(detailed)for(const tile of egyptFloorTiles())face(tile.points,tile.color,tile.material,[0,1,0]);
 // Replace the exterior riser with fitted, physically bevelled ashlar
 // blocks. Recesses are at most .28 units INSIDE the collision surface.
 // Only the visible outer face is subdivided; internal geometry stays cheap.
 function stoneRiser(f,s,color){
  const n=f.normal;
  if(Math.abs(n[1])>.001)return false;
  const axis=Math.abs(n[0])>.9?0:Math.abs(n[2])>.9?2:-1;
  if(axis<0)return false;
  const plane=f.points[0][axis],y0=s.min[1],y1=s.max[1];
  const pyramid=EGYPT_PYRAMIDS.find(q=>q.courses.some(c=>Math.abs(c.y0-y0)<1e-6&&Math.abs(c.y1-y1)<1e-6&&Math.abs(Math.abs(plane-(axis===0?q.x:q.z))-c.half)<1e-6)&&Math.abs((s.min[axis===0?2:0]+s.max[axis===0?2:0])*.5-(axis===0?q.z:q.x))<=q.half);
  if(!pyramid||n[axis]*(plane-(axis===0?pyramid.x:pyramid.z))<=0)return false;
  const side=axis===0?2:0,lo=s.min[side],hi=s.max[side],row=Math.round((y0-EGYPT_FLOOR)*10);
  const point=(u,y,depth)=>axis===0?[plane-n[0]*depth,y,u]:[u,y,plane-n[2]*depth];
  // Stagger the joints, use wider stones near the base, and keep a thin
  // dark bevel instead of drawing a regular checkerboard across the rock.
  const elevation=(y0-EGYPT_FLOOR)/Math.max(1,pyramid.courses.at(-1).y1-EGYPT_FLOOR);
  const width=25-10*elevation+(row%7)*1.1,offset=(row%2)*width*.5;
  let left=lo,idx=0;
  while(left<hi-1e-6){
   const k=Math.floor((left+offset)/width+1+1e-8),jitter=Math.sin(k*2.39+row*.43)*width*.12;
   let right=Math.min(hi,k*width-offset+jitter);
   if(right-left<width*.18)right=Math.min(hi,(k+1)*width-offset+jitter);
   if(right-left<.01)right=Math.min(hi,left+width);
   const length=right-left,b=Math.min(.58,length*.16,(y1-y0)*(.075+.035*Math.sin(idx*3.1+row)));
   const recess=.17+.12*(.5+.5*Math.sin(idx*1.7+row*.31));
   const outer=[point(left,y0,recess),point(right,y0,recess),point(right,y1,recess),point(left,y1,recess)];
   const inner=[point(left+b,y0+b,0),point(right-b,y0+b,0),point(right-b,y1-b,0),point(left+b,y1-b,0)];
   const tone=.93+.10*Math.sin(row*1.13+idx*2.39+plane*.037)+.07*Math.cos(idx*.47+row*.16);
   const casing=elevation>.86&&Math.sin(idx*.9+row*.18)>.0;
   const stone=casing?[.86,.80,.69]:color;
   face(inner,stone.map(v=>v*tone),9,n);
   for(let j=0;j<4;j++){const k=(j+1)%4;const q=[outer[j],outer[k],inner[k],inner[j]],raw=cross(sub(q[1],q[0]),sub(q[2],q[0]));const normal=dot(raw,n)<0?raw.map(v=>-v):raw;face(q,stone.map(v=>v*tone*(j===0?.73:j===2?.94:.85)),9,normal);}
   left=right;idx++;
  }
  return true;
 }
 for(const s of EGYPT_SOLIDS){
  const [col,mat]=palette[s.style]||palette.stone;
  const color=col.map(v=>v*(.87+.20*s.seed));
  for(const f of s.faces){
   // Bottom faces embedded in the terrain cannot be seen from above.
   // Removing them also avoids coplanar depth contention with the floor.
   if(f.normal[1]<-.999&&f.points.every(p=>Math.abs(p[1]-F)<1e-7))continue;
   if(detailed&&s.style==='pyramid'&&stoneRiser(f,s,color))continue;
   face(f.points,color,mat,f.normal);
   // Painted/recessed-looking decorative borders follow the actual sloping
   // temple faces. Tiny depth bias only; no new collision or tunnel volume.
   if(s.style==='temple'&&f.points.length===4&&Math.abs(f.normal[1])<.35){
    const [a,b,c,d]=f.points,span=Math.hypot(...sub(b,a)),rise=Math.hypot(...sub(d,a));
    if(span>25&&rise>35&&Math.abs(b[1]-a[1])<.01&&Math.abs(d[1]-a[1])>25){
     const at=(u,v)=>a.map((q,k)=>(q+(b[k]-q)*u)*(1-v)+(d[k]+(c[k]-d[k])*u)*v+f.normal[k]*.065);
     for(const [lo,hi,col] of [[.79,.815,[.48,.33,.18]],[.825,.849,[.45,.49,.40]],[.861,.875,[.65,.50,.29]]])face([at(.035,lo),at(.965,lo),at(.965,hi),at(.035,hi)],col,6,f.normal,true);
    }
   }
  }
 }
 // Recessed-looking wall lights: keep all navigation volumes clear.
 for(const s of [-1,1])for(const offset of [-264,-216,-168,-120,120,168,216,264]){
  const y=F+40,z=G.z+offset,x=G.x+s*35.94;
  face([[x,y-4,z-2],[x,y+4,z-2],[x,y+4,z+2],[x,y-4,z+2]],[1,.60,.21],7,[-s,0,0],true);
  const xx=G.x+offset,zz=G.z+s*35.94;
  face([[xx-2,y-4,zz],[xx+2,y-4,zz],[xx+2,y+4,zz],[xx-2,y+4,zz]],[1,.60,.21],7,[0,0,-s],true);
 }
 // Palm crowns with curved frond spines and individual tapered leaflets.
 for(const {x,y,z,size,seed} of EGYPT_PALMS){
  for(let j=0;j<(detailed?9:6);j++){
   const a=j*tau/9+seed*3,dx=Math.cos(a),dz=Math.sin(a),l=size*(.81+.28*rand());
   const spine=t=>[x+dx*l*t,y+l*(.44*Math.sin(t*Math.PI)-.17*t),z+dz*l*t];
   for(let i=0;i<5;i++){
    const a=spine(i/5),b=spine((i+1)/5),w=l*.08*(1-i/6);
    face([[a[0]-dz*w,a[1],a[2]+dx*w],[a[0]+dz*w,a[1],a[2]-dx*w],b],[.22,.39,.12],5,null,true);
   }
   for(let i=1;i<8;i++){
    const t=i/8,p=spine(t),q=spine(Math.min(1,t+.13)),w=l*(.25-.18*t);
    for(const s of [-1,1]){
     const tip=[p[0]+dx*w*.42+s*dz*w,p[1]-w*.38,p[2]+dz*w*.42-s*dx*w];
     const mid=[(p[0]+tip[0])*.5,(p[1]+tip[1])*.5+.35,(p[2]+tip[2])*.5];
     const c=[.16+rand()*.15,.28+rand()*.20,.065+.035*seed];
     face([p,mid,q],c,5,null,true);face([mid,tip,q],c.map(v=>v*.83),5,null,true);
    }
   }
  }
 }
 // Riverbank reeds and low grasses, kept close to the ground so they
 // never obstruct the existing flight lanes. Static crossed blades.
 for(let i=0;i<(detailed?440:100);i++){
  const z=-1740+rand()*3480,s=rand()<.5?-1:1,x=nile(z)+s*(nileHalf(z)+3+rand()*23);
  if(Math.abs(z+850)<42||Math.abs(z-830)<42)continue;
  const patch=.7+.3*Math.sin(z*.038+s*1.8);
  const h=(1.6+rand()*4.6)*patch,w=.35+rand()*.65;
  for(let j=0;j<3;j++){
   const a=rand()*tau,dx=Math.cos(a),dz=Math.sin(a);
   face([[x-dx*w,F+.03,z-dz*w],[x+dx*w,F+.03,z+dz*w],[x+dz*h*.3,F+h,z-dx*h*.3]],[.36+rand()*.08,.42+rand()*.12,.16],5,null,true);
  }
 }
 // Ground-level chips, weathered masonry and gravel clusters. These are
 // deliberately smaller than hull clearance and outside the flight corridors.
 for(let i=0;i<(detailed?330:80);i++){
  const a=rand()*tau,r=340+rand()*1050,x=G.x+Math.cos(a)*r,z=G.z+Math.sin(a)*r;
  if(Math.abs(x)>1700||Math.abs(z)>1700||Math.abs(x-nile(z))<nileHalf(z)+42)continue;
  if(Math.abs(x-G.x)<75||Math.abs(z-G.z)<75)continue;
  if(EGYPT_PYRAMIDS.some(p=>Math.abs(x-p.x)<p.half+20&&Math.abs(z-p.z)<p.half+20))continue;
  if(EGYPT_SOLIDS.some(s=>x>s.min[0]-8&&x<s.max[0]+8&&z>s.min[2]-8&&z<s.max[2]+8))continue;
  const w=1.5+rand()*5.5,d=1+rand()*4,h=.18+rand()*.58;
  const ring=Array.from({length:6},(_,j)=>{const a=j*tau/6,rr=.77+rand()*.23;return [x+Math.cos(a)*w*rr,F,z+Math.sin(a)*d*rr];});
  const top=ring.map(q=>[x+(q[0]-x)*.58,F+h,z+(q[2]-z)*.64]);
  const c=[.69+rand()*.12,.59+rand()*.08,.43+rand()*.08];
  face([...top].reverse(),c,9,[0,1,0],true);
  for(let j=0;j<6;j++){const k=(j+1)%6;face([ring[j],ring[k],top[k],top[j]],c,9,null,true);}
 }
 // Far silhouettes of desert ridges beyond the arena, never collidable.
 for(let i=0;i<36;i++){
  const a=i*2.39996,r=2600+rand()*2000,x=Math.cos(a)*r,z=Math.sin(a)*r,w=180+rand()*430,h=45+rand()*160;
  const sides=detailed?12:8,seed=rand(),peak=[x+w*(rand()-.5)*.8,F+h,z+w*(rand()-.5)*.65];
  const ring=(scale,y)=>Array.from({length:sides},(_,j)=>{
   const a=j*tau/sides,r=scale*(.86+.11*Math.sin(a*3+seed*17)+.06*Math.cos(a*7));
   return [x+Math.cos(a)*w*r+(peak[0]-x)*(1-scale),F+y*(.9+.1*Math.sin(a*4+seed)),z+Math.sin(a)*w*.7*r+(peak[2]-z)*(1-scale)];
  });
  const foot=ring(1,0),middle=ring(.56,h*.46),crest=ring(.20,h*.79);
  for(let j=0;j<sides;j++){
   const k=(j+1)%sides,col=[.69,.53,.33].map(v=>v*(.90+.13*Math.sin(j*2.4+seed)));
   face([foot[j],middle[j],middle[k],foot[k]],col,8);face([middle[j],crest[j],crest[k],middle[k]],col,8);face([crest[j],peak,crest[k]],col,8);
  }
 }
 return detailed?[...batches.values()]:faces;
}
export function createEgyptGL(gl,program,precision){
 const common=['uEye','uRight','uUp','uForward','uAspect','uFocal','uTime','uLow'];
 const load=(vert,frag,names)=>{
  const shader=program(vert.replaceAll('highp',precision),'precision '+precision+' float;\n'+frag.replaceAll('highp',precision));
  return {shader,uniforms:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(shader,n)]))};
 };
 const sky=load(skyVert,egyptSkyFrag,common),ground=load(sceneVert,egyptSceneFrag,[...common,'uDepth']);
 const attrs=['aPoint','aNormal','aColor','aMaterial'].map(n=>gl.getAttribLocation(ground.shader,n)),skyAttr=gl.getAttribLocation(sky.shader,'aCorner');
 const backdrop=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,backdrop);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const batches=buildEgyptScene(true).map(b=>{
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b.vertices),gl.STATIC_DRAW);
  const center=b.min.map((v,i)=>(v+b.max[i])*.5);
  return {...b,vertices:null,buffer,count:b.vertices.length/10,center,radius:Math.hypot(...sub(b.max,center))};
 });
 return (time,depth,camera,quality,visible)=>{
  const bind=pass=>{
   gl.useProgram(pass.shader);const u=pass.uniforms;
   gl.uniform3fv(u.uEye,camera.eye);gl.uniform3fv(u.uRight,camera.right);gl.uniform3fv(u.uUp,camera.up);gl.uniform3fv(u.uForward,camera.forward);
   gl.uniform1f(u.uFocal,camera.focal);gl.uniform1f(u.uAspect,camera.aspect);gl.uniform1f(u.uTime,time);gl.uniform1i(u.uLow,quality<.8);
  };
  gl.enable(gl.DEPTH_TEST);bind(ground);gl.uniform2fv(ground.uniforms.uDepth,depth);
  for(const a of attrs)gl.enableVertexAttribArray(a);
  for(const b of batches){
   if(!b.scenic&&!visible(b.center,b.radius))continue;
   if(b.detail&&Math.hypot(...sub(b.center,camera.eye))-b.radius>(quality<.8?520:1450))continue;
   gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);
   attrs.forEach((a,i)=>gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12));gl.drawArrays(gl.TRIANGLES,0,b.count);
  }
  for(const a of attrs)gl.disableVertexAttribArray(a);
  gl.depthMask(false);gl.depthFunc(gl.LEQUAL);bind(sky);
  gl.bindBuffer(gl.ARRAY_BUFFER,backdrop);gl.enableVertexAttribArray(skyAttr);gl.vertexAttribPointer(skyAttr,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(skyAttr);
  gl.depthFunc(gl.LESS);gl.depthMask(true);
 };
}
export function createEgyptCanvas(ctx,project,projectWall,fillWall){
 const faces=buildEgyptScene(false),F=EGYPT_FLOOR,tiles=egyptFloorTiles();
 return ({eye,forward,width,height,time})=>{
  const horizon=Math.max(1,Math.min(height,height*.5+forward[1]*height*.69)),sky=ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#386da5');sky.addColorStop(1,'#e2c99a');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  const p=project(eye.map((v,i)=>v+sun[i]*6000));
  if(p){const r=height*.18,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'#fff8d5');g.addColorStop(1,'#ffe8a600');ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.fillStyle='#fffae4';ctx.beginPath();ctx.arc(p.x,p.y,r*.14,0,tau);ctx.fill();}
  // Identical non-overlapping terrain partition in the Canvas fallback.
  for(const tile of tiles){const q=projectWall(tile.points);if(q)fillWall(q,tile.material===10?'#a99a78':'#cdb78d');}
  for(let z=-5000;z<5000;z+=78){
   const a=nile(z),b=nile(z+78),w=nileHalf(z),w2=nileHalf(z+78),q=projectWall([[a-w,F+.01,z],[b-w2,F+.01,z+78],[b+w2,F+.01,z+78],[a+w,F+.01,z]]);
   if(q){
    fillWall(q,'#285d60');
    const strip=(side,t0,t1)=>projectWall([[a+side*w*t0,F,z],[b+side*w2*t0,F,z+78],[b+side*w2*t1,F,z+78],[a+side*w*t1,F,z]]);
    for(const side of [-1,1]){
     const edge=strip(side,.86,1);if(edge)fillWall(edge,'#638571');
     const shallows=strip(side,.96,1);if(shallows)fillWall(shallows,'#819d87');
    }
    const center=strip(1,.08+.08*Math.sin(z*.017-time*.7),.12+.08*Math.sin(z*.017-time*.7));
    if(center)fillWall(center,'#487d7d');
   }
  }
  const visible=[];
  for(const f of faces){
   const delta=sub(f.center,eye),depth=dot(delta,forward);
   if(depth< -200||f.material!==5&&dot(f.n,delta)>0)continue;
   const q=projectWall(f.points);if(q)visible.push({f,q,depth,haze:Math.min(.83,Math.hypot(...delta)/6000)});
  }
  visible.sort((a,b)=>b.depth-a.depth);
  for(const {f,q,haze} of visible){const c=f.fill.map((v,i)=>Math.round(255*Math.max(0,Math.min(1,v*(1-haze)+[.86,.77,.59][i]*haze))));fillWall(q,'rgb('+c.join(',')+')');}
 };
}
