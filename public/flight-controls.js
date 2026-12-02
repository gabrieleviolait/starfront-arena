// Freehand mouse flight: a persistent, screen-relative flight stick.
export function mouseAxes(x,y,radius,deadZone=.075){const nx=x/Math.max(1,radius),ny=-y/Math.max(1,radius),mag=Math.hypot(nx,ny);if(mag<=deadZone)return [0,0];const strength=Math.pow(Math.min(1,(mag-deadZone)/(1-deadZone)),1.35);return [nx/mag*strength,ny/mag*strength]}
export function smoothAxes(previous,target,dt){const alpha=1-Math.exp(-Math.max(0,dt)*13);return previous.map((v,i)=>{const x=v+(target[i]-v)*alpha;return Math.abs(x)<.001?0:x})}

// Match the steering already displayed over the elapsed part of a fixed tick.
export function blendSteering(previous,input,elapsed,dt){
 if(!elapsed)return input;
 const weight=dt/(elapsed+dt);
 return {
  ...input,
  yaw:previous.yaw+(input.yaw-previous.yaw)*weight,
  pitch:previous.pitch+(input.pitch-previous.pitch)*weight,
  bank:previous.bank+(input.bank-previous.bank)*weight
 };
}

 // Inner circle = aim. Only the horizontal component of the outer annulus
 // commands manual banking; pushing straight up/down still changes altitude.
 export function touchFlightAxes(x,y,inner,outer){
  const aim=mouseAxes(x,y,inner);
  const magnitude=Math.hypot(x,y);
  const travel=Math.max(0,Math.min(1,(magnitude-inner)/Math.max(1,outer-inner)));
  const lateral=magnitude>0?x/magnitude:0;
  const bank=travel*Math.sign(lateral)*Math.min(1,Math.max(0,(Math.abs(lateral)-.28)/.52));
  // Once beyond the inner circle, moving farther sideways is a bank
  // command, not extra yaw. At full bank the pilot can hold a straight line.
  return {aim:[aim[0]*(1-Math.abs(bank)),aim[1]],bank};
 }
