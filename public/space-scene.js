// Cinematic background, deliberately not an astronomically scaled solar system.
// Real albedo imagery and visual rotations are in planet-materials.js; physical positions remain unchanged.
export const SUN=[2600,700,-3400];
export const CELESTIAL=[
 {name:'Earth',pos:[-1900,-650,-2500],radius:820,kind:2,color:[1,1,1],cpu:['#2365a1','#bde3fc']},
 {name:'Moon',pos:[-2500,350,-1900],radius:170,kind:10,color:[.64,.63,.61],cpu:['#77787d','#d5d4ce']},
 {name:'Mars',pos:[-3300,200,1700],radius:380,kind:10,color:[.79,.32,.16],cpu:['#a34e32','#e8a481']},
 {name:'Jupiter',pos:[3100,-600,1050],radius:680,kind:11,color:[1,1,1],cpu:['#b39270','#f0d7b4']},
 {name:'Saturn',pos:[1750,-410,2550],radius:360,kind:7,color:[1,1,1],rings:true,cpu:['#a58a61','#e2c99a']},
 {name:'Neptune',pos:[-600,1150,3900],radius:430,kind:12,color:[1,1,1],cpu:['#2055ad','#85bbff']}
];
export function stationPosition(t){const a=t*.009;return [-1230+Math.cos(a)*110,130+Math.sin(a*.7)*42,-1650+Math.sin(a)*110]}

// Complete satellites on slow, stylised background trajectories, outside the arena.
export const SATELLITES=[
 {name:'Relay',center:[1640,190,-370],orbit:90,phase:0.4,rate:.012,scale:6.5,type:'relay'},
 {name:'Explorer',center:[-980,280,1480],orbit:110,phase:2.1,rate:.008,scale:7.5,type:'probe'}
];
export function satellitePosition(s,t){const a=s.phase+t*s.rate;return [s.center[0]+Math.cos(a)*s.orbit,s.center[1]+Math.sin(a*.7)*35,s.center[2]+Math.sin(a)*s.orbit]}
