// Shared Turtle geometry and hardpoints. Front +Z; widen and lengthen only.
export const TURTLE_SCALE=Object.freeze([1.25,1.65,1.30]);
export const TURTLE_PLANFORM=1.08;
export const turtlePlanform=([x,y,z])=>[x*TURTLE_PLANFORM,y,z*TURTLE_PLANFORM];
export const TURTLE_RADIUS=9.65;
export const TURTLE_DORSAL=Object.freeze({x:1.59,y:2.07,z:1.08});
export const TURTLE_REAR_MUZZLE=Object.freeze([.77,1.48,-.69]);
export const TURTLE_MUZZLES=Object.freeze([
 ...[-1,1].flatMap(side=>[-.21,.21].map(offset=>[(side*2.65+offset)*TURTLE_SCALE[0],-.46*TURTLE_SCALE[1],4.15*TURTLE_SCALE[2]])),
 ...[-1,1].map(side=>[side*TURTLE_DORSAL.x,TURTLE_DORSAL.y,TURTLE_DORSAL.z]),
 ...[-1,1].map(side=>TURTLE_REAR_MUZZLE.map((coord,axis)=>coord*TURTLE_SCALE[axis]*(axis===0?side:1)))
].map(turtlePlanform));
export const TURTLE_NOZZLES=Object.freeze([
 ...[-1,1].map(s=>[s*3.05*1.25,.05*1.65,-5.27*1.30,.90,.94]),
 ...[-1,1].map(s=>[s*.79*1.25,-.23*1.65,-4.73*1.30,.56,.77]),
 ...[-1,1].map(s=>[s*5.45,.16,-5.48,.63,.88])
].map(([x,y,z,r,d])=>[...turtlePlanform([x,y,z]),r,d*TURTLE_PLANFORM]));
export const TURTLE_LIGHTS=Object.freeze([[7.02,.37,-1.50],[4.9,2.50,-1.95]].map(turtlePlanform));
