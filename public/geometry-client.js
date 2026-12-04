// One dedicated local worker; transferable typed arrays, no telemetry.
let worker=null,sequence=0,disabled=false,idleTimer=null;
const pending=new Map();
function stop(error){
 clearTimeout(idleTimer);const old=worker;worker=null;disabled=true;old?.terminate();
 for(const job of pending.values()){clearTimeout(job.timer);job.reject(error);}
 pending.clear();
}
export function geometryJob(type,args={},transfer=[]){
 if(disabled||typeof Worker==='undefined'||typeof window==='undefined'||new URLSearchParams(location.search).get('geometryworker')==='off')return Promise.reject(Error('Geometry worker unavailable'));
 try{
  clearTimeout(idleTimer);
  if(!worker){
   worker=new Worker(new URL('./geometry-worker.js?v=2',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>{
    const job=pending.get(data.id);if(!job)return;
    pending.delete(data.id);clearTimeout(job.timer);
    if(data.error)job.reject(Error(data.error));else job.resolve(data.result);
    if(!pending.size)idleTimer=setTimeout(()=>{if(!pending.size){worker?.terminate();worker=null;}},15000);
   };
   worker.onerror=()=>stop(Error('Geometry worker failed'));
   worker.onmessageerror=()=>stop(Error('Geometry worker message failed'));
  }
  return new Promise((resolve,reject)=>{
   const id=++sequence,timer=setTimeout(()=>stop(Error('Geometry worker timed out')),45000);
   pending.set(id,{resolve,reject,timer});
   try{worker.postMessage({id,type,args},transfer);}catch(error){clearTimeout(timer);pending.delete(id);reject(error);}
  });
 }catch(error){stop(error);return Promise.reject(error);}
}
