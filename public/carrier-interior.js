import {WALLS,wallQuad,PASSAGES,CHAMBERS} from './maps.js';
// Client-only decoration. All surfaces are flush with the collision hull.
// Continuous world-coordinate bands clip against the exposed wall rectangles;
// no decorative polygons cross a tunnel mouth.
export const INTERIOR={shell:[],trim:[],staticLights:[],flowX:[],flowZ:[]};
export const FLOW_PERIOD=48,FLOW_SPEED=19;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function flowIntensity(position,time){const phase=((position-time*FLOW_SPEED)%FLOW_PERIOD+FLOW_PERIOD)%FLOW_PERIOD;const s=clamp(1-Math.abs(phase-24)/11,0,1);return .22+.78*s*s*(3-2*s)}
const contains=(v,p)=>p.every((x,i)=>x>=v.min[i]&&x<=v.max[i]);
const zoneAt=w=>{const p=[...w.center];p[w.axis]+=w.normal*.1;return CHAMBERS.find(v=>contains(v,p))||PASSAGES.find(v=>contains(v,p))};
const palette={
 nw:[.31,.37,.43],ne:[.30,.38,.43],sw:[.38,.36,.33],se:[.34,.35,.40],hub:[.31,.40,.46],
 'bow-port':[.42,.34,.26],'bow-starboard':[.28,.41,.38],
 'upper-command':[.30,.37,.50],'upper-observation':[.32,.32,.47],
 'central-shaft':[.42,.35,.26],'forward-shaft':[.42,.35,.26],
};
function surface(list,w,offset,axis,a0,a1,b0,b1,color){
 const other=axis===w.u?w.v:w.u;
 a0=Math.max(a0,w.min[axis]);a1=Math.min(a1,w.max[axis]);
 b0=Math.max(b0,w.min[other]);b1=Math.min(b1,w.max[other]);
 if(a1-a0<.001||b1-b0<.001)return;
 const points=axis===w.u?wallQuad(w,offset,a0,a1,b0,b1):wallQuad(w,offset,b0,b1,a0,a1);
 list.push({points,color,wall:w,axis});
}
function bands(w,axis,step,offset,width,fn){
 const lo=w.min[axis],hi=w.max[axis];for(let a=Math.floor((lo-offset)/step)*step+offset;a-width/2<hi;a+=step)if(a+width/2>lo)fn(a-width/2,a+width/2,a);
}
for(const w of WALLS){
 const zone=zoneAt(w),floor=w.axis===1&&w.normal>0,ceiling=w.axis===1&&w.normal<0,base=palette[zone?.id]||[.30,.36,.41];
 const color=base.map(x=>x*(floor?.74:ceiling?1.08:1));
 INTERIOR.shell.push({points:wallQuad(w),color,wall:w});
 if(w.axis!==1){
  const h=w.axis===0?2:0,lo=w.min[h],hi=w.max[h];
  // Longitudinal recessed conduit rails and continuous shoulder lighting.
  for(const offset of [-22,22]){
   const y=(zone?.center[1]??0)+offset;
   surface(INTERIOR.trim,w,.018,h,lo,hi,y-1.6,y+1.6,[.085,.115,.15]);
   surface(INTERIOR.trim,w,.024,h,lo,hi,y-1.55,y-1.12,[.47,.53,.58]);
   surface(INTERIOR[h===0?'flowX':'flowZ'],w,.035,h,lo,hi,y-.33,y+.33,[.14,.72,1]);
  }
  if(zone?.id.endsWith('-shaft')){
   bands(w,h,24,0,.8,(a,b)=>surface(INTERIOR.staticLights,w,.036,h,a,b,w.min[1],w.max[1],[.96,.62,.22]));
  }
  // Large bulkhead ribs; broad metal edges, not a tiled square grid.
  bands(w,h,44,0,3.8,(a,b,c)=>{
   surface(INTERIOR.trim,w,.012,h,a,b,w.min[1],w.max[1],[.19,.24,.29]);
   surface(INTERIOR.trim,w,.020,h,a,a+.48,w.min[1],w.max[1],[.49,.54,.58]);
   surface(INTERIOR.trim,w,.021,h,b-.32,b,w.min[1],w.max[1],[.10,.14,.18]);
  });
  // Low wall kickplates and localized warm service markers.
  const y=zone?.min[1]??-32;
  surface(INTERIOR.trim,w,.015,h,lo,hi,y+1,y+7,[.13,.18,.22]);
  bands(w,h,88,22,6,(a,b)=>{surface(INTERIOR.staticLights,w,.036,h,a,b,y+3,y+3.45,[.92,.57,.21]);});
 }else{
  // Orient deck and ceiling tracks along the passage axis. Chambers use broad X lanes.
  const along=zone&&PASSAGES.includes(zone)&&zone.max[2]-zone.min[2]>zone.max[0]-zone.min[0]?2:0;
  const across=along===0?2:0,lo=w.min[along],hi=w.max[along];
  bands(w,across,36,0,3.4,(a,b,c)=>{
   surface(INTERIOR.trim,w,.018,along,lo,hi,a,b,[.12,.17,.22]);
   surface(INTERIOR.trim,w,.025,along,lo,hi,a,a+.38,[.43,.49,.54]);
   surface(INTERIOR[along===0?'flowX':'flowZ'],w,.035,along,lo,hi,c-.31,c+.31,ceiling?[.30,.77,1]:[.10,.60,.92]);
  });
  // Sparse structural crossmembers / deck junction markings.
  bands(w,along,64,16,2.4,(a,b,c)=>{
   surface(INTERIOR.trim,w,.012,along,a,b,w.min[across],w.max[across],ceiling?[.23,.29,.34]:[.16,.20,.24]);
   if(ceiling)bands(w,across,72,18,8,(x,y)=>surface(INTERIOR.staticLights,w,.036,along,c-.36,c+.36,x,y,[.78,.86,.92]));
  });
 }
}
export const INTERIOR_ITEMS=Object.entries(INTERIOR).flatMap(([kind,items])=>items.map(item=>({...item,kind})));
// Group coplanar details with the wall that owns them, from back to front.
export const INTERIOR_WALLS = WALLS.map(wall => ({wall, items: []}));
const wallsByGeometry = new Map(INTERIOR_WALLS.map(face => [face.wall, face]));
for (const item of INTERIOR_ITEMS) wallsByGeometry.get(item.wall).items.push(item);
for (const {wall, items} of INTERIOR_WALLS) {
 const inset = item => (item.points[0][wall.axis] - wall.plane) * wall.normal;
 items.sort((a, b) => inset(a) - inset(b));
}

