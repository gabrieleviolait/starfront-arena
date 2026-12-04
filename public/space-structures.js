import {SPACE_OBSTACLES,spaceLocalPoint} from './space-obstacles.js?v=2';
import {SUN} from './space-scene.js';

const METAL=24,ROCK=25,SOLAR=26,EMISSIVE=1;
const palette={
 armor:[.31,.38,.45],freighter:[.39,.42,.42],cargo:[.53,.39,.25],ivory:[.73,.76,.76],
 dark:[.15,.20,.25],stripe:[.71,.29,.095],engine:[.30,.33,.36],glass:[.14,.36,.48],
 module:[.51,.56,.58],dock:[.37,.38,.37],frame:[.52,.46,.31],truss:[.44,.50,.54],
 solar:[.115,.24,.49],rock:[.43,.40,.37],'beacon-green':[.31,1,.69],'beacon-red':[1,.24,.15]
};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const shade=(color,k)=>color.map(v=>v*k);
const TAU=Math.PI*2;

export const SPACE_SURFACE_GLSL=`
 if(uKind>=24.&&uKind<=26.){
  vec3 solar=normalize((uSolarPosition-vWorld)*.001);
  float key=max(0.,dot(normal,solar));
  float fill=max(0.,dot(normal,normalize(vec3(-.6,.35,.45))));
  float rim=pow(1.-clamp(dot(normal,view),0.,1.),3.);
  float spec=max(0.,dot(normal,normalize(solar+view)));
  if(uKind==25.){
   float grain=fb(vLocal*.048), flecks=fb(vLocal*.35), pores=n(vLocal*.86);
   float layers=.5+.5*sin(dot(vLocal,vec3(.17,-.37,.11))+grain*6.);
   float fractures=1.-smoothstep(.012,.055,abs(n(vLocal*.065+vec3(grain*2.))-.51));
   float weather=fb(vLocal*.025);
   c*=.58+.35*grain+.21*flecks+.08*layers+.16*weather-.075*fractures-.13*smoothstep(.72,.93,pores);
   c+=vec3(.12,.085,.055)*smoothstep(.70,.86,grain)*layers;
   gl_FragColor=vec4(c*(.24+1.04*key+.21*fill)+vec3(.10,.15,.22)*rim*.19,1.);
  }else if(uKind==26.){
   vec2 track=abs(fract(vLocal.xz*vec2(.87,1.4))-.5);
   float wires=smoothstep(.43,.49,max(track.x,track.y));
   gl_FragColor=vec4(c*(.42+.75*key+.21*fill)*(1.-.37*wires)+vec3(.39,.50,.65)*pow(spec,42.)*.53,1.);
  }else{
   float wear=n(vLocal*.68)*.19+fb(vLocal*.068)*.27;
   float scratches=1.-smoothstep(.012,.043,abs(n(vLocal*vec3(.065,.95,.95))-.50));
   wear-=scratches*.095;
   vec3 reflected=vec3(.12,.19,.30)*(.27+.73*max(0.,reflect(-view,normal).y));
   gl_FragColor=vec4(c*(.34+.91*key+.30*fill)*(.76+wear)+reflected*.35+vec3(.76,.67,.53)*pow(spec,32.)*.35+reflected*rim*.53,1.);
  }
  return;
 }`;

