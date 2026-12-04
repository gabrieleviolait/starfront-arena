import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {decodeEgyptPalm,PALM_URL} from '../public/egypt-palm.js';
function fixture(){
 const p=new Float32Array([-2,-1,-1,2,-1,1,1,7,0]),n=new Float32Array([0,1,0,0,1,0,0,1,0]),uv=new Float32Array([0,0,1,0,1,1]),indices=new Uint32Array([0,1,2]);
 const chunks=[Buffer.from(p.buffer),Buffer.from(n.buffer),Buffer.from(uv.buffer),Buffer.from(indices.buffer),Buffer.from([137,80,78,71])],views=[];let offset=0;
 for(const chunk of chunks){views.push({buffer:0,byteOffset:offset,byteLength:chunk.length});offset+=chunk.length;}
 const json={asset:{version:'2.0'},buffers:[{byteLength:offset}],bufferViews:views,
 accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'},{bufferView:1,componentType:5126,count:3,type:'VEC3'},{bufferView:2,componentType:5126,count:3,type:'VEC2'},{bufferView:3,componentType:5125,count:3,type:'SCALAR'}],
 meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],materials:[{alphaCutoff:.7,pbrMetallicRoughness:{baseColorTexture:{index:0}}}],textures:[{source:0}],images:[{bufferView:4,mimeType:'image/png'}]};
 let str=JSON.stringify(json);while(str.length%4)str+=' ';
 const header=Buffer.alloc(20),bin=Buffer.alloc(8);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(28+str.length+offset,8);header.writeUInt32LE(str.length,12);header.writeUInt32LE(0x4e4f534a,16);bin.writeUInt32LE(offset,0);bin.writeUInt32LE(0x004e4942,4);
 const data=Buffer.concat([header,Buffer.from(str),bin,...chunks]);return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
}
test('palm decoder reads embedded alpha texture, indices and normalized Y-up mesh',()=>{
 const p=decodeEgyptPalm(fixture());
 assert.equal(p.vertices.length,24);assert.deepEqual([...p.indices],[0,1,2]);
 assert.equal(p.vertices[1],0);assert.equal(p.vertices[17],1);assert.equal(p.alpha,.7);assert.equal(p.image.type,'image/png');
 assert.ok([...p.vertices].every(Number.isFinite));
 assert.throws(()=>decodeEgyptPalm(new ArrayBuffer(16)));
});
const asset=new URL('../public/'+PALM_URL.replace(/^\.\//,''),import.meta.url);
test('installed original GLB contains the expected palm mesh and embedded PNG',{skip:!existsSync(asset)},()=>{
 const b=readFileSync(asset),p=decodeEgyptPalm(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 assert.equal(p.indices.length,5565);assert.equal(p.vertices.length,1464*8);assert.ok(p.image.size>0);assert.equal(p.alpha,.7);
});

test('imported palms are assigned permanently and only culled outside the view',()=>{
 const src=readFileSync(new URL('../public/egypt-palm.js',import.meta.url),'utf8');
 const renderer=src.slice(src.indexOf('export function createEgyptPalmRenderer'));
 assert.doesNotMatch(renderer,/quality\s*[<>]|Math\.hypot/);
 assert.match(renderer,/rendered\.add\(id\);\s*if\(!visible/);
 assert.match(renderer,/rendered\.clear\(\)/);
});
