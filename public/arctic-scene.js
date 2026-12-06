import {createHorizonTexture,HORIZON_WATER_GLSL,HORIZON_CLOUD_GLSL,atmospherePreset} from './horizon-materials.js?v=1';
import {arcticExterior} from './scenic-terrain.js?v=8';
import {ARCTIC_EXTENT,ARCTIC_GRID_CELLS,ARCTIC_STRUCTURES,FJORD_BRIDGE,ICE_FLOES,ICE_TUNNELS,
  arcticBox,arcticCoast,arcticGridPoint,arcticHeight,arcticRandom,floePosition} from './arctic-map.js?v=2';
import {icePanels,orientedNormal,coastFoam} from './arctic-detail.js?v=3';
import {createArcticForest,forestShadow} from './arctic-forest.js?v=7';
import {readRock,uploadRGBA} from './arctic-assets.js?v=2';

const colors={
  snow:[.80,.90,.96], glacier:[.27,.64,.76], floe:[.42,.78,.85],
  deck:[.23,.32,.39], steel:[.31,.37,.43], footing:[.22,.35,.42],
  pine:[.10,.24,.24], wire:[.25,.25,.28], lamp:[1,.62,.23], water:[.10,.25,.35]
};
const SUN=[-.66,.20,-.73];
const HAZE=[.58,.69,.76];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const len=Math.hypot(...v);return v.map(x=>x/len);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const makeFace=(points,color,normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0]))))=>({points,color,normal});

function box(faces,min,max,material){
  const {faces:sides,normals}=arcticBox(min,max,material);
  sides.forEach((face,i)=>faces.push(makeFace(face,colors[material],normals[i])));
}

function beam(faces,a,b,r,color){
  const dir=unit(sub(b,a));
  const right=unit(cross(dir,Math.abs(dir[1])>.9?[0,0,1]:[0,1,0]));
  const up=cross(dir,right);
  const ring=p=>Array.from({length:4},(_,i)=>p.map((x,j)=>x+r*((i===0||i===3?1:-1)*right[j]+(i<2?1:-1)*up[j])));
  const start=ring(a),end=ring(b);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    faces.push(makeFace([start[i],start[j],end[j],end[i]],color));
  }
}

export function arcticSolidFaces(solid,detailed=true){
  return solid.faces.flatMap((points,i)=>{
    if(solid.hiddenFaces?.includes(i))return [];
    const normal=solid.normals[i];
    let color=colors[solid.material];
    if(solid.material==='floe'||solid.material==='glacier'){
      const snow=Math.max(0,normal[1])**2;
      color=mix(color,colors.snow,snow*.86);
      color=color.map(v=>v*(.90+.10*Math.sin(i*9.78+1.6)));
    }
    if(!detailed||!['floe','glacier'].includes(solid.material))return [makeFace(points,color,normal)];
    return icePanels(points,normal,solid.planes,i+.31).map((panel,j)=>makeFace(panel,color.map(v=>v*(.94+.10*(.5+.5*Math.sin(i*2.7+j*3.9)))),orientedNormal(panel,normal)));
  });
}

// The shore is partitioned on the exact physics triangles, not a second
// nearly coplanar ocean under the entire snow field.
export const FJORD_WATER_LEVEL=.18;
export function clipShore(points,above,level=FJORD_WATER_LEVEL){
 const out=[],inside=p=>above?p[1]>=level:p[1]<=level;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],ia=inside(a),ib=inside(b);
  if(ia)out.push([...a]);
  if(ia!==ib){const t=(level-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*t,level,a[2]+(b[2]-a[2])*t]);}
 }
 return out.filter((p,i)=>!i||p.some((v,k)=>Math.abs(v-out[i-1][k])>1e-8)).filter((p,i,a)=>i!==a.length-1||i===0||p.some((v,k)=>Math.abs(v-a[0][k])>1e-8));
}
function groundFaces(step,waterFaces=null){
  const faces=[];
  const rocks=[.29,.31,.34],blueIce=[.43,.64,.76];
  for(let iz=0;iz<ARCTIC_GRID_CELLS;iz+=step){
    for(let ix=0;ix<ARCTIC_GRID_CELLS;ix+=step){
      const a=arcticGridPoint(ix,iz),b=arcticGridPoint(ix+step,iz),
        c=arcticGridPoint(ix,iz+step),d=arcticGridPoint(ix+step,iz+step);
      for(const points of [[a,c,b],[b,c,d]]){
        if(waterFaces){const wet=clipShore(points,false);if(wet.length>=3&&!points.every(p=>p[1]>=FJORD_WATER_LEVEL))waterFaces.push(makeFace(wet.map(p=>[p[0],FJORD_WATER_LEVEL,p[2]]),colors.water,[0,1,0]));}
        if(points.every(p=>p[1]<=FJORD_WATER_LEVEL))continue;
        const dry=clipShore(points,true);if(dry.length<3)continue;
        const n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
        const [x,y,z]=points[0];
        const streak=.5+.5*Math.sin(z*.031+x*.043+Math.cos(z*.051));
        const base=mix(rocks,blueIce,streak*.65+.26);
        const windward=.5+.5*Math.sin(x*.014+z*.023);
        const coverage=Math.min(1,Math.max(0,(n[1]-.42)*2.12+y*.00055+windward*.16));
        faces.push(makeFace(dry,mix(base,colors.snow,coverage),n));
      }
    }
  }
  return faces;
}

function bridgeDetails(){
  const faces=[];
  const {minX,maxX,z,y,halfWidth,towers:[left,right]}=FJORD_BRIDGE;
  for(const side of [-1,1]){
    const rail=z+side*(halfWidth-1.6);
    box(faces,[minX,y+5,rail-1.4],[maxX,y+9.3,rail+1.4],'steel');
    box(faces,[minX,y+9.3,rail-1.4],[maxX,y+9.7,rail+1.4],'snow');
    const cable=x=>x<left?99+(x-minX)/(left-minX)*109:
      x>right?99+(maxX-x)/(maxX-right)*109:108+100*(x/right)**2;
    for(let x=minX;x<maxX;x+=17.125){
      const next=Math.min(x+17.125,maxX);
      beam(faces,[x,cable(x),rail],[next,cable(next),rail],.69,colors.wire);
      if(cable(x)>112)beam(faces,[x,cable(x),rail],[x,y+8,rail],.22,colors.wire);
    }
    for(let x=minX+12;x<maxX;x+=38){
      box(faces,[x-1.9,y+7,rail-side*.8-1],[x+1.9,y+9.1,rail-side*.8+1],'lamp');
      box(faces,[x-2.1,y-4,rail-side*1.6-1],[x+2.1,y-2.2,rail-side*1.6+1],'lamp');
    }
    for(const x of [left,right]){
      box(faces,[x-4,209,rail-3],[x+4,210,rail+3],'snow');
      box(faces,[x-1.6,210,rail-1.8],[x+1.6,212.7,rail+1.8],'lamp');
    }
  }
  const random=arcticRandom(8841);
  // Flush expansion joints, ploughed lanes and irregular snow on the deck edges.
  for(let x=minX+16;x<maxX;x+=24){
    box(faces,[x,y+5.025,z-.52],[x+11,y+5.067,z+.52],'snow');
    for(const side of [-1,1]){
      const zz=z+side*(halfWidth-3.8);
      const w=1.4+random()*3.2,l=5+random()*13;
      const a=[x-3,y+5.055,zz],b=[x+l,y+5.055,zz+side*w*.3];
      const c=[x+l-2,y+5.055,zz-side*w],d=[x-5,y+5.055,zz-side*w*.5];
      faces.push(makeFace(side===1?[a,b,c,d]:[d,c,b,a],mix(colors.snow,colors.glacier,.12+random()*.23),[0,1,0]));
      // Riveted splice plates on the existing side of the deck, no new flight obstacles.
      const rail=z+side*(halfWidth+.025);
      for(const dx of [-1.4,1.4]){
        const xx=x+dx;
        const pts=[[xx-.35,y-2.3,rail],[xx+.35,y-2.3,rail],[xx+.35,y-1.6,rail],[xx-.35,y-1.6,rail]];
        faces.push(makeFace(side>0?pts:pts.reverse(),[.49,.54,.57],[0,0,side]));
      }
    }
    const xx=x-7;
    faces.push(makeFace([[xx-.19,y+5.045,z+halfWidth-5],[xx+.19,y+5.045,z+halfWidth-5],[xx+.19,y+5.045,z-halfWidth+5],[xx-.19,y+5.045,z-halfWidth+5]],[.105,.16,.20],[0,1,0]));
  }
  return faces;
}

