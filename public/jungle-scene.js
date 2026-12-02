import {JUNGLE_FLOOR,JUNGLE_STONE,JUNGLE_WOOD,JUNGLE_CROWNS,TEMPLE_Z,jungleRandom,jungleRiver} from './jungle-map.js';
import {skyVert,skyFrag,sceneVert,sceneFrag} from './jungle-light.js';

const sun=[-.49,.76,-.42];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const shade=(color,value)=>color.map(c=>c*value);
const tau=Math.PI*2;
const stoneColors={
 stone:[.55,.49,.33],foundation:[.37,.37,.24],trim:[.68,.59,.39],stair:[.61,.51,.32],
 carving:[.74,.61,.37],vault:[.46,.39,.27],
};
const green=[[.18,.34,.15],[.19,.41,.135],[.295,.48,.12],[.13,.37,.22],[.36,.50,.177]];

export function buildScene(detailed){
 const random=jungleRandom(812031),batches=new Map(),faces=[];
 let detail=false;
 function face(points,color,material){
  const normal=cross(sub(points[1],points[0]),sub(points[2],points[0]));
  const len=Math.hypot(...normal);
  if(len<.00001)return;
  const n=normal.map(v=>v/len);
  if(detailed){
   const [x,,z]=points[0],key=material===0||material===4?'horizon':Math.floor(x/440)+','+Math.floor(z/440)+','+detail;
   if(!batches.has(key))batches.set(key,{vertices:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],detail,scenic:key==='horizon'});
   const {vertices,min,max}=batches.get(key);
   for(const p of points)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}
   for(let i=1;i<points.length-1;i++){
    for(const p of [points[0],points[i],points[i+1]])vertices.push(...p,...n,...color,material);
   }
  }else{
   const center=points[0].map((_,i)=>points.reduce((s,p)=>s+p[i],0)/points.length);
   const light=material===3?.67+.35*Math.abs(dot(n,sun)):.53+.50*Math.max(0,dot(n,sun));
   faces.push({points,n,center,fill:shade(color,light),material});
  }
 }
 function block(min,max,color,material=1){
  const [x,y,z]=min,[a,b,c]=max;
  const p=[[x,y,z],[a,y,z],[a,b,z],[x,b,z],[x,y,c],[a,y,c],[a,b,c],[x,b,c]];
  for(const ids of [[3,2,1,0],[4,5,6,7],[0,4,7,3],[2,6,5,1],[3,7,6,2],[0,1,5,4]]){
   face(ids.map(i=>p[i]),color,material);
  }
 }
 for(const {min,max,style,seed} of JUNGLE_STONE)block(min,max,shade(stoneColors[style],.85+seed*.24));
 // Jamb insets and friezes repeat the stepped motif of the terrace profile.
 for(const z of [TEMPLE_Z+168,TEMPLE_Z-158]){
  for(const x of [-75,-33,33,75]){
   for(let i=0;i<5;i++){
    const y=-57+i*9,w=i%2===0?2.9:1.55;
    block([x-w,y,z-.7],[x+w,y+5.4,z+.7],[.43,.30,.15]);
   }
  }
 }
 for(const z of [TEMPLE_Z+45,TEMPLE_Z-45]){
  for(let i=-5;i<=5;i++){
   const x=i*7.9;
   block([x-2.85,203-Math.abs(i)*.42,z-.7],[x+2.85,207,z+.7],[.82,.66,.35]);
  }
 }
 for(const {z,y,r,side} of [
  {z:TEMPLE_Z+169.4,y:-3.8,r:4.7,side:1},
  {z:TEMPLE_Z-53.8,y:10,r:11,side:1},
  {z:TEMPLE_Z+53.8,y:10,r:11,side:-1},
 ]){
  const ring=(r,i)=>[Math.cos(tau*i/24)*r,y+Math.sin(tau*i/24)*r,z];
  for(let i=0;i<24;i++){
   const disk=[[0,y,z],ring(r*.61,i),ring(r*.61,i+1)];
   const rim=[ring(r*.72,i),ring(r,i),ring(r,i+1),ring(r*.72,i+1)];
   face(side===1?disk:disk.reverse(),[.68,.46,.20],4);
   face(side===1?rim:rim.reverse(),[.77,.57,.27],4);
   if(i%3===0){
    const ray=[ring(r*1.08,i),ring(r*1.37,i+.49),ring(r*1.08,i+1)];
    face(side===1?ray:ray.reverse(),[.63,.43,.20],4);
   }
  }
 }
 for(const side of [-1,1])for(const offset of [-56,56,0]){
  const x=side*(offset?22.9:60),z=TEMPLE_Z+offset;
  block([x-1.6,-40,z-1.8],[x+1.6,-30,z+1.8],[.37,.26,.13]);
  block([x-2.1,-31,z-2.1],[x+2.1,-28.7,z+2.1],[.55,.37,.15],1);
  for(let i=0;i<3;i++){
   const a=i*tau/6,dx=Math.cos(a)*1.75,dz=Math.sin(a)*1.75;
   face([[x-dx,-28.8,z-dz],[x+dx,-28.8,z+dz],[x+dx*.42,-26.2,z+dz*.42],[x-dx*.2,-23.9-i*.53,z-dz*.2]],[1,.53,.14],6);
  }
 }
 for(const {start,end,style,seed} of JUNGLE_WOOD){
  if(!detailed&&style==='vine'&&seed<.69)continue;
  const color=style==='vine'?[.27,.36,.15]:[.30,.234,.14];
  for(let i=0;i<start.length;i++){
   const j=(i+1)%start.length;
   face([start[i],start[j],end[j],end[i]],shade(color,.74+.33*seed+.13*Math.cos(i*2.7)),2);
  }
  if(style!=='vine'){face([...start].reverse(),color,2);face(end,color,2);}
 }
 function dome(p,rx,ry,rz,color,material,seed,sides=8){
  const ring=(level)=>Array.from({length:sides},(_,i)=>{
   const a=tau*i/sides+seed*3+(level===0?.34:0);
   const rough=.82+.2*Math.sin(i*3.9+seed*23);
   const scale=level===0?.62:1;
   return [p[0]+rx*Math.cos(a)*rough*scale,p[1]+ry*(level===0?.53:-.07+Math.sin(i*2.9)*.13),p[2]+rz*Math.sin(a)*rough*scale];
  });
  const hi=ring(0),lo=ring(1);
  const top=[p[0]+rx*.13,p[1]+ry,p[2]],base=[p[0],p[1]-ry*.55,p[2]-rz*.075];
  for(let i=0;i<sides;i++){
   const j=(i+1)%sides,c=shade(color,.89+.18*random());
   face([hi[j],hi[i],top],c,material);
   face([lo[j],lo[i],hi[i],hi[j]],c,material);
   face([lo[i],lo[j],base],shade(c,.77),material);
  }
 }
 function leaf(p,a,len,w,rise,color){
  const dx=Math.cos(a),dz=Math.sin(a);
  const center=[p[0]+dx*len*.52,p[1]+rise,p[2]+dz*len*.52];
  const left=[center[0]+dz*w,center[1]-.5,center[2]-dx*w];
  const right=[center[0]-dz*w,center[1]-.5,center[2]+dx*w];
  const tip=[p[0]+dx*len,p[1]+rise*.35,p[2]+dz*len];
  // Folded blades: a raised midrib, tapered shoulders and downturned tips.
  const shoulder=(side,t)=>[p[0]+dx*len*t+side*dz*w*.58,p[1]+rise*.65,p[2]+dz*len*t-side*dx*w*.58];
  face([p,shoulder(1,.26),center],shade(color,.95),3);
  face([shoulder(1,.26),left,center],color,3);
  face([left,tip,center],shade(color,1.03),3);
  face([p,center,shoulder(-1,.26)],shade(color,.84),3);
  face([shoulder(-1,.26),center,right],shade(color,.79),3);
  face([right,center,tip],shade(color,.86),3);
 }
 function frond(p,a,size,color){
  const dx=Math.cos(a),dz=Math.sin(a),tip=[p[0]+dx*size,p[1]+size*.13,p[2]+dz*size];
  const spine=t=>[p[0]+dx*t*size,p[1]+Math.sin(t*Math.PI*.85)*size*.36,p[2]+dz*t*size];
  for(let i=1;i<=5;i++){
   const t=i/6,root=spine(t),leaflet=size*(.35-.20*t);
   for(const side of [-1,1])leaf(root,a+side*1.04,leaflet,leaflet*.22,leaflet*.08,color);
  }
  face([spine(.70),tip,spine(.83).map((v,i)=>i===1?v+.5:v)],color,3);
 }
 for(const {p,r,seed} of JUNGLE_CROWNS){
  const palette=green[Math.floor(seed*green.length)];
  dome(p,r,r*.49,r*.87,palette,3,seed,detailed?9:5);
  if(!detailed)continue;
  detail=true;
  for(let i=0;i<6;i++){
   const angle=i*2.39996+seed*8;
   const dx=Math.cos(angle),dz=Math.sin(angle);
   const lobe=[p[0]+dx*r*.62,p[1]+(random()-.3)*r*.51,p[2]+dz*r*.60];
   const size=r*(.28+random()*.29);
   dome(lobe,size,size*.59,size*.92,shade(palette,.84+random()*.35),3,random(),5);
   for(let j=0;j<3;j++)leaf(lobe,angle+(random()-.5)*2.8,size*(.85+random()*.79),size*.20,size*.28,palette);
  }
  detail=false;
 }
 detail=true;
 if(detailed)for(let i=0;i<680;i++){
  const x=(random()-.5)*2700,z=(random()-.5)*2480;
  if(Math.abs(x-jungleRiver(z))<65||Math.abs(x)<172&&Math.abs(z-TEMPLE_Z)<170||Math.abs(x)<31&&z>-320&&z<480)continue;
  const p=[x,JUNGLE_FLOOR+.15,z];
  const size=4+random()*11,count=4+Math.floor(random()*4);
  for(let j=0;j<count;j++){
   const a=j*tau/count+random();
   leaf(p,a,size*(.74+random()*.58),size*.16,size*(.22+random()*.36),green[i%green.length]);
  }
 }
 if(detailed)for(const [x,z] of [[-45,402],[74,464],[-55,259],[62,192],[-136,245],[137,357],[-63,1],[72,41],
  [-380,343],[-184,566],[-331,425],[204,314],[226,193],[425,358],[364,-471],[-328,-310]]){
  for(let i=0;i<12;i++){
   const p=[x+(random()-.5)*53,JUNGLE_FLOOR+.15,z+(random()-.5)*57];
   const size=9+random()*15,palette=green[i%green.length];
   for(let j=0;j<5;j++)frond(p,j*tau/5+random(),size*(.74+random()*.4),palette);
  }
 }
 // Low leaf litter and grass clusters stay beneath normal flight clearance.
 const litterRandom=jungleRandom(3817);
 for(let i=0;i<(detailed?820:210);i++){
  const x=(litterRandom()-.5)*2500,z=(litterRandom()-.5)*2300;
  if(Math.abs(x-jungleRiver(z))<75||Math.abs(x)<185&&Math.abs(z-TEMPLE_Z)<185||Math.abs(x)<42&&z>-440&&z<760)continue;
  const y=JUNGLE_FLOOR+.06;
  for(let j=0;j<3;j++){
   const a=litterRandom()*tau,dx=Math.cos(a),dz=Math.sin(a),l=1.8+litterRandom()*2.8,w=.28+litterRandom()*.26;
   const color=j===0?[.28,.24,.13]:green[i%green.length];
   face([[x-dz*w,y,z+dx*w],[x+dz*w,y,z-dx*w],[x+dx*l,y+.35+litterRandom()*.65,z+dz*l]],color,3);
  }
 }
 detail=false;
 // Distant green limestone ridges frame the sky from beyond the flyable valley.
 const ridgeRandom=jungleRandom(7136);
 for(let i=0;i<54;i++){
  const a=i*2.39996,range=1790+ridgeRandom()*3000;
  const p=[Math.cos(a)*range,JUNGLE_FLOOR-95,Math.sin(a)*range];
  const w=260+ridgeRandom()*570,h=110+ridgeRandom()*630;
  dome(p,w,h,w*.66,[.26,.39,.27],4,ridgeRandom(),detailed?12:6);
 }
 if(detailed)face([[-6600,JUNGLE_FLOOR,-6600],[-6600,JUNGLE_FLOOR,6600],[6600,JUNGLE_FLOOR,6600],[6600,JUNGLE_FLOOR,-6600]],[.33,.4,.21],0);
 return detailed?[...batches.values()]:faces;
}

