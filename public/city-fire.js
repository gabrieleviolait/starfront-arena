// Render-only animated fires for Neon Ruins. World-space emitters on actual
// damaged roofs; deterministic particles, no simulation or server changes.
import {CITY_BUILDINGS,CITY_FLOOR} from './city-map.js';
import {cityExterior,cityConnectionTowers} from './scenic-terrain.js?v=city-skyline2';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fract=x=>x-Math.floor(x);
const rand=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const CITY_FIRE_SOURCES=Object.freeze([
 ...CITY_BUILDINGS.filter(b=>[1,5,10,21,28].includes(b.seed)&&b.damage).map(b=>{
  const part=b.sections.at(-1);return {pos:[part.center[0],part.max[1]+1,part.center[2]],size:13+b.seed%4*2,seed:b.seed};
 }),
 ...cityExterior(CITY_FLOOR).filter(b=>[3,26,47,69].includes(b.seed-900)).map(b=>({
  pos:[b.x+b.w*.12,CITY_FLOOR+b.h*.56+1,b.z],size:36+b.seed%4*6,seed:b.seed
 })),
 ...cityConnectionTowers(CITY_FLOOR).filter(b=>b.burning).map(b=>({
  pos:[b.x,CITY_FLOOR+b.h+2,b.z],size:38+b.seed%5*5,seed:b.seed,distant:true
 }))
].map(s=>Object.freeze({...s,pos:Object.freeze(s.pos)})));
export function cityFireParticles(t){
 const out=[];
 for(const s of CITY_FIRE_SOURCES){
  const [x,y,z]=s.pos,k=s.size,seed=s.seed;
  const smokeCount=s.distant?14:24,flameCount=s.distant?6:9,sparkCount=s.distant?3:5;
  for(let i=0;i<smokeCount;i++){
   const n=seed*53+i,age=fract(t/(10+rand(n)*4)+i/smokeCount),rise=age*(k*13);
   const drift=age*age*k*4,wiggle=Math.sin(age*5+rand(n+1)*6.28)*k*(.15+age*.65);
   out.push({kind:0,pos:[x+drift+wiggle,y+k*.5+rise,z+drift*.38+Math.cos(age*7+rand(n+2)*6.28)*k*age*.6],
    size:k*(.7+age*2.7),alpha:.31*Math.min(1,age*14)*Math.pow(1-age,1.3),angle:rand(n+3)*6.28+age*.8,seed:rand(n+4)});
  }
  for(let i=0;i<flameCount;i++){
   const n=seed*83+i,age=fract(t/(.55+rand(n)*.55)+i/flameCount);
   out.push({kind:1,pos:[x+(rand(n+1)-.5)*k*1.1+age*k*.32,y+k*(.20+age*1.6),z+(rand(n+2)-.5)*k*.8],
    size:k*(.85-age*.35),alpha:.76*Math.min(1,age*12)*(1-age),angle:(rand(n+3)-.5)*.4,seed:rand(n+4)});
  }
  for(let i=0;i<sparkCount;i++){
   const n=seed*111+i,age=fract(t/(1.3+rand(n)*1.3)+i/sparkCount);
   out.push({kind:2,pos:[x+age*k*(rand(n+1)*2-1),y+k*(.65+age*3.4),z+age*k*(rand(n+2)*2-1)],
    size:k*.045,alpha:(1-age)*.85,angle:0,seed:rand(n+3)});
  }
 }
 return out;
}
export function createCityFireGL(gl,program,uniforms){
 const p=program(`precision highp float;attribute vec3 p;attribute vec2 uv0;attribute vec3 info;
 uniform vec3 uEye,uRight,uUp,uForward;uniform float uAspect,uFocal;uniform vec2 uDepth;
 varying mediump vec2 uv;varying mediump vec3 vInfo;
 void main(){vec3 d=p-uEye;float z=dot(d,uForward);uv=uv0;vInfo=info;gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,dot(vec2(z,1.),uDepth),z);}`,
 `precision mediump float;varying vec2 uv;varying vec3 vInfo;
 float hash(vec2 p){return fract(sin(dot(mod(p,97.),vec2(12.9898,78.233)))*4375.);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 void main(){float seed=vInfo.z,alpha=vInfo.y;vec2 q=uv;float n=.57*noise(q*3.4+seed*17.)+.29*noise(q*7.7-seed*13.)+.14*noise(q*15.3+seed*7.);
 vec3 c;float a;
 if(vInfo.x<.5){float r=length(q);a=(1.-smoothstep(.28,.99,r+(n-.5)*.37))*smoothstep(.16,.62,n);c=mix(vec3(.035,.045,.060),vec3(.19,.21,.23),n);}
 else if(vInfo.x<1.5){float y=(q.y+1.)*.5;float shape=abs(q.x+(n-.5)*.45)/(1.02-y*.77);a=(1.-smoothstep(.20,.94,shape))*smoothstep(0.,.20,y)*(1.-smoothstep(.61,1.,y));c=mix(vec3(1.,.12,.012),vec3(1.,.86,.34),clamp((1.-shape)*.82+n*.32-y*.37,0.,1.));}
 else{a=1.-smoothstep(.08,1.,length(q));c=vec3(1.,.60,.14);}
 a*=alpha;if(a<.006)discard;gl_FragColor=vec4(c,a);}`);
 const loc=uniforms(p,'uEye uRight uUp uForward uAspect uFocal uDepth');
 const attrs=['p','uv0','info'].map(n=>gl.getAttribLocation(p,n)),buffer=gl.createBuffer();
 return (t,camera,setCamera)=>{
  const {eye,right,up,forward}=camera,items=cityFireParticles(t).map(s=>({...s,depth:dot(sub(s.pos,eye),forward)})).filter(s=>s.depth>1&&s.alpha>.006).sort((a,b)=>b.depth-a.depth),data=[];
  for(const s of items){
   const cs=Math.cos(s.angle),sn=Math.sin(s.angle),sx=s.size*(s.kind===1?.53:1),sy=s.size*(s.kind===1?1.25:1);
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    const x=(u*cs-v*sn)*sx,y=(u*sn+v*cs)*sy;
    data.push(...s.pos.map((p,i)=>p+right[i]*x+up[i]*y),u,v,s.kind,s.alpha,s.seed);
   }
  }
  if(!data.length)return;
  const blend=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE),mask=gl.getParameter(gl.DEPTH_WRITEMASK);
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.useProgram(p);setCamera(loc);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
  attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,[3,2,3][i],gl.FLOAT,false,32,[0,12,20][i]);});
  gl.drawArrays(gl.TRIANGLES,0,data.length/8);attrs.forEach(a=>gl.disableVertexAttribArray(a));
  gl.depthMask(mask);if(!blend)gl.disable(gl.BLEND);if(cull)gl.enable(gl.CULL_FACE);
 };
}
export function paintCityFireCanvas(ctx,s,x,y,r){
 if(r<.25)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(-s.angle);ctx.scale(s.kind===1?.53:1,s.kind===1?1.25:1);ctx.globalAlpha=s.alpha;
 const g=ctx.createRadialGradient(0,s.kind===1?r*.30:0,0,0,0,r);
 if(s.kind===0){g.addColorStop(0,'rgba(40,44,52,.9)');g.addColorStop(.52,'rgba(30,34,41,.65)');g.addColorStop(1,'rgba(22,27,34,0)');}
 else{g.addColorStop(0,'#fff0a0');g.addColorStop(.35,'#ffb32c');g.addColorStop(.65,'#ef4e10aa');g.addColorStop(1,'#e42b0000');}
 ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
}