// Scenic extensions are outside the authoritative flight boundary. Both roads
// disappear into a recessed mountain tunnel instead of stopping at open water.
export const ARCTIC_PORTAL_X=ARCTIC_EXTENT+280, ARCTIC_ROAD_END=ARCTIC_EXTENT+448;
const smooth01=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function arcticRoadProfile(side,distance){
  const {minX,maxX,z,y,halfWidth}=FJORD_BRIDGE;
  const start=side<0?-minX:maxX;
  const d=Math.max(0,Math.min(ARCTIC_ROAD_END-start,distance));
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const u=ease(d/116);
  const x=side*(start+d),curve=Math.min(d,ARCTIC_EXTENT-start),center=z+3*Math.sin(curve*.014)*ease(curve/105);
  const width=halfWidth+(20-halfWidth)*ease(d/76);
  // 76 is the existing flattened bridge landing height in arctic-map.js.
  const elevation=(y+5)*(1-u)+76.16*u;
  return {x,z:center,y:elevation,halfWidth:width};
}

// Extend the snow field beneath the road, matching the original boundary at
// every grid sample. A gentle depression beneath the viaduct exposes its piers.
export function arcticScenicHeight(side,x,z){
  const d=Math.max(0,Math.abs(x)-ARCTIC_EXTENT), edge=arcticHeight(side*ARCTIC_EXTENT,z);
  const road=arcticRoadProfile(side,ARCTIC_EXTENT-Math.abs(FJORD_BRIDGE.minX));
  const lane=1-smooth01((Math.abs(z-road.z)-32)/92);
  const outer=48+17*Math.sin(z*.012+side)+13*Math.cos(z*.024+d*.012);
  const target=outer*(1-lane)+57*lane;
  const base=edge+(target-edge)*smooth01(d/100);
  // The road is unchanged; only the outermost decorative bank slopes to sea.
  return base+(-.85-base)*smooth01((d-784)/224);
}
// Smooth, render-only snow continuation at the north/south cut of the
// physical grid. The central navigable-looking sea stays open.
export function arcticSnowCapeHeight(x,z){
 const E=ARCTIC_EXTENT,side=x<0?-1:1,sign=z<0?-1:1,d=Math.max(0,Math.abs(z)-E);
 const edge=Math.abs(x)<=E?arcticHeight(x,sign*E):arcticScenicHeight(side,x,sign*E);
 const inland=Math.abs(x)-Math.abs(arcticCoast(sign*E,side));
 const lobe=460+310*(.5+.5*Math.sin(x*.006+sign*1.7))+210*(.5+.5*Math.cos(x*.012-side));
 const t=Math.min(1,d/lobe),fade=1-smooth01(t);
 const coast=smooth01((inland+90*Math.sin(d*.005+side)*Math.sin(Math.PI*t))/190);
 const mound=(7+10*Math.sin(x*.015+sign)*Math.cos(d*.021)+8*Math.cos(x*.033+d*.019))*Math.sin(Math.PI*t)*coast;
 return -.85+(edge+.85)*fade+mound*fade;
}
export function arcticSnowCapes(){
 const faces=[],E=ARCTIC_EXTENT,extent=2240,step=28;
 for(const sign of [-1,1])for(let x=-extent;x<extent;x+=step)for(let d=0;d<1008;d+=step){
  const point=(xx,dd)=>[xx,arcticSnowCapeHeight(xx,sign*(E+dd)),sign*(E+dd)];
  const a=point(x,d),b=point(x+step,d),c=point(x,d+step),e=point(x+step,d+step);
  for(const tri of [[a,c,b],[b,c,e]]){
   const points=sign>0?tri:tri.slice().reverse();
   // Do not turn the flat zero-height channel into a sheet of snow.
   if(points.every(p=>p[1]<=FJORD_WATER_LEVEL))continue;
   const dry=clipShore(points,true,FJORD_WATER_LEVEL);if(dry.length<3)continue;
   const n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
   faces.push(makeFace(dry,mix([.40,.56,.66],colors.snow,.51+.42*Math.max(0,n[1])),n));
  }
 }
 return faces;
}
export function arcticScenicBanks(){
  const faces=[];
  for(const side of [-1,1]){
    for(let d=0;d<1008;d+=28)for(let z=-ARCTIC_EXTENT;z<ARCTIC_EXTENT;z+=28){
      const point=(dd,zz)=>[side*(ARCTIC_EXTENT+dd),arcticScenicHeight(side,side*(ARCTIC_EXTENT+dd),zz),zz];
      const a=point(d,z),b=point(d+28,z),c=point(d,z+28),e=point(d+28,z+28);
      for(const tri of [[a,c,b],[b,c,e]]){
        const points=side>0?tri:tri.reverse(),n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
        faces.push(makeFace(points,mix([.40,.56,.66],colors.snow,.45+.48*Math.max(0,n[1])),n));
      }
    }
  }
  return faces;
}
export function arcticApproachRoad(){
  const faces=[],{minX,maxX}=FJORD_BRIDGE;
  const asphalt=[.11,.145,.177],edgePaint=[.83,.90,.96],snow=[.70,.80,.87];
  const modulo=(x,m)=>((x%m)+m)%m;
  for(const side of [-1,1]){
    const start=side<0?-minX:maxX,end=ARCTIC_ROAD_END-start;
    const stops=new Set([0,end]);
    for(let d=4;d<end;d+=4)stops.add(d);
    // Keep the bridge's 24-unit centerline rhythm, including dash endpoints.
    for(let x=-ARCTIC_ROAD_END;x<=ARCTIC_ROAD_END;x++){
      const d=x*side-start;
      if(d>0&&d<end&&(modulo(x-minX-16,24)===0||modulo(x-minX-16,24)===11))stops.add(d);
    }
    const distances=[...stops].sort((a,b)=>a-b);
    const point=(p,offset)=>[p.x,p.y,p.z+offset];
    const bands=p=>[-p.halfWidth,-p.halfWidth+2.7,-p.halfWidth+3.3,-.52,.52,p.halfWidth-3.3,p.halfWidth-2.7,p.halfWidth];
    for(let i=1;i<distances.length;i++){
      const a=arcticRoadProfile(side,distances[i-1]),b=arcticRoadProfile(side,distances[i]);
      const aa=bands(a),bb=bands(b),mid=(a.x+b.x)*.5;
      const dash=modulo(mid-minX-16,24)<11;
      const drift=.84+.16*Math.sin(mid*.12+side);
      const palette=[snow.map(v=>v*drift),edgePaint,asphalt,dash?edgePaint:asphalt,asphalt,edgePaint,snow.map(v=>v*drift)];
      for(let j=0;j<palette.length;j++){
        const points=[point(a,aa[j]),point(a,aa[j+1]),point(b,bb[j+1]),point(b,bb[j])];
        faces.push(makeFace(side>0?points:points.reverse(),palette[j]));
      }
      // Taper the snow-covered fill into the existing terrain, rather than
      // leaving a road ribbon visibly floating over the bridge approaches.
      for(const bank of [-1,1]){
        const q=point(a,bank*a.halfWidth),r=point(b,bank*b.halfWidth);
        // Inside the arena keep the original road embankment. The external
        // viaduct instead has a shallow deck fascia and actual support piers.
        const ground=p=>Math.abs(p[0])<=ARCTIC_EXTENT?arcticHeight(p[0],p[2]):
          Math.max(p[1]-3.2,arcticScenicHeight(side,p[0],p[2]));
        const gq=[q[0],Math.min(q[1]-.02,ground(q)),q[2]];
        const gr=[r[0],Math.min(r[1]-.02,ground(r)),r[2]];
        if(q[1]-gq[1]>.22||r[1]-gr[1]>.22){
          const wall=[q,r,gr,gq];
          faces.push(makeFace(side*bank<0?wall:wall.reverse(),[.53,.65,.73]));
        }
      }
    }
  }
  return faces;
}

