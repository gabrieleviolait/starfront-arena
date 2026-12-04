import {cityExterior,cityConnectionTowers} from './scenic-terrain.js?v=city-skyline2';
import {CITY_SOLIDS,CITY_BUILDINGS,CITY_BRIDGES,CITY_BEACONS,CITY_FLOOR} from './city-map.js';

export const CITY_MOON = [.292,.302,-.907];
const steel=[.105,.151,.202], blue=[.06,.56,1], red=[1,.085,.16], white=[1,1,1];
export const CITY_LIGHT_COLORS={blue,red,white};
export const cityBeaconIntensity=(t,phase)=>.52+.48*Math.pow(.5+.5*Math.cos(t*2.4+phase*2.7),6);
// Slow, phased architectural lights, independent of safety beacons.
export const CITY_LED_RATE=.32;
export const cityLedIntensity=(t,group=0)=>{
 const x=Math.max(0,Math.min(1,(.5+.5*Math.cos(t*CITY_LED_RATE+group*Math.PI/4)-.12)/.76));
 return x*x*(3-2*x);
};

function randomGenerator(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

export const CITY_STARS = (() => {
 const rand=randomGenerator(293);
 return Array.from({length:460},()=>{
  const y=.035+rand()*.965,angle=rand()*Math.PI*2,r=Math.sqrt(1-y*y);
  return {dir:[Math.cos(angle)*r,y,Math.sin(angle)*r],brightness:.17+rand()*.57,size:.45+rand()*1.05};
 });
})();

const colors={
 facade:[[.027,.030,.037],[.035,.037,.043],[.025,.032,.036]],
 crown:[[.047,.052,.061],[.055,.052,.061],[.039,.048,.052]],
 podium:[[.056,.060,.069],[.063,.059,.069],[.049,.061,.067]],
 concrete:[[.18,.181,.2],[.16,.145,.16],[.125,.164,.178]],
 deck:[[.146,.172,.211],[.14,.161,.193],[.145,.171,.194]],
 steel:[steel,steel,steel],
 crane:[[.49,.32,.115],[.41,.25,.085],[.30,.35,.40]],
 rubble:[[.132,.131,.149],[.162,.152,.156],[.115,.144,.158]],
};
const material={facade:1,crown:1,podium:2,concrete:2,deck:2,steel:2.4,crane:2.2,rubble:2};
const axes=[[1,0,0],[0,1,0],[0,0,1]];
const sides=[
 [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
 [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],
 [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],
 [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],
 [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],
 [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],
];
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalize=v=>mul(v,1/(Math.hypot(...v)||1));

export function createCityScene(){
 const faces=[], rand=randomGenerator(648);
 function face(points,color,mode=0,seed=0,detail=false,facade=null){
  const center=points[0].map((_,i)=>points.reduce((sum,v)=>sum+v[i],0)/points.length);
  const normal=normalize(cross(sub(points[1],points[0]),sub(points[2],points[0])));
  faces.push({points,center,normal,color,mode,seed,detail,facade});
 }
 function box(center,half,color,mode=0,seed=0,frame=axes,profile=null){
  const point=coords=>coords.reduce((out,v,i)=>add(out,mul(frame[i],v*half[i])),center);
  sides.forEach((side,i)=>{
   const facade=i<4&&profile?{...profile,phase:(seed*.271+i*.371)%1}:null;
   face(side.map(point),color,mode===1&&i>=4?2:mode,seed,false,facade);
  });
 }
 function panel(axis,fixed,u0,u1,v0,v1,color,mode,seed){
  const p=(u,v)=>axis===1?[u,fixed,v]:axis===0?[fixed,v,u]:[u,v,fixed];
  face([p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1)],color,mode,seed,true);
 }
 function edge(a,b,width,color,mode=0,seed=0){
  const line=sub(b,a),up=normalize(line),right=normalize(cross(up,Math.abs(up[2])>.9?[1,0,0]:[0,0,1]));
  box(mul(add(a,b),.5),[width/2,Math.hypot(...line)/2,width/2],color,mode,seed,[right,up,cross(right,up)]);
 }

 // Layered silhouettes, stepped crowns and structural ribs; no change to physical towers.
 function exteriorTower(x,z,w,d,h,style,seed,tint,detailed=true){
  const y=CITY_FLOOR,trim=tint.map(v=>v*1.48),metal=[.085,.125,.16];
  const body=(cx,cy,cz,hw,hh,hd,cap=0)=>box([cx,cy,cz],[hw,hh,hd],tint,1,seed,axes,{style,trim:cap});
  const plinth=h*.14,shaft=h*(style===1?.59:.70);
  if(!detailed){
   body(x,y+h*.39,z,w*.88,h*.39,d*.86);
   body(x+w*(style===2?.13:0),y+h*.89,z,w*.57,h*.11,d*.61,1);
   if(seed%3===0){
    const y0=y+h*.12,y1=y+h*.75,xx=x+w*.48;
    panel(2,z+d*.86+.04,xx-w*.018,xx+w*.018,y0,y1,[.10,.42,.64],5,seed);
    panel(0,x+w*.88+.04,z-d*.48-d*.018,z-d*.48+d*.018,y0,y1,[.10,.42,.64],5,seed);
   }
   return;
  }
  box([x,y+plinth*.5,z],[w*1.05,plinth*.5,d*1.05],trim,2,seed);
  body(x,y+plinth+shaft*.5,z,w*.88,shaft*.5,d*.86);
  const remaining=h-plinth-shaft,offset=style===2?w*.16:0;
  body(x+offset,y+plinth+shaft+remaining*.5,z,w*(style===0?.68:.57),remaining*.5,d*.60,1);
  if(style===1||seed%4===0){
   const upper=h*.22,dx=w*.39;
   body(x-dx,y+h+upper*.5,z,w*.23,upper*.5,d*.34,1);
   box([x-dx,y+h+upper+9,z],[w*.16,9,d*.27],metal,2,seed);
  }else if(style===2){
   box([x+offset,y+h+15,z],[w*.43,15,d*.39],metal,2,seed);
  }
  // Recessed-looking vertical divisions and muted cyan structural guides.
  // Flush ribs instead of six-face boxes; preserve skyline detail.
  for(const s of [-1,1]){
   const xx=x+s*w*.79,y0=y+plinth,y1=y0+shaft;
   for(const side of [-1,1]){
    panel(2,z+side*(d*.86+.04),xx-w*.033,xx+w*.033,y0,y1,metal,2,seed);
    if(seed%3===0)panel(2,z+side*(d*.86+.09),xx-w*.013,xx+w*.013,y0+shaft*.07,y1-shaft*.05,[.13,.53,.73],5,seed);
   }
  }
  if(seed%5===0)box([x+offset,y+h+32,z],[2,32,2],steel,2,seed);
 }
 const towerProfiles=new Map();
 for(const {style,damage,sections} of CITY_BUILDINGS){
  const crown=sections.at(damage?-2:-1);
  for(const section of sections){
   if(material[section.kind]===1)towerProfiles.set(section,{style,trim:section===crown?1:0});
  }
 }
 for(const part of CITY_SOLIDS){
  const {kind,center,half,seed}=part;
  const profile=towerProfiles.get(part);
  box(center,half,colors[kind][profile?.style??((seed%3+3)%3)],material[kind],seed,part.axes,profile);
  // Flush flange strips and bolted end plates follow the existing oriented collision beams.
  if((kind==='crane'||kind==='steel')&&half[1]>5){
   const point=(u,v,w)=>add(center,add(mul(part.axes[0],u),add(mul(part.axes[1],v),mul(part.axes[2],w))));
   for(const side of [-1,1]){
    const z=side*(half[2]+.025),w=half[0];
    const strip=(a,b,c,d,tint)=>face([point(a,c,z),point(b,c,z),point(b,d,z),point(a,d,z)],tint,0,seed,true);
    for(const x of [-w,w])strip(x*.98-.035,x*.98+.035,-half[1]*.97,half[1]*.97,[.45,.49,.52]);
    for(const end of [-1,1]){
     const v=end*(half[1]-.65),r=Math.min(.18,w*.12);
     strip(-w*.86,w*.86,v-.42,v+.42,[.12,.15,.18]);
     for(const x of [-w*.63,w*.63])strip(x-r,x+r,v-r,v+r,[.55,.59,.63]);
    }
   }
  }
 }
 for(let x=-6400;x<6400;x+=400)for(let z=-6400;z<6400;z+=400){
  const y=CITY_FLOOR;
  face([[x,y,z+400],[x+400,y,z+400],[x+400,y,z],[x,y,z]],[.071,.103,.144],3);
 }

 // Beyond the flight perimeter, layered silhouettes carry the city to the horizon.
 for(let ring=0;ring<3;ring++){
  const count=36+ring*13;
  for(let i=0;i<count;i++){
   const a=(i+rand()*.74)/count*Math.PI*2;
   const d=1570+ring*865+rand()*450;
   const x=Math.cos(a)*d,z=Math.sin(a)*d,h=96+rand()*482;
   const w=30+rand()*71,depth=30+rand()*65;
   const tint=[[.029,.035,.045],[.035,.038,.049],[.026,.038,.045]][i%3];
   exteriorTower(x,z,w,depth,h*(ring===2?.76:1),i%3,i+55*ring,tint,ring===0);
  }
 }

 for(const {top,style,damage,seed,sections} of CITY_BUILDINGS){
  const crown=sections.at(damage?-2:-1);
  const [x,,z]=crown.center,[w,,d]=crown.half;
  const roof=[.054,.061,.073];
  for(const side of [-1,1]){
   box([x,top+1.15,z+side*(d-1.25)],[w,1.15,1.25],roof,2,seed);
   box([x+side*(w-1.25),top+1.15,z],[1.25,1.15,d-2.5],roof,2,seed);
  }
  box([x+w*.31,top+3.4,z-d*.28],[w*.26,3.4,d*.28],roof,2,seed);
  box([x-w*.44,top+1.65,z+d*.29],[w*.2,1.65,d*.19],steel,2,seed);
  if(style===2||seed%4===0){
   const towerHeight=23+rand()*15;
   const mastX=x-w*.37,mastZ=z-d*.34;
   edge([mastX,top,mastZ],[mastX,top+towerHeight,mastZ],2.7,steel,2,seed);
   edge([mastX-9,top+13,mastZ],[mastX+9,top+13,mastZ],1.6,steel,2,seed);
   box([mastX,top+towerHeight+1.1,mastZ],[2.5,1.1,2.5],red,5,seed);
  }
  // Flush white architectural LEDs on the existing facade planes.
  for(const section of sections){
   if(!towerProfiles.has(section))continue;
   const [cx,cy,cz]=section.center,[hw,hh,hd]=section.half;
   const y0=cy-hh,y1=cy+hh;
   if(hh<8)continue;
   for(const side of [-1,1]){
    for(const edgeSide of [-1,1]){
     const xx=cx+edgeSide*hw*.88;
     panel(2,cz+side*(hd+.055),xx-.37,xx+.37,y0+2,y1-2,white,6,seed);
     const zz=cz+edgeSide*hd*.87;
     panel(0,cx+side*(hw+.055),zz-.32,zz+.32,y0+2,y1-2,white,6,seed);
    }
    const rows=style===1?2:1;
    for(let i=0;i<rows;i++){
     const yy=y1-3.1-i*5.7,mode=(seed+i)%3===0?7:6;
     panel(2,cz+side*(hd+.08),cx-hw*.79,cx+hw*.79,yy,yy+.58,white,mode,(seed+i+side+8)%8);
     panel(0,cx+side*(hw+.08),cz-hd*.79,cz+hd*.79,yy,yy+.58,white,mode,(seed+i+side+8)%8);
    }
    if(style===2&&hh>19){
     const yy=cy+hh*.12;
     panel(2,cz+side*(hd+.09),cx-hw*.38,cx+hw*.38,yy,yy+.78,white,7,(seed+side+8)%8);
    }
   }
  }
  // Slim radio arrays and phased rooftop transmitters; purely decorative.
  if(!damage&&(style===2||seed%3===0)){
   const ax=x+w*.32,az=z+d*.25,h=14+seed%5*2;
   box([ax,top+1.1,az],[2.5,1.1,2.5],roof,2,seed);
   edge([ax,top+2,az],[ax,top+h,az],.95,steel,2,seed);
   for(const k of [.43,.71]){
    edge([ax-4.1,top+h*k,az],[ax+4.1,top+h*k,az],.72,steel,2,seed);
    for(const side of [-1,1])box([ax+side*3.9,top+h*k,az],[.42,.85,.42],white,6,seed);
   }
   box([ax,top+h+.6,az],[.7,.6,.7],white,7,seed%8);
   if(style===2){
    const rx=x-w*.22,rz=z-d*.26;
    box([rx,top+1.5,rz],[5.3,1.5,2.2],roof,2,seed);
    for(const side of [-1,1]){
     edge([rx+side*3.4,top+3,rz],[rx+side*3.4,top+10,rz],1.3,steel,2,seed);
     box([rx+side*3.4,top+10.5,rz],[.68,.5,.68],white,7,(seed+side+8)%8);
    }
    edge([rx-3.4,top+8,rz],[rx+3.4,top+8,rz],.85,steel,2,seed);
   }
  }
  if(!damage)continue;
  const base=sections[1], broken=sections.at(-1), lower=broken.min[1],side=seed%2?1:-1;
  const edgeX=base.center[0]+side*base.half[0];
  const innerX=base.center[0],nearZ=base.center[2]+base.half[2]+.12;
  // Spalled cladding above the dark blast scar and rebar extending from the exposed floors.
  let previous=[innerX,lower,nearZ];
  for(let i=1;i<=9;i++){
   const x=innerX+(edgeX-innerX)*i/9,y=lower-(5+rand()*16);
   face([previous,[x,y,nearZ],[x,lower+.18,nearZ]],[.05+rand()*.04,.056,.071],0,seed,true);
   previous=[x,y,nearZ];
  }
  for(const sideZ of [-1,1]){
   for(let i=0;i<5;i++){
    const x=innerX+(edgeX-innerX)*(.12+.18*i),z=base.center[2]+sideZ*base.half[2]*.94;
    const y=lower+rand()*9;
    edge([x,lower-2,z],[x+side*(4+rand()*8),y+9+rand()*23,z+sideZ*rand()*8],.85,steel,2,seed+i);
   }
  }
 }
 for(const {spans,z,y} of CITY_BRIDGES){
  for(const span of spans){
   for(const side of [-1,1]){
    panel(2,z+side*20.17,span.min[0]+3,span.max[0]-3,y-2,y+.15,side===1?white:blue,5,span.seed);
    panel(1,y+6.05,span.min[0],span.max[0],z+side*15-1,z+side*15+1,blue,5,span.seed);
   }
  }
  for(const [side,span] of [[-1,spans[0]],[1,spans[1]]]){
   const tip=side===-1?span.max[0]:span.min[0];
   for(let i=0;i<8;i++){
    const along=z-18+i*5+rand()*3;
    face([[tip,y+6.04,along],[tip-side*(3+rand()*9),y+2-rand()*8,along+1.4],[tip,y+6.04,along+4.4]],[.22,.255,.29],2,span.seed);
   }
  }
 }

 for(const {pos,color,phase} of CITY_BEACONS){
  const [x,y,z]=pos;
  box([x,y-1.25,z],[2.3,.47,2.3],steel,2,phase);
  box([x,y,z],[1.55,1,1.55],CITY_LIGHT_COLORS[color],4,phase);
 }

 const breach=CITY_BUILDINGS[6];
 for(const side of [-1,1]){
  const z=breach.z+side*(breach.d/2+.24);
  panel(2,z,breach.x-35,breach.x+35,141.2,143,red,5,8.4);
  panel(2,z,breach.x-35,breach.x+35,72,74,white,5,6);
 }
 for(const [x,z,r] of [[6,307,23],[27,-105,39],[-382,252,31],[395,-430,33],[-250,555,25]]){
  const y=CITY_FLOOR+.15;
  for(let i=0;i<16;i++){
   const a=i/16*Math.PI*2,b=(i+1)/16*Math.PI*2,r0=r*(.81+rand()*.29),r1=r*(.81+rand()*.29);
   const p=(a,r)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r*.77];
   face([[x,y,z],p(b,r1),p(a,r0)],[.035,.037,.048],2,20+i);
   face([p(a,r0),p(b,r1),p(b,r1+1.7),p(a,r0+2.6)],[.12,.115,.126],2,i);
  }
 }
 // Road markings and drainage grilles, painted onto the existing ground.
 for(const side of [-1,1]){
  const x=side*70;
  for(let z=-965;z<965;z+=48){
   for(let j=0;j<5;j++){
    const zz=z+j*1.35;
    face([[x-1.6,CITY_FLOOR+.045,zz+.36],[x+1.6,CITY_FLOOR+.045,zz+.36],[x+1.6,CITY_FLOOR+.045,zz],[x-1.6,CITY_FLOOR+.045,zz]],[.045,.055,.064],0,j,true);
   }
  }
 }
 for(const z of [-596,-387,-174,247,637]){
  for(const side of [-1,1]){
   panel(1,CITY_FLOOR+.23,side*76-1.6,side*76+1.6,z-44,z+44,blue,5,z);
  }
 }

 // Fourth permanent skyline ring, beyond the existing city. Native facade atlas
 // supplies lit windows; skyline construction cannot consume the original RNG.
 for(const {x,y,z,w,d,h,style,seed,spire,light} of cityExterior(CITY_FLOOR)){
  const color=[[.048,.065,.09],[.058,.059,.085],[.045,.072,.078]][style];
  exteriorTower(x,z,w,d,h*.56,style,seed,color,false);
 }
 // Interleaved final buildings mask the texture bases and form a coherent
 // transition from the native city to the photographic skyline.
 for(const {x,z,w,d,h,style,seed,burning} of cityConnectionTowers(CITY_FLOOR)){
  const color=[[.043,.061,.084],[.048,.057,.076],[.039,.064,.077]][style];
  exteriorTower(x,z,w,d,h,style,seed,color,false);
  if(burning){
   box([x,CITY_FLOOR+h+.8,z],[w*.32,.8,d*.32],[.021,.027,.035],2,seed);
   // Warm damage accents close to the source, not a second animated effect.
   panel(2,z+d*.61+.05,x-w*.21,x+w*.21,CITY_FLOOR+h*.88,CITY_FLOOR+h*.94,[.38,.13,.025],5,seed);
  }
 }
 return faces;
}

