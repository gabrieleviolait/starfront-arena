import {arcticBankSurface} from './scenic-terrain.js?v=egypt-drybanks3';
import {egyptDryArcCenter,egyptDryFootprint} from './egypt-dry-banks.js?v=2';
import {egyptOasisClear} from './egypt-oases.js?v=1';
// Fixed, exterior-only artwork from the supplied Infinite Horizons sheets.
// No gameplay dependency, external URL, dynamic billboard, LOD or random spawning.
const TAU=Math.PI*2;
const freeze=Object.freeze;
export const HORIZON_ART=freeze({
 city:freeze({floor:-64,far:6400,near:4750,clearance:1550,farHeight:480,nearHeight:470,haze:[.12,.19,.29]}),
 arctic:freeze({floor:-18,far:12300,near:4600,clearance:1820,farHeight:1800,nearHeight:500,haze:[.59,.70,.79]}),
 jungle:freeze({floor:-76,far:6300,near:4800,clearance:1700,farHeight:1400,nearHeight:760,haze:[.54,.68,.57]}),
 egypt:freeze({floor:-76,far:11500,near:9200,clearance:2650,farHeight:1080,nearHeight:345,haze:[.86,.78,.65]})
});
export const HORIZON_VARIANTS=freeze(['far-a','far-b','near-a','near-b']);
export const CITY_SKYLINE_VARIANTS=freeze(['skyline-a','skyline-b','skyline-c','skyline-d']);
export const CITY_SKYLINE_SPAN=TAU/8*1.25;
// Architecture must remain opaque and truly three dimensional in Sun of Khemet.
export const horizonVariants=map=>map==='city'?HORIZON_VARIANTS.filter(v=>v.startsWith('far')):map==='egypt'?HORIZON_VARIANTS.filter(v=>v!=='near-a'):HORIZON_VARIANTS;
export function horizonPanels(map,variant,w,h){
 const p=HORIZON_ART[map];
 if(!p||!horizonVariants(map).includes(variant)||!(w>0&&h>0))return [];
 if(map==='arctic'&&variant.startsWith('near'))return arcticFeaturePanels(variant,w,h);
 if(map==='egypt'&&variant==='near-b')return egyptFeaturePanels('cliff',w,h);
 const far=variant.startsWith('far'),b=variant.endsWith('b'),radius=far?p.far:p.near;
 const span=map==='city'?CITY_SKYLINE_SPAN:far?TAU/8*1.17:TAU/8*.72;
 const height=Math.min(far?p.farHeight:p.nearHeight, radius*span*h/w*(map==='city'?1:far?2.45:1.55));
 const phase=(far?0:.32)+(map==='egypt'?.20:map==='city'?.08:0);
 const panels=[];
 for(let i=b?1:0;i<8;i+=2){
  const center=i*TAU/8+phase;
  const point=(u,v)=>{const a=center+(u-.5)*span;return [Math.cos(a)*radius,(map==='arctic'?-.5:p.floor-35)+height*(1-v),Math.sin(a)*radius];};
  const cells=Array.from({length:12},(_,j)=>{
   const u=j/12,v=(j+1)/12;
   return {points:[point(u,0),point(v,0),point(v,1),point(u,1)],uv:[[u,0],[v,0],[v,1],[u,1]]};
  });
  panels.push({center,radius,height,cells});
 }
 return panels;
}
// The source foreground sheet contains both a settlement and a cut-off mesa.
// Give them separate fixed depth bands and angular gaps instead of one plane.
export function egyptFeaturePanels(kind,w,h){
 if(!(w>0&&h>0)||!['cliff','settlement'].includes(kind))return [];
 const cliff=kind==='cliff',p=HORIZON_ART.egypt,radius=cliff?p.near:5350;
 const span=cliff?.29:.19,height=Math.min(cliff?p.nearHeight:245,radius*span*h/w*(cliff?1.55:.95));
 return Array.from({length:4},(_,i)=>{
  const base=(2*i+1)*TAU/8+.52,town=egyptDryArcCenter(base-.37,5350,.19);
  // Stay on dry land without sliding the cliff back in front of the town.
  const center=cliff?egyptDryArcCenter(base,radius,span,a=>a-town>=.365):town,mirror=i%2===1;
  const point=(u,v)=>{const a=center+(u-.5)*span;
   const edge=Math.min(1,u/.18,(1-u)/.18),taper=cliff?(.08+.92*edge*edge*(3-2*edge))*(.88+.09*Math.sin(u*19+i*2.7)+.035*Math.cos(u*41+i)):1;
   return [Math.cos(a)*radius,p.floor-10+height*(1-v)*taper,Math.sin(a)*radius];};
  const cells=Array.from({length:12},(_,j)=>{
   const u=j/12,v=(j+1)/12,a=mirror?1-u:u,b=mirror?1-v:v;
   return {points:[point(u,0),point(v,0),point(v,1),point(u,1)],uv:[[a,0],[b,0],[b,1],[a,1]]};
  });
  return {kind,center,radius,span,height,cells};
 });
}