// Open, faceted tunnel entrances built as rings, not painted black rectangles.
export function arcticRoadInfrastructure(){
  const support=[],mountain=[],interior=[];
  const {minX,maxX}=FJORD_BRIDGE;
  for(const side of [-1,1]){
    const start=side<0?-minX:maxX,at=x=>arcticRoadProfile(side,x-start);
    const pt=(x,y,z)=>[side*x,y,z];
    const slab=(x0,x1,y0,y1,z0,z1,material)=>box(support,[Math.min(side*x0,side*x1),y0,z0],[Math.max(side*x0,side*x1),y1,z1],material);
    const cable=[.25,.29,.34],concrete=[.37,.46,.53],inside=[.067,.088,.109];
    // Landward abutments and anchored trusses continue the main bridge.
    for(const x of [560,600,644]){
      const r=at(x),floor=arcticHeight(r.x,r.z);
      for(const bank of [-1,1]){
        const zz=r.z+bank*(r.halfWidth-2.8);
        if(r.y-floor>2)slab(x-3.5,x+3.5,floor-.5,r.y-.12,zz-2.6,zz+2.6,'footing');
      }
    }
    for(const bank of [-1,1]){
      const a=at(start),b=at(644);
      beam(support,pt(start,a.y+6.0,a.z+bank*(a.halfWidth-1.6)),pt(644,b.y+2.0,b.z+bank*(b.halfWidth-1.6)),.52,cable);
      for(let x=start;x<644;x+=12){
        const r=at(x),q=at(Math.min(644,x+12));
        beam(support,pt(x,r.y-.7,r.z+bank*(r.halfWidth-1.1)),pt(Math.min(644,x+12),q.y+1.6,q.z+bank*(q.halfWidth-1.1)),.27,colors.steel);
      }
    }
    // External suspended approach: reinforced piers, deck side girders and
    // continuous cable anchored directly into the concrete portal shoulders.
    const portal=at(ARCTIC_PORTAL_X),cz=portal.z,y=portal.y;
    for(const x of [40,144,232].map(d=>ARCTIC_EXTENT+d)){
      const r=at(x);
      for(const bank of [-1,1]){
        const zz=r.z+bank*(r.halfWidth-3);
        const floor=arcticScenicHeight(side,r.x,zz);
        slab(x-5,x+5,floor-.6,r.y-1.0,zz-4,zz+4,'footing');
        slab(x-3,x+3,r.y-1.0,r.y+27,zz-1.8,zz+1.8,'steel');
        slab(x-3.8,x+3.8,r.y+26,r.y+28,zz-2.6,zz+2.6,'snow');
      }
      slab(x-3,x+3,r.y-5,r.y-2,r.z-r.halfWidth,r.z+r.halfWidth,'steel');
    }
    for(const bank of [-1,1]){
      const nodes=[0,40,144,232,280].map(d=>ARCTIC_EXTENT+d);
      const cableY=x=>{
        for(let i=1;i<nodes.length;i++)if(x<=nodes[i]){
          const a=nodes[i-1],b=nodes[i],u=(x-a)/(b-a);
          const ha=i===1?7:27,hb=i===nodes.length-1?23:27;
          return at(x).y+ha+(hb-ha)*u- Math.min(12,(b-a)*.10)*4*u*(1-u);
        }
        return y+23;
      };
      for(let x=ARCTIC_EXTENT;x<ARCTIC_PORTAL_X;x+=8){
        const end=Math.min(x+8,ARCTIC_PORTAL_X),a=at(x),b=at(end),zz=a.z+bank*(a.halfWidth-3),z2=b.z+bank*(b.halfWidth-3);
        beam(support,pt(x,cableY(x),zz),pt(end,cableY(end),z2),.56,cable);
        beam(support,pt(x,a.y+2.2,zz),pt(end,b.y+2.2,z2),.28,colors.steel);
        if((x-ARCTIC_EXTENT)%16===0)beam(support,pt(x,a.y+2.2,zz),pt(x,cableY(x),zz),.17,cable);
        beam(support,pt(x,a.y-2.3,zz),pt(end,b.y-2.3,z2),.74,colors.steel);
      }
      slab(ARCTIC_PORTAL_X-3,ARCTIC_PORTAL_X+5,y-2,y+26,cz+bank*17-2.8,cz+bank*17+2.8,'footing');
    }
    // Clear aperture wider than the asphalt, with a genuine recessed lining.
    const inner=[[-22,0],[-22,17],[-16,29],[0,36],[16,29],[22,17],[22,0]];
    const outer=inner.map(([z,h])=>[z*1.25,h*1.15+3]);
    const ring=(x,profile)=>profile.map(([z,h])=>pt(x,y+h,cz+z));
    const a=ring(ARCTIC_PORTAL_X,inner),b=ring(ARCTIC_PORTAL_X,outer),c=ring(ARCTIC_PORTAL_X+12,inner),deep=ring(ARCTIC_ROAD_END,inner);
    // Outer mountain facade starts at the portal ring and slopes back into
    // irregular ridges. Its central opening remains entirely unobstructed.
    const shoulder=[[-205,-21],[-174,70],[-92,146],[5,191],[104,132],[193,68],[218,-21]];
    const rim=shoulder.map(([z,h],i)=>pt(ARCTIC_PORTAL_X+((i===0||i===6)?0:18),y+h,cz+z));
    const ridge=shoulder.map(([z,h],i)=>pt(ARCTIC_PORTAL_X+225,y+Math.max(-20,h*(.66+.16*Math.cos(i*2.7))),cz+z*1.24));
    for(let i=0;i<inner.length-1;i++){
      support.push(makeFace([a[i],a[i+1],b[i+1],b[i]],concrete,[-side,0,0]));
      const lining=[a[i],c[i],c[i+1],a[i+1]];
      const ln=unit(cross(sub(lining[1],lining[0]),sub(lining[2],lining[0])));
      support.push(makeFace(lining,concrete,dot(ln,[0,y+13-lining[0][1],cz-lining[0][2]])>=0?ln:ln.map(v=>-v)));
      const wall=[c[i],deep[i],deep[i+1],c[i+1]];
      const n=unit(cross(sub(wall[1],wall[0]),sub(wall[2],wall[0])));
      const toward=[0,y+13-wall[0][1],cz-wall[0][2]];
      interior.push(makeFace(wall,inside,dot(n,toward)>=0?n:n.map(v=>-v)));
      const rock=mix([.43,.57,.67],colors.snow,.38+.15*Math.sin(i*2.4));
      for(const tri of [[b[i],rim[i],rim[i+1]],[b[i],rim[i+1],b[i+1]]]){
        const n=unit(cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])));
        mountain.push(makeFace(tri,rock,n[0]*side<0?n:n.map(v=>-v)));
      }
      for(const tri of [[rim[i],ridge[i],ridge[i+1]],[rim[i],ridge[i+1],rim[i+1]]]){
        const n=unit(cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])));
        mountain.push(makeFace(tri,rock,n[1]>=0?n:n.map(v=>-v)));
      }
    }
    // A dark recessed end is hidden by the 168-unit tunnel; no black plane
    // across the entrance itself. Lamps illuminate the inner walls.
    interior.push(makeFace(deep,[.025,.035,.048],[-side,0,0]));
    for(let x=ARCTIC_PORTAL_X+16;x<ARCTIC_ROAD_END-20;x+=26){
      for(const bank of [-1,1]){
        const z=cz+bank*20.8;
        const light=[pt(x-1.9,y+13,z),pt(x+1.9,y+13,z),pt(x+1.9,y+14.2,z),pt(x-1.9,y+14.2,z)];
        support.push(makeFace(light,[.95,.87,.69],[0,0,-bank]));
      }
    }
  }
  return {support,mountain,interior};
}