export const CITY_SKY_GLSL = `
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float clouds(vec2 p){
 mat2 twist=mat2(.84,-.54,.54,.84);
 float a=.54*noise(p);
 p=twist*p*2.05+11.;
 a+=.26*noise(p);
 p=twist*p*2.13+7.;
 a+=.13*noise(p);
 return a+.07*noise(p*2.07+3.);
}
vec3 sky(vec3 d,float time){
 vec3 moonDir=normalize(vec3(.292,.302,-.907));
 float moonAngle=acos(clamp(dot(d,moonDir),-1.,1.));
 float horizon=exp(-max(0.,d.y)*7.1);
 vec3 color=mix(vec3(.018,.035,.086),vec3(.113,.187,.284),horizon);
 color+=vec3(.073,.092,.146)*exp(-moonAngle*4.4)*smoothstep(-.06,.22,d.y);
 vec3 tangent=normalize(cross(vec3(0,1,0),moonDir));
 vec3 vertical=cross(moonDir,tangent);
 vec2 m=vec2(dot(tangent,d),dot(vertical,d))/.041;
 float dist=length(m);
 color+=vec3(.23,.36,.56)*exp(-max(0.,moonAngle-.041)*26.);
 if(moonAngle<.042){
  float mare=clouds(m*2.4+vec2(7.6,20.));
  float pits=noise(m*37.);
  float texture=mix(.66,1.,smoothstep(.30,.72,mare))-.095*pits;
  color=mix(color,vec3(.90,.95,1.)*texture,1.-smoothstep(.965,1.02,dist));
 }
 if(d.y>.035){
  vec2 starUV=vec2(atan(d.z,d.x)*102.,d.y*115.);
  vec2 grid=floor(starUV);
  float seed=hash(grid);
  vec2 star=vec2(hash(grid+3.),hash(grid+9.))*.65+.175;
  float shine=(1.-smoothstep(.015,.115,length(fract(starUV)-star)))*smoothstep(.972,1.,seed);
  color+=vec3(.69,.82,1.)*shine*smoothstep(.04,.24,d.y);
 }
 vec2 p=d.xz/max(.10,d.y+.13)*vec2(1.37,3.8)+vec2(time*.013,6.8);
 float bank=clouds(p);
 float wisps=clouds(p*1.63+vec2(8.,time*.01));
 float mask=smoothstep(.37,.69,bank*.86+wisps*.14)*smoothstep(-.06,.20,d.y);
 vec3 lit=mix(vec3(.04,.06,.105),vec3(.19,.274,.39),(1.-smoothstep(.27,.62,moonAngle)));
 lit*=.65+.65*smoothstep(.43,.64,bank);
 return mix(color,lit,mask*.90);
}`;

