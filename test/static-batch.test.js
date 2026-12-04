import test from 'node:test';
import assert from 'node:assert/strict';
import {packStaticBatches} from '../public/static-batch.js';
import {buildStructureMeshData,createSpaceStructuresGL} from '../public/space-structures.js';
import {OPEN_SPACE_FLEET} from '../public/open-space-fleet.js';
test('packed static buffers preserve every vertex and the original shader-kind order',()=>{
 const data=buildStructureMeshData(OPEN_SPACE_FLEET);
 let before=0,after=0;
 for(const group of data.groups){
  const packed=packStaticBatches(group);
  let offset=0;for(const b of group){assert.deepEqual(packed.vertices.subarray(offset,offset+b.vertices.length),b.vertices);offset+=b.vertices.length;}
  assert.equal(packed.ranges.reduce((n,r)=>n+r.count,0),packed.vertices.length/9);
  const old=group.flatMap(b=>Array(b.vertices.length/27).fill(b.kind)),next=packed.ranges.flatMap(r=>Array(r.count/3).fill(r.kind));
  assert.deepEqual(next,old);before+=group.length;after+=packed.ranges.length;
 }
 assert.ok(after<=before);
 console.log('Unique fleet source material draws:',before,'->',after);
});
test('fleet grouping keeps per-shape visibility and identical geometry submissions',()=>{
 const data=buildStructureMeshData(OPEN_SPACE_FLEET),render=createSpaceStructuresGL(vertices=>({count:vertices.length/9}),OPEN_SPACE_FLEET,data),old=[],next=[];
 const visible=origin=>origin[0]>0;
 render((m,origin,axes,scale,tint,kind)=>old.push([m,origin,axes,scale,kind]),visible);
 render(()=>assert.fail('expected grouped draws'),visible,null,1,(m,kind,shapes,shown)=>{for(const shape of shapes)if(shown.has(shape))next.push([m,shape.origin,shape.axes,shape.scale??1,kind]);});
 assert.equal(next.length,old.length);
 for(const x of old)assert.ok(next.some(y=>x.every((v,i)=>v===y[i])));
});
