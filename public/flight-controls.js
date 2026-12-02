// Freehand mouse flight: a persistent, screen-relative flight stick.
export function mouseAxes(x,y,radius,deadZone=.075){const nx=x/Math.max(1,radius),ny=-y/Math.max(1,radius),mag=Math.hypot(nx,ny);if(mag<=deadZone)return [0,0];const strength=Math.pow(Math.min(1,(mag-deadZone)/(1-deadZone)),1.35);return [nx/mag*strength,ny/mag*strength]}
export function smoothAxes(previous,target,dt){const alpha=1-Math.exp(-Math.max(0,dt)*13);return previous.map((v,i)=>{const x=v+(target[i]-v)*alpha;return Math.abs(x)<.001?0:x})}
