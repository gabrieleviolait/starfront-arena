// Render-only orbital scenery for Open Space. The existing detailed ship/station
// meshes are reused, but the exterior instances never enter SPACE_OBSTACLES,
// multiplayer state, radar, navigation or collision.
import {SPACE_OBSTACLES} from './space-obstacles.js?v=2';
const axes=(yaw,pitch=0,roll=0)=>{
 const f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
 const x=[Math.cos(yaw),0,-Math.sin(yaw)],y=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
 const r=x.map((v,i)=>v*Math.cos(roll)+y[i]*Math.sin(roll)),u=y.map((v,i)=>v*Math.cos(roll)-x[i]*Math.sin(roll));
 return Object.freeze({r:Object.freeze(r),u:Object.freeze(u),f:Object.freeze(f)});
};
// Eleven hand-composed orbital installations spread around the full horizon.
// Varied headings, pitches and rolls reveal the actual 3D hulls from different
// angles. No camera-following, runtime randomization or distance-based swaps.
// Full bounds stay outside the arena and inside spaceFar.
const layout=[
 ['Helios escort',0,[4700,1450,300],1.22,1.92,.17,.22],
 ['Helios port wing',0,[3600,-1550,-2700],.70,-.34,-.24,-.31],
 ['Helios starboard wing',0,[1400,2100,-4400],.70,2.38,.29,-.16],
 ['Helios freighter',1,[-1700,-1550,-4400],1.10,-1.12,-.11,.15],
 ['Atlas cargo lead',1,[-3900,1550,-2600],1.35,.72,.24,-.27],
 ['Atlas cargo wing',1,[-5000,-1050,250],1.04,-2.36,-.16,.11],
 ['Atlas escort',0,[-3650,1650,3200],.86,1.36,-.32,.37],
 ['Kepler shipyard',2,[-1100,-1600,5150],2.20,-.77,.34,.43],
 ['Kepler relay',3,[2200,1850,4400],1.35,2.72,-.38,-.24],
 ['Kepler cargo',1,[4300,-1700,2600],1.16,-1.81,.12,-.39],
 ['Kepler patrol',0,[500,2800,3300],.92,.38,-.49,.28],
];
export const OPEN_SPACE_FLEET=Object.freeze(layout.map(([name,model,origin,scale,yaw,pitch,roll])=>{
 const source=SPACE_OBSTACLES[model];
 return Object.freeze({name,origin:Object.freeze(origin),scale,axes:axes(yaw,pitch,roll),radius:source.radius*scale+2,parts:source.parts,type:source.type});
}));