function detailFace({points,normal},material,add,sideCount,side){
 const sideFace=side<sideCount;
 if((material==='engine'||material==='dock')&&side===sideCount+1){
  const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
  const nozzle=(scale,offset,color,kind=METAL)=>add(points.map(p=>mix(center,p,scale).map((v,i)=>v+normal[i]*offset)),normal,color,kind,true);
  nozzle(.85,.07,[.10,.12,.15]);
  nozzle(.72,.11,[.40,.33,.24]);
  nozzle(.60,.15,[.10,.12,.15]);
  nozzle(.25,.19,material==='engine'?[.54,.29,.105]:[.40,.69,.79]);
  return;
 }
 if(!sideFace||points.length!==4)return;
 const [a,b,c,d]=points;
 const width=Math.hypot(...sub(b,a)),length=Math.hypot(...sub(d,a));
 const patch=(u0,v0,u1,v1,color,kind=METAL,offset=.17,detail=true)=>{
  const point=(u,v)=>mix(mix(a,b,u),mix(d,c,u),v).map((p,i)=>p+normal[i]*offset);
  add([point(u0,v0),point(u1,v0),point(u1,v1),point(u0,v1)],normal,color,kind,detail);
 };
 if(material==='solar'&&Math.abs(normal[1])>.9){
  for(let col=0;col<4;col++)for(let row=0;row<8;row++){
   const k=.72+.08*((col*7+row*3)%5);
   patch((col+.06)/4,(row+.07)/8,(col+.94)/4,(row+.93)/8,shade([.18,.34,.63],k),SOLAR,.10,false);
  }
  for(const u of [.25,.5,.75])patch(u-.009,0,u+.009,1,palette.frame,METAL,.14);
  return;
 }
 if(material==='glass'&&width>5&&length>9){
  if(sideCount===8&&side%2!==0)return;
  for(let i=0;i<5;i++)patch((i+.10)/5,.19,(i+.90)/5,.81,shade([.19,.74,.92],.57+(i%3)*.14),EMISSIVE,.18,false);
  return;
 }
 if(material==='cargo'&&length>30&&width>8){
  for(let i=0;i<9;i++)patch(.09,(i+.63)/10,.91,(i+.81)/10,[.26,.21,.17]);
  return;
 }
 if((material==='armor'||material==='freighter'||material==='ivory')&&length>38&&width>8){
  const color=palette[material],count=Math.max(2,Math.round(length/26));
  const pad=.1;
  for(let i=0;i<count;i++){
   const lo=(i+.07)/count,hi=(i+.92)/count;
   patch(pad,lo,1-pad,hi,shade(color,.76),METAL,.15);
   patch(pad+.025,lo+.007,1-pad-.025,hi-.007,shade(color,.89+((side*3+i*5)%7)*.043),METAL,.28);
   if(i%3===1&&width>14){
    patch(.17,lo+.018,.38,lo+.035,[.62,.31,.12],METAL,.44);
    patch(.69,lo+.018,.80,lo+.029,[.22,.65,.82],EMISSIVE,.44);
   }
  }
  return;
 }
 if((material==='module'||material==='ivory')&&sideCount>=12&&side%4===0&&length>15&&width>3){
  patch(.18,.24,.82,.72,[.27,.33,.35],METAL,.15);
  patch(.29,.33,.71,.64,[.15,.50,.67],EMISSIVE,.31);
 }
}

function structureFaces(shape){
 const faces=[];
 let anchor;
 const add=(points,normal,color,kind,detail=false)=>faces.push({points,normal,color,kind,detail,anchor});
 for(const [index,part] of shape.parts.entries()){
  const {material}=part,base=palette[material],sideCount=part.faces.length-2;
  for(const [i,face] of part.faces.entries()){
   if(!face.visible)continue;
   const {points,normal}=face;
   anchor=face;
   if(material==='rock'){
    const center=points[0].map((_,k)=>points.reduce((sum,p)=>sum+p[k],0)/points.length);
    const tone=.95+.09*Math.sin(center[0]*.035+center[2]*.043+(shape.rockSeed??0))+.045*Math.cos(center[1]*.13-center[2]*.09);
    add(points,normal,shade(base,tone),ROCK);
   }else{
    const kind=material.startsWith('beacon')?EMISSIVE:material==='solar'?SOLAR:METAL;
    const color=material==='solar'?shade(base,.61):base;
    add(points,normal,color,kind);
    detailFace(face,material,add,sideCount,i);
   }
  }
 }
 return faces;
}