// True 3D foreground relief hides the cut sides and ground contacts of the
// two photographic feature layers. Placement derives from the exact panel
// geometry, not an unrelated random ring. Everything is outside the arena.
export function egyptFeatureRelief(floor=HORIZON_ART.egypt.floor){
 const out=[],placements=[];
 for(const kind of ['cliff','settlement']){
  const cliff=kind==='cliff';
  const panels=egyptFeaturePanels(kind,cliff?354:185,50);
  for(const [index,panel] of panels.entries()){
   for(const side of [-1,1]){
    const edge=panel.center+side*panel.span*.5;
    // Overlap the edge, plus a second stepped spur on its inside.
    for(const [j,offset,depth,width,length,height] of cliff?
     [[0,.008,145,205,185,225],[1,-.037,265,190,155,128],[2,.038,365,265,215,64]]:
     [[0,.005,140,130,95,89],[1,-.034,245,145,125,52],[2,.033,305,180,140,35]]){
     const angle=edge+side*offset,rad=panel.radius-depth;
     const x=Math.cos(angle)*rad,z=Math.sin(angle)*rad;
     const phase=index*2.39+j*1.71+side*.63;
     const radial=[Math.cos(angle),Math.sin(angle)],tangent=[-radial[1],radial[0]];
     const count=12,dune=j===2;
     const levels=dune?[[0,1],[.28,.76],[.64,.42],[.87,.17]]:[[0,1],[.16,.94],[.43,.79],[.71,.58],[.90,.32]];
     const scale=1+.09*Math.sin(phase);
     const at=(u,v,y)=>[x+tangent[0]*u+radial[0]*v,floor+y,z+tangent[1]*u+radial[1]*v];
     const rings=levels.map(([e,r])=>Array.from({length:count},(_,i)=>{
      const a=i*TAU/count,rough=1+.12*Math.sin(a*3+phase)+.055*Math.cos(a*5-phase);
      return at(Math.cos(a)*width*r*rough+e*width*.15,Math.sin(a)*length*r*rough+e*length*.08,height*scale*e*(.92+.08*Math.cos(a*3+phase)));
     }));
     const peak=at(width*.15,length*.08,height*scale);
     const points=[...rings.flat(),peak];
     if(!egyptDryFootprint(points,15)||!egyptOasisClear(x,z,width+length,length+width)||points.some(p=>Math.max(Math.abs(p[0]),Math.abs(p[2]))<=1800))continue;
     placements.push({kind,index,side,j,angle,rad,x,z,height:height*scale});
     const base=dune?[.82,.64,.40]:cliff?[.69,.49,.30]:[.73,.58,.40];
     for(let k=0;k<rings.length;k++)for(let i=0;i<count;i++){
      const n=(i+1)%count,a=rings[k],b=rings[k+1];
      const color=base.map(v=>v*(.88+.12*Math.sin(i*2.1+phase)+.045*k));
      // Triangulated facets, never a rectangular billboard.
      for(const tri of b?[[a[i],b[i],b[n]],[a[i],b[n],a[n]]]:[[a[i],peak,a[n]]]){
       out.push({points:tri,color,material:dune?8:9});
      }
     }
    }
   }
  }
 }
 return {faces:out,placements};
}