function tunnelDetails(){
  const faces=[],random=arcticRandom(3401);
  for(const a of ICE_TUNNELS){
    for(let z=a.z0+5;z<a.z1;z+=19){
      for(const side of [-1,1]){
        const x=a.x+side*(a.width+2);
        box(faces,[x-1.5,a.floor+8,z-1.8],[x+1.5,a.floor+12,z+1.8],'footing');
        box(faces,[x-1.5,a.floor+12,z-1.7],[x+1.5,a.floor+13,z+1.7],'lamp');
      }
    }
    for(const z of [a.z0+.2,a.z1-.2]){
      for(let i=0;i<15;i++){
        const x=a.x+(random()-.5)*a.width*1.28;
        const y=a.floor+a.height*(1-.37*(Math.abs(x-a.x)/a.width)**1.2)+2;
        const tip=[x+.4,y-4-random()*10,z],r=.75+random()*1.25;
        const p=[x-r,y,z-.8],q=[x+r,y,z-.8],j=[x,y,z+.9];
        for(const [u,v] of [[p,q],[q,j],[j,p]])faces.push(makeFace([u,v,tip],colors.glacier));
      }
    }
  }
  return faces;
}

// Fixed irregular woodland across the original banks and snowy extensions.
export function arcticForestGround(x,z){
 const E=ARCTIC_EXTENT;
 if(Math.abs(x)>E+760||Math.abs(z)>E+760)return null;
 if(Math.abs(z)>E)return arcticSnowCapeHeight(x,z);
 if(Math.abs(x)>E)return arcticScenicHeight(x<0?-1:1,x,z);
 return arcticHeight(x,z);
}
export function arcticForestLayout(){
 const random=arcticRandom(1297),candidates=[];
 for(const side of [-1,1])for(let i=0;i<24;i++)for(let j=0;j<68;j++){
  const z=-1780+j*54+(random()-.5)*51,x=side*(330+i*65+(random()-.5)*62);
  const inland=(x-arcticCoast(z,side))*side,y=arcticForestGround(x,z);
  if(y===null||y<7||y>142||inland<18||Math.abs(z-FJORD_BRIDGE.z)<65)continue;
  if(ICE_TUNNELS.some(a=>Math.abs(x-a.x)<a.width+40&&z>a.z0-42&&z<a.z1+42))continue;
  if(ARCTIC_STRUCTURES.some(s=>s.material==='glacier'&&x>s.min[0]-14&&x<s.max[0]+14&&z>s.min[2]-14&&z<s.max[2]+14))continue;
  const neighbors=[[x+12,z],[x-12,z],[x,z+12],[x,z-12]].map(([a,b])=>arcticForestGround(a,b));
  if(neighbors.some(v=>v===null||v<4||Math.abs(v-y)>11))continue;
  const grove=.5+.25*Math.sin(x*.019+z*.007)+.20*Math.cos(z*.014-x*.009);
  const coast=smooth01(inland/100),slope=1-smooth01((y-60)/85);
  if(random()>(.25+.60*grove)*coast*(.45+.55*slope))continue;
  const h=(8+random()**1.25*23)*(.86+.18*grove),angle=random()*Math.PI*2;
  candidates.push({pos:[x,y-.3,z],h,angle,species:Math.sin(x*.021+z*.017+angle)>.12?'pine':'spruce',priority:random()});
 }
 const existing=candidates.sort((a,b)=>a.priority-b.priority).slice(0,850).map(({priority,...tree})=>tree);
 // Infill only on the playable banks. Preserve the original woodland,
 // including all distant trees, and never adapt density to the camera.
 const infill=arcticRandom(271829),extra=[];
 for(const side of [-1,1]){
  const bank=[];
  for(let j=0;j<68;j++)for(let i=0;i<9;i++){
   const z=-1130+j*33+(infill()-.5)*27;
   const inland=34+i*29+(infill()-.5)*24;
   const x=arcticCoast(z,side)+side*inland,y=arcticForestGround(x,z);
   if(Math.abs(x)>ARCTIC_EXTENT-35||Math.abs(z)>ARCTIC_EXTENT-35||y===null||y<7||y>102||inland<25||Math.abs(z-FJORD_BRIDGE.z)<75)continue;
   if(ICE_TUNNELS.some(a=>Math.abs(x-a.x)<a.width+48&&z>a.z0-52&&z<a.z1+52))continue;
   if(ARCTIC_STRUCTURES.some(s=>x>s.min[0]-18&&x<s.max[0]+18&&z>s.min[2]-18&&z<s.max[2]+18))continue;
   const neighbors=[[x+9,z],[x-9,z],[x,z+9],[x,z-9]].map(([a,b])=>arcticForestGround(a,b));
   if(neighbors.some(v=>v===null||v<4||Math.abs(v-y)>7))continue;
   const grove=.5+.24*Math.sin(z*.019+side*2.7)+.22*Math.cos(x*.033-z*.012);
   if(infill()>.42+.46*grove)continue;
   const h=(12+infill()**.85*23)*(.92+.14*grove),angle=infill()*Math.PI*2;
   bank.push({pos:[x,y-.3,z],h,angle,species:infill()<.72?'spruce':'pine',priority:infill()});
  }
  let count=0;
  for(const {priority,...tree} of bank.sort((a,b)=>a.priority-b.priority)){
   if(count>=120)break;
   const [x,,z]=tree.pos;
   if([...existing,...extra].some(t=>Math.hypot(t.pos[0]-x,t.pos[2]-z)<Math.max(11,(tree.h+t.h)*.24)))continue;
   extra.push(tree);count++;
  }
 }
 return [...existing,...extra];
}
function trees(){
  const faces=[],coarse=[],instances=[],random=arcticRandom(9137);
  for(const tree of arcticForestLayout()){
        const {pos:[x,base,z],h,angle}=tree,y=base+.3,spread=h*(.20+random()*.16);
        instances.push(tree);
        // Dark trunk visible below the irregular snow-laden branch tiers.
        beam(faces,[x,y,z],[x+Math.cos(angle)*h*.025,y+h*.68,z+Math.sin(angle)*h*.025],h*.024,[.19,.15,.12]);
        const color=colors.pine.map(c=>c*(.77+random()*.46));
        const tip=[x+Math.cos(angle)*h*.06,y+h,z+Math.sin(angle)*h*.06];
        for(const [i,t] of [.15,.34,.52,.67].entries()){
          const r=spread*(1-t)*1.25,baseY=y+h*t;
          const apex=i===3?tip:[x+(tip[0]-x)*t,baseY+h*.41,z+(tip[2]-z)*t];
          const ring=Array.from({length:10},(_,j)=>{
            const theta=angle+j*Math.PI/5,rr=r*(.70+random()*.40);
            return [x+Math.cos(theta)*rr,baseY+random()*h*.045,z+Math.sin(theta)*rr];
          });
          for(let j=0;j<ring.length;j++){
            const a=ring[j],b=ring[(j+1)%ring.length];
            const c=mix(apex,a,.72),d=mix(apex,b,.72);
            faces.push(makeFace([b,a,c,d],color),makeFace([d,c,apex],mix(color,colors.snow,.66+random()*.29)));
            if(i%2===0&&j%2===0){
              const next=ring[(j+2)%ring.length];
              coarse.push(makeFace([next,a,i?tip:apex],mix(color,colors.snow,.5)));
            }
          }
        }
  }
  return {faces,coarse,instances};
}

