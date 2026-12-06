// Explicit local-only benchmark. No upload, storage, hardware fingerprinting,
// player identifiers, endpoint URLs or persistent telemetry.
const finite=v=>Number.isFinite(v)?v:null;
const avg=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const round=n=>n===null?null:Math.round(n*1000)/1000;
export function frameSummary(samples){
 const times=samples.map(s=>s.interval).filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b);
 const mean=avg(times),slow=avg(times.slice(-Math.ceil(times.length*.01))),pct=p=>times.length?times[Math.max(0,Math.ceil(times.length*p)-1)]:null;
 const values=key=>samples.map(s=>s[key]).filter(Number.isFinite);
 return {samples:times.length,meanFrameMs:round(mean),fps:mean?round(1000/mean):null,onePercentLowFps:slow?round(1000/slow):null,p95FrameMs:round(pct(.95)),p99FrameMs:round(pct(.99)),meanMainThreadMs:round(avg(values('cpuMs'))),mainThreadMsPerSecond:mean&&values('cpuMs').length?round(avg(values('cpuMs'))*1000/mean):null,meanMainDraws:round(avg(values('draws'))),meanMainTriangles:round(avg(values('triangles'))),meshBufferBytes:values('meshBytes').at(-1)??null,unindexedMeshBufferBytes:values('originalMeshBytes').at(-1)??null,indexedMeshCount:values('indexedMeshCount').at(-1)??null,jsHeapBytes:values('heapBytes').at(-1)??null,meanRenderScale:round(avg(values('renderScale')))};
}
export function createLocalBenchmark(capacity=18000){
 const ring=new Array(capacity);let head=0,count=0,previous=null,enabled=true,context=null;
 function reset(){head=count=0;previous=null;context=null;}
 function pause(){previous=null;}
 function record(t,info){
  if(!enabled)return;
  // Do not mix maps or modes, and never count loading, background-tab or
  // intermission gaps as slow flight frames.
  const key=[info.map,info.mode,info.chaoz,info.quality,info.renderer,info.fpsLimit??0].join(':');
  if(context!==null&&context.key!==key)reset();
  context={key,map:info.map,mode:info.mode,chaoz:!!info.chaoz,quality:info.quality,renderer:info.renderer,fpsLimit:info.fpsLimit??0};
  if(previous!==null&&t>previous){
   ring[head]={interval:t-previous,cpuMs:finite(info.cpuMs),draws:finite(info.draws),triangles:finite(info.triangles),meshBytes:finite(info.meshBytes),originalMeshBytes:finite(info.originalMeshBytes),indexedMeshCount:finite(info.indexedMeshCount),heapBytes:finite(info.heapBytes),renderScale:finite(info.renderScale)};
   head=(head+1)%capacity;count=Math.min(count+1,capacity);
  }
  previous=t;
 }
 function report(){
  const samples=Array.from({length:count},(_,i)=>ring[(head-count+capacity+i)%capacity]);
  return {context:context?{...context}:null,enabled,...frameSummary(samples),notes:'Presented frame cadence; main-thread wall work includes skipped render callbacks; main-pass draw counts; mesh bytes include tracked static vertex/index uploads only, not total VRAM; unindexed bytes are the equivalent original vertex streams. Heap is optional browser JS heap. No data leaves this tab.'};
 }
 return {record,pause,report,reset,start(){enabled=true;pause();},stop(){enabled=false;pause();},get enabled(){return enabled;}};
}
export function attachLocalBenchmark(){
 if(typeof window==='undefined'||new URLSearchParams(location.search).get('benchmark')!=='1')return null;
 const b=createLocalBenchmark();
 window.StarfrontBenchmark=Object.freeze({
  report:b.report,reset:b.reset,start:b.start,stop:b.stop,
  download(){
   const blob=new Blob([JSON.stringify(b.report(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='starfront-performance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
 });
 document.addEventListener('visibilitychange',b.pause);
 return b;
}