export const CITY_SURFACE_GLSL = `
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float roadNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float band(float x,float edge,float width){
 return 1.-smoothstep(width,width+.05,abs(x-edge));
}
float ledPower(float phase,float group){
 return smoothstep(.12,.88,.5+.5*cos(phase+group*.7853981634));
}
vec3 cityFacade(vec3 glass,vec3 n,vec3 view,vec3 base,vec3 panel,float trim,float dist,vec2 cell,float phase,float group){
 float moon=max(0.,dot(n,normalize(vec3(.29,.30,-.91))));
 float grazing=pow(1.-clamp(dot(n,view),0.,1.),3.);
 vec3 dark=base*(.62+.23*moon)+min(glass,vec3(.11))*.39;
 dark+=vec3(.024,.031,.042)*(.18+.82*grazing);
 float corner=smoothstep(.45,1.4,min(panel.x,panel.y-panel.x));
 dark=mix(base*.62,dark,corner);
 float coping=1.-smoothstep(1.8,3.8,panel.z);
 dark=mix(dark,base*.93,coping*trim);
 // White texels are permanent lights; neutral grey texels pulse slowly.
 float value=dot(glass,vec3(.299,.587,.114));
 float fixedLight=smoothstep(.67,.92,value);
 float litMask=smoothstep(.17,.43,value);
 float pulse=ledPower(phase,mod(cell.x+3.*cell.y+group,8.));
 float emission=max(fixedLight,litMask*pulse)*corner;
 float trimLight=(smoothstep(3.1,3.65,panel.z)-smoothstep(4.5,5.1,panel.z))*corner*trim;
 emission=max(emission,trimLight*(1.-smoothstep(850.,2400.,dist)));
 // Windows remain fixed or phased as before, but distant light is not pure white.
 float tone=fract(sin(dot(mod(cell+vec2(group,3.),97.),vec2(12.9898,78.233)))*4375.8545);
 vec3 lamp=mix(vec3(.48,.66,.80),vec3(.96,.80,.62),smoothstep(.72,.93,tone));
 float distanceTone=1.-.30*smoothstep(350.,2800.,dist);
 return mix(dark,lamp*distanceTone,emission*.88);
}
vec3 citySurface(vec3 world,vec3 n,vec3 base,float mode,float seed,float time,vec3 view,float dist){
 vec3 lit=base*(.74+.34*max(0.,dot(n,normalize(vec3(.28,.65,-.55)))));
 if(mode>2.5&&mode<3.5){
  vec2 p=world.xz;
  vec2 grid=abs(mod(p+200.,400.)-200.);
  float road=1.-smoothstep(68.,78.,min(grid.x,grid.y));
  float grime=roadNoise(p*.025)*.65+roadNoise(p*.105)*.35;
  float fine=1.-smoothstep(170.,720.,dist);
  float grain=hash(floor(p*1.8))-.5;
  float joints=(1.-smoothstep(.008,.025,min(abs(fract(p.x/31.+.5)-.5),abs(fract(p.y/24.+.5)-.5))))*(1.-road);
  float crack=(1.-smoothstep(.008,.030,abs(roadNoise(p*.085)-.51)))*smoothstep(.58,.79,grime)*fine;
  vec3 asphalt=mix(vec3(.047,.063,.078),vec3(.125,.14,.15),grime);
  vec3 concrete=mix(vec3(.12,.15,.18),vec3(.21,.23,.25),grime);
  lit=mix(concrete,asphalt,road)*(1.-.39*joints-.37*crack);
  lit+=grain*.045*fine;
  float oil=smoothstep(.70,.86,roadNoise(p*.048))*road;
  lit=mix(lit,vec3(.026,.039,.047),oil*.62);
  float lane=max(step(.43,fract(p.y/34.))*(1.-smoothstep(.48,1.05,grid.x)),step(.43,fract(p.x/34.))*(1.-smoothstep(.48,1.05,grid.y)));
  float shoulder=1.-smoothstep(.65,1.6,abs(min(grid.x,grid.y)-66.));
  float paint=.57+.43*grime;
  lit=mix(lit,vec3(.65,.63,.48),lane*paint*.66);
  lit=mix(lit,vec3(.52,.38,.14),shoulder*paint*.78);
  float wet=pow(1.-clamp(dot(n,view),0.,1.),4.)*smoothstep(.48,.78,grime)*road;
  lit+=vec3(.08,.14,.20)*wet*.55;
 }else if(mode>3.5){
  float power=mode>4.5?.67:.52+.48*pow(.5+.5*cos(time+seed*2.7),6.);
  return base*power;
 }else if(mode>1.5){
  vec2 uv=vec2(dot(world.xz,vec2(.73,.41)),world.y+world.z*.23);
  float weather=roadNoise(uv*.12),fine=1.-smoothstep(130.,700.,dist);
  float seams=band(fract((world.y+world.x*.16+world.z*.15)/19.),.08,.04);
  if(mode>2.1){
   float grazing=pow(1.-abs(dot(n,view)),3.);
   float spec=pow(max(0.,dot(n,normalize(normalize(vec3(.28,.65,-.55))+view))),22.);
   float brush=roadNoise(uv*vec2(.17,1.4));
   float bare=smoothstep(.65,.86,weather)*fine;
   lit=mix(lit*(.75+.35*weather),vec3(.29,.34,.39),bare*.60);
   lit+=vec3(.12,.17,.22)*(grazing*.54+spec*.73);
   lit+=(brush-.5)*.045*fine;
   if(mode<2.3){
    float rust=smoothstep(.66,.88,weather)*smoothstep(.30,.75,roadNoise(uv*.34));
    lit=mix(lit,vec3(.23,.105,.052),rust*.55);
   }
  }else{
   lit*= (.81+.23*weather)*(1.-seams*.13);
   lit+=(roadNoise(uv*.78)-.5)*.047*fine;
  }
 }
 return lit;
}`;
