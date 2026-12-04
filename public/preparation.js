// A renderer-owned task cache. Report real completed work, not fake timers.
// Never run two GPU preparation jobs concurrently on the same context.
export function nextPaint(){
 return new Promise(resolve=>{
  if(typeof requestAnimationFrame==='function'&&!(typeof document!=='undefined'&&document.hidden))requestAnimationFrame(()=>setTimeout(resolve,0));
  else setTimeout(resolve,0);
 });
}
export function createPreparation(yieldFrame=nextPaint){
 const completed=new Map();
 let tail=Promise.resolve();
 const unique=tasks=>[...new Map(tasks.map(task=>[task.id,task])).values()];
 function ready(tasks){return unique(tasks).every(t=>completed.has(t.id));}
 function run(tasks,onProgress=()=>{}){
  const list=unique(tasks);
  const job=tail.catch(()=>{}).then(async()=>{
   let count=list.filter(t=>completed.has(t.id)).length;
   let degraded=list.filter(t=>completed.get(t.id)===false).length;
   const notify=label=>onProgress({done:count,total:list.length,label,degraded});
   for(const task of list){
    if(completed.has(task.id))continue;
    notify(task.label);
    await yieldFrame();
    let ok=true;
    try{ok=(await task.run())!==false;}catch(error){
     if(!task.optional)throw error;
     console.warn('Asset fallback:',task.id,error);ok=false;
    }
    if(!ok&&!task.optional)throw Error('Preparation failed: '+task.id);
    completed.set(task.id,ok);count++;if(!ok)degraded++;
   }
   notify('Risorse pronte');
   return {done:count,total:list.length,degraded};
  });
  tail=job;return job;
 }
 return {run,ready};
}
