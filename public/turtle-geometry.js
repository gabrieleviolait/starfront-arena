// Original super-heavy hull, combining Titan keel and Sentinel-style shield plates.
import {titanGeometry} from './titan-geometry.js?v=5';
import {laserCannonFaces,appendLaserCannonVertices} from './laser-cannon-geometry.js?v=2';
import {loft} from './fuselage.js';
import {cannonSteel} from './ship-materials.js?v=11';
import {TURTLE_SCALE,TURTLE_PLANFORM,TURTLE_DORSAL} from './turtle-spec.js?v=2';
const armor=[.46,.51,.56],rim=[.65,.70,.74],dark=[.17,.23,.28],blue=[.12,.46,.68],emit=[-4,0,0];
export function turtleGeometry(detail=true){
 const out=Array.from(titanGeometry(detail,false,true));
 for(let i=0;i<out.length;i+=9){
  for(let k=0;k<3;k++)out[i+k]*=TURTLE_SCALE[k];
  const n=out.slice(i+3,i+6).map((v,k)=>v/TURTLE_SCALE[k]),l=Math.hypot(...n)||1;
  for(let k=0;k<3;k++)out[i+3+k]=n[k]/l;
 }
 const sides=detail?12:8;
 const plate=(x,y,z,w,h,l,col)=>loft(out,[[z-l,w*.74,h*.67,y],[z-l*.72,w,h,y],[z+l*.72,w,h,y],[z+l,w*.74,h*.67,y]],col,{x,sides,exponent:.45});
 plate(0,1.66,-3.15,1.42,.64,2.0,armor);
 plate(0,2.24,-3.25,.96,.25,1.45,rim);
 plate(0,-1.38,-.55,1.52,.62,3.8,dark);
 for(const side of [-1,1]){
  const x=side*3.82;
  plate(x,1.65,-2.62,1.38,.67,2.23,armor);
  plate(x,2.20,-2.53,1.10,.28,1.77,rim);
  plate(x,2.43,-2.22,.73,.11,1.32,blue);
  plate(x,2.53,-2.22,.10,.045,1.13,emit);
  plate(side*5.55,.37,-1.91,1.35,.67,2.31,armor);
  plate(side*5.55,.92,-1.95,1.07,.23,1.90,rim);
  plate(side*6.45,.75,-1.80,.26,.18,1.14,blue);
  // Rounded exhaust shoulder: pull the solid nacelle cap ahead of the
  // open nozzle, then flare smoothly into the side armour.
  loft(out,[[-5.28,.45,.44,.16],[-5.13,.53,.52,.16],[-4.96,.68,.63,.16],[-4.72,.80,.72,.16],[-4.40,.86,.75,.17],[-3.72,.88,.74,.18],[-2.1,.71,.56,.22],[-1.3,.35,.30,.22]],dark,{x:side*5.45,sides:detail?16:10,exponent:.82});
  // Fully envelop the receivers, not just the underside of the barrels.
  // Rear pair: inherited Titan cosmetic guns, scaled with the Turtle hull.
  const rearX=side*.92*TURTLE_SCALE[0];
  const rearY=1.38*TURTLE_SCALE[1];
  plate(rearX,rearY-.23,-1.92,.46,.45,.65,dark);
  loft(out,[
   [-2.49,.30,.31,rearY-.06],
   [-2.30,.43,.42,rearY+.025],
   [-1.85,.43,.42,rearY+.025],
   [-1.52,.38,.38,rearY+.025],
   [-1.36,.38,.38,rearY+.025],
   [-1.23,.35,.36,rearY+.025],
   [-1.12,.31,.33,rearY],
   [-1.08,.28,.30,rearY]
  ],armor,{x:rearX,sides:detail?20:16,exponent:.45});
  // Medium functional pair: a continuous armoured receiver extends past
  // the thickest barrel rings. The forward barrel and open muzzle stay clear.
  const {x:gunX,y:gunY,z:gunZ}=TURTLE_DORSAL;
  const gx=side*gunX;
  plate(gx,1.81,-.94,.49,.43,1.09,dark);
  loft(out,[
   [-1.70,.30,.29,gunY-.10],
   [-1.46,.46,.42,gunY+.035],
   [-.67,.46,.42,gunY+.035],
   [-.12,.43,.40,gunY+.035],
   [.12,.36,.35,gunY+.025],
   [.25,.40,.39,gunY+.035],
   [.48,.39,.38,gunY+.035],
   [.64,.35,.35,gunY+.025],
   [.76,.30,.31,gunY],
   [.84,.27,.29,gunY]
  ],armor,{x:gx,sides:detail?20:16,exponent:.45});
  // Low-profile cooling ribs follow the outside of the new receiver.
  if(detail)for(const rail of [-1,1])for(let k=0;k<3;k++)
   plate(gx+rail*.31,gunY+.39,-.55+k*.16,.07,.045,.045,dark);
  appendLaserCannonVertices(out,laserCannonFaces(gx,gunY,gunZ,'turtleDorsal',detail));
  if(detail)for(let k=0;k<4;k++){
   plate(x,2.35,-4.02+k*.22,.60,.045,.055,dark);
   plate(side*5.55,1.12,-2.85+k*.35,.46,.05,.07,dark);
  }
 }
 for(let i=0;i<out.length;i+=9){
  out[i]*=TURTLE_PLANFORM;out[i+2]*=TURTLE_PLANFORM;
  const n=[out[i+3]/TURTLE_PLANFORM,out[i+4],out[i+5]/TURTLE_PLANFORM],l=Math.hypot(...n)||1;
  for(let k=0;k<3;k++)out[i+3+k]=n[k]/l;
 }
 return new Float32Array(out);
}
