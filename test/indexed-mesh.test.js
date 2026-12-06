import test from 'node:test';
import assert from 'node:assert/strict';
import {indexExactMesh,drawMesh} from '../public/indexed-mesh.js';
import {plasmaGeometry} from '../public/plasma.js';
import {asteroidGeometry} from '../public/asteroid-geometry.js';
import {packStaticBatches} from '../public/static-batch.js';
const bits=a=>new Uint32Array(a.buffer,a.byteOffset,a.length);
function expanded(result){
 const source=bits(result.vertices),out=new Uint32Array(result.indices.length*9);
 for(let i=0;i<result.indices.length;i++)out.set(source.subarray(result.indices[i]*9,result.indices[i]*9+9),i*9);
 return out;
}
test('lossless indexing retains all Float32 bit patterns, triangles and order, including normals, color and signed zero',()=>{
 const data=[];
 for(let i=0;i<120;i++)for(const p of [[0,0,0],[1,0,0],[0,1,0]])data.push(...p,0,0,1,1,.5,0);
 const src=new Float32Array(data);
 src[0]=-0;src[12]=-0;src[15]=.75;src[23]=.5;
 const result=indexExactMesh(src);assert.ok(result);
 assert.deepEqual(expanded(result),bits(src));
 assert.equal(result.indices.length,src.length/9);
 assert.ok(result.vertices.byteLength+result.indices.byteLength<=src.byteLength*.9);
});
test('existing geometry is reconstructed exactly whenever indexing is beneficial',()=>{
 const streams=[plasmaGeometry(12,20,true),plasmaGeometry(6,8,true),asteroidGeometry({seed:2003,lod:2})];
 let sourceBytes=0,uploadBytes=0;
 for(const stream of streams){
  const src=new Float32Array(stream),packed=indexExactMesh(src);
  sourceBytes+=src.byteLength;
  uploadBytes+=packed?packed.vertices.byteLength+packed.indices.byteLength:src.byteLength;
  if(packed)assert.deepEqual(expanded(packed),bits(src));
 }
 assert.ok(uploadBytes<=sourceBytes);
 console.log('Exact source geometry bytes:',sourceBytes,'->',uploadBytes);
});
test('packed material offsets and triangle winding remain exact',()=>{
 const face=[0,0,0,0,0,1,1,0,0,1,0,0,0,0,1,1,0,0,0,1,0,0,0,1,1,0,0];
 const groups=[{kind:0,vertices:new Float32Array(Array.from({length:40},()=>face).flat())},{kind:1,vertices:new Float32Array(Array.from({length:40},()=>face).flat())}];
 const packed=packStaticBatches(groups),result=indexExactMesh(packed.vertices);assert.ok(result);
 const raw=expanded(result);
 for(const range of packed.ranges)assert.deepEqual(raw.subarray(range.first*9,(range.first+range.count)*9),bits(packed.vertices).subarray(range.first*9,(range.first+range.count)*9));
});
test('small, unsupported and non-beneficial streams stay unindexed',()=>{
 assert.equal(indexExactMesh(new Float32Array(27)),null);
 assert.equal(indexExactMesh(new Float32Array(60003*9)),null);
 const src=new Float32Array(120*9);for(let i=0;i<120;i++)src[i*9]=i;
 assert.equal(indexExactMesh(src),null);
});
test('WebGL indexed and normal draw paths keep count and range, and reset element binding',()=>{
 const calls=[],gl={ELEMENT_ARRAY_BUFFER:1,TRIANGLES:2,UNSIGNED_SHORT:3,bindBuffer(...a){calls.push(['bind',...a]);},drawElements(...a){calls.push(['elements',...a]);},drawArrays(...a){calls.push(['arrays',...a]);}};
 drawMesh(gl,{index:'index',first:12,count:18});drawMesh(gl,{first:6,count:9});
 assert.deepEqual(calls,[['bind',1,'index'],['elements',2,18,3,24],['bind',1,null],['arrays',2,6,9]]);
});