function brokenIce(){
  const random=arcticRandom(37);
  return [-1,1].map(side=>{
    const faces=[];
    for(let i=0;i<136;i++){
      const z=(random()-.5)*1900;
      const x=arcticCoast(z,side)-side*(20+random()**1.55*167);
      if(Math.abs(z-FJORD_BRIDGE.z)<35||arcticHeight(x,z)>.25)continue;
      const radius=1.2+random()**2*12,angle=random()*6.28,y=.48+random()*.40;
      if(arcticHeight(x,z)>.02||[-1,1].some(k=>arcticHeight(x+k*(radius+6),z)>.02||arcticHeight(x,z+k*(radius+7))>.02))continue;
      const points=Array.from({length:6},(_,j)=>{
        const theta=angle+j*Math.PI/3,r=radius*(.66+random()*.33);
        return [x+Math.cos(theta)*r,y,z+Math.sin(theta)*r*.69];
      });
      const tint=mix(colors.floe,colors.snow,.32+random()*.61);
      faces.push(makeFace(points,tint,[0,1,0]));
      // Thin visible fractured edges, under the snow cap.
      for(let j=0;j<points.length;j++){
       const a=points[j],b=points[(j+1)%points.length],q=[a[0],-.08,a[2]],r=[b[0],-.08,b[2]];
       faces.push(makeFace([a,q,r,b],mix(tint,[.26,.48,.56],.55)));
      }
    }
    return {faces,side};
  });
}

function packDrift(side,t){
  return [side*Math.sin(t*.078)*3.4,0,Math.sin(t*.104+side)*5.5];
}

let scene;
export function arcticScene(){
  if(scene)return scene;
  const forest=trees();
  const waterMesh=[],land=groundFaces(1,waterMesh),coarse=land,infra=arcticRoadInfrastructure(), horizon=[...arcticScenicBanks(),...arcticSnowCapes(),...infra.mountain];
  const remoteForest=[];
  for(const f of arcticExterior())(f.material===24?remoteForest:horizon).push(makeFace(f.points,f.color));
  const ice=[],iceCoarse=[],bridge=[];
  for(const solid of ARCTIC_STRUCTURES){
    (solid.material==='glacier'?ice:bridge).push(...arcticSolidFaces(solid));
    if(solid.material==='glacier')iceCoarse.push(...arcticSolidFaces(solid,false));
  }
  const water=[makeFace([[-13200,-.03,-13200],[-13200,-.03,13200],[13200,-.03,13200],[13200,-.03,-13200]],colors.water)];
  // Outside the physical grid the scenic mountains are drawn over a lower ocean.
  const E=ARCTIC_EXTENT,O=13200;
  for(const [x0,x1,z0,z1] of [[-O,-E,-O,O],[E,O,-O,O],[-E,E,-O,-E],[-E,E,E,O]])waterMesh.push(makeFace([[x0,-.55,z0],[x0,-.55,z1],[x1,-.55,z1],[x1,-.55,z0]],colors.water,[0,1,0]));
  scene={water,waterMesh,horizon,remoteForest,land,coarse,ice,iceCoarse,road:arcticApproachRoad(),roadSupport:infra.support,roadInterior:infra.interior,pack:brokenIce(),bridge:[...bridge,...bridgeDetails()],markers:tunnelDetails(),
    forest:forest.faces,forestCoarse:forest.coarse,treeInstances:forest.instances,
    floes:ICE_FLOES.map(floe=>({floe,faces:arcticSolidFaces(floe.shape),coarse:arcticSolidFaces(floe.shape,false)}))};
  return scene;
}

export function arcticVertices(faces,smoothNormals=false){
  const data=[],normals=new Map(),key=p=>p.map(v=>v.toFixed(4)).join(',');
  if(smoothNormals)for(const {points,normal} of faces)for(const p of points){const k=key(p);if(!normals.has(k))normals.set(k,[]);normals.get(k).push(normal);}
  const smooth=(p,n)=>{if(!smoothNormals)return n;const list=normals.get(key(p)).filter(q=>dot(n,q)>.48);return unit(n.map((v,k)=>v+list.reduce((s,q)=>s+q[k],0)));};
  for(const {points,color,normal} of faces){
    for(let j=1;j<points.length-1;j++){
      for(const p of [points[0],points[j],points[j+1]])data.push(...p,...smooth(p,normal),...color);
    }
  }
  return data;
}

