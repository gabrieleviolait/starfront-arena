import test from 'node:test';
import assert from 'node:assert/strict';
import {globalPoint,navigationLayout} from '../public/navigation.js';
import {SUN,CELESTIAL,stationPosition} from '../public/space-scene.js';
test('global navigation uses actual map coordinates and fixed north',()=>{assert.equal(globalPoint([0,30,0],'space',124)[0],62);assert.equal(globalPoint([900,0,0],'space',124)[0],119);assert.equal(globalPoint([0,0,-900],'space',124)[1],5);assert.equal(globalPoint([0,0,300],'carrier',124)[1],119);for(const [w,h,touch] of [[1440,900,false],[1024,600,false],[390,844,true],[320,480,true]]){const p=navigationLayout(w,h,touch);assert.ok(p.x+p.size*2+p.gap<=w);assert.ok(p.y+p.size+13<=h)}});
test('celestial objects and station remain outside playable horizontal arena',()=>{assert.ok(CELESTIAL.length===6);for(const p of CELESTIAL)assert.ok(Math.hypot(p.pos[0],p.pos[2])-p.radius>900);assert.ok(Math.hypot(SUN[0],SUN[2])>1240);for(const t of [0,60,120,1000]){const p=stationPosition(t);assert.ok(Math.hypot(p[0],p[2])-85>900)}});
