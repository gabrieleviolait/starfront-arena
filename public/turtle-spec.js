// Shared local geometry coordinates, front +Z. No renderer dependency.
export const TURTLE_SCALE=Object.freeze([1.25,1.65,1.30]);
export const TURTLE_RADIUS=8.9;
export const TURTLE_MUZZLES=Object.freeze([-1,1].flatMap(side=>[-.21,.21].map(offset=>[(side*2.65+offset)*TURTLE_SCALE[0],-.46*TURTLE_SCALE[1],4.15*TURTLE_SCALE[2]])));
export const TURTLE_NOZZLES=Object.freeze([
 ...[-1,1].map(s=>[s*3.05*1.25,.05*1.65,-5.27*1.30,.90,.94]),
 ...[-1,1].map(s=>[s*.79*1.25,-.23*1.65,-4.73*1.30,.56,.77]),
 ...[-1,1].map(s=>[s*5.45,.16,-5.48,.63,.88])
]);
export const TURTLE_LIGHTS=Object.freeze([[7.02,.37,-1.50],[4.9,2.50,-1.95]]);