// Eight overlapping fixed sectors, each supplied panorama used twice. The
// 25% overlap exceeds both 7.5% alpha feathers even at the 0/2pi seam.
export function citySkylinePanels(variant,w,h){
 const index=CITY_SKYLINE_VARIANTS.indexOf(variant);
 if(index<0||!(w>0&&h>0))return [];
 const p=HORIZON_ART.city,radius=p.far,span=CITY_SKYLINE_SPAN;
 const height=Math.min(790,radius*span*h/w),panels=[];
 for(let i=index;i<8;i+=4){
  const center=(i+.5)*TAU/8+.08;
  const point=(u,v)=>{const a=center+(u-.5)*span;return [radius*Math.cos(a),p.floor-28+height*(1-v),radius*Math.sin(a)];};
  const cells=Array.from({length:24},(_,j)=>{
   const u=j/24,v=(j+1)/24;
   // Reverse the repeated artwork on the opposite side to reduce repetition.
   const a=i>=4?1-u:u,b=i>=4?1-v:v;
   return {points:[point(u,0),point(v,0),point(v,1),point(u,1)],uv:[[a,0],[b,0],[b,1],[a,1]]};
  });
  panels.push({center,radius,height,span,cells});
 }
 return panels;
}
// The glacier is a fixed transverse ice front, in the offshore water at
// both ends of the fjord. Tree art is a much smaller strip following real land.
export function arcticFeaturePanels(variant,w,h){
 if(!(w>0&&h>0))return [];
 const panels=[];
 function add(kind,x,z,width,height,angle,ground,mirror=false){
  const point=(u,v)=>{
   const px=x+(u-.5)*width*Math.cos(angle),pz=z+(u-.5)*width*Math.sin(angle);
   return [px,ground(px,pz)+height*(1-v),pz];
  };
  const cells=Array.from({length:12},(_,j)=>{
   const u=j/12,v=(j+1)/12,a=mirror?1-u:u,b=mirror?1-v:v;
   return {points:[point(u,0),point(v,0),point(v,1),point(u,1)],uv:[[a,0],[b,0],[b,1],[a,1]]};
  });
  panels.push({kind,center:Math.atan2(z,x),radius:Math.hypot(x,z),height,cells});
 }
 if(variant==='near-a'){
  for(const [x,z,width,angle] of [[-210,9650,1800,.12],[290,-10100,1660,-.17]]){
   add('glacier',x,z,width,Math.min(240,width*h/w),angle,()=>-1,z<0);
  }
 }else if(variant==='near-b'){
  // Short irregular patches, following both ridges at their actual elevation.
  let seed=81237;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const side of [-1,1])for(let row=0;row<8;row++)for(let i=0;i<24;i++){
   const x=side*(2340+row*290+(random()-.5)*220),z=-3700+i*320+(random()-.5)*280;
   const width=210+random()*100,angle=Math.PI/2+(random()-.5)*1.8;
   const height=Math.min(35,width*h/w),ground=(px,pz)=>arcticBankSurface(px,pz);
   const ys=Array.from({length:13},(_,j)=>{const d=(j/12-.5)*width;return ground(x+d*Math.cos(angle),z+d*Math.sin(angle));});
   if(ys.some(y=>y===null||y<8||y>410)||Math.max(...ys)-Math.min(...ys)>height*2.6)continue;
   add('forest',x,z,width,height,angle,(px,pz)=>ground(px,pz)-1.5,random()>.5);
  }
 }
 return panels;
}
// Both city variants come from the dark cyan skyline. Exclude the painted
// smoke/fire in the middle and the white-matte alternate sheet.
export const citySkylineCrop=variant=>variant==='far-a'?[0,300]:[440,740];
function cityArtwork(image,variant){
 const [x,end]=citySkylineCrop(variant),canvas=document.createElement('canvas');
 canvas.width=end-x;canvas.height=image.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return image;
 ctx.drawImage(image,x,0,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
 const im=ctx.getImageData(0,0,canvas.width,canvas.height),w=canvas.width;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,t=Math.max(0,Math.min(1,x/(w*.075),(w-1-x)/(w*.075)));
  im.data[i+3]*=t*t*(3-2*t);
  // Keep the original blue lighting, suppress pale edge contamination.
  const a=im.data[i+3]/255;
  if(a<.97){const k=.68+.32*a;for(let c=0;c<3;c++)im.data[i+c]*=k;}
 }
 ctx.putImageData(im,0,0);return canvas;
}
function arcticArtwork(image,variant){
 if(variant!=='near-a')return image;
 // Source sheet combines mountains (left) and an ice cliff (right).
 const x=Math.round(image.width*400/750),canvas=document.createElement('canvas');
 canvas.width=image.width-x;canvas.height=image.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return image;
 ctx.drawImage(image,x,0,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
 // Fade the crop sides so no hard vertical cutoff is visible.
 const im=ctx.getImageData(0,0,canvas.width,canvas.height),w=canvas.width;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<w;x++){
  const t=Math.max(0,Math.min(1,x/18,(w-1-x)/18));
  im.data[(y*w+x)*4+3]*=t*t*(3-2*t);
 }
 ctx.putImageData(im,0,0);return canvas;
}

