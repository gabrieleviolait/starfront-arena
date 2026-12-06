import {createHorizonTexture} from './horizon-materials.js?v=1';
import {jungleExterior} from './scenic-terrain.js?v=jungle-water5';
import {createWaterfallMistGL,drawWaterfallMistCanvas,drawJungleMountainMistCanvas,waterfallCanvasFaces,waterfallCanvasColor} from './jungle-waterfall.js?v=jungle-water5';
import {JUNGLE_FLOOR,JUNGLE_STONE,JUNGLE_WOOD,JUNGLE_CROWNS,TEMPLE_Z,jungleRandom,jungleRiver} from './jungle-map.js?v=2';
import {skyVert,skyFrag,sceneVert,sceneFrag} from './jungle-light.js?v=jungle-water5';
import {JUNGLE_SUN,SHADOW_SIZE,buildCanopyShadow,barkPanels,jungleFloorDetailAllowed,templeTorches,smoothTimberNormal,ruinVines} from './jungle-detail.js?v=4';

const sun=JUNGLE_SUN;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const shade=(color,value)=>color.map(c=>c*value);
const tau=Math.PI*2;
const stoneColors={
 stone:[.55,.49,.33],foundation:[.37,.37,.24],trim:[.68,.59,.39],stair:[.61,.51,.32],
 carving:[.74,.61,.37],vault:[.46,.39,.27],
};
const green=[[.13,.30,.105],[.18,.38,.12],[.29,.43,.115],[.105,.32,.19],[.32,.46,.17]];

