// Render-only orbital scenery for Open Space. The existing detailed ship/station
// meshes are reused, but the exterior instances never enter SPACE_OBSTACLES,
// multiplayer state, radar, navigation or collision.
import {SPACE_OBSTACLES} from './space-obstacles.js';
const axes=(yaw,pitch=0,roll=0)=>{
 const f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
 const x=[Math.cos(yaw),0,-Math.sin(yaw)],y=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
 const r=x.map((v,i)=>v*Math.cos(roll)+y[i]*Math.sin(roll)),u=y.map((v,i)=>v*Math.cos(roll)-x[i]*Math.sin(roll));
 return Object.freeze({r:Object.freeze(r),u:Object.freeze(u),f:Object.freeze(f)});
};
// Three hand-composed orbital groups: escort convoy, cargo fleet and shipyard.
// Fixed poses and scales, chosen to remain outside the arena and inside spaceFar.
const layout=[
 ['Helios escort',0,[4100,900,-2200],1.22,1.05,.08,.08],
 ['Helios port wing',0,[3650,710,-2730],.70,1.05,.08,.08],
 ['Helios starboard wing',0,[4510,1080,-1630],.70,1.05,.08,.08],
 ['Helios freighter',1,[4800,1250,-2620],1.10,1.05,.08,.08],
 ['Atlas cargo lead',1,[-3800,1250,2800],1.35,-.65,-.04,-.10],
 ['Atlas cargo wing',1,[-4420,1450,2350],1.04,-.65,-.04,-.10],
 ['Atlas escort',0,[-3450,1050,3400],.86,-.65,-.04,-.10],
 ['Kepler shipyard',2,[950,-850,5550],2.20,.50,.21,.18],
 ['Kepler relay',3,[100,-760,5700],1.35,.78,-.17,.10],
 ['Kepler docked cargo',1,[260,-1300,4750],1.16,.45,.08,.12],
 ['Kepler patrol',0,[1530,-1520,4850],.92,.45,.08,.12],
];
export const OPEN_SPACE_FLEET=Object.freeze(layout.map(([name,model,origin,scale,yaw,pitch,roll])=>{
 const source=SPACE_OBSTACLES[model];
 return Object.freeze({name,origin:Object.freeze(origin),scale,axes:axes(yaw,pitch,roll),radius:source.radius*scale+2,parts:source.parts,type:source.type});
}));
