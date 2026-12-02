import {CITY_SOLIDS,CITY_BUILDINGS,CITY_BRIDGES,CITY_BEACONS,CITY_FLOOR} from './city-map.js';

export const CITY_MOON = [.292,.302,-.907];
const steel=[.105,.151,.202], blue=[.06,.56,1], red=[1,.085,.16], white=[.75,.9,1];
export const CITY_LIGHT_COLORS={blue,red,white};
export const cityFlicker=(t,phase)=>Math.sin(t*5+phase*2.7)+.63*Math.sin(t*11+phase*5.1)>.65?1:.13;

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
 facade:[[.081,.128,.19],[.11,.129,.19],[.076,.143,.175]],
 crown:[[.105,.164,.229],[.13,.14,.203],[.076,.178,.225]],
 podium:[[.123,.153,.177],[.136,.14,.18],[.08,.149,.174]],
 concrete:[[.18,.181,.2],[.16,.145,.16],[.125,.164,.178]],
 deck:[[.146,.172,.211],[.14,.161,.193],[.145,.171,.194]],
 steel:[steel,steel,steel],
 crane:[[.225,.153,.135],[.222,.168,.132],[.149,.173,.193]],
 rubble:[[.132,.131,.149],[.162,.152,.156],[.115,.144,.158]],
};
const material={facade:1,crown:1,podium:2,concrete:2,deck:2,steel:2,crane:2,rubble:2};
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
 function face(points,color,mode=0,seed=0,detail=false){
  const center=points[0].map((_,i)=>points.reduce((sum,v)=>sum+v[i],0)/points.length);
  const normal=normalize(cross(sub(points[1],points[0]),sub(points[2],points[0])));
  faces.push({points,center,normal,color,mode,seed,detail});
 }
 function box(center,half,color,mode=0,seed=0,frame=axes){
  const point=coords=>coords.reduce((out,v,i)=>add(out,mul(frame[i],v*half[i])),center);
  sides.forEach((side,i)=>face(side.map(point),color,mode===1&&i>=4?2:mode,seed));
 }
 function panel(axis,fixed,u0,u1,v0,v1,color,mode,seed){
  const p=(u,v)=>axis===1?[u,fixed,v]:axis===0?[fixed,v,u]:[u,v,fixed];
  face([p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1)],color,mode,seed,true);
 }
 function edge(a,b,width,color,mode=0,seed=0){
  const line=sub(b,a),up=normalize(line),right=normalize(cross(up,Math.abs(up[2])>.9?[1,0,0]:[0,0,1]));
  box(mul(add(a,b),.5),[width/2,Math.hypot(...line)/2,width/2],color,mode,seed,[right,up,cross(right,up)]);
 }

 for(const part of CITY_SOLIDS){
  const {kind,center,half,seed}=part;
  box(center,half,colors[kind][seed%3],material[kind],seed,part.axes);
 }
 for(let x=-4800;x<4800;x+=400)for(let z=-4800;z<4800;z+=400){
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
   const tint=[[.083,.116,.176],[.095,.118,.185],[.089,.135,.188]][i%3];
   box([x,CITY_FLOOR+h/2,z],[w,h/2,depth],tint,1,i+55*ring);
   box([x,CITY_FLOOR+h+12,z],[w*.73,12,depth*.72],tint,2,i);
   if(i%4===0){
    box([x,CITY_FLOOR+h+36,z],[1.5,26,1.5],steel,2,i);
    box([x,CITY_FLOOR+h+62,z],[2.5,1.3,2.4],red,4,i);
   }
  }
 }

 for(const {top,style,damage,seed,sections} of CITY_BUILDINGS){
  const crown=sections.at(damage?-2:-1);
  const [x,,z]=crown.center,[w,,d]=crown.half;
  const accent=seed%5===0?[.51,.19,1]:blue;
  for(const side of [-1,1]){
   const fa=z+side*(d+.18),fb=x+side*(w+.18);
   panel(2,fa,x-w*.92,x+w*.92,top-5,top-3,accent,5,seed);
   panel(0,fb,z-d*.92,z+d*.92,top-5,top-3,accent,5,seed);
   if(style===0){
    const lowerFace=sections[1];
    const y0=lowerFace.min[1]+18,y1=lowerFace.max[1]-2;
    const rx=lowerFace.center[0]-side*lowerFace.half[0]*.78;
    panel(2,lowerFace.center[2]+side*(lowerFace.half[2]+.16),rx-1.6,rx+1.6,y0,y1,accent,5,seed);
   }
  }
  box([x,top+3,z],[w*.58,3,d*.5],[.143,.174,.205],2,seed);
  if(style===2||seed%4===0){
   const towerHeight=23+rand()*15;
   edge([x,top+4,z],[x,top+towerHeight,z],2.7,steel,2,seed);
   edge([x-9,top+13,z],[x+9,top+13,z],1.6,steel,2,seed);
   box([x,top+towerHeight,z],[2.5,1.1,2.5],red,4,seed);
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
  panel(2,z,breach.x-35,breach.x+35,139,142,red,4,8.4);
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
 for(const z of [-596,-387,-174,247,637]){
  for(const side of [-1,1]){
   panel(1,CITY_FLOOR+.23,side*76-1.6,side*76+1.6,z-44,z+44,blue,5,z);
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
float band(float x,float edge,float width){
 return 1.-smoothstep(width,width+.05,abs(x-edge));
}
vec3 citySurface(vec3 world,vec3 n,vec3 base,float mode,float seed,float time){
 vec3 lit=base*(.74+.34*max(0.,dot(n,normalize(vec3(.28,.65,-.55)))));
 vec2 wall=vec2(abs(n.z)>.52?world.x:world.z,world.y);
 float grain=hash(floor(world.xz*1.1+world.y*.31));
 if(mode>.5&&mode<1.5){
  vec2 cell=wall/vec2(9.+mod(seed,3.)*1.1,11.);
  vec2 tile=floor(cell);
  vec2 f=fract(cell);
  float opening=(step(.175,f.x)-step(.835,f.x))*(step(.30,f.y)-step(.72,f.y));
  float seam=max(band(f.x,.06,.022),band(f.y,.09,.019));
  float shutter=hash(tile+seed*3.1);
  float damage=hash(floor(tile/vec2(5.,3.))+seed*.38);
  vec3 panel=mix(lit*.66,lit*1.26,hash(vec2(floor(tile.x/3.),seed)));
  panel=mix(panel,panel*.34,seam*.79);
  vec3 cold=mix(vec3(.032,.15,.25),vec3(.10,.64,.98),shutter);
  vec3 warm=mix(vec3(.49,.16,.265),vec3(.88,.31,.23),shutter);
  vec3 lamp=mix(cold,warm,step(.88,hash(tile/10.+seed*4.)));
  if(shutter>.94)lamp=vec3(.59,.76,.88);
  lit=mix(panel,mix(lit*.45,lamp,step(.78,shutter)*step(.15,damage)),opening*.83);
  float scorch=smoothstep(.78,.97,damage+.05*grain);
  lit=mix(lit,vec3(.043,.047,.061),scorch*.67);
 }else if(mode>2.5&&mode<3.5){
  vec2 p=world.xz;
  vec2 seams=abs(fract(p/42.+.5)-.5);
  float joints=1.-smoothstep(.012,.036,min(seams.x,seams.y));
  vec2 grid=abs(mod(p+200.,400.)-200.);
  float midline=1.-smoothstep(.48,1.05,min(grid.x,grid.y));
  float dash=max(step(.64,fract(p.x/31.))*(1.-step(1.05,grid.y)),step(.64,fract(p.y/31.))*(1.-step(1.05,grid.x)));
  float sheen=.42+.47*hash(floor(p*.054));
  float artery=exp(-min(abs(p.x-76.),abs(p.x+76.))*.11)*(.55+.45*sin(p.y*.027));
  lit*=.76+.18*grain-.26*joints;
  lit+=vec3(.018,.075,.132)*sheen+vec3(.025,.105,.18)*artery;
  lit+=vec3(.27,.29,.29)*dash*midline;
 }else if(mode>3.5){
  float flash=step(.65,sin(time*5.+seed*2.7)+.63*sin(time*11.+seed*5.1));
  float power=mode>4.5?.78:mix(.13,1.,flash);
  return mix(base*.52,base,power)*power;
 }else if(mode>1.5){
  float seams=band(fract((world.y+world.x*.16+world.z*.15)/12.),.05,.014);
  lit*=(.73+.27*grain)*(1.-seams*.25);
 }
 return lit;
}`;
