// Original Titan geometry inspired by the broad twin-pod silhouette of the optional
// Quaternius CC0 spacecraft, not a rescaled copy of its vertices.
import {cockpitGeometry,loft} from './fuselage.js';
import {cannonSteel} from './ship-materials.js?v=4';
import {laserCannonFaces,appendLaserCannonVertices} from './laser-cannon-geometry.js?v=2';
import {LASER_MUZZLES} from './laser-mounts.js?v=2';
export const TITAN_MOUNTS=[[-3.05,.05,-5.27,.64],[3.05,.05,-5.27,.64],[-.79,-.23,-4.73,.40],[.79,-.23,-4.73,.40]];
export const TITAN_NAV=[[-5.65,.18,-1.15],[5.65,.18,-1.15]];
const M=[.43,.49,.55],A=[.60,.65,.69],D=[.18,.23,.28],R=[.30,.35,.40],G=[.074,.17,.22],O=[.62,.68,.39],S=[.76,.80,.83];
export const TITAN_BARRELS = [-1,1].flatMap(side=>[-.21,.21].flatMap(offset=>[
 [side*2.65+offset,-.46,2.85,3.95,.12,.12,cannonSteel(.49)],
 [side*2.65+offset,-.46,3.8,4.14,.16,.14,cannonSteel(.65)],
 [side*2.65+offset,-.46,4.05,4.15,.095,.095,cannonSteel(.13),true]
]));
export function titanGeometry(detail=true,engineNozzles=true,turtleCut=false,dorsalDetail=true,dorsalMount=[.92,1.38]){
 const [dorsalX,dorsalY]=dorsalMount;
 const dorsalLift=dorsalY-1.38;
 const out=[];
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function tri(a,b,c,col){const n=cross(sub(b,a),sub(c,a)),d=Math.hypot(...n);if(d<1e-8)return;for(const p of [a,b,c])out.push(...p,...n.map(x=>x/d),...col)}
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 // Bevelled rectangular cross sections, front +Z, offset pods.
 function hull(x,y,sections,col,shape=p=>p){const ring=([z,w,h])=>[[-w*.65,-h], [w*.65,-h],[w,-h*.55],[w,h*.55],[w*.65,h],[-w*.65,h],[-w,h*.55],[-w,-h*.55]].map(p=>shape([p[0]+x,p[1]+y,z]));
 const rings=sections.map(ring);for(let i=0;i<rings.length-1;i++){const a=rings[i],b=rings[i+1];for(let j=0;j<8;j++){const k=(j+1)%8,shade=j===4?1.12:j===0?.73:.92;quad(a[j],a[k],b[k],b[j],col.map(v=>Math.min(1,v*shade)))}}
 for(let i=1;i<7;i++){tri(rings[0][0],rings[0][i+1],rings[0][i],col.map(v=>v*.8));const b=rings[rings.length-1];tri(b[0],b[i],b[i+1],col)}
 }
 function block(x,y,z,w,h,l,col){hull(x,y,detail?[[z-l,w*.86,h*.82],[z-l*.75,w,h],[z+l*.75,w,h],[z+l,w*.86,h*.82]]:[[z-l,w,h],[z+l,w,h]],col)}
 function tube(x,y,z0,z1,r0,r1,col,inside=false){const n=detail?16:8;for(let j=0;j<n;j++){const a=j*Math.PI*2/n,b=(j+1)*Math.PI*2/n,p=(z,r,t)=>[x+Math.cos(t)*r,y+Math.sin(t)*r,z];const v=[p(z0,r0,a),p(z0,r0,b),p(z1,r1,b),p(z1,r1,a)];inside?quad(...v.reverse(),col):quad(...v,col)}}
 // Wide, armoured central keel, recessed bridge and raised dorsal deck.
 hull(0,0,[[-4.7,1.53,.76],[-3.2,1.82,1.04],[.25,1.85,1.05],[2.65,1.60,.87],[4.15,1.08,.56],[4.55,.70,.38]],M);
 hull(0,.70,[[-3.5,.87,.40],[-2.65,1.24,.57],[.40,1.19,.55],[1.35,.76,.31]],A);
 cockpitGeometry(out,'heavy');
 block(0,-.76,-.55,1.27,.39,2.4,R);
 block(0,.46,3.54,.72,.16,.50,O);
 for(const side of [-1,1]){
 const x=side*3.05;
 // Armoured outriggers: thick structural roots and thick engine housings, not thin wings.
 hull(side*1.95,-.10,[[-3.8,1.04,.45],[-2.85,1.52,.62],[1.35,1.58,.53],[2.35,.86,.27]],R);
 // Turtle only: a rounded scallop in the outboard aft shoulder opens
 // the line of sight toward the smaller lateral afterburner.
 const tail=turtleCut?[[-4.98,1.06,.87],[-4.74,1.109,.899],[-4.46,1.165,.933],[-4.18,1.222,.967],[-3.90,1.279,1.001]]:[[-4.98,1.06,.87]];
 const cut=p=>{
  if(!turtleCut)return p;
  const [px,py,pz]=p,local=(px-x)*side;
  if(local<=0||pz>=-3.5)return p;
  const t=Math.max(0,Math.min(1,(-3.5-pz)/1.48));
  // Ellipsoidal envelope with a smooth fade; keep upper/lower bevels.
  const sphere=Math.sqrt(Math.max(0,1-(1-t)*(1-t)));
  const outboard=Math.min(1,local/.95)**3,vertical=Math.max(.35,1-.55*Math.abs(py-.05));
  return [px-side*.34*sphere*outboard*vertical,py,pz];
 };
 hull(x,.05,[...tail,[-3.5,1.36,1.05],[-.1,1.39,.99],[1.75,1.08,.72],[2.95,.62,.45],[3.35,.39,.30]],M,cut);
 hull(x,.65,[[-3.9,.89,.38],[-2.8,1.07,.59],[.5,1.00,.49],[1.65,.65,.28]],A);
 hull(side*4.55,-.03,[[-3.55,.73,.32],[-2.3,1.10,.42],[-.6,1.18,.39],[.8,.68,.26],[1.45,.29,.15]],R);
 block(side*4.63,.32,-1.55,.69,.15,.91,A);
 block(side*5.48,.12,-1.18,.18,.12,.43,O);
 // Forward gun pods and twin barrels, backed by recessed dark sockets.
 block(side*2.65,-.50,2.05,.53,.42,1.30,D);
 hull(side*2.65,-.46,[[1.55,.40,.34],[2.8,.39,.34],[3.30,.30,.24]],A);
 // Rear side armour and heat sink.
 block(x,1.10,-2.16,.65,.14,.95,D);
 if(detail){
 for(let j=0;j<3;j++)block(x,1.27,-2.70+j*.51,.57,.045,.12,R);
 for(let j=0;j<2;j++){block(side*3.95,.73,-1.42+j*1.05,.18,.055,.33,D);block(side*1.18,.99,-2.4+j*1.22,.23,.06,.16,R)}
 block(side*4.65,.40,-1.75,.58,.035,.24,D);
 block(side*1.5,.64,1.75,.17,.07,.37,O);
 block(x,1.06,.03,.38,.08,.54,O);
 // Small protected bridge windows, separated by structural mullions.
 // The new curved bridge includes protective frame bands.
 }
 // Paired compact dorsal weapon pods: visual only, no extra gameplay fire.
 const gx=side*dorsalX;
 block(gx,1.28+dorsalLift,-1.48,.30,.19,.40,R);
 if(dorsalDetail){
  // The compact receiver sits in a shallow cradle; all front details
  // stop at the old visual muzzle. These pods never create laser shots.
  block(gx,1.405+dorsalLift,-1.42,.16,.085,.19,D);
  for(const s of [-1,1]){
   block(gx+s*.143,1.41+dorsalLift,-1.43,.037,.075,.17,S);
   if(detail)for(let k=0;k<3;k++)block(gx+s*.154,1.475+dorsalLift,-1.55+k*.10,.025,.025,.025,D);
  }
  // Titan-only raised full-length receiver; Turtle provides its own scaled
  // armour, and Sentinel's legacy dorsalDetail=false remains untouched.
  if(!turtleCut){
   loft(out,[[-1.88,.23,.22,1.33],[-1.72,.34,.32,1.40],[-1.47,.34,.32,1.40],[-1.25,.33,.31,1.40],[-1.08,.30,.29,1.40],[-.91,.24,.25,1.38],[-.84,.215,.23,1.38]],A,{x:gx,sides:detail?20:16,exponent:.45});
  }
  appendLaserCannonVertices(out,laserCannonFaces(gx,dorsalY,-.69,'heavyDorsal',detail));
 }else tube(gx,dorsalY,-1.62,-.69,.13,.10,cannonSteel(.49));
 }
 for(const [x,y,z] of LASER_MUZZLES.heavy)appendLaserCannonVertices(out,laserCannonFaces(x,y,z,'heavy',detail));
 // Four flanged nozzles, ring within ring, with recessed interior instead of flat exhaust.
 if(engineNozzles)for(const [x,y,z,rad] of TITAN_MOUNTS){
 tube(x,y,z+.04,z+.65,rad*1.14,rad*1.24,R);
 tube(x,y,z-.03,z+.11,rad*1.15,rad*1.15,S);
 tube(x,y,z+.01,z+.49,rad*.81,rad*.61,D,true);
 tube(x,y,z+.46,z+.56,rad*.59,rad*.59,D);
 if(detail)for(let j=0;j<8;j++){const a=j*Math.PI/4;block(x+Math.cos(a)*rad*1.04,y+Math.sin(a)*rad*1.04,z+.24,.055,.055,.16,A)}
 }
 return new Float32Array(out);
}