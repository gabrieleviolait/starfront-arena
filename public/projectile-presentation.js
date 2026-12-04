// Presentation only: keep the visible bolt within the actual travelled path.
export function projectShot(shot,seconds,wallFraction=()=>1){
 const dt=Math.max(0,seconds),delta=shot.vel.map(v=>v*dt);
 let pos=shot.pos.map((v,i)=>v+delta[i]);
 if(!shot.chaoz)return {...shot,pos};
 const fraction=Math.max(0,Math.min(1,wallFraction(shot.pos,pos)));
 pos=shot.pos.map((v,i)=>v+delta[i]*fraction);
 return {...shot,pos,travel:(shot.travel||0)+Math.hypot(...delta)*fraction};
}
export function laserLength(shot,own){
 const max=own?15:7;
 return shot.chaoz?Math.min(max,Math.max(0,shot.travel||0)):max;
}
