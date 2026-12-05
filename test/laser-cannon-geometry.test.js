import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LASER_CANNON_PROFILES,laserCannonFaces,appendLaserCannonVertices} from '../public/laser-cannon-geometry.js';
import {LASER_MUZZLES,VIPER_CANNONS,SENTINEL_CANNONS} from '../public/laser-mounts.js';
import {titanGeometry} from '../public/titan-geometry.js';
import {turtleGeometry} from '../public/turtle-geometry.js';
import {raptorGeometry} from '../public/raptor-geometry.js';
import {TURTLE_DORSAL,TURTLE_SCALE,TURTLE_PLANFORM} from '../public/turtle-spec.js';
import {SHIP_SURFACE_GLSL,canvasCannonColor} from '../public/ship-materials.js';

test('each class keeps its individual cannon profile with bounded, truly open muzzles',()=>{
 assert.equal(Object.keys(LASER_CANNON_PROFILES).length,8);
 assert.equal(new Set(Object.values(LASER_CANNON_PROFILES).map(p=>JSON.stringify(p.rings))).size,8);
 for(const [type,profile] of Object.entries(LASER_CANNON_PROFILES)){
  for(const detail of [false,true]){
   const x=1.72,y=.34,z=2.73;
   const faces=laserCannonFaces(x,y,z,type,detail);
   const v=appendLaserCannonVertices([],faces);
   assert.ok(v.length%27===0&&v.every(Number.isFinite));
   assert.ok(v.length/27<500);
   const near=(a,b)=>Math.abs(a-b)<1e-8;
   assert.ok(faces.every(f=>f.color[0]===-2&&f.color[2]===1&&f.points.every(p=>p[2]<=z+1e-9)));
   const lip=faces.filter(f=>f.points.every(p=>near(p[2],z)));
   assert.equal(lip.length,detail?profile.sides:8);
   assert.ok(lip.every(f=>f.points.length===4));
   assert.ok(lip.every(f=>f.points.every(p=>Math.hypot(p[0]-x,(p[1]-y)/profile.aspect)>=profile.bore-1e-8)));
   // In the muzzle plane every face is an annular strip, never a solid disk.
   assert.ok(lip.every(f=>f.points.some(p=>near(Math.hypot(p[0]-x,(p[1]-y)/profile.aspect),profile.bore))));
   assert.ok(faces.some(f=>f.color[1]===.075&&f.points.every(p=>p[2]<z-profile.depth)));
   for(let i=0;i<v.length;i+=9)assert.ok(Math.abs(Math.hypot(...v.slice(i+3,i+6))-1)<1e-6);
  }
 }
});

test('machined gunmetal reaches unchanged real muzzle positions on Raptor, Titan and Turtle',()=>{
 for(const [type,vertices] of [['raptor',raptorGeometry()],['heavy',titanGeometry()],['turtle',turtleGeometry()]]){
  for(const [x,y,z] of LASER_MUZZLES[type]){
   let lip=0,bore=0;
   for(let i=0;i<vertices.length;i+=9){
    if(vertices[i+6]!==-2||vertices[i+8]!==1||Math.hypot(vertices[i]-x,vertices[i+1]-y)>.29)continue;
    if(Math.abs(vertices[i+2]-z)<1e-5)lip++;
    if(vertices[i+7]<.13&&vertices[i+2]<z-.05&&vertices[i+2]>z-.40)bore++;
   }
   assert.ok(lip>=12,type+' missing muzzle at '+[x,y,z]);
   assert.ok(bore>=12,type+' missing recessed bore');
  }
 }
 assert.equal(LASER_MUZZLES.heavy.length,4);
 assert.equal(LASER_MUZZLES.turtle.length,6);
});

test('other ships use identical physical hardpoints in both renderers and preserve protected finishes',()=>{
 const src=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 for(const [ship,offset] of [['interceptor',VIPER_CANNONS],['sentinel',SENTINEL_CANNONS]]){
  const [x,y,z,s]=offset,scale=ship==='sentinel'?1.15:1;
  for(const side of [-1,1]){
   const center=[side*x*scale,y*scale,(z+2.74*s)*scale];
   assert.ok(LASER_MUZZLES[ship].some(p=>p.every((v,i)=>Math.abs(v-center[i])<1e-10)));
  }
 }
 assert.match(src,/laserCannonFaces\(x,y,baseZ\+2\.74\*scale/);
 assert.match(src,/laserCannonFaces\(x,-\.12,\.96,type\)/);
 assert.match(src,/laserCannonFaces\(x,-\.10,2\.65,'renegade'\)/);
 assert.match(src,/assault:\[[-\d,]+\]\.flatMap\(side=>wingCannonFaces/);
 assert.match(src,/falcon:\[[-\d,]+\]\.flatMap\(side=>wingCannonFaces/);
 assert.match(src,/canvasCannonColor\(color\[1\],normal,color\[2\]>\.5\)/);
 assert.match(SHIP_SURFACE_GLSL,/if\(paint.r<-1.5\)return paint.b>.5\?machinedCannonSurface/);
 assert.notEqual(canvasCannonColor(.65,[0,1,0],true),canvasCannonColor(.65,[0,1,0]));
 assert.equal(canvasCannonColor(.65,[0,1,0]),canvasCannonColor(.65,[0,1,0],false));
});
