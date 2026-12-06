import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const rootArg=process.argv.indexOf('--root'),root=resolve(rootArg>=0?process.argv[rootArg+1]:'.');
const sim=await import(pathToFileURL(resolve(root,'public/sim.js')).href);
const {makeMatch,joinMatch,stepMatch,matchSnapshot,setInput,LIMIT,TICK}=sim;
const scenarios=process.argv.includes('--all-maps')?['space','carrier','city','arctic','jungle','egypt'].flatMap(map=>[[map,false],[map,true]]):[['space',false],['carrier',false],['space',true]];
const seedRandom=()=>{let seed=0x5f23c911;return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);};
const quantile=(list,p)=>{const a=[...list].sort((a,b)=>a-b);return a[Math.max(0,Math.ceil(a.length*p)-1)];};
const output=[];
for(const [map,chaoz] of scenarios){
 const originalRandom=Math.random;Math.random=seedRandom();
 try{
  const time=1700000000000,w=makeMatch(map,sim.arenaCapacity?.(map,'tdm')??LIMIT,'tdm',chaoz);
  joinMatch(w,'benchmark-pilot','Synthetic pilot','assault','base',time);
  const digest=createHash('sha256'),warmup=80,ticks=240,times=[];
  function tick(i){
   const p=w.players.get('benchmark-pilot');
   if(p)setInput(w,p,{throttle:1,yaw:i%100<50?.22:-.22,pitch:.08,fire:i%3===0,missile:i%17===0,boost:i%80<35},i+1);
   const now=time+Math.round((i+1)*TICK*1000);
   stepMatch(w,now);
   if(i%2===1)digest.update(JSON.stringify(matchSnapshot(w,now)));
  }
  for(let i=0;i<warmup;i++)tick(i);
  if(global.gc)global.gc();
  const heapBefore=process.memoryUsage().heapUsed,cpuStart=process.cpuUsage(),start=performance.now();
  for(let i=0;i<ticks;i++){const t=performance.now();tick(warmup+i);times.push(performance.now()-t);}
  const wallMs=performance.now()-start,cpu=process.cpuUsage(cpuStart),mem=process.memoryUsage();
  output.push({map,chaoz,pilots:w.match.slots,ticks,tickHz:1/TICK,snapshotHz:1/TICK/2,stateDigest:digest.digest('hex'),wallMs,cpuMs:(cpu.user+cpu.system)/1000,cpuMsPerTick:(cpu.user+cpu.system)/1000/ticks,meanTickWallMs:wallMs/ticks,p95TickWallMs:quantile(times,.95),p99TickWallMs:quantile(times,.99),heapBeforeBytes:heapBefore,heapAfterBytes:mem.heapUsed,rssBytes:mem.rss});
 }finally{Math.random=originalRandom;}
}
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,scenarios:output,notes:'Synthetic Node.js simulation and serialization; process CPU and heap are not Cloudflare production billing CPU or memory.'},null,2));
