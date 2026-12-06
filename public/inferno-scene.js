import {infernoRidgeFaces,PLUME_GLSL,plumePuffs,ROCK_GLSL,createRockTexture} from './inferno-landscape.js';
import {INFERNO_LAVA_GLSL,lavaCells} from './inferno-lava.js';
import {getInfernoRocks,INFERNO_FLOOR,INFERNO_EXTENT,basaltRock} from './inferno-map.js';
import {createHorizonTexture,HORIZON_WATER_GLSL,HORIZON_CLOUD_GLSL} from './horizon-materials.js?v=1';
const tau=Math.PI*2,F=INFERNO_FLOOR;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>v.map(x=>x/(Math.hypot(...v)||1));
export const INFERNO_VOLCANOES=Object.freeze([
 {x:-3100,z:-5100,w:1550,h:1600},{x:3900,z:-4300,w:1250,h:1150},{x:-4900,z:2400,w:1150,h:1040},{x:3900,z:4200,w:1400,h:1380}
]);
export function buildInfernoFaces(){
 const faces=[];
 const face=(points,color,material,normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0]))),smooth=false)=>{
  const center=points[0].map((_,i)=>points.reduce((s,p)=>s+p[i],0)/points.length);
  faces.push({points,normal,color,material,center,smooth});
 };
 // One continuous floor with no holes; the lava is a material, not invisible collision geometry.
 for(let x=-10000;x<10000;x+=1000)for(let z=-10000;z<10000;z+=1000)face([[x,F,z],[x,F,z+1000],[x+1000,F,z+1000],[x+1000,F,z]],[.17,.145,.135],0,[0,1,0]);
 for(const [i,s] of getInfernoRocks().entries())for(const f of s.faces){
  const k=.91+.09*Math.sin(i*2.7);
  face(f.points,[.255*k,.235*k,.218*k],1,f.normal,!s.bridge);
 }
 // Exterior only: four broad, irregular volcanic cones with actual crater depressions.
 for(const [i,v] of INFERNO_VOLCANOES.entries()){
  const sides=96,levels=[[1,0],[.92,.05],[.83,.13],[.73,.25],[.64,.35],[.54,.48],[.44,.61],[.33,.75],[.23,.90],[.15,1],[.105,.82],[.04,.79]];
  const ring=(r,h)=>Array.from({length:sides},(_,j)=>{
   const a=j*tau/sides,warp=1+.13*Math.sin(a*5+i)+.08*Math.cos(a*11+i*2)+.04*Math.sin(a*19+h*5+i);
   const ravine=(.025+.055*(1-r))*Math.pow(.5+.5*Math.cos(a*17+i+2*h),3),crest=.04*Math.sin(a*7+i)+.022*Math.sin(a*31+h*8+i);
   return [v.x+Math.cos(a)*v.w*r*warp,F+v.h*h*(1+crest-ravine),v.z+Math.sin(a)*v.w*r*warp];
  });
  const rings=levels.map(([r,h])=>ring(r,h));
  for(let l=0;l<rings.length-1;l++)for(let j=0;j<sides;j++){
   const k=(j+1)%sides,a=rings[l][j],b=rings[l][k],c=rings[l+1][k],d=rings[l+1][j],shade=.83+.17*Math.sin(j*.79+i);
   // Selected radial gullies carry emissive lava down the actual mountain slope.
   const flow=l<9&&((j+7*i)%35===3||(j+7*i)%43===16);
   face([a,d,c],[.25*shade,.19*shade,.17*shade],flow?4:2);face([a,c,b],[.25*shade,.19*shade,.17*shade],flow?4:2);
  }
  face([...rings.at(-1)].reverse(),[1,.26,.025],3,[0,1,0]);
 }
 // Distant irregular lava fields and low spires, no colliders beyond the arena.
 for(let i=0;i<38;i++){
  const a=i*2.399963,r=2700+((i*379)%2100),x=Math.cos(a)*r,z=Math.sin(a)*r,w=90+(i*37)%175;
  const s=basaltRock(x,z,w,w*.72,F,80+(i*67)%280,i*.31,7,.55);
  for(const f of s.faces)face(f.points,[.24,.18,.16],2,f.normal);
 }
 // Two continuous eroded ridges: no isolated flat topped cones along the skyline.
 faces.push(...infernoRidgeFaces(F));
 return faces;
}
const noise=`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.56+n(p*2.03+7.)*.28+n(p*4.09+13.)*.16;}
`;
export const INFERNO_SKY_FRAG=`
uniform vec3 uEye,uRight,uUp,uForward;uniform float uAspect,uFocal,uTime;
varying highp vec2 vCorner;
${noise}
${HORIZON_CLOUD_GLSL}
${PLUME_GLSL}
void main(){
 vec3 ray=normalize(uForward+uRight*vCorner.x*uAspect/uFocal+uUp*vCorner.y/uFocal);
 float h=max(0.,ray.y),horizon=exp(-h*5.4);
 vec3 c=mix(vec3(.12,.095,.105),vec3(.69,.33,.16),horizon);
 float ash=fb(ray.xz/(max(.06,h)+.22)*3.1+vec2(uTime*.005,-uTime*.003));
 c=mix(c,vec3(.34,.20,.16),smoothstep(.38,.80,ash)*(.30+.24*horizon));
 float amber=pow(max(0.,dot(ray,normalize(vec3(-.44,.25,-.86)))),12.);
 c+=vec3(.21,.09,.024)*amber;
 c=horizonLayeredClouds(c,uEye,ray,uTime,vec3(.10,.09,.105),vec3(.42,.27,.22),.93);
 // The three-layer plume is anchored to each actual crater mouth.
 ${INFERNO_VOLCANOES.map((v,i)=>`{
 vec4 smoke=volcanoPlume(uEye,ray,vec3(${v.x.toFixed(1)},${(F+v.h*.92).toFixed(1)},${v.z.toFixed(1)}),${(i+1).toFixed(1)},uTime);
 c=mix(c,smoke.rgb,smoke.a);
 }`).join('\n')}
 gl_FragColor=vec4(c,1.);
}
`;
const vert=`
attribute vec3 aPoint,aNormal,aColor;attribute float aMaterial;
uniform vec3 uEye,uRight,uUp,uForward;uniform float uAspect,uFocal;uniform vec2 uDepth;
varying highp vec3 vPoint,vNormal,vColor;varying mediump float vMaterial;
void main(){vPoint=aPoint;vNormal=aNormal;vColor=aColor;vMaterial=aMaterial;
 vec3 p=aPoint-uEye;float z=dot(p,uForward);
 gl_Position=vec4(dot(p,uRight)*uFocal/uAspect,dot(p,uUp)*uFocal,z*uDepth.x+uDepth.y,z);}
`;
export const INFERNO_SURFACE_FRAG=`
uniform vec3 uEye;uniform float uTime;
varying highp vec3 vPoint,vNormal,vColor;varying mediump float vMaterial;
${noise}
${HORIZON_WATER_GLSL}
${INFERNO_LAVA_GLSL}
${ROCK_GLSL}
void main(){
 vec3 p=vPoint,N=normalize(vNormal);vec2 q=p.xz;
 float d=length(uEye-p),detail=1.-smoothstep(600.,2600.,d);
 float broad=fb(q*.006),fine=fb(q*.075+vec2(p.y*.026,-p.y*.037));
 float drainage=lavaDistance(q);
 float molten=1.-smoothstep(.90,1.04,drainage);
 if(vMaterial>.5)molten=vMaterial>3.5?smoothstep(.35,.68,fb(q*.019+vec2(p.y*.008,0.))):vMaterial>2.5?1.:0.;
 vec3 basalt=vColor*(.70+.48*broad+.23*fine);
 float seam=1.-smoothstep(.008,.045,abs(fb(q*.021+vec2(p.y*.037,0.))-.49));
 float strata=.5+.5*sin(p.y*.032+broad*8.+q.x*.009+fine*2.);
 float rough=fb(q*.19+vec2(p.y*.081,p.y*.061));
 basalt*=.72+.16*strata+.25*fine+.12*rough*detail;
 basalt*=1.-seam*.18*detail;
 if(molten<.999){
  vec4 mineral=basaltMaterial(p,N,detail);
  float erosion=fb(q*.013+vec2(p.y*.017,-p.y*.014));
  float slope=1.-abs(N.y);
  float oxidized=smoothstep(.35,.76,fb(q*.003+vec2(p.y*.004,17.)));
  basalt*=mix(.60,1.42,mineral.x)*(.83+.34*erosion);
  basalt=mix(basalt,basalt*vec3(1.20,.85,.66),oxidized*.31);
  float veins=1.-smoothstep(.013,.07,abs(fb(p.xz*.033+vec2(p.y*.025,p.y*.009))-.48));
  basalt*=1.-veins*.19*detail;
  basalt=mix(basalt,basalt*vec3(.69,.78,.85),smoothstep(.46,.79,erosion)*.40);
  basalt*=1.-slope*smoothstep(.62,.86,erosion)*.16;
  N=normalize(N+mineral.yzw*.68);
 }
 vec3 sun=normalize(vec3(-.44,.35,-.86));
 basalt*=.45+.73*max(dot(N,sun),0.)+.12*max(N.y,0.);
 float bank=exp(-max(0.,drainage-1.)*3.);
 float heatFalloff=1.-smoothstep(-50.,300.,p.y);
 float bounce=bank*heatFalloff*(.38+.62*max(N.y,0.));
 basalt+=vec3(.30,.075,.014)*bounce*(.72+.28*broad);
 vec3 c=basalt;
 if(molten>.001){
  vec2 slope=horizonWaterSlope(q,uTime*.22,detail);
  vec2 uv=q*.017+vec2(uTime*.018,-uTime*.044)+slope*5.;
  float crust=fb(uv+vec2(fb(uv*.57)*2.,fb(uv*.63+11.)*2.));
  float veins=1.-smoothstep(.018,.155,abs(crust-.49));
  float hot=smoothstep(.30,.73,fb(uv*.43+vec2(3.,7.)));
  float plates=smoothstep(.39,.67,fb(uv*.72+vec2(-uTime*.012,uTime*.018)));
  float melt=clamp(veins*.85+hot*.67-plates*.33,0.,1.);
  vec3 lava=mix(vec3(.115,.023,.013),vec3(1.,.22,.012),smoothstep(.08,.49,melt));
  lava=mix(lava,vec3(1.,.87,.28),smoothstep(.54,.94,melt));
  lava+=vec3(.19,.035,.002)*(1.-plates)*(.55+.45*sin(uTime*.9+crust*11.));
  c=mix(c,lava,molten);
 }
 if(vMaterial<.5)c+=vec3(.30,.055,.006)*seam*bank*.32*(1.-molten);
 float fog=smoothstep(1600.,10000.,d)*.79;
 float hotHaze=exp(-max(0.,p.y+90.)*.004)*smoothstep(600.,4500.,d)*.16;
 c=mix(c,vec3(.54,.27,.15),clamp(fog+hotHaze,0.,.86));
 gl_FragColor=vec4(c,1.);
}
`;
// Smooth only compatible adjacent facets. Preserve sharp basalt fracture
// planes, hard bridge edges and exact positions of every collision vertex.
export function infernoVertexNormals(faces){
 const byPoint=new Map(),key=p=>p.map(x=>Math.round(x*10000)).join(',');
 for(const f of faces){
  if(!f.smooth&&f.material!==2&&f.material!==4)continue;
  const weight=Math.max(1,Math.hypot(...cross(sub(f.points[1],f.points[0]),sub(f.points[2],f.points[0]))));
  for(const p of f.points){const k=key(p),list=byPoint.get(k)||[];list.push({normal:f.normal,weight});byPoint.set(k,list);}
 }
 return faces.map(f=>f.points.map(p=>{
  if(!f.smooth&&f.material!==2&&f.material!==4)return f.normal;
  const sum=[0,0,0];
  for(const n of byPoint.get(key(p))||[]){if(dot(f.normal,n.normal)<(f.material===1?.59:.47))continue;for(let i=0;i<3;i++)sum[i]+=n.normal[i]*n.weight;}
  const n=unit(sum);
  const blend=f.material===1?.63:.77;
  return Math.hypot(...n)>.5?unit(f.normal.map((x,i)=>x*(1-blend)+n[i]*blend)):f.normal;
 }));
}
export function createInfernoGL(gl,program,precision){
 const p=precision==='highp'?'highp':'mediump';
 const sky=program('attribute vec2 aCorner;varying highp vec2 vCorner;void main(){vCorner=aCorner;gl_Position=vec4(aCorner,1.,1.);}'.replaceAll('highp',p), 'precision '+p+' float;\n'+INFERNO_SKY_FRAG.replaceAll('highp',p));
 const ground=program(vert.replaceAll('highp',p),'precision '+p+' float;\n'+INFERNO_SURFACE_FRAG.replaceAll('highp',p));
 const names=['uEye','uRight','uUp','uForward','uAspect','uFocal','uTime','uDepth','uWaterDetail','uCloudDetail','uRockDetail'];
 const loc=shader=>Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(shader,n)]));
 const su=loc(sky),gu=loc(ground),attr=['aPoint','aNormal','aColor','aMaterial'].map(n=>gl.getAttribLocation(ground,n)),corner=gl.getAttribLocation(sky,'aCorner');
 const data=[];
 const faces=buildInfernoFaces(),normals=infernoVertexNormals(faces);
 for(let i=0;i<faces.length;i++){const f=faces[i];for(let j=1;j<f.points.length-1;j++)for(const k of [0,j,j+1])data.push(...f.points[k],...normals[i][k],...f.color,f.material);}
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const water=createHorizonTexture(gl,'water'),cloud=createHorizonTexture(gl,'cloud'),rock=createRockTexture(gl);
 return (t,depth,camera)=>{
  const bind=(shader,u)=>{gl.useProgram(shader);for(const [key,v] of [['uEye',camera.eye],['uRight',camera.right],['uUp',camera.up],['uForward',camera.forward]])gl.uniform3fv(u[key],v);gl.uniform1f(u.uAspect,camera.aspect);gl.uniform1f(u.uFocal,camera.focal);gl.uniform1f(u.uTime,t%3600);};
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const previous=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.activeTexture(gl.TEXTURE1);const previousRock=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,rock);gl.activeTexture(gl.TEXTURE0);
  gl.enable(gl.DEPTH_TEST);bind(ground,gu);gl.uniform2fv(gu.uDepth,depth);gl.bindTexture(gl.TEXTURE_2D,water);gl.uniform1i(gu.uWaterDetail,0);gl.uniform1i(gu.uRockDetail,1);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12);});gl.drawArrays(gl.TRIANGLES,0,data.length/10);attr.forEach(a=>gl.disableVertexAttribArray(a));
  gl.depthMask(false);gl.depthFunc(gl.LEQUAL);bind(sky,su);gl.bindTexture(gl.TEXTURE_2D,cloud);gl.uniform1i(su.uCloudDetail,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(corner);
  gl.depthFunc(gl.LESS);gl.depthMask(true);gl.bindTexture(gl.TEXTURE_2D,previous);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,previousRock);gl.activeTexture(active);
 };
}
export function createInfernoCanvas(ctx,project,projectWall,fillWall){
 const faces=buildInfernoFaces(),cells=lavaCells(5000,100);
 return ({eye,forward,width,height,time})=>{
  const h=Math.max(1,Math.min(height,height*.5+forward[1]*height*.69)),g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#14131d');g.addColorStop(1,'#a24e29');ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  for(const [i,v] of INFERNO_VOLCANOES.entries())for(const puff of plumePuffs([v.x,F+v.h*.92,v.z],time,i+1).sort((a,b)=>b.pos[1]-a.pos[1])){
   const p=project(puff.pos);if(!p||p.z<100)continue;
   const radius=puff.width*height/p.z*.62;
   if(radius<1||p.x+radius<0||p.x-radius>width||p.y+radius<0||p.y-radius>height)continue;
   const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius),alpha=puff.opacity;
   g.addColorStop(0,'rgba('+Math.round(63+35*puff.warm)+',42,35,'+alpha+')');g.addColorStop(.55,'rgba(73,59,53,'+alpha*.65+')');g.addColorStop(1,'rgba(73,59,53,0)');
   ctx.fillStyle=g;ctx.fillRect(p.x-radius,p.y-radius,2*radius,2*radius);
  }
  const items=[];
  for(const f of faces){
   const points=projectWall(f.points);if(points)items.push({f,points,z:dot(sub(f.center,eye),forward)});
  }
  for(const {x,z,step,d} of cells){
   const points=projectWall([[x,F+.03,z],[x,F+.03,z+step],[x+step,F+.03,z+step],[x+step,F+.03,z]]);
   if(!points)continue;
   const center=[x+step*.5,F,z+step*.5],heat=.5+.5*Math.sin(x*.021+z*.037+time*.8);
   items.push({f:{material:3,center,color:[.72+.28*heat,.15+.47*heat,.025+.04*heat]},points,z:dot(sub(center,eye),forward)});
  }
  items.sort((a,b)=>Number(a.f.material!==0)-Number(b.f.material!==0)||b.z-a.z);
  for(const {f,points} of items){const fog=Math.min(.83,Math.hypot(...sub(f.center,eye))/11000),base=f.material===4?[.87,.21,.03]:f.material===1||f.material===2?f.color.map(v=>v*(.52+.64*Math.max(0,dot(f.normal,unit([-.44,.35,-.86]))))):f.color,c=base.map((v,i)=>Math.round(255*(v*(1-fog)+[.46,.22,.15][i]*fog)));fillWall(points,'rgb('+c.join(',')+')');}
 };
}
