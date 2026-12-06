// Render-only source at the upstream end of the river (+Z flow).
export const JUNGLE_WATERFALL=Object.freeze({x:315,halfWidth:44,sourceZ:-3595,mouthZ:-2655,sector:110.5,material:8});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const river=z=>310+49*Math.sin((z-268)*.0063)+32*Math.sin((z-268)*.0031);
export function waterfallCenter(z){return 315+(river(z)-315)*smooth((z+3030)/350);}
export function waterfallWidth(z){return (30+18*smooth((z+3510)/220)+13*smooth((z+2890)/210))*(.32+.68*smooth((z+3595)/135));}
// Shared analytic footprint for the continuous WebGL material and Canvas mesh.
export function waterfallCoverage(x,z){return (1-smooth((Math.abs(x-waterfallCenter(z))-waterfallWidth(z)+5)/10))*smooth((z+3595)/90)*(1-smooth((z+2710)/55));}
// Retain the original annular mountain everywhere except a narrow upstream
// sector. Compress three radial rows into a steep, moss-covered escarpment.
export function waterfallRidgeProfile(angle,t,floor,radius,height){
 const i=angle/(Math.PI*2)*144,d=Math.abs(i-JUNGLE_WATERFALL.sector);
 const influence=1-smooth((d-.60)/1.40);
 if(influence===0||t<=2/14||t>=6/14)return [radius,height];
 const row=t*14,j=Math.floor(row),u=row-j;
 const offsets=[0,0,0,82,-23,-125,0],heights=[0,0,0,38,215,390,0];
 const w=j===2?u:j===5?1-u:1;
 const target=floor+(j===2?heights[3]:j===5?heights[5]:heights[j]*(1-u)+heights[j+1]*u);
 return [radius+influence*(offsets[j]*(1-u)+offsets[j+1]*u),height+(target-height)*influence*w];
}
function clip(poly,distance){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);
  if(da>=0)out.push(a);
  if((da>=0)!==(db>=0))out.push(mix(a,b,da/(da-db)));
 }
 return out;
}
// Clip the actual mountain triangles to the water channel: the water follows
// the rock rather than intersecting it. Taper toward the high spring.
export function jungleWaterfallFaces(ridges,floor){
 const {x,halfWidth,sourceZ,mouthZ,material}=JUNGLE_WATERFALL,out=[];
 const width=waterfallWidth;
 for(const face of ridges){
  if(face.points.every(p=>p[2]>mouthZ)||face.points.every(p=>p[2]<sourceZ)||face.points.every(p=>p[0]<x-105)||face.points.every(p=>p[0]>x+105))continue;
  let p=face.points;
  for(const dist of [v=>v[2]-sourceZ,v=>mouthZ-v[2],v=>width(v[2])-(v[0]-waterfallCenter(v[2])),v=>width(v[2])+(v[0]-waterfallCenter(v[2])),v=>v[1]-floor-.12]){
   p=clip(p,dist);if(p.length<3)break;
  }
  if(p.length<3)continue;
  // Raise the clipped sheet toward the playable valley as well as upward.
  // Vertical faces need a horizontal separation to avoid coplanar depth flicker.
  p=p.map(([px,y,z])=>[px,y+2.4,z+3.2]);
  for(let i=1;i<p.length-1;i++){
   const a=p[0],b=p[i],c=p[i+1],u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
   if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-5)continue;
   out.push({points:[a,b,c],color:[.58,.81,.82],material});
  }
 }
 return out;
}
// Keep decorative foothills (including the full crown extent) out of the
// upstream watercourse. This is purely a scenic exclusion, not a flight wall.
export function waterfallSceneryClear(x,z,rx,rz){
 if(z+rz<-3700||z-rz>-2380)return true;
 const start=Math.max(-3700,z-rz),end=Math.min(-2380,z+rz);
 for(let i=0;i<=16;i++){
  const at=start+(end-start)*i/16;
  if(Math.abs(x-waterfallCenter(at))<rx+waterfallWidth(at)+85)return false;
 }
 return true;
}
// Canvas uses small facets and world-space downhill phase rather than flashing
// each enormous ridge triangle. Detail is bounded (16 pieces per source face).
export function waterfallCanvasFaces(face,level=2){
 if(level===0)return [face];
 const [a,b,c]=face.points,ab=mix(a,b,.5),bc=mix(b,c,.5),ca=mix(c,a,.5);
 return [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]].flatMap(points=>waterfallCanvasFaces({...face,points},level-1));
}
export function waterfallCanvasColor([x,y,z],time){
 const lane=x-waterfallCenter(z-3.2),flow=y*.038-z*.011+time*2.35;
 const ribbon=.5+.5*Math.sin(lane*.20+Math.sin(flow*.47)*.7);
 const foam=.5+.5*Math.sin(flow*2.6+lane*.066+Math.sin(flow*.72+lane*.19));
 const detail=.5+.5*Math.sin(lane*.58+flow*.83);
 const f=clamp(.24+ribbon*.30+foam*.27+detail*.10,0,1);
 return mix([.32,.56,.58],[.96,.985,.99],f);
}
// Soft, white rising spray at the drop and at the river connection.
export function waterfallMist(time,floor){
 const out=[];
 // Dense impact cloud, larger than before, then a soft spreading low veil.
 for(const [group,cz,cy,count,scale,opacity] of [[0,-2720,floor+14,36,1.05,.24],[1,-2660,floor+8,22,1.12,.22],[2,-2770,floor+28,14,.79,.19],[3,-2630,floor+11,22,1.65,.050],[4,-2530,floor+9,16,1.85,.032]]){
  for(let i=0;i<count;i++){
   const seed=i+group*47,phase=((time/(5.2+seed%5*.57)+i/count)%1+1)%1;
   const a=seed*2.399963,drift=phase*58*scale;
   const rise=phase*(65+(seed%7)*7)*scale*(group>=3?.48:1);
   const radius=(18+phase*53+(seed%5)*4)*scale;
   const z=cz+Math.sin(a)*(12+drift*.36)+phase*66*scale;
   out.push({position:[waterfallCenter(z)+Math.cos(a)*(26+drift),cy+rise,z],radius,radiusY:radius*(group>=3?.43:.87),alpha:Math.sin(Math.PI*phase)*(opacity+(seed%4)*(group>=3?.008:.025)),layer:group>=3?'diffuse':'core'});
  }
 }
 return out;
}
// Drifting orographic cloud banks: fixed world-space rings in front of the
// existing panoramic mountain art. Soft opacity, independent slow winds.
export function jungleMountainMist(time){
 const out=[];
 for(const [band,count,radius,baseY,spread] of [[0,18,4520,410,85],[1,24,5670,680,150]]){
  for(let i=0;i<count;i++){
   const seed=i+band*41,phase=seed*2.399963;
   const angle=i/count*Math.PI*2+band*.13+time*(band?.0016:.0021)+.035*Math.sin(time*.026+phase);
   const radial=radius+120*Math.sin(phase+time*.018);
   const alpha=(.055+.045*(.5+.5*Math.sin(phase+time*.037)))*(band?.83:1);
   const y=baseY+spread*Math.sin(phase)+45*Math.sin(time*.033+phase*.7);
   out.push({position:[Math.cos(angle)*radial,y,Math.sin(angle)*radial],radius:230+115*(.5+.5*Math.sin(phase*1.6)),radiusY:42+33*(.5+.5*Math.cos(phase)),alpha,layer:'mountain'});
  }
 }
 return out;
}
const vert=`
attribute vec3 aPoint;attribute vec2 aUV;attribute float aAlpha;
uniform vec3 uEye,uRight,uUp,uForward;uniform vec2 uDepth;
uniform float uFocal,uAspect;varying vec2 vUV;varying float vAlpha;
void main(){vec3 r=aPoint-uEye;float z=dot(r,uForward);vUV=aUV;vAlpha=aAlpha;
gl_Position=vec4(dot(r,uRight)*uFocal/uAspect,dot(r,uUp)*uFocal,z*uDepth.x+uDepth.y,z);}
`;
const frag=`
precision mediump float;varying vec2 vUV;varying float vAlpha;
void main(){float edge=1.-smoothstep(.15,1.,length(vUV));
float cloud=.70+.17*sin(vUV.x*5.+sin(vUV.y*4.))*cos(vUV.y*5.)+.095*sin(vUV.x*13.+vUV.y*11.);
gl_FragColor=vec4(.96,.985,.99,edge*edge*cloud*vAlpha);}
`;
function createMistGL(gl,program,sample,extent){
 const shader=program(vert,frag),buffer=gl.createBuffer();
 const names=['uEye','uRight','uUp','uForward','uDepth','uFocal','uAspect'];
 const uniforms=Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(shader,n)]));
 const attrs=['aPoint','aUV','aAlpha'].map(n=>gl.getAttribLocation(shader,n));
 return (time,depth,camera,visible)=>{
  if(extent&&!visible(extent.center,extent.radius))return;
  const {eye,right,up,forward,focal,aspect}=camera;
  const distance=p=>p.reduce((v,n,i)=>v+(n-eye[i])*forward[i],0);
  const particles=sample(time).filter(p=>!extent?visible(p.position,p.radius):true).sort((a,b)=>distance(b.position)-distance(a.position));
  if(!particles.length)return;
  const data=[];
  for(const {position,radius,radiusY=radius,alpha} of particles)for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]])data.push(...position.map((v,k)=>v+radius*x*right[k]+radiusY*y*up[k]),x,y,alpha);
  const blend=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE),mask=gl.getParameter(gl.DEPTH_WRITEMASK);
  const blendState=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(p=>gl.getParameter(p));
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.useProgram(shader);
  for(const [name,value] of Object.entries({uEye:eye,uRight:right,uUp:up,uForward:forward}))gl.uniform3fv(uniforms[name],value);
  gl.uniform2fv(uniforms.uDepth,depth);gl.uniform1f(uniforms.uFocal,focal);gl.uniform1f(uniforms.uAspect,aspect);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
  attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,[3,2,1][i],gl.FLOAT,false,24,[0,12,20][i]);});
  gl.drawArrays(gl.TRIANGLES,0,data.length/6);attrs.forEach(a=>gl.disableVertexAttribArray(a));
  gl.depthMask(mask);if(blendState.every(Number.isFinite))gl.blendFuncSeparate(...blendState);if(!blend)gl.disable(gl.BLEND);if(cull)gl.enable(gl.CULL_FACE);
 };
}
export function createWaterfallMistGL(gl,program,floor){return createMistGL(gl,program,time=>waterfallMist(time,floor),{center:[315,floor+65,-2600],radius:570});}
export function createJungleMountainMistGL(gl,program){return createMistGL(gl,program,jungleMountainMist,null);}
function drawMistCanvas(ctx,project,particles,height){
 for(const {position,radius,radiusY=radius,alpha} of particles){
  const p=project(position);if(!p||p.z<=0)continue;
  const r=Math.max(1,radius*height*.69/p.z),g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
  g.addColorStop(0,'rgba(246,252,255,'+alpha+')');g.addColorStop(.45,'rgba(246,252,255,'+(alpha*.66)+')');g.addColorStop(1,'rgba(246,252,255,0)');
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,radiusY/radius);ctx.translate(-p.x,-p.y);ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.restore();
 }
}

export function drawWaterfallMistCanvas(ctx,project,time,floor,height){drawMistCanvas(ctx,project,waterfallMist(time,floor),height);}
export function drawJungleMountainMistCanvas(ctx,project,time,height){drawMistCanvas(ctx,project,jungleMountainMist(time),height);}
