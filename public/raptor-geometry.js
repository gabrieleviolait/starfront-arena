// Original strike fighter inspired by the approved Raptor concept.
// Coordinates are ship-local (+Z forward). Every detail is a real 3D surface.
import {loft} from './fuselage.js';
import {GLASS_COLOR} from './cockpit.js';
import {faceSource} from './hull-detail.js';
const hull=[.48,.49,.51],panel=[.60,.60,.61],edge=[.79,.79,.80],dark=[.14,.15,.17],seal=[.075,.083,.095],red=[.78,.045,.055],led=[-6,0,0],steel=[-2,.66,0],bore=[-2,.105,0];
export const RAPTOR_NOZZLES=Object.freeze([[0,.015,-4.36,.62,.95],[-1.28,.24,-4.24,.49,.79],[1.28,.24,-4.24,.49,.79]].map(Object.freeze));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function face(out,p,c,n){
 const q=n&&dot(cross(sub(p[1],p[0]),sub(p[2],p[0])),n)<0?[...p].reverse():p;
 faceSource(q,c,out);
}
// Octagonal beveled boxes; the extra rings provide a real shoulder bevel.
function block(out,x,y,z,w,h,l,c=panel){
 const rings=[[-l,.76],[-l*.79,1],[l*.79,1],[l,.76]].map(([zz,s])=>[[-.77,-1],[.77,-1],[1,-.60],[1,.60],[.77,1],[-.77,1],[-1,.60],[-1,-.60]].map(([xx,yy])=>[x+xx*w*s,y+yy*h*s,z+zz]));
 for(let i=0;i<3;i++)for(let j=0;j<8;j++){
  const a=rings[i][j],b=rings[i][(j+1)%8];
  face(out,[a,b,rings[i+1][(j+1)%8],rings[i+1][j]],j%2?edge:c,[a[0]+b[0]-2*x,a[1]+b[1]-2*y,0]);
 }
 face(out,rings[0],dark,[0,0,-1]);face(out,rings[3],c,[0,0,1]);
}
function topRect(out,x,y,z,w,l,c){
 face(out,[[x-w,y,z-l],[x-w,y,z+l],[x+w,y,z+l],[x+w,y,z-l]],c,[0,1,0]);
}
function vent(out,x,y,z,w,l){
 block(out,x,y,z,w,.045,l,dark);
 topRect(out,x,y+.047,z,w*.82,l*.81,seal);
 for(let i=-2;i<=2;i++)topRect(out,x,y+.052,z+i*l*.29,w*.75,.022,steel);
}
function ribbon(out,a,b,width,color,n=[0,1,0]){
 const d=sub(b,a),crossed=cross(d,n),l=Math.hypot(...crossed);
 if(l<1e-8)return;
 const r=crossed.map(v=>v*width/l);
 face(out,[a.map((v,i)=>v-r[i]),b.map((v,i)=>v-r[i]),b.map((v,i)=>v+r[i]),a.map((v,i)=>v+r[i])],color,n);
}
function wing(out,s){
 // Forward swept root and sharply clipped tip. Cross-sections provide solid
 // airfoils with flat armour planes and contrasting leading-edge bevels.
 const sections=[[.58,1.48,-3.04,.01,.27],[1.37,1.02,-3.22,.00,.25],[2.25,-.28,-3.12,-.07,.19],[3.57,-1.89,-2.96,-.17,.052]];
 const r=sections.map(([x,front,back,y,h])=>[[s*x,y,front],[s*x,y+h*.70,front*.82+back*.18],[s*x,y+h,front*.28+back*.72],[s*x,y,back],[s*x,y-h*.65,front*.30+back*.70],[s*x,y-h*.53,front*.81+back*.19]]);
 for(let i=0;i<r.length-1;i++)for(let j=0;j<6;j++){
  const k=(j+1)%6;face(out,[r[i][j],r[i][k],r[i+1][k],r[i+1][j]],j===1?panel:j===0||j===2?edge:dark,[0,j<3?1:-1,0]);
 }
 face(out,r[0],dark,[-s,0,0]);face(out,r.at(-1),edge,[s,0,0]);
 // Red painted stripe with a thinner emissive inset follows the wing plane.
 for(let i=1;i<r.length-1;i++){
  const a=r[i],b=r[i+1],pt=(q,t,y)=>{const p=mix(q[1],q[2],t);p[1]+=y;return p;};
  for(const [a0,a1,c,y] of [[.12,.25,red,.009],[.16,.19,led,.016],[.78,.87,red,.009],[.81,.84,led,.016]]){
   face(out,[pt(a,a0,y),pt(a,a1,y),pt(b,a1,y),pt(b,a0,y)],c,[0,1,0]);
  }
 }
}
function fin(out,s){
 // Tall outward-canted swept stabilizers, rooted at the engine / wing joint.
 const p=[[s*1.76,.08,-1.85],[s*2.15,1.32,-3.47],[s*2.04,.12,-3.58]];
 const off=q=>p.map(a=>[a[0]+q*.065,a[1],a[2]]);
 const a=off(-1),b=off(1);
 face(out,a,hull,[-1,0,0]);face(out,b,panel,[1,0,0]);
 for(let j=0;j<3;j++){const k=(j+1)%3;face(out,[a[j],a[k],b[k],b[j]],j===0?red:edge);}
 for(const q of [-1,1]){
  const t=off(q*1.025),v=mix(t[0],t[1],.12),w=mix(t[0],t[1],.93);
  ribbon(out,v,w,.032,led,[q,0,0]);
 }
}
function cannon(out,x){
 // The receiver overlaps the solid wing root and the barrel begins inside it.
 const y=-.13;
 block(out,x,y,-.55,.29,.26,1.33,dark);
 block(out,x,y+.14,-.38,.235,.13,.99,panel);
 block(out,x,y, .75,.23,.21,.43,hull);
 for(let j=0;j<3;j++)topRect(out,x,y+.273,-.62+j*.17,.14,.026,steel);
 // Decorative segmented barrel with a recessed open muzzle.
 const sections=[[.98,.16],[1.22,.20],[1.42,.20],[1.48,.135],[2.40,.115],[2.48,.18],[2.73,.17],[2.73,.095],[2.55,.095]];
 const rings=sections.map(([z,r])=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z]));
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<12;j++){
  const k=(j+1)%12,c=i>=6?bore:i===1||i===5?steel:i===3?dark:panel;
  face(out,[rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]],c);
 }
 face(out,rings.at(-1),bore,[0,0,1]);
}
export function raptorGeometry(){
 const out=[];
 // Angular central spine, needle nose and distinct shoulder armour.
 loft(out,[[-3.72,.80,.43,.015],[-2.92,1.02,.58,.02],[-1.62,1.12,.65,.015],[-.20,.91,.61,.02],[1.22,.68,.43,.025],[2.32,.42,.26,.01],[3.49,.20,.12,0],[4.70,.022,.021,0]],hull,{sides:12,exponent:.57});
 // A central thrust chamber closes the previously flat tail. Its rear
 // collar overlaps the nozzle body, while its forward section is buried
 // in the original spine. No change to flight dimensions or thrust rules.
 loft(out,[[-4.03,.47,.47,.015],[-3.73,.63,.53,.015],[-3.28,.71,.55,.015],[-2.81,.77,.57,.015]],hull,{sides:20,exponent:.84});
 loft(out,[[-3.94,.52,.52,.015],[-3.84,.56,.54,.015]],steel,{sides:20,caps:false});
 loft(out,[[-3.78,.65,.55,.015],[-3.68,.67,.56,.015]],dark,{sides:20,caps:false});
 block(out,0,.49,-3.18,.38,.12,.43,panel);
 vent(out,0,.61,-3.18,.28,.31);
 const canopy=[[-1.23,.20,.12,.58],[-.84,.39,.25,.68],[-.23,.46,.32,.71],[.47,.43,.29,.63],[1.13,.31,.19,.47],[1.85,.13,.075,.28],[2.16,.038,.03,.20]];
 loft(out,canopy.map(([z,w,h,y])=>[z,w*1.15,h*.73,y-.04]),dark,{sides:16,exponent:.77});
 loft(out,canopy,GLASS_COLOR,{sides:20,exponent:.89});
 for(const i of [0,2,5]){
  const a=canopy[i],b=canopy[i+1],ring=t=>mix(a,b,t).map((v,k)=>k===1||k===2?v*1.055:v);
  loft(out,[ring(0),ring(.09)],edge,{sides:20,exponent:.89,caps:false});
 }
 for(const s of [-1,1]){
  wing(out,s);
  fin(out,s);
  cannon(out,s*1.72);
  // Long elevated cylindrical engine pods, with mechanically segmented
  // collars, dark turbine bay and tapered forward fairing.
  const x=s*1.28;
  loft(out,[[-3.91,.37,.37,.24],[-3.58,.48,.48,.24],[-2.96,.51,.51,.24],[-2.27,.46,.46,.24],[-1.69,.42,.42,.24],[-1.24,.30,.29,.21],[-.68,.17,.15,.18],[-.43,.04,.05,.16]],panel,{x,sides:20,exponent:.90});
  for(const [z,r] of [[-3.52,.493],[-2.88,.518],[-2.24,.474]]){
   loft(out,[[z-.075,r,r,.24],[z+.065,r,r,.24]],dark,{x,sides:20,caps:false});
   loft(out,[[z-.030,r*1.018,r*1.018,.24],[z+.030,r*1.018,r*1.018,.24]],steel,{x,sides:20,caps:false});
  }
  block(out,s*.87,.46,-1.24,.18,.13,.62,panel);
  vent(out,s*.87,.58,-1.27,.135,.38);
  block(out,s*.57,.28,1.08,.14,.13,.65,hull);
  // Recessed red cheek lights and narrow crimson forebody markings.
  ribbon(out,[s*.70,.31,.61],[s*.50,.24,1.77],.065,red);
  ribbon(out,[s*.70,.319,.65],[s*.50,.249,1.73],.020,led);
  const sx=s*.95;
  block(out,sx,.45,-2.48,.19,.095,.46,dark);
  vent(out,sx,.545,-2.48,.13,.28);
 }
 return out;
}