// Egypt only: remove bright matte contamination from the silhouette while
// preserving interior rock, antialias coverage and the original bottom fade.
export function cleanEgyptRidgeRGBA(data,w,h){
 const result=new Uint8ClampedArray(data),first=new Int32Array(w);
 const pale=i=>Math.min(data[i],data[i+1],data[i+2])>184&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])<39;
 for(let x=0;x<w;x++){
  let y=0;
  while(y<h){const i=(y*w+x)*4;if(data[i+3]>=150&&!pale(i))break;y++;}
  first[x]=y;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,a=data[i+3];if(!a)continue;
  const top=first[x];
  // A narrow band along the sky-facing crest, including diagonal edges.
  const exposed=y<=top+2||((x>0&&y<first[x-1]+1)||(x+1<w&&y<first[x+1]+1));
  if(!exposed)continue;
  if(pale(i)&&y<top){result[i+3]=0;continue;}
  if(a>=246&&!pale(i))continue;
  let best=-1,dist=Infinity;
  for(let dy=0;dy<=4;dy++)for(let dx=-3;dx<=3;dx++){
   const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy>=h)continue;
   const j=(yy*w+xx)*4;if(data[j+3]<220||pale(j))continue;
   const d=dx*dx+dy*dy;if(d<dist){best=j;dist=d;}
  }
  if(best>=0){for(let k=0;k<3;k++)result[i+k]=data[best+k];}
  else if(pale(i))result[i+3]=0;
 }
 return result;
}
// Correct neutral white contamination only near the alpha silhouette.
export function cleanSandEdges(data,w,h){
 const result=new Uint8ClampedArray(data);
 const pale=i=>Math.min(data[i],data[i+1],data[i+2])>174&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])<40;
 const idx=(x,y)=>(y*w+x)*4;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=idx(x,y),alpha=data[i+3];if(!alpha)continue;
  let boundary=alpha<242;
  for(let dy=-2;dy<=2&&!boundary;dy++)for(let dx=-2;dx<=2;dx++){
   const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h||data[idx(xx,yy)+3]<96){boundary=true;break;}
  }
  if(!boundary||(!pale(i)&&alpha>=242))continue;
  let best=-1,dist=Infinity;
  for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
   const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;
   const j=idx(xx,yy),d=dx*dx+dy*dy;
   if(d<dist&&data[j+3]>235&&!pale(j)){best=j;dist=d;}
  }
  if(best>=0){for(let k=0;k<3;k++)result[i+k]=data[best+k];if(pale(i))result[i+3]=Math.min(alpha,145);}
  else if(pale(i))result[i+3]=0;
 }
 return result;
}
export function egyptArtworkCrop(variant,width){
 const px=n=>Math.round(width*n/754);
 if(variant==='dunes')return [0,px(365)];
 if(variant==='settlement')return [px(365),px(550)];
 if(variant==='near-b')return [px(555),px(720)];
 return [0,width];
}
// Keep naturally transparent sky and antialiasing. Strengthen only the
// existing artwork coverage; no lateral alpha multiplier on solid features.
export function egyptFeatureAlpha(data,w,h){
 const result=new Uint8ClampedArray(data);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,a=data[i+3]/255;
  const t=Math.max(0,Math.min(1,(a-.06)/.74));
  const base=Math.min(1,(h-1-y)/3);
  result[i+3]=255*t*t*(3-2*t)*base;
 }
 return result;
}
// Reflect a cropped, opaque rock cross-section, not the original fading
// outer border. Copy RGBA directly so the seam cannot acquire canvas alpha.
export function egyptCliffReturn(data,w,h){
 const extension=Math.max(1,Math.round(w*.78)),width=w+extension;
 const result=new Uint8ClampedArray(width*h*4);
 for(let y=0;y<h;y++){
  result.set(data.subarray(y*w*4,(y+1)*w*4),y*width*4);
  for(let j=0;j<extension;j++){
   const x=Math.round((w-1)*(1-j/Math.max(1,extension-1)));
   const from=(y*w+x)*4,to=(y*width+w+j)*4;
   result.set(data.subarray(from,from+4),to);
  }
  // Recover a narrow low-alpha cut inside solid rock only. Never fill sky
  // or the intentional fade at the ground contact.
  if(y<h-3){
   let best=-1;
   for(let x=Math.max(0,w-12);x<w;x++){
    const i=(y*w+x)*4;
    if(data[i+3]>=240&&(best<0||data[i+3]>data[best+3]))best=i;
   }
   if(best>=0)for(let x=w-3;x<=w+2;x++){
    const i=(y*width+x)*4;
    if(result[i+3]<240)result.set(data.subarray(best,best+4),i);
   }
  }
 }
 return {data:result,width,height:h};
}
// Remove the straight top crop line only where opaque rock touches the image ceiling.
export function featherEgyptCliffCrest(data,w,h){
 const out=new Uint8ClampedArray(data),band=Math.max(2,Math.round(h*.16));
 for(let x=0;x<w;x++){
  if(data[x*4+3]<32)continue;
  const depth=band*(.68+.21*Math.sin(x*.071)+.11*Math.cos(x*.19));
  for(let y=0;y<Math.min(h,Math.ceil(depth));y++){
   const t=Math.min(1,y/Math.max(1,depth));out[(y*w+x)*4+3]*=t*t*(3-2*t);
  }
 }
 return out;
}
function egyptArtwork(image,variant){
 const [x,end]=egyptArtworkCrop(variant,image.width),canvas=document.createElement('canvas');
 const width=end-x,cliff=variant==='near-b',feature=cliff||variant==='settlement';
 canvas.width=width;canvas.height=image.height;
 let ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return image;
 const h=canvas.height;
 ctx.drawImage(image,x,0,width,h,0,0,width,h);
 let pixels=ctx.getImageData(0,0,width,h);
 // Clean the original silhouette before reflecting: a joined internal
 // boundary must never be treated as an external matte edge.
 pixels.data.set(cleanSandEdges(cleanEgyptRidgeRGBA(pixels.data,width,h),width,h));
 if(feature)pixels.data.set(egyptFeatureAlpha(pixels.data,width,h));
 if(cliff){
  const joined=egyptCliffReturn(pixels.data,width,h);
  canvas.width=joined.width;ctx=canvas.getContext('2d',{willReadFrequently:true});
  pixels=ctx.createImageData(joined.width,h);pixels.data.set(featherEgyptCliffCrest(joined.data,joined.width,h));
 }
 if(variant==='dunes')for(let y=0;y<h;y++)for(let x=0;x<width;x++){
  const edge=Math.max(0,Math.min(1,x/5,(width-1-x)/5)),base=Math.max(0,Math.min(1,(h-1-y)/5));
  pixels.data[(y*width+x)*4+3]*=edge*base;
 }
 ctx.putImageData(pixels,0,0);return canvas;
}
// Two separated dune groups in each gap of the original near ring. Fixed
// world coordinates, distinct widths, heights, orientations and no new loads.
export function egyptDunePanels(w,h){
 if(!(w>0&&h>0))return [];
 const panels=[];
 for(let sector=0;sector<4;sector++)for(let j=0;j<2;j++){
  const id=sector*2+j,radius=(j?4650:4250)+[0,90,-70,130][sector];
  const span=.25+.022*Math.sin(id*2.13);
  const center=egyptDryArcCenter(sector*TAU/4+.48+(j?.17:-.36)+.035*Math.sin(sector*2.7+j),radius,span);
  const height=Math.min(190,radius*span*h/w*(.97+.16*Math.sin(id*1.7+.3)));
  const point=(u,v)=>{const a=center+(u-.5)*span,edge=Math.min(1,u/.13,(1-u)/.13),taper=.035+.965*edge*edge*(3-2*edge);return [Math.cos(a)*radius,HORIZON_ART.egypt.floor-10+height*(1-v)*taper,Math.sin(a)*radius];};
  const cells=Array.from({length:12},(_,k)=>{
   const u=k/12,v=(k+1)/12,a=id%2?1-u:u,b=id%2?1-v:v;
   return {points:[point(u,0),point(v,0),point(v,1),point(u,1)],uv:[[a,0],[b,0],[b,1],[a,1]]};
  });
  panels.push({center,radius,height,cells});
 }
 // Farther groups first for alpha compositing.
 return panels.sort((a,b)=>b.radius-a.radius);
}