export function buildScene(detailed){
 const random=jungleRandom(812031),batches=new Map(),faces=[];
 function face(points,color,material,normalAt=null){
  const normal=cross(sub(points[1],points[0]),sub(points[2],points[0]));
  const len=Math.hypot(...normal);
  if(len<.00001)return;
  const n=normal.map(v=>v/len);
  if(detailed){
   const [x,,z]=points[0],key=material===0||material===4||material===8||material===9||material===10?'horizon':Math.floor(x/440)+','+Math.floor(z/440);
   if(!batches.has(key))batches.set(key,{vertices:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],scenic:key==='horizon'});
   const {vertices,min,max}=batches.get(key);
   for(const p of points)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}
   for(let i=1;i<points.length-1;i++){
    for(const p of [points[0],points[i],points[i+1]])vertices.push(...p,...(normalAt?normalAt(p,n):n),...color,material);
   }
  }else{
   const center=points[0].map((_,i)=>points.reduce((s,p)=>s+p[i],0)/points.length);
   const light=material===6||material===8||material===9||material===10?1:material===3||material===7?.67+.35*Math.abs(dot(n,sun)):.53+.50*Math.max(0,dot(n,sun));
   faces.push({points,n,center,fill:shade(color,light),material});
  }
 }
 function block(min,max,color,material=1){
  const [x,y,z]=min,[a,b,c]=max;
  const p=[[x,y,z],[a,y,z],[a,b,z],[x,b,z],[x,y,c],[a,y,c],[a,b,c],[x,b,c]];
  for(const ids of [[3,2,1,0],[4,5,6,7],[0,4,7,3],[2,6,5,1],[3,7,6,2],[0,1,5,4]]){
   face(ids.map(i=>p[i]),color,material);
  }
 }
 for(const {min,max,style,seed} of JUNGLE_STONE)block(min,max,shade(stoneColors[style],.79+seed*.32));
 for(const leaf of ruinVines(JUNGLE_STONE,TEMPLE_Z,detailed))face(leaf.points,leaf.color,leaf.material);
 // Jamb insets and friezes repeat the stepped motif of the terrace profile.
 for(const z of [TEMPLE_Z+168,TEMPLE_Z-158]){
  for(const x of [-75,-33,33,75]){
   for(let i=0;i<5;i++){
    const y=-57+i*9,w=i%2===0?2.9:1.55;
    block([x-w,y,z-.7],[x+w,y+5.4,z+.7],[.43,.30,.15]);
   }
  }
 }
 for(const z of [TEMPLE_Z+45,TEMPLE_Z-45]){
  for(let i=-5;i<=5;i++){
   const x=i*7.9;
   block([x-2.85,203-Math.abs(i)*.42,z-.7],[x+2.85,207,z+.7],[.82,.66,.35]);
  }
 }
 for(const {z,y,r,side} of [
  {z:TEMPLE_Z+169.4,y:-3.8,r:4.7,side:1},
  {z:TEMPLE_Z-53.8,y:10,r:11,side:1},
  {z:TEMPLE_Z+53.8,y:10,r:11,side:-1},
 ]){
  const ring=(r,i)=>[Math.cos(tau*i/24)*r,y+Math.sin(tau*i/24)*r,z];
  for(let i=0;i<24;i++){
   const disk=[[0,y,z],ring(r*.61,i),ring(r*.61,i+1)];
   const rim=[ring(r*.72,i),ring(r,i),ring(r,i+1),ring(r*.72,i+1)];
   face(side===1?disk:disk.reverse(),[.68,.46,.20],4);
   face(side===1?rim:rim.reverse(),[.77,.57,.27],4);
   if(i%3===0){
    const ray=[ring(r*1.08,i),ring(r*1.37,i+.49),ring(r*1.08,i+1)];
    face(side===1?ray:ray.reverse(),[.63,.43,.20],4);
   }
  }
 }
 // Wall-mounted bronze/iron sconces; no unsupported objects in the galleries.
 for(const {mount,normal,flame} of templeTorches(JUNGLE_STONE,TEMPLE_Z)){
  const [x,y,z]=mount,side=normal[0];
  const cuboid=(a,b,y0,y1,z0,z1,color,material=5)=>block([Math.min(x+side*a,x+side*b),y+y0,z+z0],[Math.max(x+side*a,x+side*b),y+y1,z+z1],color,material);
  cuboid(-.15,.12,-4.8,4.5,-1.15,1.15,[.25,.20,.12]);
  cuboid(.05,1.65,-2.8,-1.9,-.42,.42,[.20,.17,.12]);
  cuboid(1.2,2.1,-2.1,4.6,-.49,.49,[.29,.21,.115]);
  const ring=(r,h)=>Array.from({length:8},(_,i)=>[flame[0]+Math.cos(i*tau/8)*r,y+h,z+Math.sin(i*tau/8)*r]);
  const lo=ring(.63,3.8),hi=ring(1.02,5.8),rim=ring(1.12,6.1);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   face([lo[i],lo[j],hi[j],hi[i]],[.36,.27,.15],5);
   face([hi[i],hi[j],rim[j],rim[i]],[.49,.35,.17],5);
   face([rim[i],rim[j],[flame[0],y+5.9,z]],[.18,.10,.045],5);
  }
  for(const [radius,height,color] of [[.88,3.2,[1,.38,.065]],[.48,2.3,[1,.76,.21]]]){
   const base=ring(radius,6.05),mid=ring(radius*.63,7.35),tip=[flame[0]+side*.19,y+6.05+height,z+.14];
   for(let i=0;i<8;i++){
    const j=(i+1)%8;
    face([base[i],base[j],mid[j],mid[i]],color,6);face([mid[i],mid[j],tip],color,6);
   }
  }
 }
 for(const {start,end,style,seed} of JUNGLE_WOOD){
  if(!detailed&&style==='vine'&&seed<.69)continue;
  const color=style==='vine'?[.27,.36,.15]:[.30,.234,.14];
  const center=ring=>ring[0].map((_,k)=>ring.reduce((sum,p)=>sum+p[k],0)/ring.length);
  const ca=center(start),cb=center(end);
  for(let i=0;i<start.length;i++){
   const j=(i+1)%start.length,base=shade(color,.79+.23*seed+.08*Math.cos(i*2.7));
   const panels=detailed&&style!=='vine'?barkPanels(start[i],start[j],end[j],end[i],ca,cb,seed,i):[[start[i],start[j],end[j],end[i]]];
   for(let k=0;k<panels.length;k++)face(panels[k],shade(base,.94+.08*Math.sin(k*2.4+i+seed*8)),2,detailed&&style!=='vine'?(p,n)=>smoothTimberNormal(p,ca,cb,n):null);
  }
  if(style!=='vine'){face([...start].reverse(),color,2);face(end,color,2);}
 }
 function dome(p,rx,ry,rz,color,material,seed,sides=8){
  const ring=(level)=>Array.from({length:sides},(_,i)=>{
   const a=tau*i/sides+seed*3+(level===0?.34:0);
   const rough=.91+.115*Math.sin(i*3.9+seed*23)+.055*Math.cos(i*7.1+seed*15);
   const scale=level===0?.62:1;
   return [p[0]+rx*Math.cos(a)*rough*scale,p[1]+ry*(level===0?.53:-.07+Math.sin(i*2.9)*.13),p[2]+rz*Math.sin(a)*rough*scale];
  });
  const hi=ring(0),lo=ring(1);
  const top=[p[0]+rx*.13,p[1]+ry,p[2]],base=[p[0],p[1]-ry*.55,p[2]-rz*.075];
  const smooth=(q,n)=>{const a=[(q[0]-p[0])/rx,(q[1]-p[1])/ry,(q[2]-p[2])/rz],len=Math.hypot(...a)||1;return a.map((v,k)=>v/len*.77+n[k]*.23);};
  for(let i=0;i<sides;i++){
   const j=(i+1)%sides,c=shade(color,.93+.12*random());
   face([hi[j],hi[i],top],c,material,smooth);
   face([lo[j],lo[i],hi[i],hi[j]],c,material,smooth);
   face([lo[i],lo[j],base],shade(c,.84),material,smooth);
  }
 }
 function leaf(p,a,len,w,rise,color){
  const dx=Math.cos(a),dz=Math.sin(a);
  const center=[p[0]+dx*len*.52,p[1]+rise,p[2]+dz*len*.52];
  const left=[center[0]+dz*w,center[1]-.5,center[2]-dx*w];
  const right=[center[0]-dz*w,center[1]-.5,center[2]+dx*w];
  const tip=[p[0]+dx*len,p[1]+rise*.35,p[2]+dz*len];
  // Folded blades: a raised midrib, tapered shoulders and downturned tips.
  const shoulder=(side,t)=>[p[0]+dx*len*t+side*dz*w*.58,p[1]+rise*.65,p[2]+dz*len*t-side*dx*w*.58];
  face([p,shoulder(1,.26),center],shade(color,.95),3);
  face([shoulder(1,.26),left,center],color,3);
  face([left,tip,center],shade(color,1.03),3);
  face([p,center,shoulder(-1,.26)],shade(color,.84),3);
  face([shoulder(-1,.26),center,right],shade(color,.79),3);
  face([right,center,tip],shade(color,.86),3);
 }
 function frond(p,a,size,color){
  const dx=Math.cos(a),dz=Math.sin(a),tip=[p[0]+dx*size,p[1]+size*.13,p[2]+dz*size];
  const spine=t=>[p[0]+dx*t*size,p[1]+Math.sin(t*Math.PI*.85)*size*.36,p[2]+dz*t*size];
  for(let i=1;i<=5;i++){
   const t=i/6,root=spine(t),leaflet=size*(.35-.20*t);
   for(const side of [-1,1])leaf(root,a+side*1.04,leaflet,leaflet*.22,leaflet*.08,color);
  }
  face([spine(.70),tip,spine(.83).map((v,i)=>i===1?v+.5:v)],color,3);
 }
 // Thin terminal branches connect the visible lobes to the physical branch tips.
 function twig(a,b,r,color){
  const delta=sub(b,a),len=Math.hypot(...delta);if(len<.1)return;
  const axis=delta.map(v=>v/len),raw=cross(axis,Math.abs(axis[1])>.9?[0,0,1]:[0,1,0]),u=raw.map(v=>v/Math.hypot(...raw)),v=cross(axis,u);
  const ring=(p,r)=>Array.from({length:5},(_,i)=>p.map((x,k)=>x+r*(u[k]*Math.cos(i*tau/5)+v[k]*Math.sin(i*tau/5))));
  const A=ring(a,r),B=ring(b,r*.20);
  for(let i=0;i<5;i++)face([A[i],A[(i+1)%5],B[(i+1)%5],B[i]],color,2);
 }
 for(const {p,r,seed} of JUNGLE_CROWNS){
  const palette=green[Math.floor(seed*green.length)];
  const form=.85+.25*seed;
  dome(p,r*.88*form,r*(.35+.19*seed),r*.77/form,palette,7,seed,detailed?12:7);
  if(!detailed)continue;
  for(let i=0;i<6;i++){
   const angle=i*2.39996+seed*8;
   const dx=Math.cos(angle),dz=Math.sin(angle);
   const lobe=[p[0]+dx*r*(.48+.20*seed),p[1]+(random()-.3)*r*.64,p[2]+dz*r*.60];
   const size=r*(.28+random()*.29);
   const fork=[p[0]+dx*r*.28,p[1]+r*.07,p[2]+dz*r*.28];
   twig(p,fork,r*.036,[.28,.22,.13]);twig(fork,lobe,r*.026,[.30,.24,.14]);
   dome(lobe,size*.94,size*.57,size*.88,shade(palette,.86+random()*.29),7,random(),9);
   // Clusters of small folded blades around the canopy silhouette, rather than a few oversized flat leaves.
   for(let j=0;j<7;j++){
    const a=angle+(random()-.5)*3.6,k=size*(.35+random()*.38);
    const root=[lobe[0]+Math.cos(a)*size*.43,lobe[1]+(random()-.35)*size*.38,lobe[2]+Math.sin(a)*size*.43];
    leaf(root,a,k,k*.23,k*.30,shade(palette,.86+random()*.31));
   }
  }
  // Palm-like crowns on a subset of existing trees, with no new solid trunks.
  if(seed<.19)for(let i=0;i<7;i++)frond(p,i*tau/7+seed*9,r*(.58+.32*seed),palette);
 }
 // Leaves along existing non-solid vines and outer carved jambs.
 const botanic=jungleRandom(49281);
 if(detailed){
  for(const {start,end,style,seed} of JUNGLE_WOOD){
   if(style!=='vine'||seed<.22)continue;
   const center=ring=>ring[0].map((_,k)=>ring.reduce((s,p)=>s+p[k],0)/ring.length);
   const a=center(start),b=center(end);
   for(let j=1;j<=4;j++){
    const p=a.map((v,k)=>v+(b[k]-v)*j/5);
    const size=2.2+botanic()*3.6;
    leaf(p,botanic()*tau,size,size*.24,size*.18,green[j%green.length]);
   }
  }
  // Facade climbing foliage, confined to the solid outer jambs.
  for(const x of [-74,-33,33,74])for(let i=0;i<22;i++){
   const p=[x+(botanic()-.5)*4,-64+i*2.3,TEMPLE_Z+168.12];
   const size=1.6+botanic()*1.5;
   leaf(p,botanic()*tau,size,size*.28,.6,green[i%green.length]);
  }
 }
 if(detailed)for(let i=0;i<950;i++){
  const x=(random()-.5)*2700,z=(random()-.5)*2480;
  if(!jungleFloorDetailAllowed(x,z,jungleRiver,TEMPLE_Z,JUNGLE_STONE,16))continue;
  const p=[x,JUNGLE_FLOOR+.15,z];
  const size=4+random()*11,count=4+Math.floor(random()*4);
  for(let j=0;j<count;j++){
   const a=j*tau/count+random();
   leaf(p,a,size*(.74+random()*.58),size*.16,size*(.22+random()*.36),green[i%green.length]);
  }
 }
 if(detailed)for(const [x,z] of [[-45,402],[74,464],[-55,259],[62,192],[-136,245],[137,357],[-63,1],[72,41],
  [-380,343],[-184,566],[-331,425],[204,314],[226,193],[425,358],[364,-471],[-328,-310]]){
  for(let i=0;i<12;i++){
   const p=[x+(random()-.5)*53,JUNGLE_FLOOR+.15,z+(random()-.5)*57];
   const size=9+random()*15,palette=green[i%green.length];
   if(!jungleFloorDetailAllowed(p[0],p[2],jungleRiver,TEMPLE_Z,JUNGLE_STONE,size))continue;
   for(let j=0;j<5;j++)frond(p,j*tau/5+random(),size*(.74+random()*.4),palette);
  }
 }
 // Tiny fern and palm seedlings stay close to the floor; no extra flight obstacles.
 for(let i=0;i<(detailed?410:90);i++){
  const z=(botanic()-.5)*2200,x=(botanic()-.5)*2200;
  if(!jungleFloorDetailAllowed(x,z,jungleRiver,TEMPLE_Z,JUNGLE_STONE,16))continue;
  const p=[x,JUNGLE_FLOOR+.07,z],size=2.3+botanic()*3.2;
  for(let j=0;j<(detailed?5:3);j++)leaf(p,j*tau/5+botanic(),size,size*.18,size*.19,green[i%green.length]);
 }
 // Low buttress-root skirts attached to the existing tree bases. Limit their
 // length to the original trunk footprint, with no new obstacle geometry.
 const rootRandom=jungleRandom(14191);
 for(const {start,end,style} of JUNGLE_WOOD){
  if(style==='vine')continue;
  const center=ring=>ring[0].map((_,k)=>ring.reduce((sum,p)=>sum+p[k],0)/ring.length);
  const a=center(start),b=center(end);
  if(Math.abs(a[1]-JUNGLE_FLOOR)>.5||b[1]-a[1]<12)continue;
  const radius=Math.max(...start.map(q=>Math.hypot(q[0]-a[0],q[2]-a[2])));
  if(radius<2||!jungleFloorDetailAllowed(a[0],a[2],jungleRiver,TEMPLE_Z,JUNGLE_STONE,radius))continue;
  for(let j=0;j<(detailed?5:3);j++){
   const angle=j*tau/5+rootRandom()*.5,dx=Math.cos(angle),dz=Math.sin(angle);
   const p=[a[0]+dx*radius*.93,JUNGLE_FLOOR+.08,a[2]+dz*radius*.93];
   const q=[a[0]+dx*radius*.52,JUNGLE_FLOOR+radius*.65,a[2]+dz*radius*.52];
   const left=[a[0]+dx*radius*.56-dz*radius*.16,JUNGLE_FLOOR+.06,a[2]+dz*radius*.56+dx*radius*.16];
   const right=[a[0]+dx*radius*.56+dz*radius*.16,JUNGLE_FLOOR+.06,a[2]+dz*radius*.56-dx*radius*.16];
   face([p,q,left],[.24,.19,.11],2);face([p,right,q],[.29,.23,.14],2);
  }
 }
 // Low leaf litter and grass clusters stay beneath normal flight clearance.
 const litterRandom=jungleRandom(3817);
 for(let i=0;i<(detailed?820:210);i++){
  const x=(litterRandom()-.5)*2500,z=(litterRandom()-.5)*2300;
  if(!jungleFloorDetailAllowed(x,z,jungleRiver,TEMPLE_Z,JUNGLE_STONE))continue;
  const y=JUNGLE_FLOOR+.06;
  for(let j=0;j<3;j++){
   const a=litterRandom()*tau,dx=Math.cos(a),dz=Math.sin(a),l=1.8+litterRandom()*2.8,w=.28+litterRandom()*.26;
   const color=j===0?[.28,.24,.13]:green[i%green.length];
   face([[x-dz*w,y,z+dx*w],[x+dz*w,y,z-dx*w],[x+dx*l,y+.35+litterRandom()*.65,z+dz*l]],color,3);
  }
 }
 // Small fallen masonry chips around the outer ruin perimeter. Keep the
 // full temple/shrine footprint, river and main travel corridor clear.
 const debris=jungleRandom(98715);
 for(const [cx,cz,rx,rz] of [[0,TEMPLE_Z,190,185],[-455,85,116,94]]){
  for(let i=0;i<(detailed?90:22);i++){
   const a=debris()*tau,scale=1+debris()*.27,x=cx+Math.cos(a)*rx*scale,z=cz+Math.sin(a)*rz*scale;
   if(!jungleFloorDetailAllowed(x,z,jungleRiver,TEMPLE_Z,JUNGLE_STONE,8))continue;
   const w=.8+debris()*2.4,h=.12+debris()*.30,y=JUNGLE_FLOOR;
   const p=[[x-w,y,z-w*.6],[x+w,y,z-w*.5],[x+w*.7,y,z+w*.6],[x-w*.8,y,z+w*.4]],q=[x+w*.14,y+h,z-w*.07];
   for(let k=0;k<4;k++)face([p[(k+1)%4],p[k],q],[.36+debris()*.10,.34,.23],1);
  }
 }
 // Varied low riverside undergrowth, outside water and existing ruin footprints.
 // Separate deterministic seed: no movement of existing trees or geometry.
 const banks=jungleRandom(73511);
 for(let i=0;i<(detailed?120:36);i++){
  const z=-1060+banks()*2120,side=i%2?1:-1,x=jungleRiver(z)+side*(91+banks()*46);
  const size=4+banks()*7;
  if(!jungleFloorDetailAllowed(x,z,jungleRiver,TEMPLE_Z,JUNGLE_STONE,size))continue;
  const p=[x,JUNGLE_FLOOR+.10,z],palette=[.16+banks()*.08,.28+banks()*.10,.11+banks()*.06];
  for(let j=0;j<(detailed?5:3);j++)leaf(p,j*tau/5+banks(),size*(.7+banks()*.5),size*.22,size*.26,palette);
 }
 // Exterior relief is built once by jungleExterior; no overlapping cone generator.
 if(detailed)face([[-6600,JUNGLE_FLOOR,-6600],[-6600,JUNGLE_FLOOR,6600],[6600,JUNGLE_FLOOR,6600],[6600,JUNGLE_FLOOR,-6600]],[.33,.4,.21],0);
 // Permanent remote canopy meshes: the same new geometry in both renderers.
 for(const f of jungleExterior(JUNGLE_FLOOR)){
  // Both renderers now use the same explicitly clipped waterfall sheet.
  // Canvas subdivides the few water faces for smoother animated flow.
  if(detailed&&f.material===10)continue;
  if(!detailed&&f.material===8){for(const piece of waterfallCanvasFaces(f))face(piece.points,piece.color,piece.material);continue;}
  face(f.points,f.color,f.material,f.normals?p=>f.normals[f.points.indexOf(p)]:null);
 }
 return detailed?[...batches.values()]:faces;
}

