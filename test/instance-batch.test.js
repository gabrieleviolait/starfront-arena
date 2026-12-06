import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createInstanceGroups,resetInstanceGroups,appendInstance,createInstanceBatch,INSTANCE_FLOATS} from '../public/instance-batch.js';
test('instancing preserves every position, scale and orientation, and reuses typed arrays',()=>{
 const groups=createInstanceGroups(12,44),data=groups[3].data;
 const axes={r:[1,0,0],u:[0,1,0],f:[0,0,1]};
 for(let i=0;i<44;i++)appendInstance(groups[i%12],[i,2,3],axes,5);
 assert.equal(groups.reduce((sum,g)=>sum+g.count,0),44);
 assert.deepEqual([...data.slice(0,INSTANCE_FLOATS)],[3,2,3,5,1,0,0,0,1,0,0,0,1]);
 resetInstanceGroups(groups);assert.equal(groups[3].count,0);assert.strictEqual(groups[3].data,data);
});
test('GPU submits all instances in one draw and resets divisors and attributes',()=>{
 const calls=[],gl={ARRAY_BUFFER:1,DYNAMIC_DRAW:2,FLOAT:3,TRIANGLES:4,createBuffer:()=>({}),bindBuffer(){},bufferData(){},bufferSubData(...a){calls.push(['upload',a[2].length]);},enableVertexAttribArray(){},vertexAttribPointer(...a){calls.push(['pointer',a[0],a[1],a[5]]);},disableVertexAttribArray(a){calls.push(['disable',a]);}};
 const ext={vertexAttribDivisorANGLE(...a){calls.push(['divisor',...a]);},drawArraysInstancedANGLE(...a){calls.push(['draw',...a]);}};
 const batch=createInstanceBatch(gl,ext,[3,4,5,6],44),[g]=createInstanceGroups(1,44);
 for(let i=0;i<4;i++)appendInstance(g,[i,0,0],{r:[1,0,0],u:[0,1,0],f:[0,0,1]},1);
 batch.draw(g,15360);
 assert.deepEqual(calls.filter(a=>a[0]==='draw'),[['draw',4,0,15360,4]]);
 assert.deepEqual(calls.filter(a=>a[0]==='divisor'&&a[2]===0),[3,4,5,6].map(a=>['divisor',a,0]));
 assert.deepEqual(calls.filter(a=>a[0]==='disable'),[3,4,5,6].map(a=>['disable',a]));
 assert.deepEqual(calls.filter(a=>a[0]==='upload'),[['upload',52]]);
});
test('render integration retains geometry, visibility and non-instanced fallback',()=>{
 const r=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(r,/j<rocks\.length/);assert.match(r,/if\(!visible\(r.p,r.r\)\)continue/);
 assert.match(r,/else draw\(rockLOD\(variant,SCENIC_GEOMETRY.rockMesh\)/);
 assert.match(r,/drawInstances\(rockLOD\(i,SCENIC_GEOMETRY.rockMesh\)/);
 assert.match(r,/finally\{gl.uniform1f\(u.uInstanced,0\);boundMesh=null;/);
 assert.match(r,/get\('instancing'\)==='off'/);
});

test('indexed instancing preserves instance count, range and triangle count',()=>{
 const calls=[],gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,DYNAMIC_DRAW:3,FLOAT:4,TRIANGLES:5,UNSIGNED_SHORT:6,createBuffer:()=>({}),bindBuffer(...a){calls.push(['bind',...a]);},bufferData(){},bufferSubData(){},enableVertexAttribArray(){},vertexAttribPointer(){},disableVertexAttribArray(){}};
 const ext={vertexAttribDivisorANGLE(){},drawElementsInstancedANGLE(...a){calls.push(['draw',...a]);}};
 const batch=createInstanceBatch(gl,ext,[3,4,5,6],44),[g]=createInstanceGroups(1,44);
 for(let i=0;i<3;i++)appendInstance(g,[i,0,0],{r:[1,0,0],u:[0,1,0],f:[0,0,1]},1);
 batch.draw(g,18,12,'element');
 assert.deepEqual(calls.filter(a=>a[0]==='draw'),[['draw',5,18,6,24,3]]);
 assert.deepEqual(calls.filter(a=>a[0]==='bind'&&a[1]===2),[['bind',2,'element'],['bind',2,null]]);
});
