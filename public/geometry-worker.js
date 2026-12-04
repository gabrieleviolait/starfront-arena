import {runGeometryJob,geometryTransfers} from './geometry-jobs.js?v=2';
self.onmessage=async({data:{id,type,args}})=>{
 try{const result=await runGeometryJob(type,args);self.postMessage({id,result},geometryTransfers(result));}
 catch(error){self.postMessage({id,error:String(error.message||error)});}
};
