import {EGYPT_SOLIDS,EGYPT_PALMS,EGYPT_FLOOR,GREAT_PYRAMID,nile,nileHalf,egyptRandom} from './egypt-map.js';
import {skyVert,sceneVert,egyptSkyFrag,egyptSceneFrag} from './egypt-light.js';
const sun=[-.48,.76,-.438],tau=Math.PI*2;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const palette={
 pyramid:[[.80,.65,.42],1],limestone:[[.83,.72,.53],1],stone:[[.72,.59,.39],1],
 temple:[[.74,.56,.31],2],column:[[.84,.68,.44],3],statue:[[.77,.62,.40],2],gold:[[.89,.66,.29],6],palm:[[.36,.24,.13],4],dune:[[.85,.64,.34],8]
};
export function buildEgyptScene(detailed=true){
 const faces=[],batches=new Map(),rand=egyptRandom(6026001);
 function face(points,color,material,normal,detail=false){
  const n=normal||cross(sub(points[1],points[0]),sub(points[2],points[0])),len=Math.hypot(...n);
  if(len<1e-8)return;
  const nn=n.map(v=>v/len),center=[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
  if(!detailed){faces.push({points,n:nn,center,material,fill:color.map(v=>v*(material===7?1:.52+.55*Math.max(0,dot(nn,sun))))});return;}
  const scenic=material===0,key=scenic?'floor':Math.floor(center[0]/420)+','+Math.floor(center[2]/420)+','+detail;
  if(!batches.has(key))batches.set(key,{vertices:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],detail,scenic});
  const b=batches.get(key);
  for(const p of points)for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],p[k]);b.max[k]=Math.max(b.max[k],p[k]);}
  for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]])b.vertices.push(...p,...nn,...color,material);
 }
 const F=EGYPT_FLOOR,G=GREAT_PYRAMID;
 if(detailed)face([[-6200,F,-6200],[-6200,F,6200],[6200,F,6200],[6200,F,-6200]],[.78,.59,.32],0,[0,1,0]);
 for(const s of EGYPT_SOLIDS){
  const [col,mat]=palette[s.style]||palette.stone;
  for(const f of s.faces)face(f.points,col.map(v=>v*(.90+.17*s.seed)),mat,f.normal);
 }
 // Stone paving is flush with the actual collision floor.
 const paving=(x0,x1,z0,z1)=>face([[x0,F+.025,z0],[x0,F+.025,z1],[x1,F+.025,z1],[x1,F+.025,z0]],[.62,.48,.30],1,[0,1,0]);
 paving(G.x-36,G.x+36,G.z-312,G.z+312);
 paving(G.x-312,G.x-36,G.z-36,G.z+36);paving(G.x+36,G.x+312,G.z-36,G.z+36);
 paving(G.x-88,G.x-36,G.z-88,G.z-36);paving(G.x+36,G.x+88,G.z-88,G.z-36);
 paving(G.x-88,G.x-36,G.z+36,G.z+88);paving(G.x+36,G.x+88,G.z+36,G.z+88);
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
     const c=[.19+rand()*.10,.32+rand()*.17,.08];
     face([p,mid,q],c,5,null,true);face([mid,tip,q],c.map(v=>v*.83),5,null,true);
    }
   }
  }
 }
 // Far silhouettes of desert ridges beyond the arena, never collidable.
 for(let i=0;i<36;i++){
  const a=i*2.39996,r=2600+rand()*2000,x=Math.cos(a)*r,z=Math.sin(a)*r,w=180+rand()*430,h=45+rand()*160;
  const base=[[x-w,F,z-w*.7],[x+w,F,z-w*.7],[x+w,F,z+w*.7],[x-w,F,z+w*.7]],peak=[x+w*(rand()-.5),F+h,z+w*(rand()-.5)];
  for(let j=0;j<4;j++)face([base[j],base[(j+1)%4],peak],[.68,.49,.28],8);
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
 const faces=buildEgyptScene(false),F=EGYPT_FLOOR;
 return ({eye,forward,width,height,time})=>{
  const horizon=Math.max(1,Math.min(height,height*.5+forward[1]*height*.69)),sky=ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#386da5');sky.addColorStop(1,'#e2c99a');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  const p=project(eye.map((v,i)=>v+sun[i]*6000));
  if(p){const r=height*.18,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'#fff8d5');g.addColorStop(1,'#ffe8a600');ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.fillStyle='#fffae4';ctx.beginPath();ctx.arc(p.x,p.y,r*.14,0,tau);ctx.fill();}
  const ground=projectWall([[-6200,F,-6200],[-6200,F,6200],[6200,F,6200],[6200,F,-6200]]);
  if(ground)fillWall(ground,'#c6a06a');
  for(let z=-5000;z<5000;z+=78){
   const a=nile(z),b=nile(z+78),w=nileHalf(z),w2=nileHalf(z+78),q=projectWall([[a-w,F+.01,z],[b-w2,F+.01,z+78],[b+w2,F+.01,z+78],[a+w,F+.01,z]]);
   if(q)fillWall(q,'#397b7e');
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