// Separate surfaces keep water and ice lighting independent of ship materials.
export const ARCTIC_SURFACE_GLSL=`
${HORIZON_WATER_GLSL}
vec3 fjordHaze(vec3 direction) {
 float sun=max(0.,dot(direction,normalize(vec3(-.66,.20,-.73))));
 return mix(vec3(.54,.67,.76),vec3(.85,.76,.70),pow(sun,5.)*.72);
}
vec3 fjordSurface(vec3 c,vec3 p,vec3 local,vec3 normal,vec3 view,float kind,float t,float detailMode) {
 vec3 sun=normalize(vec3(-.66,.20,-.73));
 float diffuse=max(0.,dot(normal,sun));
 float fresnel=pow(1.-abs(dot(normal,view)),3.);
 if(kind==21.) {
  // World-space, crossing swell and shorter wind ripples; no new geometry.
  float a=dot(p.xz,vec2(.064,.094))+t*1.02;
  float b=dot(p.xz,vec2(-.112,.045))-t*1.34;
  float d=dot(p.xz,vec2(.31,-.27))+t*1.88;
  float e=dot(p.xz,vec2(-.51,-.39))-t*2.73;
  float dist=length((p-uEye)*.001);
  float fade=1.-smoothstep(.20,1.10,dist);
  float micro=1.-smoothstep(.10,.62,dist);
  float wind=sin(dot(p.xz,vec2(.87,.64))+t*3.1+sin(a)*.8);
  vec3 wave=normalize(vec3(cos(a)*.092-cos(b)*.061+(cos(d)*.046+cos(e)*.023)*fade+wind*.018*micro,1.,cos(a)*.076+sin(b)*.081+(cos(d)*.039-sin(e)*.025)*fade+wind*.024*micro));
  // Original mipmapped normal detail and two independently moving DuDv layers.
  if(micro>0.){
   vec2 slope=horizonWaterSlope(p.xz,t,micro);
   wave=normalize(wave+vec3(slope.x,0.,slope.y));
  }
  float reflectance=.035+.90*pow(1.-clamp(dot(view,wave),0.,1.),5.);
  vec3 reflected=reflect(-view,wave);
  float highlight=max(0.,dot(reflect(-sun,wave),view));
  float glint=pow(highlight,58.);
  float broad=pow(highlight,12.);
  float side=p.x<0.?-1.:1.;
  float shore=361.+43.*sin(p.z*.006+side*1.35)+26.*cos(p.z*.012-side);
  shore+=side*(36.*sin(p.z*.004)+20.*sin(p.z*.009+.8));
  float coastal=shore-abs(p.x);
  float innerSea=1.-smoothstep(1220.,1500.,abs(p.z));
  float shelf=(1.-smoothstep(0.,105.,abs(coastal)))*innerSea;
  float waterVariation=n(vec3(p.x*.018,p.z*.018,1.));
  vec3 deep=mix(vec3(.029,.115,.184),vec3(.055,.185,.247),waterVariation);
  deep=mix(deep,vec3(.13,.33,.36),shelf*.83);
  vec3 sky=mix(fjordHaze(reflected),vec3(.18,.34,.49),smoothstep(.05,.75,reflected.y));
  // Approximate dark mountain silhouettes in the reflected environment.
  float az=atan(reflected.z,reflected.x);
  float ridge=.11+.06*sin(az*5.)+.035*sin(az*13.+1.2);
  float mountain=(1.-smoothstep(ridge-.025,ridge+.025,reflected.y))*smoothstep(.36,.83,abs(reflected.x));
  sky=mix(sky,vec3(.17,.27,.34),mountain*.78);
  c=mix(deep,sky,reflectance);
  // Broken silver highlights, anchored to the moving surface.
  float silver=pow(clamp(.5+.5*dot(wave.xz,vec2(4.,3.)),0.,1.),4.);
  c+=vec3(.67,.83,.94)*(glint*.34+broad*.065+silver*micro*.085);
  float bank=(1.-smoothstep(3.,27.,abs(coastal)))*innerSea;
  float shoreWave=.5+.5*sin(coastal*.23-t*.87+sin(p.z*.034)*1.5);
  float foam=bank*smoothstep(.39,.87,n(vec3(p.x*.09,p.z*.065-t*.12,2.))+sin(a+b)*.08)*mix(.55,.38+.62*shoreWave,fade);
  float crest=.5+.25*sin(a)+.25*sin(b);
  float cap=smoothstep(.86,.99,crest)*fade*smoothstep(.45,.76,waterVariation);
  c=mix(c,vec3(.73,.83,.87),clamp(foam*.48+cap*.22,0.,1.));
 } else if(kind==22.) {
  float detail=n(vec3(p.x*.081,p.y*.16,p.z*.083));
  float drift=fb(vec3(p.x*.022,p.y*.041,p.z*.035));
  float wind=fb(p*vec3(.034,.12,.17));
  float snow=smoothstep(.43,.88,normal.y+(drift-.5)*.39+clamp(p.y*.00023,0.,.09));
  float rock=(1.-snow)*(.68+.32*smoothstep(.35,.76,fb(p*vec3(.075,.035,.067))));
  float rockDiffuse=diffuse;
  vec3 stone=mix(vec3(.13,.17,.22),vec3(.43,.44,.45),detail);
  if(uRockReady>.5){
   vec3 w=pow(abs(normal),vec3(4.));w/=max(.001,w.x+w.y+w.z);
   vec3 q=p*.075;
   vec3 granite=texture2D(uRock,q.yz).rgb*w.x+texture2D(uRock,q.xz).rgb*w.y+texture2D(uRock,q.xy).rgb*w.z;
   stone=mix(stone,granite*vec3(.76,.83,.91),.73);
   if(rock>.25){
    vec3 gx=texture2D(uRockNormal,q.yz).rgb*2.-1.,gy=texture2D(uRockNormal,q.xz).rgb*2.-1.,gz=texture2D(uRockNormal,q.xy).rgb*2.-1.;
    vec3 bump=vec3(0.,gx.x,gx.y)*w.x+vec3(gy.x,0.,gy.y)*w.y+vec3(gz.x,gz.y,0.)*w.z;
    rockDiffuse=max(0.,dot(normalize(normal+bump*.34),sun));
   }
  }
  c=mix(c,stone*(.64+.44*rockDiffuse),rock*.92);
  float powder=smoothstep(.35,.76,wind)*snow;
  vec3 snowLight=mix(vec3(.43,.57,.70),vec3(.95,.96,.98),.35+.65*diffuse);
  float erosion=fb(p*vec3(.013,.029,.018));
  c=mix(c,c*vec3(.72,.79,.87),smoothstep(.51,.82,erosion)*snow*.28);
  c=mix(c*(.77+.22*diffuse+.17*drift),snowLight,powder*.76);
  // Snow is a matte, world-space material: no distance fades, camera
  // highlights or quality-dependent snow layers. Broad irregular drifts
  // preserve the same pattern while flying over them without fine aliasing.
  float sastrugi=sin(p.x*.105+p.z*.041+wind*4.);
  float crust=n(p*vec3(.17,.08,.14))-.5;
  c*=1.+(sastrugi*.035+crust*.045)*powder;
  c+=vec3(.032,.043,.054)*diffuse*snow;
  vec2 uv=p.xz/${ARCTIC_EXTENT*2}.0+.5;
  float shadowEdge=smoothstep(0.,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  c*=1.-texture2D(uTreeShadow,clamp(uv,0.,1.)).r*shadowEdge*.68;
 } else if(kind==23.) {
  float variation=n(local*vec3(.052,.126,.055));
  float layers=local.y*.29+local.x*.019+local.z*.013+variation*2.7;
  float band=.5+.5*sin(layers);
  float compressed=smoothstep(.72,.96,band);
  float shard=detailMode>0.?fb(local*vec3(.25,.025,.27)):n(local*vec3(.25,.025,.27));
  float vein=1.-smoothstep(.009,.052,abs(shard+.13*variation-.51));
  float snow=smoothstep(.43,.92,normal.y+variation*.13);
  float ice=1.-snow;
  vec3 blue=mix(vec3(.045,.22,.35),vec3(.43,.72,.81),variation);
  blue=mix(blue,vec3(.71,.83,.88),compressed*.42);
  float fissure=(1.-smoothstep(.009,.039,abs(n(local*vec3(.12,.035,.12))-.49)))*ice;
  float crossCrack=(1.-smoothstep(.006,.025,abs(n(local*vec3(.045,.23,.055))-.51)))*ice;
  float iceNear=1.-smoothstep(.06,.48,length((p-uEye)*.001));
  float fineCrack=detailMode>0.?(1.-smoothstep(.014,.055,abs(n(local*vec3(.20,.052,.19))-.5)))*ice*iceNear:0.;
  blue*=1.-fissure*.36-crossCrack*.13-fineCrack*.10;
  blue+=vec3(.13,.21,.23)*compressed*ice*.17;
  float scatter=pow(max(0.,dot(-normal,sun)),2.)*.18;
  blue+=vec3(.12,.42,.54)*scatter+vec3(.48,.80,.91)*vein*.13;
  vec3 snowCap=mix(vec3(.54,.69,.79),vec3(.92,.95,.97),.45+.55*diffuse);
  c=mix(blue*(.69+.38*diffuse),snowCap,snow);
  float gloss=pow(max(0.,dot(reflect(-sun,normal),view)),22.);
  c+=vec3(.51,.76,.87)*(fresnel*.10+gloss*.12)*ice;
  float tunnelLight=0.;
  tunnelLight=max(tunnelLight,(1.-smoothstep(8.,24.,abs(abs(p.x-(-486.))-68.)))*(1.-smoothstep(9.,25.,abs(p.y-48.)))*smoothstep(-662.,-655.,p.z)*(1.-smoothstep(-403.,-396.,p.z))*pow(max(0.,cos((p.z-(-655.))*.33069)),6.));
  tunnelLight=max(tunnelLight,(1.-smoothstep(8.,24.,abs(abs(p.x-(480.))-64.)))*(1.-smoothstep(9.,25.,abs(p.y-55.)))*smoothstep(264.,271.,p.z)*(1.-smoothstep(495.,502.,p.z))*pow(max(0.,cos((p.z-(271.))*.33069)),6.));
  c+=vec3(.29,.19,.09)*tunnelLight*.44;
 } else if(kind==27.) {
  float tunnelGrain=n(p*vec3(.16,.44,.28));
  float seam=1.-smoothstep(.025,.075,abs(fract(p.x/13.)-.5));
  float lampPool=pow(max(0.,cos((abs(p.x)-1528.)*.24166)),7.);
  c*=.64+.24*tunnelGrain+.12*diffuse-seam*.16;
  c+=vec3(.28,.22,.13)*lampPool*.26;
  return c;
 } else if(kind==26.) {
  float grain=n(p*vec3(.70,.40,.70));
  float slush=fb(p*vec3(.08,.14,.21));
  float marking=smoothstep(.48,.82,c.r);
  float roadIce=smoothstep(.51,.82,slush)*(1.-marking);
  c*=.81+.22*diffuse+.15*grain;
  c=mix(c,vec3(.23,.33,.41),roadIce*.46);
  c+=vec3(.11,.18,.23)*fresnel*roadIce*.39;
 } else if(kind==25.) {
  float speck=n(p*.37);
  float frost=fb(p*vec3(.075,.21,.095));
  float snow=smoothstep(.62,.85,c.b)*smoothstep(.58,.85,c.g);
  float lamp=smoothstep(.75,.95,c.r)*(1.-smoothstep(.70,.84,c.g));
  float coat=smoothstep(.49,.76,frost)*(.22+.78*max(normal.y,0.));
  float spec=pow(max(0.,dot(normal,normalize(sun+view))),28.);
  float weld=1.-smoothstep(.022,.065,abs(fract(p.x/24.)-.5));
  float streak=smoothstep(.52,.80,n(p*vec3(.12,.027,.12)));
  c*=.77+.30*diffuse+.10*speck-weld*.09*(1.-snow);
  c=mix(c,vec3(.37,.28,.22),streak*.12*(1.-snow)*(1.-lamp));
  c=mix(c,vec3(.63,.76,.83),coat*.43*(1.-lamp));
  c+=vec3(.18,.24,.31)*(fresnel*.26+spec*.22)*(1.-snow)*(1.-lamp);
  c=mix(c,vec3(1.,.61,.23),lamp*.92);
 } else {
  float speck=n(p*.37);
  c*=.74+.28*diffuse+.11*speck;
  c+=vec3(.055,.078,.096)*fresnel*.20;
  if(c.r>.78&&c.g<c.r*.78)c*=1.33;
 }
 float distanceToEye=length((p-uEye)*.001);
 float lowMist=exp(-max(0.,p.y)*.009);
 float fog=1.-exp(-distanceToEye*(kind==21.?.44:.29)-distanceToEye*lowMist*.32);
 // Keep snow and terrain color unchanged throughout nearby flight; only
 // distant scenery beyond the main valley receives atmospheric haze.
 if(kind==22.)fog*=smoothstep(1.7,3.8,distanceToEye);
 return mix(c,fjordHaze(-view),fog*.91);
}
`;

