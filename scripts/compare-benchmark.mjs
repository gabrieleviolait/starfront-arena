import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [before,after]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')));
assert.equal(before.scenarios.length,after.scenarios.length);
const results=before.scenarios.map((a,i)=>{
 const b=after.scenarios[i];assert.equal(a.map,b.map);assert.equal(a.chaoz,b.chaoz);assert.equal(a.ticks,b.ticks);
 return {map:a.map,chaoz:a.chaoz,beforePilots:a.pilots,afterPilots:b.pilots,sameState:a.stateDigest===b.stateDigest,beforeCpuMsPerTick:a.cpuMsPerTick,afterCpuMsPerTick:b.cpuMsPerTick,cpuChangePercent:(b.cpuMsPerTick/a.cpuMsPerTick-1)*100,beforeP95WallMs:a.p95TickWallMs,afterP95WallMs:b.p95TickWallMs,beforeHeapBytes:a.heapAfterBytes,afterHeapBytes:b.heapAfterBytes};
});
console.log(JSON.stringify(results,null,2));
if(!process.argv.includes('--historical-gameplay-baseline'))assert.ok(results.every(x=>x.sameState),'Synthetic simulation state differs from the baseline');
else console.error('Historical comparison is informational: arena populations and seeded bot selection intentionally changed. Exact determinism is checked separately against the current revision.');