export function createJungleGL(gl,program,precision){
 const load=(vert,frag,names)=>{
  const shader=program(vert.replaceAll('highp',precision),'precision '+precision+' float;\n'+frag.replaceAll('highp',precision));
  const uniforms=Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(shader,name)]));
  return {shader,uniforms};
 };
 const common=['uEye','uRight','uUp','uForward','uAspect','uFocal','uTime','uLow'];
 const sky=load(skyVert,skyFrag,common),ground=load(sceneVert,sceneFrag,[...common,'uDepth']);
 const skyAttr=gl.getAttribLocation(sky.shader,'aCorner');
 const attrs=['aPoint','aNormal','aColor','aMaterial'].map(name=>gl.getAttribLocation(ground.shader,name));
 const backdrop=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,backdrop);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const batches=buildScene(true).map(({vertices,min,max,detail,scenic})=>{
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const center=min.map((v,i)=>(v+max[i])*.5);
  return {buffer,count:vertices.length/10,center,radius:Math.hypot(...sub(max,center)),detail,scenic};
 });
 return (time,depth,camera,quality,visible)=>{
  const bind=(pass)=>{
   gl.useProgram(pass.shader);
   const u=pass.uniforms;
   gl.uniform3fv(u.uEye,camera.eye);gl.uniform3fv(u.uRight,camera.right);
   gl.uniform3fv(u.uUp,camera.up);gl.uniform3fv(u.uForward,camera.forward);
   gl.uniform1f(u.uFocal,camera.focal);gl.uniform1f(u.uAspect,camera.aspect);gl.uniform1f(u.uTime,time);
   gl.uniform1i(u.uLow,quality<.8);
  };
  gl.enable(gl.DEPTH_TEST);
  bind(ground);
  gl.uniform2fv(ground.uniforms.uDepth,depth);
  attrs.forEach(location=>gl.enableVertexAttribArray(location));
  for(const {buffer,count,center,radius,detail,scenic} of batches){
   if(!scenic&&!visible(center,radius))continue;
   if(detail&&Math.hypot(...sub(center,camera.eye))-radius>(quality<.8?385:1250))continue;
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   attrs.forEach((location,i)=>gl.vertexAttribPointer(location,i===3?1:3,gl.FLOAT,false,40,i*12));
   gl.drawArrays(gl.TRIANGLES,0,count);
  }
  attrs.forEach(location=>gl.disableVertexAttribArray(location));
  gl.depthMask(false);
  gl.depthFunc(gl.LEQUAL);
  bind(sky);
  gl.bindBuffer(gl.ARRAY_BUFFER,backdrop);
  gl.enableVertexAttribArray(skyAttr);
  gl.vertexAttribPointer(skyAttr,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.disableVertexAttribArray(skyAttr);
  gl.depthFunc(gl.LESS);
  gl.depthMask(true);
 };
}

