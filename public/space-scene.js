// Cinematic background, deliberately not an astronomically scaled solar system.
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