export function createJungleGL(gl,program,precision){
 const load=(vert,frag,names)=>{
  const shader=program(vert.replaceAll('highp',precision),'precision '+precision+' float;\n'+frag.replaceAll('highp',precision));
  const uniforms=Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(shader,name)]));
  return {shader,uniforms};
 };
 const common=['uEye','uRight','uUp','uForward','uAspect','uFocal','uTime','uLow'];
 const sky=load(skyVert,skyFrag,[...common,'uCloudDetail']),ground=load(sceneVert,sceneFrag,[...common,'uDepth','uCanopyShadow','uWaterDetail']);
 const waterDetail=createHorizonTexture(gl,'water'),cloudDetail=createHorizonTexture(gl,'cloud');
 const mist=createWaterfallMistGL(gl,program,JUNGLE_FLOOR);
 // A small immutable light-space texture, generated once from real crown locations.
 const shadowTexture=gl.createTexture(),priorActive=gl.getParameter(gl.ACTIVE_TEXTURE);
 gl.activeTexture(gl.TEXTURE0);const priorTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
 gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,SHADOW_SIZE,SHADOW_SIZE,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,buildCanopyShadow(JUNGLE_CROWNS,JUNGLE_FLOOR));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.bindTexture(gl.TEXTURE_2D,priorTexture);gl.activeTexture(priorActive);
 const skyAttr=gl.getAttribLocation(sky.shader,'aCorner');
 const attrs=['aPoint','aNormal','aColor','aMaterial'].map(name=>gl.getAttribLocation(ground.shader,name));
 const backdrop=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,backdrop);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const batches=buildScene(true).map(({vertices,min,max,scenic})=>{
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const center=min.map((v,i)=>(v+max[i])*.5);
  return {buffer,count:vertices.length/10,center,radius:Math.hypot(...sub(max,center)),scenic};
 });
 return (time,depth,camera,quality,visible)=>{
  const bind=(pass)=>{
   gl.useProgram(pass.shader);
   const u=pass.uniforms;
   gl.uniform3fv(u.uEye,camera.eye);gl.uniform3fv(u.uRight,camera.right);
   gl.uniform3fv(u.uUp,camera.up);gl.uniform3fv(u.uForward,camera.forward);
   gl.uniform1f(u.uFocal,camera.focal);gl.uniform1f(u.uAspect,camera.aspect);gl.uniform1f(u.uTime,time);
   gl.uniform1i(u.uLow,quality<.8);
  };
  gl.enable(gl.DEPTH_TEST);
  bind(ground);
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);
  const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.activeTexture(gl.TEXTURE1);const oldDetail=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindTexture(gl.TEXTURE_2D,waterDetail);gl.uniform1i(ground.uniforms.uWaterDetail,1);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.uniform1i(ground.uniforms.uCanopyShadow,0);
  gl.uniform2fv(ground.uniforms.uDepth,depth);
  attrs.forEach(location=>gl.enableVertexAttribArray(location));
  for(const {buffer,count,center,radius,scenic} of batches){
   if(!scenic&&!visible(center,radius))continue;
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   attrs.forEach((location,i)=>gl.vertexAttribPointer(location,i===3?1:3,gl.FLOAT,false,40,i*12));
   gl.drawArrays(gl.TRIANGLES,0,count);
  }
  attrs.forEach(location=>gl.disableVertexAttribArray(location));
  gl.bindTexture(gl.TEXTURE_2D,oldTexture);
  gl.depthMask(false);
  gl.depthFunc(gl.LEQUAL);
  bind(sky);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,cloudDetail);gl.uniform1i(sky.uniforms.uCloudDetail,1);
  gl.bindBuffer(gl.ARRAY_BUFFER,backdrop);
  gl.enableVertexAttribArray(skyAttr);
  gl.vertexAttribPointer(skyAttr,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.disableVertexAttribArray(skyAttr);
  gl.bindTexture(gl.TEXTURE_2D,oldDetail);gl.activeTexture(active);
  gl.depthFunc(gl.LESS);
  gl.depthMask(true);
  mist(time,depth,camera,visible);
 };
}

