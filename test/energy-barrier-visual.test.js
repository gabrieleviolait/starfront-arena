import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BARRIER_KIND,BARRIER_GLSL} from '../public/shield-electric.js';
import {SOLAR_HALO_KIND,SOLAR_HALO_GLSL} from '../public/solar-light.js';
import {PLANET_KIND,PLANET_SURFACE_GLSL} from '../public/planet-materials.js';
import {SPACE_SURFACE_GLSL} from '../public/space-structures.js';
test('Energy Barrier uses a unique emissive blue shader, not the solar halo',async()=>{
 const render=await readFile(new URL('../public/render.js',import.meta.url),'utf8');
 assert.notEqual(BARRIER_KIND,SOLAR_HALO_KIND);
 assert.ok(!Object.values(PLANET_KIND).includes(BARRIER_KIND));
 const used=[render,SOLAR_HALO_GLSL,PLANET_SURFACE_GLSL,SPACE_SURFACE_GLSL].flatMap(source=>[...source.matchAll(/uKind\s*==\s*(\d+)\./g)].map(m=>Number(m[1])));
 assert.ok(!used.includes(BARRIER_KIND));
 assert.ok(BARRIER_GLSL.includes('uKind=='+BARRIER_KIND+'.'));
 assert.match(BARRIER_GLSL,/vec3\(\.045,\.30,1\.\)/);
 assert.match(BARRIER_GLSL,/gl_FragColor=vec4\(blue,/);
 assert.match(render,/draw\(planetLow,p\.pos,b,shape,\[1,1,1\],BARRIER_KIND\)/);
 assert.ok(render.indexOf('${BARRIER_GLSL}')<render.indexOf('${SOLAR_HALO_GLSL}'));
});
