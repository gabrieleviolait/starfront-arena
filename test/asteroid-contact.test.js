import test from 'node:test';
import assert from 'node:assert/strict';
import {sweepSphereTriangle} from '../public/asteroid-contact.js';
const a=[0,0,0],b=[10,0,0],c=[0,10,0],n=[0,0,1];
test('rock sphere sweep detects face and edge but allows clear and separating motion',()=>{
 assert.ok(Math.abs(sweepSphereTriangle([2,2,5],[2,2,-5],1,a,b,c,n).t-.4)<1e-8);
 assert.equal(sweepSphereTriangle([2,2,1.1],[8,2,1.1],1,a,b,c,n).t,1);
 assert.equal(sweepSphereTriangle([2,2,1],[2,2,4],1,a,b,c,n).t,1);
 assert.ok(sweepSphereTriangle([5,-3,.5],[5,1,.5],1,a,b,c,n).t<1);
 assert.equal(sweepSphereTriangle([5,-1.1,.5],[8,-1.1,.5],1,a,b,c,n).t,1);
});