// Local-space data preserves original normals, material coordinates and face order.
export function buildStructureMeshData(shapes=SPACE_OBSTACLES){
 const cache=new Map(),groups=[],indices=[];
 for(const shape of shapes){
  const parts=shape.parts;
  if(cache.has(parts)){indices.push(cache.get(parts));continue;}
  const byMaterial=new Map();
  for(const {points,normal,color,kind,detail} of structureFaces(shape)){
   const key=detail?-kind:kind;
   if(!byMaterial.has(key))byMaterial.set(key,[]);
   const vertices=byMaterial.get(key);
   for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]])vertices.push(...p,...normal,...color);
  }
  const index=groups.length;
  groups.push([...byMaterial].map(([key,data])=>({kind:Math.abs(key),detail:key<0,vertices:new Float32Array(data)})));
  cache.set(parts,index);indices.push(index);
 }
 return {groups,indices};
}
export function createSpaceStructuresGL(mesh,shapes=SPACE_OBSTACLES,data=buildStructureMeshData(shapes)){
 const buffers=data.groups.map(group=>mesh.pack?mesh.pack(group):group.map(({kind,detail,vertices})=>({kind,detail,model:mesh(vertices)})));
 const models=shapes.map((shape,i)=>({shape,batches:buffers[data.indices[i]]}));
 const tint=[1,1,1],grouped=new Map(),visibleShapes=new Set();
 for(const {shape,batches} of models)for(const {kind,model} of batches){
  if(!grouped.has(model))grouped.set(model,{kind,shapes:[]});
  grouped.get(model).shapes.push(shape);
 }
 return (draw,visible,eye,quality,drawGrouped)=>{
  if(drawGrouped){
   visibleShapes.clear();
   for(const {shape} of models)if(visible(shape.origin,shape.radius))visibleShapes.add(shape);
   for(const [model,{kind,shapes}] of grouped)drawGrouped(model,kind,shapes,visibleShapes);
   return;
  }
  for(const {shape,batches} of models){
   const {origin,radius,axes}=shape;
   if(!visible(origin,radius))continue;
   for(const {kind,model} of batches)draw(model,origin,axes,shape.scale??1,tint,kind);
  }
 };
}

export function createSpaceStructuresCanvas(projectWall,fillWall,shapes=SPACE_OBSTACLES){
 const scenes=shapes.map(shape=>{
  const groups=new Map();
  const point=p=>spaceLocalPoint(shape,shape.scale===undefined?p:p.map(v=>v*shape.scale));
  for(const face of structureFaces(shape)){
   const {anchor}=face;
   if(!groups.has(anchor)){
    const points=anchor.points.map(point),{r,u,f}=shape.axes,n=anchor.normal;
    const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
    const normal=r.map((v,i)=>v*n[0]+u[i]*n[1]+f[i]*n[2]);
    const sun=sub(SUN,center),key=Math.max(0,dot(normal,sun)/Math.hypot(...sun));
    groups.set(anchor,{points,center,normal,light:.40+.81*key+.23*Math.max(0,dot(normal,[-.6,.35,.45])),layers:[]});
   }
   const group=groups.get(anchor),light=face.kind===EMISSIVE?1:group.light;
   const color=`rgb(${face.color.map(v=>Math.round(Math.min(1,v*light+.019)*255)).join(',')})`;
   group.layers.push({points:face.points===anchor.points?group.points:face.points.map(point),color,detail:face.detail});
  }
  return {shape,groups:[...groups.values()]};
 });
 return (eye,forward,right,up,focal,aspect,quality)=>{
  const visible=[];
  for(const {shape,groups} of scenes){
   const delta=sub(shape.origin,eye),z=dot(delta,forward),r=shape.radius;
   if(z+r<0||Math.abs(dot(delta,right))>(Math.max(0,z)+r)*aspect/focal+r||Math.abs(dot(delta,up))>(Math.max(0,z)+r)/focal+r)continue;
   for(const group of groups){
    const view=sub(group.center,eye);
    if(dot(group.normal,view)>=0)continue;
    const polygon=projectWall(group.points);
    if(polygon)visible.push({polygon,group,depth:dot(view,forward)});
   }
  }
  visible.sort((a,b)=>b.depth-a.depth);
  for(const {polygon,group} of visible)for(const layer of group.layers){
   const points=layer.points===group.points?polygon:projectWall(layer.points);
   if(points)fillWall(points,layer.color);
  }
 };
}