function subtractRect(rect, cover) {
 const [u0, u1, v0, v1] = rect;
 const left = Math.max(u0, cover[0]), right = Math.min(u1, cover[1]);
 const bottom = Math.max(v0, cover[2]), top = Math.min(v1, cover[3]);
 if (left >= right || bottom >= top) return [rect];

 const pieces = [];
 if (u0 < left) pieces.push([u0, left, v0, v1]);
 if (right < u1) pieces.push([right, u1, v0, v1]);
 if (v0 < bottom) pieces.push([left, right, v0, bottom]);
 if (top < v1) pieces.push([left, right, top, v1]);
 return pieces;
}

// Resolve the decoration order once so every point on a wall has one material
// and one depth, even at grazing angles or on 16-bit depth buffers.
export function bakeInterior() {
 return INTERIOR_WALLS.flatMap(({wall, items}) => {
  let tiles = [];
  for (const {points, kind, color} of items) {
   const rect = [wall.u, wall.v].flatMap(axis => {
    const values = points.map(p => p[axis]);
    return [Math.min(...values), Math.max(...values)];
   });
   tiles = tiles.flatMap(tile => subtractRect(tile.rect, rect).map(piece => ({...tile, rect: piece})));
   tiles.push({rect, kind, color});
  }
  return tiles.map(({rect, kind, color}) => ({points: wallQuad(wall, 0, ...rect), wall, kind, color}));
 });
}

export const INTERIOR_GLSL=`
vec3 carrierMetal(vec3 c,vec3 N,vec3 V){
 float top=.5+.5*N.y;
 float broad=.97+.03*sin(dot(vWorld,vec3(.012,.008,.017)));
 float grazing=pow(1.-abs(dot(N,V)),3.);
 vec3 R=reflect(-V,N);
 float reflected=pow(max(dot(R,normalize(vec3(.25,.91,.32))),0.),12.);
 return c*broad*(.88+.12*top)+vec3(.045,.065,.09)*grazing+vec3(.15,.19,.23)*reflected;
}
vec3 carrierFlow(vec3 c,float coordinate){
 float phase=mod(coordinate-uFlowOffset,${FLOW_PERIOD}.);
 float s=clamp(1.-abs(phase-24.)/11.,0.,1.);
 float intensity=.22+.78*s*s*(3.-2.*s);
 return c*intensity+vec3(.08,.15,.19)*intensity*intensity;
}
`;
