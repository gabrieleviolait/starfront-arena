import {INFERNO_ROCKS,INFERNO_FLOOR,INFERNO_LAKE,lavaRiver,lavaWidth,basaltRock} from './inferno-map.js';
import {createHorizonTexture,HORIZON_WATER_GLSL,HORIZON_CLOUD_GLSL} from './horizon-materials.js?v=1';
const tau=Math.PI*2,F=INFERNO_FLOOR;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>v.map(x=>x/(Math.hypot(...v)||1));
export const INFERNO_VOLCANOES=Object.freeze([
 {x:-3100,z:-5100,w:1550,h:1600},{x:3900,z:-4300,w:1250,h:1150},{x:-4900,z:2400,w:1150,h:1040},{x:3900,z:4200,w:1400,h:1380}
]);
export function buildInfernoFaces(){
 const faces=[];
 const face=(points,color,material,normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0]))))=>{
  const center=points[0].map((_,i)=>points.reduce((s,p)=>s+p[i],0)/points.length);
  faces.push({points,normal,color,material,center});
 };
 // One continuous floor with no holes; the lava is a material, not invisible collision geometry.
 for(let x=-8000;x<8000;x+=1000)for(let z=-8000;z<8000;z+=1000)face([[x,F,z],[x,F,z+1000],[x+1000,F,z+1000],[x+1000,F,z]],[.17,.145,.135],0,[0,1,0]);
 for(const [i,s] of INFERNO_ROCKS.entries())for(const f of s.faces){
  const k=.88+.16*Math.sin(i*2.7+f.normal[0]*4);
  face(f.points,[.23*k,.205*k,.19*k],1,f.normal);
 }
 // Exterior only: four broad, irregular volcanic cones with actual crater depressions.
 for(const [i,v] of INFERNO_VOLCANOES.entries()){
  const sides=48,levels=[[1,0],[.73,.27],[.48,.57],[.23,.90],[.15,1],[.105,.82],[.04,.79]];
  const ring=(r,h)=>Array.from({length:sides},(_,j)=>{
   const a=j*tau/sides,warp=1+.09*Math.sin(a*5+i)+.06*Math.cos(a*11+i*2);
   return [v.x+Math.cos(a)*v.w*r*warp,F+v.h*h*(1+.035*Math.sin(a*7+i)),v.z+Math.sin(a)*v.w*r*warp];
  });
  const rings=levels.map(([r,h])=>ring(r,h));
  for(let l=0;l<rings.length-1;l++)for(let j=0;j<sides;j++){
   const k=(j+1)%sides,a=rings[l][j],b=rings[l][k],c=rings[l+1][k],d=rings[l+1][j],shade=.83+.17*Math.sin(j*.79+i);
   face([a,d,c,b],[.25*shade,.19*shade,.17*shade],2);
  }
  face([...rings.at(-1)].reverse(),[1,.26,.025],3,[0,1,0]);
 }
 // Distant irregular lava fields and low spires, no colliders beyond the arena.
 for(let i=0;i<38;i++){
  const a=i*2.399963,r=2300+((i*379)%2100),x=Math.cos(a)*r,z=Math.sin(a)*r,w=90+(i*37)%175;
  const s=basaltRock(x,z,w,w*.72,F,80+(i*67)%280,i*.31,7,.55);
  for(const f of s.faces)face(f.points,[.24,.18,.16],2,f.normal);
 }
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
void main(){
 vec3 ray=normalize(uForward+uRight*vCorner.x*uAspect/uFocal+uUp*vCorner.y/uFocal);
 float h=max(0.,ray.y),horizon=exp(-h*5.4);
 vec3 c=mix(vec3(.065,.065,.09),vec3(.62,.27,.15),horizon);
 float amber=pow(max(0.,dot(ray,normalize(vec3(-.44,.25,-.86)))),12.);
 c+=vec3(.21,.09,.024)*amber;
 c=horizonLayeredClouds(c,uEye,ray,uTime,vec3(.10,.09,.105),vec3(.42,.27,.22),.93);
 // The plumes rise above fixed distant volcanic vents, not the camera.
 ${INFERNO_VOLCANOES.map((v,i)=>`{
 vec3 vent=normalize(vec3(${v.x.toFixed(1)},${(F+v.h).toFixed(1)},${v.z.toFixed(1)})-uEye);
 float rise=ray.y-vent.y;
 float plume=1.-smoothstep(.028,.12,abs(dot(ray,normalize(cross(vent,vec3(0.,1.,0.))))-rise*.18));
 plume*=smoothstep(.2,.8,dot(normalize(ray.xz+vec2(.0001)),normalize(vent.xz)))*smoothstep(-.02,.04,rise)*(1.-smoothstep(.15,.43,rise));
 float soot=fb(vec2(atan(ray.z,ray.x)*38.,ray.y*22.-uTime*.025+${i.toFixed(1)}));
 c=mix(c,vec3(.12,.095,.10),plume*smoothstep(.22,.74,soot)*.68);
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
void main(){
 vec3 p=vPoint,N=normalize(vNormal);vec2 q=p.xz;
 float d=length(uEye-p),detail=1.-smoothstep(600.,2600.,d);
 float broad=fb(q*.006),fine=fb(q*.075+vec2(p.y*.026,-p.y*.037));
 float river=480.+105.*sin(q.y*.0028)+44.*sin(q.y*.0061);
 float width=66.+18.*sin(q.y*.004);
 float channel=abs(q.x-river)/width;
 float lake=length(q/vec2(260.,210.));
 float molten=1.-smoothstep(.86,1.04,min(channel,lake)+(broad-.5)*.16);
 if(vMaterial>.5)molten=vMaterial>2.5?1.:0.;
 vec3 basalt=vColor*(.70+.48*broad+.23*fine);
 float seam=1.-smoothstep(.008,.045,abs(fb(q*.021+vec2(p.y*.037,0.))-.49));
 float strata=.5+.5*sin(p.y*.085+broad*9.+q.x*.019);
 basalt*=.69+.30*strata+.13*fine;
 basalt*=1.-seam*.28*detail;
 vec3 sun=normalize(vec3(-.44,.35,-.86));
 basalt*=.61+.63*max(dot(N,sun),0.);
 float bank=exp(-max(0.,min(channel,lake)-1.)*3.);
 basalt+=vec3(.29,.064,.012)*bank*(.5+.5*max(N.y,0.));
 vec3 c=basalt;
 if(molten>.001){
  vec2 slope=horizonWaterSlope(q,uTime*.22,detail);
  vec2 uv=q*.017+vec2(uTime*.018,-uTime*.044)+slope*5.;
  float crust=fb(uv+vec2(fb(uv*.57)*2.,fb(uv*.63+11.)*2.));
  float veins=1.-smoothstep(.025,.135,abs(crust-.49));
  float hot=smoothstep(.37,.72,fb(uv*.67+vec2(3.,7.)));
  vec3 lava=mix(vec3(.22,.032,.012),vec3(1.,.23,.012),smoothstep(.14,.66,veins+.24*hot));
  lava=mix(lava,vec3(1.,.83,.24),pow(veins,2.)*(.44+.50*hot));
  lava+=vec3(.24,.065,.005)*bank*.28;
  c=mix(c,lava,molten);
 }
 if(vMaterial<.5)c+=vec3(.30,.055,.006)*seam*bank*.32*(1.-molten);
 float fog=smoothstep(1200.,9000.,d)*.84;
 c=mix(c,vec3(.46,.22,.15),fog);
 gl_FragColor=vec4(c,1.);
}
`;
export function createInfernoGL(gl,program,precision){
 const p=precision==='highp'?'highp':'mediump';
 const sky=program('attribute vec2 aCorner;varying highp vec2 vCorner;void main(){vCorner=aCorner;gl_Position=vec4(aCorner,1.,1.);}'.replaceAll('highp',p), 'precision '+p+' float;\n'+INFERNO_SKY_FRAG.replaceAll('highp',p));
 const ground=program(vert.replaceAll('highp',p),'precision '+p+' float;\n'+INFERNO_SURFACE_FRAG.replaceAll('highp',p));
 const names=['uEye','uRight','uUp','uForward','uAspect','uFocal','uTime','uDepth','uWaterDetail','uCloudDetail'];
 const loc=shader=>Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(shader,n)]));
 const su=loc(sky),gu=loc(ground),attr=['aPoint','aNormal','aColor','aMaterial'].map(n=>gl.getAttribLocation(ground,n)),corner=gl.getAttribLocation(sky,'aCorner');
 const data=[];
 for(const f of buildInfernoFaces())for(let j=1;j<f.points.length-1;j++)for(const q of [f.points[0],f.points[j],f.points[j+1]])data.push(...q,...f.normal,...f.color,f.material);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const water=createHorizonTexture(gl,'water'),cloud=createHorizonTexture(gl,'cloud');
 return (t,depth,camera)=>{
  const bind=(shader,u)=>{gl.useProgram(shader);for(const [key,v] of [['uEye',camera.eye],['uRight',camera.right],['uUp',camera.up],['uForward',camera.forward]])gl.uniform3fv(u[key],v);gl.uniform1f(u.uAspect,camera.aspect);gl.uniform1f(u.uFocal,camera.focal);gl.uniform1f(u.uTime,t%3600);};
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const previous=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.enable(gl.DEPTH_TEST);bind(ground,gu);gl.uniform2fv(gu.uDepth,depth);gl.bindTexture(gl.TEXTURE_2D,water);gl.uniform1i(gu.uWaterDetail,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12);});gl.drawArrays(gl.TRIANGLES,0,data.length/10);attr.forEach(a=>gl.disableVertexAttribArray(a));
  gl.depthMask(false);gl.depthFunc(gl.LEQUAL);bind(sky,su);gl.bindTexture(gl.TEXTURE_2D,cloud);gl.uniform1i(su.uCloudDetail,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(corner);
  gl.depthFunc(gl.LESS);gl.depthMask(true);gl.bindTexture(gl.TEXTURE_2D,previous);gl.activeTexture(active);
 };
}
export function createInfernoCanvas(ctx,project,projectWall,fillWall){
 const faces=buildInfernoFaces();
 return ({eye,forward,width,height,time})=>{
  const h=Math.max(1,Math.min(height,height*.5+forward[1]*height*.69)),g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#14131d');g.addColorStop(1,'#a24e29');ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  const items=[];
  for(const f of faces){
   const points=projectWall(f.points);if(points)items.push({f,points,z:dot(sub(f.center,eye),forward)});
  }
  const lava=(points,z)=>{const p=projectWall(points);if(p)items.push({f:{material:3,center:[0,F,z],color:[1,.22+.12*Math.sin(time*.7+z*.02),.02]},points:p,z:dot(sub(points[0],eye),forward)});};
  for(let z=-8000;z<8000;z+=100){const end=z+100,a=lavaRiver(z),b=lavaRiver(end),w=lavaWidth(z),v=lavaWidth(end);lava([[a-w,F+.03,z],[a+w,F+.03,z],[b+v,F+.03,end],[b-v,F+.03,end]],z);}
  lava(Array.from({length:48},(_,i)=>[Math.cos(i*tau/48)*INFERNO_LAKE.rx,F+.04,Math.sin(i*tau/48)*INFERNO_LAKE.rz]),0);
  items.sort((a,b)=>Number(a.f.material!==0)-Number(b.f.material!==0)||b.z-a.z);
  for(const {f,points} of items){const fog=Math.min(.83,Math.hypot(...sub(f.center,eye))/11000),c=f.color.map((v,i)=>Math.round(255*(v*(1-fog)+[.46,.22,.15][i]*fog)));fillWall(points,'rgb('+c.join(',')+')');}
 };
}
