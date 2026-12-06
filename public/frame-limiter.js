// Presentation scheduler; no timers, no change to simulation or input dt.
// A fractional deadline avoids locking e.g. 144 FPS to 90 on a 180 Hz display.
export const FPS_LIMITS=Object.freeze([0,60,90,120,144,180]);
export function createFrameLimiter(initial=0){
 let limit=0,next=null,elapsed=0;
 function reset(){next=null;elapsed=0;}
 function setLimit(value){
  const n=Number(value);
  limit=FPS_LIMITS.includes(n)?n:0;
  reset();
 }
 function sample(t,dt){
  if(!limit)return dt;
  const interval=1000/limit;
  elapsed+=dt;
  if(next!==null&&t+.1<next)return null;
  if(next===null||t-next>=interval)next=t+interval;
  else next+=interval;
  const delta=Math.min(.15,elapsed);
  elapsed=0;
  return delta;
 }
 setLimit(initial);
 return {sample,reset,setLimit,get limit(){return limit;}};
}