export const ARCTIC_SKY_VERTEX=`
attribute vec2 aPos;
varying mediump vec2 vScreen;
void main(){vScreen=aPos;gl_Position=vec4(aPos,1.,1.);}
`;

export function arcticSkyFragment(precision){
  return `
precision ${precision} float;
varying mediump vec2 vScreen;
uniform vec3 uRight,uUp,uForward;
uniform ${precision} vec3 uEye;
uniform float uAspect,uFocal,uTime,uCloudTime;
${HORIZON_CLOUD_GLSL}
float hashSky(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
// Periodic longitude lattice: the last cell interpolates into the first.
float noiseSky(vec2 p,float period){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float x0=mod(i.x,period),x1=mod(i.x+1.,period);
 return mix(mix(hashSky(vec2(x0,i.y)),hashSky(vec2(x1,i.y)),f.x),
            mix(hashSky(vec2(x0,i.y+1.)),hashSky(vec2(x1,i.y+1.)),f.x),f.y);
}
void main(){
 vec3 d=normalize(uForward+(uRight*vScreen.x*uAspect+uUp*vScreen.y)/uFocal);
 vec3 sun=normalize(vec3(-.66,.20,-.73));
 float solar=max(0.,dot(sun,d));
 float sky=smoothstep(-.06,.70,d.y);
 vec3 horizon=mix(vec3(.54,.67,.76),vec3(.85,.76,.70),pow(solar,5.)*.72);
 vec3 color=mix(horizon,vec3(.105,.205,.35),sky);
 color=mix(color,vec3(.28,.44,.55),smoothstep(.0,.44,-d.y));
 // Every angular noise octave spans an integer number of cells per turn.
 // No discontinuity at atan's +/- PI branch, at any yaw/pitch/roll.
 float angle=atan(d.x,-d.z);
 float longitude=angle/6.283185307;
 vec2 cloud=vec2(longitude*50.+uTime*.009,d.y*27.);
 vec2 cloudFine=vec2(longitude*135.+uTime*.0243,d.y*72.9);
 float cloudDensity=noiseSky(cloud,50.)*.68+noiseSky(cloudFine,135.)*.32;
 float clouds=smoothstep(.43,.76,cloudDensity)*smoothstep(-.03,.10,d.y)*(1.-smoothstep(.36,.78,d.y));
 float cloudEdge=noiseSky(cloud+vec2(.16,.09),50.);
 vec3 cloudColor=mix(vec3(.29,.40,.53),vec3(.85,.76,.70),smoothstep(.34,.76,cloudEdge+pow(solar,6.)*.23));
 color=mix(color,cloudColor,clouds*.68);
 color=horizonLayeredClouds(color,uEye,d,uCloudTime,vec3(.39,.49,.59),vec3(.90,.86,.81),${atmospherePreset('arctic').cloudStrength.toFixed(2)});
 float latitude=.37+.068*sin(angle*4.+uTime*.07)+.053*sin(angle*10.-uTime*.08);
 float curtain=d.y-latitude;
 float ribbon=exp(-abs(curtain)*31.)*.51+exp(-abs(curtain-.083)*20.)*.23;
 float folds=.36+.64*noiseSky(vec2(longitude*421.+uTime*.036,d.y*3.),421.);
 float north=smoothstep(-.30,.95,-d.z);
 vec3 aurora=mix(vec3(.17,.48,.68),vec3(.16,.76,.56),1.-smoothstep(-.08,.03,curtain));
 // Aurora stays subtle in twilight; clouds partially obscure the curtain.
 color+=aurora*ribbon*folds*north*(1.-clouds*.78)*.43;
 float halo=pow(solar,42.);
 // Atmospheric solar corona only where sky is visible, not over solid terrain.
 color+=vec3(.12,.085,.045)*pow(solar,320.)*(1.-clouds*.75);
 color+=vec3(.26,.17,.10)*halo+vec3(.8,.60,.38)*smoothstep(.99945,.99980,solar);
 gl_FragColor=vec4(color,1.);
}`;
}