export function createJungleCanvas(ctx,project,projectWall,fillWall){
 const faces=buildScene(false);
 const cloudRandom=jungleRandom(7136);
 const clouds=Array.from({length:31},()=>{
  const a=cloudRandom()*tau,r=1600+cloudRandom()*3500;
  return [Math.cos(a)*r,950+cloudRandom()*650+(Math.floor(cloudRandom()*3)*430),Math.sin(a)*r];
 });
 return ({eye,forward,width,height,time,drawHorizon})=>{
  const horizon=Math.max(0,Math.min(height,height*.5+forward[1]*height*.69));
  const sky=ctx.createLinearGradient(0,0,0,Math.max(1,horizon));
  sky.addColorStop(0,'#438bc1');sky.addColorStop(1,'#b9d1c6');
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  const solar=project(eye.map((v,i)=>v+sun[i]*6000));
  if(solar){
   const r=height*.19,halo=ctx.createRadialGradient(solar.x,solar.y,0,solar.x,solar.y,r);
   halo.addColorStop(0,'#fff6be');halo.addColorStop(.14,'#fff3c985');halo.addColorStop(1,'#fff3c900');
   ctx.fillStyle=halo;ctx.fillRect(solar.x-r,solar.y-r,r*2,r*2);
   ctx.fillStyle='#fffbda';ctx.beginPath();ctx.arc(solar.x,solar.y,r*.14,0,tau);ctx.fill();
  }
  for(const c of clouds){
   const p=project([c[0]+time*(.8+c[1]*.0006),c[1],c[2]-time*.22]);
   if(!p||p.z<500)continue;
   const r=350*height/p.z;
   if(p.x<-r*2||p.x>width+r*2||p.y<-r||p.y>height+r)continue;
   ctx.save();
   for(let i=0;i<4;i++){
    const x=p.x+r*(i-1.5)*.51,y=p.y+Math.sin(i*2)*r*.09;
    ctx.save();ctx.translate(x,y);ctx.scale(r*.66,r*(.19+.04*i));
    const g=ctx.createRadialGradient(0,-.17,.08,0,0,1);g.addColorStop(0,'rgba(255,251,238,.73)');g.addColorStop(.55,'rgba(224,233,229,.48)');g.addColorStop(1,'rgba(190,210,217,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
   }
   ctx.restore();
  }
  drawHorizon?.();
  drawJungleMountainMistCanvas(ctx,project,time,height);
  const ground=projectWall([[-6500,JUNGLE_FLOOR,-6500],[-6500,JUNGLE_FLOOR,6500],[6500,JUNGLE_FLOOR,6500],[6500,JUNGLE_FLOOR,-6500]]);
  if(ground)fillWall(ground,'#435139');
  for(let z=-2720;z<3370;z+=52){
   const y=JUNGLE_FLOOR+.03,a=jungleRiver(z),b=jungleRiver(z+52);
   const width=v=>52+35*Math.max(0,1-Math.abs(v+2660)/220);
   const wa=width(z),wb=width(z+52);
   const water=projectWall([[a-wa,y,z],[b-wb,y,z+52],[b+wb,y,z+52],[a+wa,y,z]]);
   if(water){
    const t=.5+.22*Math.sin(z*.021-time*.8)+.18*Math.sin(z*.073-time*1.3);
    const pool=Math.max(0,1-Math.abs(z+2660)/210);
    fillWall(water,'rgb('+[Math.round(20+t*13+pool*48),Math.round(62+t*22+pool*57),Math.round(64+t*20+pool*56)].join(',')+')');
    for(let i=0;i<3;i++){
     const ripple=z+8+i*14+Math.sin(time*.8+z*.033+i)*5,rx=jungleRiver(ripple);
     const offset=22*Math.sin(z*.17+i*2.7),span=8+10*(.5+.5*Math.sin(z*.09+i));
     const line=projectWall([[rx+offset-span,y+.015,ripple],[rx+offset+span,y+.015,ripple+3],[rx+offset+span,y+.015,ripple+4],[rx+offset-span,y+.015,ripple+1]]);
     if(line)fillWall(line,'rgba(195,225,222,'+(.12+pool*.30)+')');
    }
   }
  }
  const visible=[];
  for(const f of faces){
   const delta=sub(f.center,eye),depth=dot(delta,forward);
   if(f.material<3&&dot(f.n,delta)>0)continue;
   const points=projectWall(f.points);
   if(points)visible.push({f,points,depth:depth-([8,10].includes(f.material)?150:0),haze:f.material===4||f.material===8?Math.min(.70,Math.hypot(...delta)/7200):(f.material===2||f.material===3)&&Math.max(Math.abs(f.center[0]),Math.abs(f.center[2]))>1250?Math.min(.72,Math.hypot(...delta)/5900):Math.min(.83,Math.hypot(...delta)/4350)});
  }
  visible.sort((a,b)=>b.depth-a.depth);
  for(const {f,points,haze} of visible){
   const h=f.material===9||f.material===10?Math.min(.18,haze*.25):f.material===8?haze*.42:haze;
   const base=f.material===8?waterfallCanvasColor(f.center,time):f.fill;
   const rgb=base.map((v,i)=>Math.round(255*(v*(1-h)+[.69,.80,.71][i]*h)));
   fillWall(points,'rgb('+rgb.join(',')+')');
  }
  drawWaterfallMistCanvas(ctx,project,time,JUNGLE_FLOOR,height);
 };
}
