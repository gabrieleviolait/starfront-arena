// Shared render/simulation muzzle positions in hull-local units (front +Z).
import {TURTLE_MUZZLES} from './turtle-spec.js?v=3';
export const VIPER_CANNONS=Object.freeze([1.72,.34,.02,.72]);
export const SENTINEL_CANNONS=Object.freeze([1.72,1.04,-1.45,1]);
// Outer receiver sits on the original wingtip pod, with an open forward muzzle.
export const RENEGADE_OUTER_CANNONS=Object.freeze([4.18,-.29,-.62,1.30]);
const pair=(x,y,z)=>[-1,1].map(side=>[side*x,y,z]);
export const TITAN_WING_MUZZLES=Object.freeze([-1,1].flatMap(side=>[-.21,.21].map(offset=>[side*2.65+offset,-.46,4.15])));
export const TITAN_REAR_MUZZLE=Object.freeze([.92,1.38,-.69]);
const pairMuzzles=([x,y,z,scale],hullScale=1)=>pair(x,y,z+2.74*scale).map(v=>v.map(n=>n*hullScale));
export const LASER_MUZZLES=Object.freeze({
 interceptor:pairMuzzles(VIPER_CANNONS),
 assault:pair(2.28,-.12,.96),
 heavy:[...TITAN_WING_MUZZLES,...pair(...TITAN_REAR_MUZZLE)],
 raptor:pair(1.72,-.13,2.73),
 sentinel:pairMuzzles(SENTINEL_CANNONS,1.15),
 falcon:pair(2.28*.83,-.12,.96),
 renegade:[...pair(1.72,-.10,2.65),...pair(...RENEGADE_OUTER_CANNONS.slice(0,3))],
 turtle:TURTLE_MUZZLES
});