export function createArcticGL(gl,program,precision){
  const scene=arcticScene(),drawForest=createArcticForest(gl,program,precision,scene.treeInstances);
  const waterDetail=createHorizonTexture(gl,'water'),cloudDetail=createHorizonTexture(gl,'cloud');
  let pendingRock=null,rockTextures=null;
  readRock().then(r=>pendingRock=r).catch(e=>console.warn('Arctic rock material',e));
  const shadow=gl.createTexture(),savedActive=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const savedTex=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindTexture(gl.TEXTURE_2D,shadow);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,forestShadow(scene.treeInstances,256,ARCTIC_EXTENT));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindTexture(gl.TEXTURE_2D,savedTex);gl.activeTexture(savedActive);
  const sky=program(ARCTIC_SKY_VERTEX,arcticSkyFragment(precision));
  const terrain=program(`
attribute vec3 aPos,aNormal,aColor;
uniform vec3 uOffset,uRight,uUp,uForward;
uniform ${precision} vec3 uEye;
uniform float uAspect,uFocal;
uniform vec2 uDepth;
varying ${precision} vec3 vWorld,vLocal;
varying mediump vec3 vNormal,vColor;
void main(){
 vWorld=aPos+uOffset;vLocal=aPos;vNormal=aNormal;vColor=aColor;
 vec3 d=vWorld-uEye;
 float z=dot(d,uForward);
 gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,dot(vec2(z,1.),uDepth),z);
}`,`
precision ${precision} float;
varying ${precision} vec3 vWorld,vLocal;
varying mediump vec3 vNormal,vColor;
uniform ${precision} vec3 uEye;
uniform float uTime,uKind,uDetail,uRockReady;
uniform sampler2D uRock,uRockNormal,uTreeShadow;
float hashIce(vec3 p){
 p=fract(p*.3183099+vec3(.11,.37,.69))*8.;
 return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float n(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hashIce(i),hashIce(i+vec3(1,0,0)),f.x),mix(hashIce(i+vec3(0,1,0)),hashIce(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hashIce(i+vec3(0,0,1)),hashIce(i+vec3(1,0,1)),f.x),mix(hashIce(i+vec3(0,1,1)),hashIce(i+1.),f.x),f.y),f.z);
}
float fb(vec3 p){return n(p)*.62+n(p*2.03)*.26+n(p*4.11)*.12;}
${ARCTIC_SURFACE_GLSL}
void main(){
 vec3 direction=uEye-vWorld;
 gl_FragColor=vec4(fjordSurface(vColor,vWorld,vLocal,normalize(vNormal),normalize(direction*.01),uKind,uTime,uDetail),1.);
}`);
  const upload=data=>{
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    return buffer;
  };
  const quad=upload([-1,-1,3,-1,-1,3]);
  const lookup=(p,names)=>Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(p,name)]));
  const camera=['uEye','uRight','uUp','uForward','uAspect','uFocal','uDepth','uTime'];
  const skyLoc=lookup(sky,[...camera,'uCloudDetail','uCloudTime']),terrainLoc=lookup(terrain,[...camera,'uKind','uOffset','uDetail','uRockReady','uRock','uRockNormal','uTreeShadow','uWaterDetail']);
  const skyAttr=gl.getAttribLocation(sky,'aPos');
  const attrs=['aPos','aNormal','aColor'].map(name=>gl.getAttribLocation(terrain,name));
  const batch=(faces,kind)=>{
    const data=arcticVertices(faces,kind===22);
    return {buffer:upload(data),count:data.length/9,kind};
  };
  const water=batch(scene.waterMesh,21),horizon=batch(scene.horizon,22),
    remoteForest=batch(scene.remoteForest,24),land=batch(scene.land,22),coarse=land,ice=batch(scene.ice,23),iceCoarse=batch(scene.iceCoarse,23),
    forest=batch(scene.forest,24),forestCoarse=batch(scene.forestCoarse,24),
    bridge=batch(scene.bridge,25),road=batch(scene.road,26),roadSupport=batch(scene.roadSupport,25),roadInterior=batch(scene.roadInterior,27),markers=batch(scene.markers,24);
  const floes=scene.floes.map(({floe,faces,coarse})=>({floe,mesh:batch(faces,23),low:batch(coarse,23)}));
  const pack=scene.pack.map(({side,faces})=>({side,mesh:batch(faces,23)}));
  const origin=[0,0,0];
  return ({t,time,quality,eye,setCamera,visible})=>{
    const realForest=drawForest({t,quality,eye,setCamera,visible});
    const previousActive=gl.getParameter(gl.ACTIVE_TEXTURE),previousTextures=[];
    for(let i=0;i<4;i++){gl.activeTexture(gl.TEXTURE0+i);previousTextures.push(gl.getParameter(gl.TEXTURE_BINDING_2D));}
    gl.activeTexture(gl.TEXTURE0);
    if(pendingRock){try{rockTextures=pendingRock.map(t=>uploadRGBA(gl,t,1024,true));}catch(e){console.warn('Arctic texture upload',e);}pendingRock=null;}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadow);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rockTextures?.[0]||shadow);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,rockTextures?.[1]||shadow);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,waterDetail);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(terrain);
    setCamera(terrainLoc);
    gl.uniform1i(terrainLoc.uWaterDetail,3);
    gl.uniform1i(terrainLoc.uTreeShadow,0);gl.uniform1i(terrainLoc.uRock,1);gl.uniform1i(terrainLoc.uRockNormal,2);gl.uniform1f(terrainLoc.uRockReady,+!!rockTextures);
    gl.uniform1f(terrainLoc.uTime,t);
    gl.uniform1f(terrainLoc.uDetail,1);
    attrs.forEach(a=>gl.enableVertexAttribArray(a));
    const draw=({buffer,count,kind},offset=origin)=>{
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      attrs.forEach((a,i)=>gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12));
      gl.uniform3fv(terrainLoc.uOffset,offset);
      gl.uniform1f(terrainLoc.uKind,kind);
      gl.drawArrays(gl.TRIANGLES,0,count);
    };
    // Draw water first; the small depth bias is a safety margin on the scenic exterior.
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,2);draw(water);gl.disable(gl.POLYGON_OFFSET_FILL);
    for(const {floe,mesh,low} of floes){
      const pos=floePosition(floe,time);
      if(visible(pos,Math.max(floe.rx,floe.rz)+floe.h*.5))draw(mesh,pos);
    }
    draw(bridge);
    draw(markers);
    draw(ice);
    if(!realForest)draw(forest);
    draw(land);
    draw(road);
    draw(roadSupport);
    draw(roadInterior);
    for(const {side,mesh} of pack)draw(mesh,packDrift(side,time));
    draw(horizon);
    draw(remoteForest);
    attrs.forEach(a=>gl.disableVertexAttribArray(a));
    for(let i=0;i<4;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,previousTextures[i]);}gl.activeTexture(previousActive);
    // At far depth the sky shader only runs where no opaque surface was drawn.
    gl.useProgram(sky);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    setCamera(skyLoc);
    gl.uniform1f(skyLoc.uTime,t%240);
    gl.uniform1f(skyLoc.uCloudTime,t);gl.uniform1i(skyLoc.uCloudDetail,3);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,cloudDetail);
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.enableVertexAttribArray(skyAttr);
    gl.vertexAttribPointer(skyAttr,2,gl.FLOAT,false,0,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disableVertexAttribArray(skyAttr);
    gl.bindTexture(gl.TEXTURE_2D,previousTextures[3]);gl.activeTexture(previousActive);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
  };
}

export function drawArcticCanvas(ctx,{eye,right,up,forward,focal,width,height,quality,time,project,projectWall,fillWall,drawHorizon}){
  const {water,horizon,remoteForest,land,coarse,ice,iceCoarse,bridge,road,roadSupport,roadInterior,markers,forestCoarse,floes,pack}=arcticScene();
  const span=height*.5*focal, center=[width*.5,height*.5];
  const gradient=ctx.createLinearGradient(center[0]+right[1]*span,center[1]-up[1]*span,
    center[0]-right[1]*span,center[1]+up[1]*span+1e-3);
  const horizonAt=Math.max(.08,Math.min(.92,.5+forward[1]*.5));
  gradient.addColorStop(0,'#274661');
  gradient.addColorStop(horizonAt*.69,'#608aa5');
  gradient.addColorStop(horizonAt,'#9bb2bf');
  gradient.addColorStop(1,'#36586b');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
  const sun=project(eye.map((v,i)=>v+SUN[i]*650));
  if(sun){
    const r=height*.17, glow=ctx.createRadialGradient(sun.x,sun.y,0,sun.x,sun.y,r);
    glow.addColorStop(0,'#ffe9c9');
    glow.addColorStop(.13,'#ffe3bdab');
    glow.addColorStop(1,'#ffd8b100');
    ctx.fillStyle=glow;ctx.fillRect(sun.x-r,sun.y-r,r*2,r*2);
  }
  const waterOutline=projectWall(water[0].points);
  if(waterOutline){
    fillWall(waterOutline,'#245269');
    // Cheap directional glints and shore foam on the Canvas fallback.
    for(let z=-1100;z<1100;z+=44){
     for(const side of [-1,1]){
      const x=arcticCoast(z,side)-side*12,alpha=coastFoam(x,z,time,arcticCoast)*.47;
      const line=projectWall([[x-side*4,.015,z],[x+side*2,.015,z+6],[x+side*2,.015,z+25],[x-side*4,.015,z+19]]);
      if(line)fillWall(line,'rgba(188,214,220,'+alpha.toFixed(3)+')');
     }
     const x=Math.sin(z*.019+time*.37)*220;
     const span=15+17*(.5+.5*Math.sin(z*.071-time*.9));
     const shine=.12+.19*(.5+.5*Math.sin(z*.033+time*1.4));
     const glint=projectWall([[x-span,.015,z],[x+span,.015,z+3],[x+span,.015,z+5],[x-span,.015,z+2]]);
     if(glint)fillWall(glint,'rgba(178,209,221,'+shine.toFixed(3)+')');
    }
  }
  // Paint distant ice above water, then nearer opaque terrain over it.
  drawHorizon?.();
  const surfaces=[];
  const collect=(faces,offset=null)=>{
    for(const {points,normal,color} of faces){
      const world=offset?points.map(p=>p.map((v,i)=>v+offset[i])):points;
      const toEye=sub(eye,world[0]);
      if(dot(normal,toEye)<=0)continue;
      const polygon=projectWall(world);
      if(!polygon)continue;
      const depth=polygon.reduce((sum,p)=>sum+p.z,0)/polygon.length;
      const fog=1-Math.exp(-depth*.00039);
      const shade=.79+.27*Math.max(0,dot(normal,SUN));
      const tint=mix(color.map(v=>Math.min(1,v*shade)),HAZE,fog);
      surfaces.push({polygon,depth,color:'rgb('+tint.map(v=>Math.round(v*255)).join(',')+')'});
    }
  };
  collect(horizon);collect(remoteForest);
  collect(land);
  for(const {side,faces} of pack)collect(faces,packDrift(side,time));
  collect(ice);collect(bridge);collect(road);collect(roadSupport);collect(roadInterior);collect(markers);collect(forestCoarse);
  for(const {floe,faces,coarse} of floes)collect(faces,floePosition(floe,time));
  surfaces.sort((a,b)=>b.depth-a.depth);
  for(const {polygon,color} of surfaces)fillWall(polygon,color);
}
