import test from 'node:test';
import assert from 'node:assert/strict';
import {titanGeometry,TITAN_MOUNTS,TITAN_NAV} from '../public/titan-geometry.js';
test('Titan hull is larger than the CC0 model, symmetric and finite',()=>{const v=titanGeometry(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];assert.ok(v.length%27===0);for(let i=0;i<v.length;i+=9){for(let k=0;k<3;k++){assert.ok(Number.isFinite(v[i+k]));lo[k]=Math.min(lo[k],v[i+k]);hi[k]=Math.max(hi[k],v[i+k]);}assert.ok(Math.abs(Math.hypot(...v.slice(i+3,i+6))-1)<1e-5)}assert.ok(hi[0]-lo[0]>11.2);assert.ok(hi[2]-lo[2]>9.8);assert.ok(hi[1]-lo[1]>2.5);assert.ok(Math.abs(lo[0]+hi[0])<.001);assert.ok(v.length/27>=9264&&v.length/27<10000);assert.ok(titanGeometry(false).length<v.length);assert.equal(TITAN_MOUNTS.length,4);assert.equal(TITAN_NAV.length,2);for(const [x,y,z,rad] of TITAN_MOUNTS){assert.ok(z<-4.5&&rad>.3);assert.ok(x>=lo[0]&&x<=hi[0])}});

test('Turtle-only outboard shoulder cut is symmetric and leaves the original Titan unchanged',()=>{
 const normal=titanGeometry(false,false),cut=titanGeometry(false,false,true);
 assert.ok(normal.every(Number.isFinite)&&cut.every(Number.isFinite));
 // Compare only the aft shoulder geometry; Titan's independent dorsal armour
 // lies forward of this region and must not affect the shoulder-cut test.
 const aftTriangles=mesh=>{let count=0;for(let i=0;i<mesh.length;i+=27)if([0,9,18].every(j=>mesh[i+j+2]<-3.5+1e-5))count++;return count;};
 assert.ok(aftTriangles(cut)>aftTriangles(normal));
 assert.deepEqual(normal,titanGeometry(false,false,false));
 const edge=(mesh,side)=>{let x=0;for(let i=0;i<mesh.length;i+=9)if(Math.abs(mesh[i+2]+4.98)<1e-5&&mesh[i]*side>2.8)x=Math.max(x,mesh[i]*side);return x;};
 for(const side of [-1,1])assert.ok(edge(normal,side)-edge(cut,side)>.18);
 assert.ok(Math.abs(edge(cut,1)-edge(cut,-1))<1e-6);
});
