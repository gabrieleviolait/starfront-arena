import {cityFireParticles,paintCityFireCanvas} from './city-fire.js?v=city-skyline2';
import {
 CITY_MOON,CITY_STARS,CITY_LIGHT_COLORS,cityBeaconIntensity,CITY_LED_RATE,cityLedIntensity,createCityScene,CITY_SKY_GLSL,CITY_SURFACE_GLSL
} from './city-scene.js?v=city-skyline2';
import {CITY_BEACONS,CITY_FLOOR} from './city-map.js';
import {CITY_FACADES,FACADE_TEXTURE_SIZE,createFacadePattern,paintFacade} from './city-facades.js';

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const atmosphere=[.094,.157,.239];

function facadeTexture(gl,style,anisotropy){
 const tile=gl.canvas.ownerDocument.createElement('canvas');
 tile.width=tile.height=FACADE_TEXTURE_SIZE;
 paintFacade(tile.getContext('2d'),createFacadePattern(style));
 const texture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(anisotropy){
  const max=gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
  gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,max));
 }
 gl.generateMipmap(gl.TEXTURE_2D);
 return texture;
}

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
   attribute vec4 aSurface;
   attribute vec3 aPanel;
   uniform ${precision} vec3 uEye;
   uniform vec3 uRight,uUp,uForward;
   uniform float uAspect,uFocal;
   uniform vec2 uDepth;
   varying ${precision} vec3 vWorld,vNormal,vColor;
   varying ${precision} vec4 vSurface;
   varying ${precision} vec3 vPanel;
   void main(){
    vWorld=aPos;
    vNormal=aNormal;
    vColor=aColor;
    vSurface=aSurface;
    vPanel=aPanel;
    vec3 d=aPos-uEye;
    float z=dot(d,uForward);
    gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,dot(vec2(z,1.),uDepth),z);
   }`,
  `precision ${precision} float;
   varying vec3 vWorld,vNormal,vColor;
   varying vec4 vSurface;
   varying vec3 vPanel;
   uniform vec3 uEye;
   uniform float uTime;
   uniform float uLedPhase;
   uniform vec2 uFacadeGrid;
   uniform sampler2D uFacade;
   uniform vec2 uFacadeScale;
   ${CITY_SURFACE_GLSL}
   void main(){
    vec3 n=normalize(vNormal),toEye=uEye-vWorld;
    float d=length(toEye);
    vec3 color;
    if(vSurface.x>.5&&vSurface.x<1.5){
     vec2 wall=vec2(dot(vWorld.xz,vec2(n.z,-n.x)),-vWorld.y);
     vec2 uv=wall*uFacadeScale+vSurface.z*vec2(1.,.61);
     vec3 tile=texture2D(uFacade,uv).rgb;
     color=cityFacade(tile,n,toEye/max(.001,d),vColor,vPanel,vSurface.w,d,floor(uv*uFacadeGrid),uLedPhase,floor(vSurface.z*8.));
    }else if(vSurface.x>5.5){
     float power=vSurface.x<6.5?1.:ledPower(uLedPhase,vSurface.y);
     color=mix(vec3(.025,.028,.034),vColor,power);
    }else{
     color=citySurface(vWorld,n,vColor,vSurface.x,vSurface.y,uTime,toEye/max(.001,d),d);
    }
    float groundFog=.69+.31*exp(-max(0.,vWorld.y)*.0057);
    float fog=1.-exp(-d*.00071*groundFog);
    gl_FragColor=vec4(mix(color,vec3(.094,.157,.239),fog*.91),1.);
   }`
 );
 const skyUniform=uniforms(sky,'uEye uRight uUp uForward uAspect uFocal uDepth uTime');
 const surfaceUniform=uniforms(surface,'uEye uRight uUp uForward uAspect uFocal uDepth uTime uFacade uFacadeScale uLedPhase uFacadeGrid');
 const skyAttr=gl.getAttribLocation(sky,'aPoint');
 const surfaceAttrs=['aPos','aNormal','aColor','aSurface','aPanel'].map(name=>gl.getAttribLocation(surface,name));
 const skyBuffer=gl.createBuffer(),surfaceBuffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
 const textures=CITY_FACADES.map((_,style)=>facadeTexture(gl,style,anisotropy));
 const batches=[[],...CITY_FACADES.map(()=>[])];
 for(const {points,normal,color,mode,seed,facade} of createCityScene()){
  const vertices=batches[facade?facade.style+1:0];
  const span=facade?Math.hypot(...sub(points[1],points[0])):0;
  const phase=facade?.phase??0,trim=facade?.trim??0;
  for(let i=1;i<points.length-1;i++){
   for(const j of [0,i,i+1]){
    const v=points[j];
    vertices.push(...v,...normal,...color,mode,seed,phase,trim,j===1||j===2?span:0,span,
     facade?points[3][1]-v[1]:0);
   }
  }
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,surfaceBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(batches.flat()),gl.STATIC_DRAW);
 const sizes=[3,3,3,4,3];
 const stride=sizes.reduce((sum,size)=>sum+size,0);
 const counts=batches.map(batch=>batch.length/stride);
 return (t,setCamera)=>{
  gl.disable(gl.DEPTH_TEST);
  gl.depthMask(false);
  gl.useProgram(sky);
  setCamera(skyUniform);
  gl.uniform1f(skyUniform.uTime,t%3600);
  gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
  gl.enableVertexAttribArray(skyAttr);
  gl.vertexAttribPointer(skyAttr,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.disableVertexAttribArray(skyAttr);

  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.useProgram(surface);
  setCamera(surfaceUniform);
  gl.uniform1f(surfaceUniform.uTime,t*2.4%(2*Math.PI));
  gl.uniform1f(surfaceUniform.uLedPhase,t*CITY_LED_RATE%(2*Math.PI));
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(surfaceUniform.uFacade,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,surfaceBuffer);
  let offset=0;
  surfaceAttrs.forEach((location,i)=>{
   gl.enableVertexAttribArray(location);
   gl.vertexAttribPointer(location,sizes[i],gl.FLOAT,false,stride*4,offset);
   offset+=sizes[i]*4;
  });
  gl.bindTexture(gl.TEXTURE_2D,textures[0]);
  gl.drawArrays(gl.TRIANGLES,0,counts[0]);
  gl.enable(gl.CULL_FACE);
  let start=counts[0];
  for(let i=0;i<textures.length;i++){
   const {span,rise,columns,floors}=CITY_FACADES[i];
   gl.uniform2f(surfaceUniform.uFacadeGrid,columns,floors);
   gl.bindTexture(gl.TEXTURE_2D,textures[i]);
   gl.uniform2f(surfaceUniform.uFacadeScale,1/span,1/rise);
   gl.drawArrays(gl.TRIANGLES,start,counts[i+1]);
   start+=counts[i+1];
  }
  gl.disable(gl.CULL_FACE);
  surfaceAttrs.forEach(location=>gl.disableVertexAttribArray(location));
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

function facadeWindows({points,normal,facade},windows){
 const {span,rise,columns,floors}=CITY_FACADES[facade.style];
 const origin=points[0],edge=sub(points[1],origin),height=points[3][1]-origin[1];
 const u0=(normal[2]*origin[0]-normal[0]*origin[2])/span+facade.phase;
 const u1=u0+Math.hypot(...edge)/span;
 const v0=-points[3][1]/rise+facade.phase*.61,v1=v0+height/rise;
 const point=(u,v)=>[
  origin[0]+edge[0]*(u-u0)/(u1-u0),
  points[3][1]-(v-v0)*rise,
  origin[2]+edge[2]*(u-u0)/(u1-u0),
 ];
 const glass=new Map();
 for(let row=Math.floor(v0);row<v1;row++)for(let col=Math.floor(u0);col<u1;col++){
  for(const {x,y,w,h,color,animated} of windows){
   const left=Math.max(u0,col+x),right=Math.min(u1,col+x+w);
   const top=Math.max(v0,row+y),bottom=Math.min(v1,row+y+h);
   if(right<=left||bottom<=top)continue;
   const group=((col*columns+Math.floor(x*columns)+3*(row*floors+Math.floor(y*floors))+Math.floor(facade.phase*8))%8+8)%8;
   const key=animated?'led:'+group:color;
   if(!glass.has(key))glass.set(key,[]);
   glass.get(key).push([point(left,top),point(right,top),point(right,bottom),point(left,bottom)]);
  }
 }
 if(facade.trim){
  const left=u0+2.4/span,right=u1-2.4/span;
  const top=v0+3.9/rise,bottom=v0+6.2/rise;
  glass.set('#ffffff',[[point(left,top),point(right,top),point(right,bottom),point(left,bottom)]]);
 }
 return glass;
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
 const patterns=CITY_FACADES.map((_,style)=>createFacadePattern(style).windows);
 const panes=faces.map(face=>face.facade&&facadeWindows(face,patterns[face.facade.style]));
 function path(points){
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
 }
 return view=>{
  const {width,height,right,up,forward,focal,eye,t,quality}=view;
  cpuSky(ctx,view);
  view.drawHorizon?.();
  const scale=focal*height/2;
  const toCamera=p=>{const d=sub(p,eye);return [dot(d,right),dot(d,up),dot(d,forward)];};
  const screen=([x,y,z])=>[width/2+x*scale/z,height/2-y*scale/z];
  const visible=[];
  for(let i=0;i<faces.length;i++){
   const {points,normal,center,mode,detail}=faces[i];
   const relative=sub(center,eye),depth=dot(relative,forward),radius=extent[i];
   if(depth+radius<.52||!detail&&dot(normal,relative)>=0)continue;
   if(Math.abs(dot(relative,right))>Math.max(0,depth)*width/(focal*height)+radius*2.35||
      Math.abs(dot(relative,up))>Math.max(0,depth)/focal+radius*2.1)continue;
   const corners=clipNear(points.map(toCamera));
   if(corners.length<3)continue;
   const polygon=corners.map(screen);
   if(polygon.every(p=>p[0]<0)||polygon.every(p=>p[0]>width)||
      polygon.every(p=>p[1]<0)||polygon.every(p=>p[1]>height))continue;
   const ground=mode===3?2:center[1]<CITY_FLOOR+.3?1:0;
   visible.push({i,polygon,depth,ground});
  }
  for(const s of cityFireParticles(t)){const p=toCamera(s.pos);if(p[2]>.52){const [x,y]=screen(p),r=s.size*scale/p[2];if(x+r>0&&x-r<width&&y+r>0&&y-r<height)visible.push({fire:s,x,y,r,depth:p[2],ground:0});}}
  visible.sort((a,b)=>b.ground-a.ground||b.depth-a.depth);
  for(const {i,polygon,depth,fire,x,y,r} of visible){
   if(fire){paintCityFireCanvas(ctx,fire,x,y,r);continue;}
   const {center,normal,color,mode,seed}=faces[i];
   const fog=(1-Math.exp(-Math.max(0,depth)*.00057))*.91;
   const strength=mode===4?cityBeaconIntensity(t,seed):mode===5?.67:mode===6?1:mode===7?cityLedIntensity(t,seed):roughness[i];
   ctx.fillStyle=cssColor(color.map((v,c)=>v*strength*(1-fog)+atmosphere[c]*fog));
   ctx.beginPath();path(polygon);ctx.fill();
   if(!panes[i])continue;
   const toEye=sub(eye,center);
   const facing=clamp(dot(toEye,normal)/Math.max(1,Math.hypot(...toEye)),0,1);
   const panePixels=scale/Math.max(1,depth)*Math.sqrt(facing)*7*quality;
   const fade=clamp((panePixels-.9)/2.6,0,1);
   if(!fade)continue;
   ctx.globalAlpha=fade*(1-fog);
   for(const [paint,rects] of panes[i]){
    const intensity=paint.startsWith('led:')?cityLedIntensity(t,Number(paint.slice(4))):null;
    if(intensity!==null&&intensity<.001)continue;
    ctx.fillStyle=intensity===null?(paint==='#ffffff'?'#9ab7d2':paint):cssColor([.56*intensity,.72*intensity,.86*intensity]);
    ctx.beginPath();
    for(const rect of rects){
     const corners=clipNear(rect.map(toCamera));
     if(corners.length>=3)path(corners.map(screen));
    }
    ctx.fill();
   }
   ctx.globalAlpha=1;
  }
 };
}

export function cityLights(t){
 return CITY_BEACONS.map(({pos,color,phase})=>({pos,color:CITY_LIGHT_COLORS[color],intensity:cityBeaconIntensity(t,phase)}));
}
