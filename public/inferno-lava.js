// Shared original volcanic drainage network. CPU radar/Canvas and GLSL
// use the same irregular basins and connected lava channels.
export const INFERNO_BASINS=Object.freeze([
 [0,0,390,310], [530,-660,295,390],[-780,-490,240,330],
 [-480,850,390,245],[960,620,340,310],[-1180,1240,250,220],
 [1200,-1300,360,260],[80,1660,420,290]
]);
export const INFERNO_CHANNELS=Object.freeze([
 [0,480,105,.0028,44,.0061,150,44,.004],
 [0,-750,165,.0022,68,.0053,120,38,.0036],
 [1,260,170,.0019,57,.0057,110,32,.0044],
 [1,-870,125,.0026,50,.0064,105,30,.0041]
]);
// axis=0: x as function of z; axis=1: z as function of x.
export function lavaChannel(c,t){return c[1]+c[2]*Math.sin(t*c[3])+c[4]*Math.sin(t*c[5]);}
export function lavaChannelWidth(c,t){return c[6]+c[7]*Math.sin(t*c[8]);}
export function infernoLavaDistance(x,z){
 let d=Infinity;
 for(const c of INFERNO_CHANNELS){const t=c[0]?x:z,v=c[0]?z:x;d=Math.min(d,Math.abs(v-lavaChannel(c,t))/lavaChannelWidth(c,t));}
 for(const [cx,cz,rx,rz] of INFERNO_BASINS){const u=(x-cx)/rx,v=(z-cz)/rz,a=Math.atan2(v,u);d=Math.min(d,Math.hypot(u,v)/(1+.12*Math.sin(a*3+cx*.003)+.075*Math.cos(a*7+cz*.002)));}
 return d+.075*Math.sin(x*.036+Math.sin(z*.019))+.05*Math.cos(z*.049-x*.015);
}
const f=n=>Number.isInteger(n)?n.toFixed(1):String(n);
export const INFERNO_LAVA_GLSL=`
float lavaDistance(vec2 q){
 float d=10000.;
 ${INFERNO_CHANNELS.map(c=>{const t=c[0]?'q.x':'q.y',v=c[0]?'q.y':'q.x';return `d=min(d,abs(${v}-(${f(c[1])}+${f(c[2])}*sin(${t}*${f(c[3])})+${f(c[4])}*sin(${t}*${f(c[5])})))/(${f(c[6])}+${f(c[7])}*sin(${t}*${f(c[8])})));`;}).join('\n')}
 ${INFERNO_BASINS.map(([x,z,rx,rz])=>`{vec2 p=(q-vec2(${f(x)},${f(z)}))/vec2(${f(rx)},${f(rz)});float a=atan(p.y,p.x+.00001);d=min(d,length(p)/(1.+.12*sin(a*3.+${f(x*.003)})+.075*cos(a*7.+${f(z*.002)})));}`).join('\n')}
 return d+.075*sin(q.x*.036+sin(q.y*.019))+.05*cos(q.y*.049-q.x*.015);
}
`;
 // Cached coarse raster for radar and Canvas; no gameplay or per-frame noise cost.
export function lavaCells(extent,step){
 const cells=[];
 for(let z=-extent;z<extent;z+=step)for(let x=-extent;x<extent;x+=step){
  const d=infernoLavaDistance(x+step*.5,z+step*.5);
  if(d<1.04)cells.push({x,z,step,d});
 }
 return cells;
}