export function createJungleCanvas(ctx,project,projectWall,fillWall){
 const faces=buildScene(false);
 const cloudRandom=jungleRandom(7136);
 const clouds=Array.from({length:31},()=>{
  const a=cloudRandom()*tau,r=1600+cloudRandom()*3500;
  return [Math.cos(a)*r,950+cloudRandom()*650,Math.sin(a)*r];
 });
 return ({eye,forward,width,height,time})=>{
  const horizon=Math.max(0,Math.min(height,height*.5+forward[1]*height*.69));
  const sky=ctx.createLinearGradient(0,0,0,Math.max(1,horizon));
  sky.addColorStop(0,'#3885c5');sky.addColorStop(1,'#c7ddd5');
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  const solar=project(eye.map((v,i)=>v+sun[i]*6000));
  if(solar){
   const r=height*.19,halo=ctx.createRadialGradient(solar.x,solar.y,0,solar.x,solar.y,r);
   halo.addColorStop(0,'#fff6be');halo.addColorStop(.14,'#fff3c985');halo.addColorStop(1,'#fff3c900');
   ctx.fillStyle=halo;ctx.fillRect(solar.x-r,solar.y-r,r*2,r*2);
   ctx.fillStyle='#fffbda';ctx.beginPath();ctx.arc(solar.x,solar.y,r*.14,0,tau);ctx.fill();
  }
  for(const c of clouds){
   const p=project([c[0]+time*.8,c[1],c[2]]);
   if(!p||p.z<500)continue;
   const r=350*height/p.z;
   if(p.x<-r*2||p.x>width+r*2||p.y<-r||p.y>height+r)continue;
   ctx.fillStyle='#fefbf3bb';
   for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(p.x+r*(i-1.5)*.51,p.y+Math.sin(i*2)*r*.09,r*.66,r*(.19+.04*i),0,0,tau);ctx.fill();}
  }
  const ground=projectWall([[-6500,JUNGLE_FLOOR,-6500],[-6500,JUNGLE_FLOOR,6500],[6500,JUNGLE_FLOOR,6500],[6500,JUNGLE_FLOOR,-6500]]);
  if(ground)fillWall(ground,'#596b3c');
  for(let z=-3300;z<3300;z+=78){
   const y=JUNGLE_FLOOR+.03,a=jungleRiver(z),b=jungleRiver(z+78);
   const water=projectWall([[a-52,y,z],[b-52,y,z+78],[b+52,y,z+78],[a+52,y,z]]);
   if(water)fillWall(water,'#4e8e77');
  }
  const visible=[];
  for(const f of faces){
   const delta=sub(f.center,eye),depth=dot(delta,forward);
   if(depth< -125||f.material<3&&dot(f.n,delta)>0)continue;
   const points=projectWall(f.points);
   if(points)visible.push({f,points,depth,haze:Math.min(.83,Math.hypot(...delta)/4350)});
  }
  visible.sort((a,b)=>b.depth-a.depth);
  for(const {f,points,haze} of visible){
   const rgb=f.fill.map((v,i)=>Math.round(255*(v*(1-haze)+[.69,.80,.71][i]*haze)));
   fillWall(points,'rgb('+rgb.join(',')+')');
  }
 };
}
