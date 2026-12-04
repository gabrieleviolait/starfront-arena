import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SOLAR_RADIUS,SOLAR_HALO_RADIUS,SOLAR_HALO_KIND,SOLAR_HALO_GLSL,drawSolarHalo} from '../public/solar-light.js';
test('solar halo is larger than the previous one without changing the photosphere',()=>{
 assert.equal(SOLAR_RADIUS,340);assert.ok(SOLAR_HALO_RADIUS>1000&&SOLAR_HALO_RADIUS/SOLAR_RADIUS===3.5);
 assert.equal(SOLAR_HALO_KIND,34);assert.match(SOLAR_HALO_GLSL,/1\.-smoothstep\(\.72,1\.,r\)/);
 const calls=[],stops=[],ctx={save(){calls.push('save')},restore(){calls.push('restore')},createRadialGradient(...a){calls.push(a);return {addColorStop(...s){stops.push(s)}}},beginPath(){},arc(...a){calls.push(a)},fill(){}};
 drawSolarHalo(ctx,{x:10,y:20},100);
 assert.equal(calls[0],'save');assert.equal(calls.at(-1),'restore');assert.equal(calls[1][5],350);
 assert.equal(stops.at(-1)[0],1);assert.match(stops.at(-1)[1],/,0\)$/);
});
test('both space maps share the new corona; interior shading does not inherit it',()=>{
 const s=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(s,/drawSolarPanorama\(t,CARRIER_SUN,CARRIER_CELESTIAL\)/);
 assert.match(s,/drawSolarPanorama\(t\);/);
 assert.match(s,/SOLAR_HALO_RADIUS,\[1,1,1\],SOLAR_HALO_KIND/);
 assert.match(s,/drawSolarHalo\(sky,sun,radius\)/);assert.match(s,/drawSolarHalo\(ctx,sun,radius\)/);
 assert.match(s,/gl.uniform1f\(u.uSolarBoost,map==='space'\?1:0\)/);
});
