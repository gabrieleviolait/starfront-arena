import {
 CITY_MOON,CITY_STARS,CITY_LIGHT_COLORS,cityFlicker,createCityScene,CITY_SKY_GLSL,CITY_SURFACE_GLSL
} from './city-scene.js';
import {CITY_BEACONS,CITY_FLOOR} from './city-map.js';

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const atmosphere=[.094,.157,.239];

export function createCityGL(gl,program,uniforms,precision){
 const sky=program(
  `attribute vec2 aPoint;
   uniform vec3 uRight,uUp,uForward;
   uniform float uAspect,uFocal;
   varying ${precision} vec3 vRay;
   void main(){
    vRay=uForward+(uRight*aPoint.x*uAspect+uUp*aPoint.y)/uFocal;
    gl_Position=vec4(aPoint,.999999,1.);
   }`,
  `precision ${precision} float;
   varying vec3 vRay;
   uniform float uTime;
   ${CITY_SKY_GLSL}
   void main(){gl_FragColor=vec4(sky(normalize(vRay),uTime),1.);}`
 );
 const surface=program(
  `precision highp float;
   attribute vec3 aPos,aNormal,aColor;
   attribute vec2 aSurface;
   uniform ${precision} vec3 uEye;
   uniform vec3 uRight,uUp,uForward;
   uniform float uAspect,uFocal;
   uniform vec2 uDepth;
   varying ${precision} vec3 vWorld,vNormal,vColor;
   varying ${precision} vec2 vSurface;
   void main(){
    vWorld=aPos;
    vNormal=aNormal;
    vColor=aColor;
    vSurface=aSurface;
    vec3 d=aPos-uEye;
    float z=dot(d,uForward);
    gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,dot(vec2(z,1.),uDepth),z);
   }`,
  `precision ${precision} float;
   varying vec3 vWorld,vNormal,vColor;
   varying vec2 vSurface;
   uniform vec3 uEye;
   uniform float uTime;
   ${CITY_SURFACE_GLSL}
   void main(){
    vec3 color=citySurface(vWorld,normalize(vNormal),vColor,vSurface.x,vSurface.y,uTime);
    float d=distance(vWorld,uEye);
    float groundFog=.69+.31*exp(-max(0.,vWorld.y)*.0057);
    float fog=1.-exp(-d*.00071*groundFog);
    gl_FragColor=vec4(mix(color,vec3(.094,.157,.239),fog*.91),1.);
   }`
 );
 const skyUniform=uniforms(sky,'uEye uRight uUp uForward uAspect uFocal uDepth uTime');
 const surfaceUniform=uniforms(surface,'uEye uRight uUp uForward uAspect uFocal uDepth uTime');
 const skyAttr=gl.getAttribLocation(sky,'aPoint');
 const surfaceAttrs=['aPos','aNormal','aColor','aSurface'].map(name=>gl.getAttribLocation(surface,name));
 const skyBuffer=gl.createBuffer(),surfaceBuffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const vertices=[];
 for(const {points,normal,color,mode,seed} of createCityScene()){
  for(let i=1;i<points.length-1;i++){
   for(const v of [points[0],points[i],points[i+1]])vertices.push(...v,...normal,...color,mode,seed);
  }
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,surfaceBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
 const count=vertices.length/11;
 return (t,setCamera)=>{
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.useProgram(surface);
  setCamera(surfaceUniform);
  gl.uniform1f(surfaceUniform.uTime,t%3600);
  gl.bindBuffer(gl.ARRAY_BUFFER,surfaceBuffer);
  surfaceAttrs.forEach((location,i)=>{
   gl.enableVertexAttribArray(location);
   gl.vertexAttribPointer(location,i===3?2:3,gl.FLOAT,false,44,i*12);
  });
  gl.drawArrays(gl.TRIANGLES,0,count);
  surfaceAttrs.forEach(location=>gl.disableVertexAttribArray(location));

  gl.depthMask(false);
  gl.useProgram(sky);
  setCamera(skyUniform);
  gl.uniform1f(skyUniform.uTime,t%3600);
  gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
  gl.enableVertexAttribArray(skyAttr);
  gl.vertexAttribPointer(skyAttr,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.disableVertexAttribArray(skyAttr);
  gl.depthMask(true);
 };
}

function clipNear(points){
 const near=.52,clipped=[];
 let a=points.at(-1);
 for(const b of points){
  if((a[2]>=near)!==(b[2]>=near)){
   const t=(near-a[2])/(b[2]-a[2]);
   clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);
  }
  if(b[2]>=near)clipped.push(b);
  a=b;
 }
 return clipped;
}

function cssColor(v){
 return 'rgb('+v.map(c=>Math.round(clamp(c,0,1)*255)).join(',')+')';
}

const cloudBanks=Array.from({length:42},(_,i)=>{
 const a=i/42*Math.PI*2;
 return {
  a,y:.14+.33*(.5+.5*Math.sin(i*12.67)),
  radius:.11+.12*(.5+.5*Math.cos(i*17.84)),
  strength:.15+.59*(.5+.5*Math.sin(i*17.78))
 };
});

function cpuSky(ctx,{width,height,right,up,forward,focal,t}){
 const scale=focal*height/2;
 function direction(dir){
  const z=dot(dir,forward);
  return z>.08?[width/2+dot(dir,right)*scale/z,height/2-dot(dir,up)*scale/z,z]:null;
 }
 const y=clamp(height/2+forward[1]*scale,0,height);
 const sky=ctx.createLinearGradient(0,0,0,height);
 sky.addColorStop(0,'#080e23');
 sky.addColorStop(clamp(y/height,.05,.95),'#20334c');
 sky.addColorStop(1,'#192a42');
 ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
 ctx.fillStyle='#bedaff';
 for(const {dir,brightness,size} of CITY_STARS){
  const pos=direction(dir);
  if(!pos||pos[0]<0||pos[0]>=width||pos[1]<0||pos[1]>=height)continue;
  ctx.globalAlpha=brightness;
  ctx.fillRect(pos[0],pos[1],size,size);
 }
 ctx.globalAlpha=1;
 const moon=direction(CITY_MOON);
 if(moon){
  const [mx,my,z]=moon,r=.041*scale/z;
  if(mx>-r*3&&mx<width+r*3&&my>-r*3&&my<height+r*3){
   const halo=ctx.createRadialGradient(mx,my,0,mx,my,r*3.25);
   halo.addColorStop(0,'#9cc8ff95');halo.addColorStop(.32,'#7cb3ed64');halo.addColorStop(1,'#76a8e700');
   ctx.fillStyle=halo;ctx.fillRect(mx-r*3.25,my-r*3.25,r*6.5,r*6.5);
   ctx.beginPath();ctx.arc(mx,my,r,0,Math.PI*2);ctx.fillStyle='#e7eff9';ctx.fill();
   for(let i=0;i<27;i++){
    const a=i*2.39996,rr=Math.sqrt((i+.5)/27)*r*.78;
    const px=mx+Math.cos(a)*rr,py=my+Math.sin(a)*rr,pr=r*(.075+.13*(.5+.5*Math.sin(i*54)));
    const shadow=ctx.createRadialGradient(px,py,0,px,py,pr);
    shadow.addColorStop(0,i%3===0?'#687c9d86':'#8497ab51');shadow.addColorStop(1,'#8ba4c100');
    ctx.fillStyle=shadow;ctx.fillRect(px-pr,py-pr,pr*2,pr*2);
   }
  }
 }
 for(const {a,y,radius,strength} of cloudBanks){
  const angle=a+t*.004;
  const dir=[Math.cos(angle),y,Math.sin(angle)];
  const p=direction(dir);
  if(!p||p[2]<.28)continue;
  const r=radius*scale/p[2];
  if(p[0]+r*2<0||p[0]-r*2>width||p[1]+r<0||p[1]-r>height)continue;
  ctx.save();
  ctx.translate(p[0],p[1]);ctx.scale(1.95,.49);
  const c=ctx.createRadialGradient(0,0,0,0,0,r);
  c.addColorStop(0,'rgba(28,41,62,'+strength+')');
  c.addColorStop(.45,'rgba(36,52,75,'+strength*.67+')');
  c.addColorStop(1,'rgba(49,70,94,0)');
  ctx.fillStyle=c;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
 }
}

export function createCityCanvas(ctx){
 const faces=createCityScene();
 const extent=faces.map(({center,points})=>Math.max(...points.map(p=>Math.hypot(...sub(p,center)))));
 const roughness=faces.map(({normal,mode})=>mode>3.5?1:.75+.24*Math.max(0,dot(normal,[.27,.68,-.54])));
 function paths(points){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
 }
 return view=>{
  const {width,height,right,up,forward,focal,eye,t,quality}=view;
  cpuSky(ctx,view);
  const scale=focal*height/2;
  const toCamera=p=>{const d=sub(p,eye);return [dot(d,right),dot(d,up),dot(d,forward)];};
  const screen=([x,y,z])=>[width/2+x*scale/z,height/2-y*scale/z];
  const visible=[];
  for(let i=0;i<faces.length;i++){
   const {points,normal,center,mode,detail}=faces[i];
   const relative=sub(center,eye),depth=dot(relative,forward),radius=extent[i];
   if(depth+radius<.52||depth-radius>4400||!detail&&dot(normal,relative)>=0)continue;
   if(Math.abs(dot(relative,right))>Math.max(0,depth)*width/(focal*height)+radius*2.35||
      Math.abs(dot(relative,up))>Math.max(0,depth)/focal+radius*2.1)continue;
   const corners=clipNear(points.map(toCamera));
   if(corners.length<3)continue;
   const polygon=corners.map(screen);
   if(polygon.every(p=>p[0]<0)||polygon.every(p=>p[0]>width)||
      polygon.every(p=>p[1]<0)||polygon.every(p=>p[1]>height))continue;
   const ground=mode===3?2:center[1]<CITY_FLOOR+.3?1:0;
   visible.push({i,polygon,depth,ground,clipped:corners.length!==points.length});
  }
  visible.sort((a,b)=>b.ground-a.ground||b.depth-a.depth);
  for(const {i,polygon,depth,clipped} of visible){
   const {points,color,mode,seed}=faces[i];
   const fog=(1-Math.exp(-Math.max(0,depth)*.00057))*.91;
   const strength=mode===4?cityFlicker(t,seed):roughness[i];
   ctx.fillStyle=cssColor(color.map((v,c)=>v*strength*(1-fog)+atmosphere[c]*fog));
   paths(polygon);ctx.fill();
   if(mode!==1||clipped||depth<10||depth>1850)continue;
   const span=Math.hypot(...sub(points[1],points[0]));
   const rise=points[3][1]-points[0][1];
   const cols=Math.floor(span/12),rows=Math.floor(rise/15);
   if(cols<2||rows<2)continue;
   const rand=(x,y)=>(Math.imul(x+Math.floor(seed)*37,78231)^Math.imul(y+71,27961))>>>0;
   const edge=sub(points[1],points[0]),stride=depth>700||quality<.8?2:1;
   ctx.fillStyle=cssColor([.13,.53,.78].map((c,i)=>c*(1-fog)+atmosphere[i]*fog));
   ctx.save();ctx.clip();ctx.beginPath();
   for(let row=1;row<rows;row+=stride)for(let col=0;col<cols;col+=stride){
    if(rand(col*7,row*11)%11>2)continue;
    const p=points[0].map((v,j)=>v+edge[j]*(col+.5)/cols);
    p[1]+=row*rise/rows;
    const loc=toCamera(p);
    if(loc[2]<1)continue;
    const [x,y]=screen(loc),s=scale/loc[2];
    ctx.rect(x-2.4*s,y-1.6*s,4.8*s,3.2*s);
   }
   ctx.fill();ctx.restore();
  }
 };
}

export function cityLights(t){
 return CITY_BEACONS.map(({pos,color,phase})=>({pos,color:CITY_LIGHT_COLORS[color],intensity:cityFlicker(t,phase)}));
}
