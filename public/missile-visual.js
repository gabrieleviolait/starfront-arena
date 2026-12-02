import {cross,sub,unit} from './sim.js';

const NOZZLE_Z = -2.35, WIDTH_SCALE = 1.46, LENGTH_SCALE = 2.25;
export const MISSILE_NOZZLE = NOZZLE_Z*LENGTH_SCALE;
export const MISSILE_EXHAUST_LENGTH = 13.5;
export const MISSILE_EXHAUST_RADIUS = .64;

export function projectileBasis(velocity){
 const f=unit(velocity),r=unit(cross(Math.abs(f[1])>.95?[1,0,0]:[0,1,0],f));
 return {f,r,u:cross(f,r)};
}

export const MISSILE_FACES = (()=>{
 const steel=[.62,.68,.73], graphite=[.23,.27,.31], ceramic=[.84,.85,.82];
 const profile=[
  [-1.97,.16,graphite], [NOZZLE_Z,.245,[.14,.16,.19]],
  [NOZZLE_Z,.35,[.4,.43,.46]], [-2.08,.38,graphite],
  [-1.76,.32,[.45,.49,.52]], [.16,.32,steel],
  [.29,.324,[.77,.52,.16]], [.39,.32,[.72,.47,.12]],
  [1.32,.32,steel], [1.72,.30,ceramic], [2.28,.21,ceramic],
  [2.67,.09,[.77,.79,.78]], [2.77,.018,graphite]
 ];
 const angles=Array.from({length:12},(_,i)=>i*Math.PI/6);
 const rings=profile.map(([z,r])=>angles.map(a=>[r*Math.cos(a),r*Math.sin(a),z]));
 const faces=[];
 const append=(surface,color)=>{
  const points=surface.map(([x,y,z])=>[x*WIDTH_SCALE,y*WIDTH_SCALE,z*LENGTH_SCALE]);
  const normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
  faces.push({points,color,normal});
 };
 for(let i=1;i<rings.length;i++){
  const back=rings[i-1],front=rings[i],color=profile[i][2];
  for(let j=0;j<angles.length;j++){
   const k=(j+1)%angles.length;
   append([back[j],back[k],front[k],front[j]],color);
  }
 }
 append(rings[0].slice().reverse(),[.16,.11,.08]);
 append(rings.at(-1),graphite);

 const fins=[
  [[.28,-.43],[.91,-1.47],[.85,-1.93],[.29,-1.85]],
  [[.29,1.10],[.55,.65],[.54,.46],[.29,.50]]
 ];
 for(const outline of fins){
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
   const side=offset=>outline.map(([r,z])=>[c*r-s*offset,s*r+c*offset,z]);
   const top=side(.035),bottom=side(-.035);
   append(top,[.53,.59,.63]);
   append(bottom.slice().reverse(),[.33,.38,.43]);
   for(let j=0;j<top.length;j++){
    const k=(j+1)%top.length;
    append([bottom[j],bottom[k],top[k],top[j]],[.44,.50,.53]);
   }
  }
 }
 return faces;
})();
