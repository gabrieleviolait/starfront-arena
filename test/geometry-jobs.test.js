import test from 'node:test';
import assert from 'node:assert/strict';
import {runGeometryJob,geometryTransfers} from '../public/geometry-jobs.js';
import {asteroidGeometry} from '../public/asteroid-geometry.js';
import {buildStructureMeshData} from '../public/space-structures.js';
import {OPEN_SPACE_FLEET} from '../public/open-space-fleet.js';
test('parallel rock job returns exact original float32 mesh and transferable buffer',async()=>{
 const opts={seed:2003,family:0,lod:3},result=await runGeometryJob('rock',opts);
 assert.deepEqual(result.vertices,new Float32Array(asteroidGeometry(opts)));
 assert.deepEqual(geometryTransfers(result),[result.vertices.buffer]);
});
test('parallel fleet preparation shares geometry and retains exact local material data',async()=>{
 const result=await runGeometryJob('structures',{fleet:true});
 assert.deepEqual(result,buildStructureMeshData(OPEN_SPACE_FLEET));
 assert.equal(result.indices.length,OPEN_SPACE_FLEET.length);
 assert.ok(result.groups.length<result.indices.length);
 assert.equal(new Set(geometryTransfers(result)).size,geometryTransfers(result).length);
});
