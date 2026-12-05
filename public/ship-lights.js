import {TURTLE_LIGHTS} from './turtle-spec.js?v=2';
import {TITAN_NAV} from './titan-geometry.js?v=4';

const titanNav = TITAN_NAV[1];
const [titanX,titanY,titanZ] = titanNav;
const compactLights = [[2.37,-.14,-2.91],[1.12,.47,-2.48]];
const mediumLights = [[2.85,-.13,-2.62],[1.35,.47,-2.48]];

// One wing marker and one white LED mount per side, in local hull coordinates.
const mounts = {
 procedural:{
  turtle:TURTLE_LIGHTS,
  interceptor:compactLights,
  assault:mediumLights,
  heavy:[titanNav,[4.65,.47,-1.75]],
  raptor:[[3.48,-.10,-2.90],[1.28,.73,-2.95]],
  renegade:mediumLights,
  sentinel:[[titanX*.89,titanY,titanZ*.92],[4.14,.47,-1.61]],
  falcon:compactLights
 },
 asset:{
  interceptor:[[4.20,-.23,-.40],[2.05,.22,.15]],
  raptor:[[4.18,-.29,-2.53],[1.40,.28,-1.05]],
  renegade:[[4.18,-.29,-2.53],[1.40,.28,-1.05]],
  sentinel:[[4.55,-.51,-1.90],[.66,1.06,-2.36]]
 },
 canvas:{
  turtle:TURTLE_LIGHTS,
  interceptor:[[2.35,-.15,-3.04],[1.38,-.05,-2.38]],
  assault:[[2.88,-.14,-2.52],[1.63,-.04,-2.13]],
  heavy:[[5.55,.39,-1.55],[4.63,.40,-1.75]],
  raptor:[[3.48,-.10,-2.90],[1.28,.73,-2.95]],
  renegade:[[2.88,-.14,-2.52],[1.63,-.04,-2.13]],
  sentinel:[[2.88,-.14,-2.52],[1.63,-.04,-2.13]],
  falcon:[[2.35,-.15,-3.04],[1.38,-.05,-2.38]]
 }
};

const lampSides = 8;
const angles = Array.from({length:lampSides},(_,i)=>i*Math.PI*2/lampSides);

export function shipLamps(ship,model){
 const [nav,led] = mounts[model][ship];
 const lights = [];
 for(const side of [-1,1]){
  const lamps = [
   [nav,ship==='heavy'?.115:.085,.09,1,side<0?0:1],
   [led,ship==='heavy'?.10:.075,.055,1.35,2]
  ];
  for(const [[x,y,z],radius,height,length,index] of lamps){
   const faces = [];
   const ring = (elevation,scale)=>angles.map(a=>[
    side*x+radius*scale*Math.cos(a),y+elevation,z+radius*length*scale*Math.sin(a)
   ]);
   const base = ring(-.035,1), top = ring(height,.62), color = [-3,index,0];
   for(let i=0;i<lampSides;i++){
    const next = (i+1)%lampSides;
    faces.push({points:[base[i],top[i],top[next],base[next]],color});
   }
   faces.push({points:[...top].reverse(),color});
   lights.push({faces,center:[side*x,y+height,z]});
  }
 }
 return lights;
}

export function shipLedIntensity(t){
 const phase = (t % 4.2) / 4.2;
 const level = Math.min(1,Math.max(0,(Math.sin(phase*Math.PI*2)+.55)*1.25));
 return .05+.95*level*level*(3-2*level);
}

// Fixed emissive indicators, separate from navigation lights and shield logic.
export const technicalLightPaint=ship=>ship==='renegade'?[-7,0,0]:[-7,1,0];