function enabled(){return typeof location==='undefined'||new URLSearchParams(location.search).get('horizonart')!=='off';}
const base=new URL('./assets/infinite-horizons/',import.meta.url);
let manifestTask;
async function manifest(){
 return manifestTask??=fetch(new URL('manifest.json',base)).then(r=>r.ok?r.json():null).then(m=>m?.version===1&&Array.isArray(m.assets)?m:null).catch(()=>null);
}
function decode(url){
 return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Horizon art unavailable'));im.src=url.href;});
}
function loader(){
 const loaded=new Map();
 return map=>{
  if(!enabled()||!HORIZON_ART[map])return Promise.resolve(null);
  if(!loaded.has(map))loaded.set(map,(async()=>{
   // Load all four new panoramas atomically before entering the arena.
   // If the pack is unavailable, the old textures still cover 360 degrees.
   if(map==='city'){
    try{
     const pack=await fetch(new URL('city/skyline-v2.json',base)).then(r=>r.ok?r.json():null);
     if(pack?.version===1&&Array.isArray(pack.assets)){
      const skyline=await Promise.all(CITY_SKYLINE_VARIANTS.map(async variant=>{
       const row=pack.assets.find(a=>a.name===variant&&a.file===variant+'.webp');
       if(!row)throw Error('Missing skyline texture '+variant);
       const image=await decode(new URL('city/'+row.file,base));
       if(image.width!==row.size?.[0]||image.height!==row.size?.[1])throw Error('Skyline size mismatch');
       return {variant,image,panels:citySkylinePanels(variant,image.width,image.height)};
      }));
      return skyline;
     }
    }catch(error){console.warn('Neon skyline fallback:',error);}
   }
   const m=await manifest();if(!m)return null;
   // All enabled textures must be ready before a map can display its art.
   const citySource=map==='city'?decode(new URL('city/far-a.webp',base)):null;
   const list=await Promise.all(horizonVariants(map).map(async variant=>{
    const row=m.assets.find(a=>a.map===map&&a.name===(map==='city'?'far-a':variant));if(!row)throw Error('Missing horizon manifest entry');
    const image=citySource?await citySource:await decode(new URL(map+'/'+variant+'.webp',base));
    if(image.width!==row.size?.[0]||image.height!==row.size?.[1])throw Error('Horizon size mismatch');
    const clean=map==='egypt'?egyptArtwork(image,variant):map==='arctic'?arcticArtwork(image,variant):map==='city'?cityArtwork(image,variant):image;
    return {variant,image:clean,source:image,panels:horizonPanels(map,variant,clean.width,clean.height)};
   }));
   if(map==='egypt'){
    const near=list.find(x=>x.variant==='near-b');
    const dunes=egyptArtwork(near.source,'dunes'),settlement=egyptArtwork(near.source,'settlement');
    list.splice(list.indexOf(near)+1,0,
     {variant:'settlement',image:settlement,panels:egyptFeaturePanels('settlement',settlement.width,settlement.height)},
     {variant:'dunes',image:dunes,panels:egyptDunePanels(dunes.width,dunes.height)});
   }
   return list;
  })().catch(()=>null));
  return loaded.get(map);
 };
}
export function createHorizonArtGL(gl,program){
 const load=loader(),ready=new Map();let shader,loc,attributes;
 const prepare=async map=>{
  if(ready.has(map))return true;
  const list=await load(map);if(!list)return false;
  const created=[];
  const oldActive=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);
  const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D),oldBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING),oldFlip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL),oldPremul=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
  try{
   if(!shader){
    shader=program('precision highp float;attribute vec3 p;attribute vec2 tex;uniform vec3 eye,right,up,forward;uniform float aspect,focal;uniform vec2 depth;varying mediump vec2 uv;void main(){vec3 d=p-eye;float z=dot(d,forward);uv=tex;gl_Position=vec4(dot(d,right)*focal/aspect,dot(d,up)*focal,dot(vec2(z,1.),depth),z);}',
      'precision mediump float;varying mediump vec2 uv;uniform sampler2D art;uniform vec3 haze;uniform float opacity,hazeMix;void main(){vec4 c=texture2D(art,uv);if(c.a<.012)discard;gl_FragColor=vec4(mix(c.rgb,haze*c.a,hazeMix),c.a)*opacity;}');
    loc=Object.fromEntries(['eye','right','up','forward','aspect','focal','depth','art','haze','opacity','hazeMix'].map(k=>[k,gl.getUniformLocation(shader,k)]));
    attributes=['p','tex'].map(k=>gl.getAttribLocation(shader,k));
   }
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   for(const {image,panels,variant} of list){
    const data=[];
    for(const panel of panels)for(const {points,uv} of panel.cells)for(const j of [0,1,2,0,2,3])data.push(...points[j],...uv[j]);
    const texture=gl.createTexture(),buffer=gl.createBuffer();created.push({texture,buffer,count:data.length/5,opacity:map==='egypt'&&variant==='settlement'?1:.90,hazeMix:map==='egypt'?(variant==='near-b'?.61:variant.startsWith('far')?.48:.16):.16});
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
   }
   ready.set(map,created);return true;
  }catch(e){for(const {texture,buffer} of created){gl.deleteTexture(texture);gl.deleteBuffer(buffer);}throw e;}
  finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,oldFlip);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,oldPremul);gl.bindTexture(gl.TEXTURE_2D,oldTexture);gl.activeTexture(oldActive);gl.bindBuffer(gl.ARRAY_BUFFER,oldBuffer);}
 };
 function draw(map,camera,depth){
  const list=ready.get(map);if(!list)return {draws:0,triangles:0};
  const cull=gl.isEnabled(gl.CULL_FACE),blend=gl.isEnabled(gl.BLEND);
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);
  const old=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.useProgram(shader);
  for(const k of ['eye','right','up','forward'])gl.uniform3fv(loc[k],camera[k]);
  for(const k of ['aspect','focal'])gl.uniform1f(loc[k],camera[k]);
  gl.uniform2fv(loc.depth,depth);gl.uniform3fv(loc.haze,HORIZON_ART[map].haze);gl.uniform1i(loc.art,0);
  attributes.forEach(a=>gl.enableVertexAttribArray(a));
  for(const {texture,buffer,count,opacity,hazeMix} of list){
   gl.uniform1f(loc.opacity,opacity);gl.uniform1f(loc.hazeMix,hazeMix);
   gl.bindTexture(gl.TEXTURE_2D,texture);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.vertexAttribPointer(attributes[0],3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(attributes[1],2,gl.FLOAT,false,20,12);gl.drawArrays(gl.TRIANGLES,0,count);
  }
  attributes.forEach(a=>gl.disableVertexAttribArray(a));gl.depthMask(true);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  if(cull)gl.enable(gl.CULL_FACE);if(!blend)gl.disable(gl.BLEND);
  gl.bindTexture(gl.TEXTURE_2D,old);gl.activeTexture(active);
  return {draws:list.length,triangles:list.reduce((n,x)=>n+x.count/3,0)};
 }
 return {prepare,draw};
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Perspective-correct to small segmented strips, with two affine triangles each.
function triangle(ctx,image,uv,screen){
 const [a,b,c]=uv.map(([u,v])=>[u*image.width,v*image.height]),[p,q,r]=screen;
 const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
 if(Math.abs(det)<1e-8)return;
 const m=(q[0]-p[0])*ey-(r[0]-p[0])*dy,n=(r[0]-p[0])*dx-(q[0]-p[0])*ex;
 const k=(q[1]-p[1])*ey-(r[1]-p[1])*dy,l=(r[1]-p[1])*dx-(q[1]-p[1])*ex;
 ctx.save();ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.closePath();ctx.clip();
 ctx.transform(m/det,k/det,n/det,l/det,p[0]-(m*a[0]+n*a[1])/det,p[1]-(k*a[0]+l*a[1])/det);ctx.drawImage(image,0,0);ctx.restore();
}
export function createHorizonArtCanvas(ctx){
 const load=loader(),ready=new Map();
 return {async prepare(map){const list=await load(map);if(list)ready.set(map,list);return !!list;},
 draw(map,{eye,right,up,forward,width,height,focal}){
  const list=ready.get(map);if(!list)return;
  const scale=height*focal*.5;
  const project=p=>{const d=p.map((v,i)=>v-eye[i]),z=dot(d,forward);return z>.5?[width*.5+dot(d,right)*scale/z,height*.5-dot(d,up)*scale/z]:null;};
  ctx.save();
  for(const {image,panels,variant} of list){
   ctx.globalAlpha=map==='egypt'?(variant==='near-b'?.72:variant.startsWith('far')?.83:variant==='settlement'?1:.90):.90;
   for(const {cells} of panels)for(const {points,uv} of cells){
   const q=points.map(project);if(q.some(p=>!p)||q.every(p=>p[0]<0)||q.every(p=>p[0]>width)||q.every(p=>p[1]<0)||q.every(p=>p[1]>height))continue;
   for(const ids of [[0,1,2],[0,2,3]])triangle(ctx,image,ids.map(i=>uv[i]),ids.map(i=>q[i]));
   }
  }
  ctx.restore();
 }};
}
