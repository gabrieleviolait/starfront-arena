import {createHorizonTexture} from './horizon-materials.js?v=1';
import {egyptFeatureRelief} from './horizon-art.js?v=egypt-distant1';
import {egyptOasisClear,egyptOasisGround} from './egypt-oases.js?v=1';
import {egyptExterior} from './scenic-terrain.js?v=egypt-oases1';
import {egyptDryX} from './egypt-dry-banks.js?v=2';
import {EGYPT_SOLIDS,EGYPT_PALMS,EGYPT_FLOOR,GREAT_PYRAMID,EGYPT_PYRAMIDS,nile,nileHalf,egyptRandom,NILE_BRIDGE_RAMP_LENGTH,nileBridgeRampHeight} from './egypt-map.js?v=7';
import {skyVert,sceneVert,egyptSkyFrag,egyptSceneFrag} from './egypt-light.js?v=egypt-distant1';
import {createEgyptPalmRenderer} from './egypt-palm.js?v=2';
const sun=[-.48,.76,-.438],tau=Math.PI*2;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const palette={
 pyramid:[[.79,.71,.55],9],limestone:[[.83,.72,.53],1],stone:[[.72,.59,.39],1],
 bridgeArch:[[.78,.70,.55],12],bridgeRamp:[[.79,.70,.52],11],bridgeParapet:[[.83,.75,.59],11],temple:[[.74,.56,.31],2],column:[[.84,.68,.44],3],statue:[[.77,.62,.40],2],guardian:[[.69,.58,.43],15],guardianInset:[[.23,.25,.23],16],guardianInlay:[[.27,.46,.43],17],gold:[[.89,.66,.29],6],palm:[[.36,.24,.13],4],dune:[[.85,.64,.34],8]
};
// Partition the ground into disjoint quads. The limestone floor replaces
// the sand instead of sitting a fraction of a unit above it.
export function egyptFloorTiles(){
 const F=EGYPT_FLOOR,G=GREAT_PYRAMID,edges=[-312,-88,-36,36,88,312];
 const xs=[-12000,...edges.map(v=>G.x+v),12000],zs=[-12000,...edges.map(v=>G.z+v),12000],tiles=[];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1];
  const x=Math.abs((x0+x1)/2-G.x),z=Math.abs((z0+z1)/2-G.z);
  const paved=x<312&&z<312&&(x<36||z<36||x<88&&z<88);
  tiles.push({points:[[x0,F,z0],[x0,F,z1],[x1,F,z1],[x1,F,z0]],material:paved?10:0,color:paved?[.72,.65,.51]:[.78,.59,.32]});
 }
 return tiles;
}
export function buildEgyptScene(detailed=true){
 const faces=[],batches=new Map(),rand=egyptRandom(6026001);let activePalm=null,palmSolidIndex=0,exterior=false;
 function face(points,color,material,normal,detail=false){
  const n=normal||cross(sub(points[1],points[0]),sub(points[2],points[0])),len=Math.hypot(...n);
  if(len<1e-8)return;
  const nn=n.map(v=>v/len),center=[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
  if(!detailed){faces.push({points,n:nn,center,material,fill:color.map(v=>v*(material===7?1:.52+.55*Math.max(0,dot(nn,sun))))});return;}
  const scenic=exterior||material===0||material===10,key=exterior?'exterior:'+material:activePalm!==null?'palm:'+activePalm:scenic?'floor':Math.floor(center[0]/420)+','+Math.floor(center[2]/420)+','+detail+','+(material===4||material===5?'plant':material===11||material===12?'bridge':'other');
  if(!batches.has(key))batches.set(key,{vertices:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],detail,scenic,floorBatch:key==='floor',palmIndex:activePalm});
  const b=batches.get(key);
  // Plant clusters and bridge masonry remain in the scene at all distances.
  b.persistent=!!b.persistent||material===5||material===4||material===11||material===12||activePalm!==null;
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
  activePalm=s.style==='palm'?palmSolidIndex++:null;
  const [col,baseMat]=palette[s.style]||palette.stone;
  const bridge=isNileBridgeSolid(s),mat=s.style==='bridgeArch'?12:bridge?11:baseMat;
  const color=col.map(v=>v*(.87+.20*s.seed));
  const pier=bridge&&s.min[1]===F&&Math.abs(s.max[1]-F-55)<1e-6;
  if(pier){for(const f of nilePierFaces(s))face(f.points,color.map(v=>v*f.tint),11);continue;}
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
 activePalm=null;
 // Recessed-looking wall lights: keep all navigation volumes clear.
 for(const s of [-1,1])for(const offset of [-264,-216,-168,-120,120,168,216,264]){
  const y=F+40,z=G.z+offset,x=G.x+s*35.94;
  face([[x,y-4,z-2],[x,y+4,z-2],[x,y+4,z+2],[x,y-4,z+2]],[1,.60,.21],7,[-s,0,0],true);
  const xx=G.x+offset,zz=G.z+s*35.94;
  face([[xx-2,y-4,zz],[xx+2,y-4,zz],[xx+2,y+4,zz],[xx-2,y+4,zz]],[1,.60,.21],7,[0,0,-s],true);
 }
 // Palm crowns with curved frond spines and individual tapered leaflets.
 // The simple off-map palms now live in egyptRemoteVegetation.
 for(const [index,{x,y,z,size,seed}] of EGYPT_PALMS.entries()){
  activePalm=index;
  const fronds=detailed?10:8,segments=detailed?5:4,leaflets=detailed?8:6;
  for(let j=0;j<fronds;j++){
   const a=j*tau/fronds+seed*3,dx=Math.cos(a),dz=Math.sin(a),l=size*(.81+.28*rand());
   const spine=t=>[x+dx*l*t,y+l*(.44*Math.sin(t*Math.PI)-.17*t),z+dz*l*t];
   for(let i=0;i<segments;i++){
    const a=spine(i/segments),b=spine((i+1)/segments),w=l*.08*(1-i/(segments+1));
    face([[a[0]-dz*w,a[1],a[2]+dx*w],[a[0]+dz*w,a[1],a[2]-dx*w],b],[.22,.39,.12],5,null,true);
   }
   for(let i=1;i<leaflets;i++){
    const t=i/leaflets,p=spine(t),q=spine(Math.min(1,t+1/leaflets)),w=l*(.25-.18*t);
    for(const s of [-1,1]){
     const tip=[p[0]+dx*w*.42+s*dz*w,p[1]-w*.38,p[2]+dz*w*.42-s*dx*w];
     const mid=[(p[0]+tip[0])*.5,(p[1]+tip[1])*.5+.35,(p[2]+tip[2])*.5];
     const c=[.16+rand()*.15,.28+rand()*.20,.065+.035*seed];
     face([p,mid,q],c,5,null,true);face([mid,tip,q],c.map(v=>v*.83),5,null,true);
    }
   }
  }
 }
 activePalm=null;
 // Riverbank reeds and low grasses, kept close to the ground so they
 // never obstruct the existing flight lanes. Static crossed blades.
 for(let i=0;i<(detailed?680:170);i++){
  const z=-1740+rand()*3480,s=rand()<.5?-1:1,cluster=.5+.5*Math.sin(z*.023+s*2.7),x=nile(z)+s*(nileHalf(z)+2+rand()*(15+cluster*35));
  if(Math.abs(z+850)<42||Math.abs(z-830)<42)continue;
  const patch=.7+.3*Math.sin(z*.038+s*1.8);
  if(EGYPT_SOLIDS.some(q=>x>q.min[0]-3&&x<q.max[0]+3&&z>q.min[2]-3&&z<q.max[2]+3))continue;
  const h=(1.4+rand()*4.6)*patch,w=.35+rand()*.75;
  for(let j=0;j<(detailed?5:3);j++){
   const a=rand()*tau,dx=Math.cos(a),dz=Math.sin(a),l=h*(.65+rand()*.45),c=[.25+rand()*.13,.38+rand()*.17,.095+rand()*.07];
   const base=[x,F+.04,z],mid=[x+dz*l*.23,F+l*.68,z-dx*l*.23],tip=[x+dz*l*.68,F+l*.80,z-dx*l*.68];
   face([[base[0]-dx*w,base[1],base[2]-dz*w],[base[0]+dx*w,base[1],base[2]+dz*w],[mid[0]+dx*w*.43,mid[1],mid[2]+dz*w*.43],[mid[0]-dx*w*.43,mid[1],mid[2]-dz*w*.43]],c,5,null,true);
   face([[mid[0]-dx*w*.43,mid[1],mid[2]-dz*w*.43],[mid[0]+dx*w*.43,mid[1],mid[2]+dz*w*.43],tip],c.map(v=>v*.92),5,null,true);
  }
 }
 // Bridge masonry details stay within the existing deck and pier envelope.
 for(const p of nileBridgeDetails())face(p.points,p.color,11,p.normal,true);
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
  const a=i*2.39996,r=2600+rand()*2000,z=Math.sin(a)*r,w=180+rand()*430,h=45+rand()*160;
  // The maximum radial profile is 1.03*w; include the whole ridge.
  const x=egyptDryX(Math.cos(a)*r,w*1.04);
  const sides=detailed?12:8,seed=rand(),peak=[x+w*(rand()-.5)*.8,F+h,z+w*(rand()-.5)*.65];
  const ring=(scale,y)=>Array.from({length:sides},(_,j)=>{
   const a=j*tau/sides,r=scale*(.86+.11*Math.sin(a*3+seed*17)+.06*Math.cos(a*7));
   return [x+Math.cos(a)*w*r+(peak[0]-x)*(1-scale),F+y*(.9+.1*Math.sin(a*4+seed)),z+Math.sin(a)*w*.7*r+(peak[2]-z)*(1-scale)];
  });
  if(!egyptOasisClear(x,z,w*1.5,w*1.5))continue;
  const foot=ring(1,0),middle=ring(.56,h*.46),crest=ring(.20,h*.79);
  for(let j=0;j<sides;j++){
   const k=(j+1)%sides,col=[.69,.53,.33].map(v=>v*(.90+.13*Math.sin(j*2.4+seed)));
   face([foot[j],middle[j],middle[k],foot[k]],col,8);face([middle[j],crest[j],crest[k],middle[k]],col,8);face([crest[j],peak,crest[k]],col,8);
  }
 }
 // Remote settlements and dunes use fixed geometry on the existing Nile terrain.
 exterior=true;
 for(const f of egyptExterior(F,nile,nileHalf))face(f.points,f.color,f.material);
 for(const f of egyptFeatureRelief(F).faces)face(f.points,f.color,f.material);
 return detailed?[...batches.values()]:faces;
}
export function createEgyptGL(gl,program,precision){
 const common=['uEye','uRight','uUp','uForward','uAspect','uFocal','uTime','uLow'];
 const load=(vert,frag,names)=>{
  const shader=program(vert.replaceAll('highp',precision),'precision '+precision+' float;\n'+frag.replaceAll('highp',precision));
  return {shader,uniforms:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(shader,n)]))};
 };
 const drawPalms=createEgyptPalmRenderer(gl,program,precision,egyptPalmInstances());
 const sky=load(skyVert,egyptSkyFrag,[...common,'uCloudDetail']),ground=load(sceneVert,egyptSceneFrag,[...common,'uDepth','uWaterDetail']);
 const waterDetail=createHorizonTexture(gl,'water'),cloudDetail=createHorizonTexture(gl,'cloud');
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
  gl.enable(gl.DEPTH_TEST);const imported=drawPalms(depth,camera,quality,visible);bind(ground);gl.uniform2fv(ground.uniforms.uDepth,depth);
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const previous=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindTexture(gl.TEXTURE_2D,waterDetail);gl.uniform1i(ground.uniforms.uWaterDetail,0);
  for(const a of attrs)gl.enableVertexAttribArray(a);
  for(const b of batches){
   if(imported.has(b.palmIndex))continue;
   if(!b.scenic&&!visible(b.center,b.radius))continue;
   gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);
   attrs.forEach((a,i)=>gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12));gl.drawArrays(gl.TRIANGLES,0,b.count);
  }
  for(const a of attrs)gl.disableVertexAttribArray(a);
  gl.depthMask(false);gl.depthFunc(gl.LEQUAL);bind(sky);
  gl.bindTexture(gl.TEXTURE_2D,cloudDetail);gl.uniform1i(sky.uniforms.uCloudDetail,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,backdrop);gl.enableVertexAttribArray(skyAttr);gl.vertexAttribPointer(skyAttr,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(skyAttr);
  gl.bindTexture(gl.TEXTURE_2D,previous);gl.activeTexture(active);
  gl.depthFunc(gl.LESS);gl.depthMask(true);
 };
}
export function createEgyptCanvas(ctx,project,projectWall,fillWall){
 const faces=buildEgyptScene(false),F=EGYPT_FLOOR,tiles=egyptFloorTiles(),oases=egyptOasisGround(F);
 return ({eye,forward,width,height,time,drawHorizon})=>{
  const horizon=Math.max(1,Math.min(height,height*.5+forward[1]*height*.69)),sky=ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#386da5');sky.addColorStop(1,'#e2c99a');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  const p=project(eye.map((v,i)=>v+sun[i]*6000));
  if(p){const r=height*.18,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'#fff8d5');g.addColorStop(1,'#ffe8a600');ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.fillStyle='#fffae4';ctx.beginPath();ctx.arc(p.x,p.y,r*.14,0,tau);ctx.fill();}
  drawHorizon?.();
  // Identical non-overlapping terrain partition in the Canvas fallback.
  for(const tile of tiles){const q=projectWall(tile.points);if(q)fillWall(q,tile.material===10?'#a99a78':'#cdb78d');}
  for(let z=-12000;z<12000;){
   const end=Math.min(12000,z+(Math.abs(z)<5100?78:234));
   const a=nile(z),b=nile(end),w=nileHalf(z),w2=nileHalf(end),q=projectWall([[a-w,F+.01,z],[b-w2,F+.01,end],[b+w2,F+.01,end],[a+w,F+.01,z]]);
   if(q){
    fillWall(q,'#315d56');
    const strip=(side,t0,t1)=>projectWall([[a+side*w*t0,F,z],[b+side*w2*t0,F,end],[b+side*w2*t1,F,end],[a+side*w*t1,F,z]]);
    for(const side of [-1,1]){
     const edge=strip(side,.86,1);if(edge)fillWall(edge,'#526e4e');
     const shallows=strip(side,.96,1);if(shallows)fillWall(shallows,'#7a8a63');
    }
    const center=strip(1,.08+.08*Math.sin(z*.017-time*.7),.12+.08*Math.sin(z*.017-time*.7));
    if(center)fillWall(center,'#416c65');
   }
   z=end;
  }
  // Paint water and damp shore on the same ground plane before tall vegetation.
  for(const f of oases){const q=projectWall(f.points);if(!q)continue;
   const cx=f.points.reduce((s,p)=>s+p[0],0)/3,cz=f.points.reduce((s,p)=>s+p[2],0)/3;
   const wave=f.material===13?1+.07*Math.sin(cx*.035+cz*.045-time*.8):1;
   const haze=Math.min(.65,Math.hypot(cx-eye[0],cz-eye[2])/8500);
   const rgb=f.color.map((v,k)=>Math.round(255*Math.max(0,Math.min(1,v*wave*(1-haze)+[.86,.77,.59][k]*haze))));
   fillWall(q,'rgb('+rgb.join(',')+')');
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

// Pair the visual model with the original trunk's real base (bend is not
// mistaken for root position). Physics solids are deliberately unchanged.
export function egyptPalmInstances(){
 const trunks=EGYPT_SOLIDS.filter(s=>s.style==='palm');
 return EGYPT_PALMS.map((p,id)=>{
  const s=trunks[id],basePoints=s?.faces.flatMap(f=>f.points).filter(q=>Math.abs(q[1]-EGYPT_FLOOR)<1e-5)||[];
  const x=basePoints.length?basePoints.reduce((a,q)=>a+q[0],0)/basePoints.length:p.x;
  const z=basePoints.length?basePoints.reduce((a,q)=>a+q[2],0)/basePoints.length:p.z;
  return {id,base:[x,EGYPT_FLOOR,z],height:(p.y-EGYPT_FLOOR)*1.17,angle:p.seed*tau};
 });
}
export function isNileBridgeSolid(s){
 if(s.style==='bridgeRamp'||s.style==='bridgeParapet')return true;
 if(!['limestone','temple','column','gold','bridgeArch'].includes(s.style)||s.max[1]>EGYPT_FLOOR+69.01)return false;
 return [-850,830].some(z=>{
  const x=nile(z),w=nileHalf(z)+65;
  return s.min[2]>=z-30.01&&s.max[2]<=z+30.01&&s.min[0]>=x-w-20.01&&s.max[0]<=x+w+20.01;
 });
}
export function nileBridgeDetails(){
 const faces=[],F=EGYPT_FLOOR;
 for(const z of [-850,830]){
  const x=nile(z),w=nileHalf(z)+65;
  // Flush-looking fascia courses, voussoir-like joints over each clear bay.
  for(const side of [-1,1]){
   const zz=z+side*29.22,normal=[0,0,side];
   const quad=(a,b,y0,y1,color)=>faces.push({points:[[a,y0,zz],[b,y0,zz],[b,y1,zz],[a,y1,zz]],normal,color});
   for(const [lo,hi,col] of [[55.3,56.2,[.57,.49,.35]],[62.7,64.4,[.83,.75,.58]]])quad(x-w,x+w,F+lo,F+hi,col);
   for(let a=x-w+5;a<x+w-4;a+=16)quad(a,a+.65,F+56.2,F+62.7,[.55,.47,.34]);
   // Continuous stone coping and a weathered lower cornice, backed by the
   // existing deck rather than freestanding floating ornament.
   quad(x-w,x+w,F+64.4,F+65,[.91,.83,.66]);
   quad(x-w,x+w,F+55.05,F+55.8,[.50,.43,.33]);
   // Dressed stone edging follows the slope, anchored to the ramp wall.
   for(const direction of [-1,1]){
    const inner=x+direction*w,outer=inner+direction*NILE_BRIDGE_RAMP_LENGTH;
    const height=t=>F+nileBridgeRampHeight(t);
    const at=(t,h)=>[outer+(inner-outer)*t,height(t)+h,z+side*29.12];
    faces.push({points:[at(.06,-.8),at(1,-.8),at(1,-2.1),at(.06,-2.1)],color:[.69,.60,.44],normal});
   }

  }
 }
 return faces;
}

// Chamfered masonry piers with footings, shaft and bearing capitals. Rings
// are wholly inside the original collision box, with small visual bevels.
export function nilePierFaces(s){
 const [x0,y0,z0]=s.min,[x1,y1,z1]=s.max;
 const ring=(y,inset)=>{
  const a=x0+inset,b=x1-inset,c=z0+inset,d=z1-inset,k=Math.min(1.05,(b-a)*.10,(d-c)*.10);
  return [[a+k,y,c],[b-k,y,c],[b,y,c+k],[b,y,d-k],[b-k,y,d],[a+k,y,d],[a,y,d-k],[a,y,c+k]];
 };
 const rings=[[y0,0],[y0+3,0],[y0+5,.4],[y1-6,.4],[y1-3,0],[y1,0]].map(([y,inset])=>ring(y,inset)),out=[];
 for(let i=0;i<rings.length-1;i++)for(let k=0;k<8;k++){const next=(k+1)%8;out.push({points:[rings[i][next],rings[i][k],rings[i+1][k],rings[i+1][next]],tint:i===0?.81:i===2?1:1.04});}
 out.push({points:[...rings.at(-1)].reverse(),tint:1.03});return out;
}
