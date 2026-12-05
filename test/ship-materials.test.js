import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {SHIP_MATERIALS,SHIP_SURFACE_GLSL,canvasMetalColor} from '../public/ship-materials.js';import {SHIPS} from '../public/sim.js';import {SPECIAL_LIVERY_GLSL} from '../public/ship-liveries.js';
test('all seven classes have distinct bounded alloy and finish parameters',()=>{assert.deepEqual(Object.keys(SHIP_MATERIALS).sort(),Object.keys(SHIPS).sort());for(const m of Object.values(SHIP_MATERIALS))for(const v of [m.hull,m.finish,m.accent])assert.ok(v.length===3&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=1));assert.equal(new Set(Object.values(SHIP_MATERIALS).map(m=>m.hull.join(','))).size,Object.keys(SHIPS).length);assert.ok(SHIP_MATERIALS.heavy.finish[0]>SHIP_MATERIALS.interceptor.finish[0]);assert.ok(SHIP_MATERIALS.falcon.hull[0]>SHIP_MATERIALS.raptor.hull[0])});
test('ship surface has no periodic panel pattern or texture fetch; renderer uses it',()=>{assert.ok(SHIP_SURFACE_GLSL.includes(SPECIAL_LIVERY_GLSL));assert.doesNotMatch(SHIP_SURFACE_GLSL.replace(SPECIAL_LIVERY_GLSL,''),/sin\(|cos\(|fract\(|texture2D\(/);assert.doesNotMatch(SHIP_SURFACE_GLSL,/texture2D\(/);assert.match(SHIP_SURFACE_GLSL,/if\(uSpecialLivery==2\)\{decal=hungerMask\(local\)/);assert.match(SHIP_SURFACE_GLSL,/if\(uSpecialLivery==3\)\{decal=beastMask\(local\)/);assert.match(SHIP_SURFACE_GLSL,/if\(uSpecialLivery==5\)\{chaoz=chaozPaint\(local,uTime\)/);assert.match(SHIP_SURFACE_GLSL,/reflect\(-V,N\)/);const src=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');assert.match(src,/uKind==14\.\)\{(?:vec3 hullColor=|gl_FragColor=vec4\()shipSurface\(/);assert.match(src,/const material=SHIP_MATERIALS\[p.ship\]/);assert.match(src,/const surface=p.dead\?18:14/);assert.doesNotMatch(src,/sin\(vLocal.z\*3\.1\)/);assert.match(canvasMetalColor('#77818a',[0,1,0],SHIP_MATERIALS.assault),/^rgb\(/);assert.equal(canvasMetalColor('#ff0000',[0,1,0],SHIP_MATERIALS.raptor,true),'#ff0000')});

test('Total Black recolors hull while preserving glass, fixed details and independent nozzle finish',()=>{
 const normal=[0,1,0],m=SHIP_MATERIALS.raptor;
 assert.notEqual(canvasMetalColor('#77818a',normal,m,false,null,true),canvasMetalColor('#77818a',normal,m));
 assert.equal(canvasMetalColor('#17384e',normal,m,false,null,true),'#17384e');
 assert.equal(canvasMetalColor('#ff2529',normal,m,true,null,true),'#ff2529');
 assert.equal(canvasMetalColor('#101010',normal,m,false,null,true),'#101010');
 assert.match(SHIP_SURFACE_GLSL,/if\(paint.r<-5.5\)return vec3\(1.,.055,.075\)/);
 assert.match(SHIP_SURFACE_GLSL,/blackCoverage=\(uTotalBlack\|\|uSpecialLivery==2\|\|uSpecialLivery==4\)\?/);
 assert.doesNotMatch(SHIP_SURFACE_GLSL,/if\(uTotalBlack\)c=/);
 const renderer=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.doesNotMatch(renderer,/p.dead\|\|p.livery==='total-black'/);
 assert.doesNotMatch(renderer,/color=totalBlack\?/);
});

test('technical lights remain separate from selectable hull paint',()=>{assert.match(SHIP_SURFACE_GLSL,/paint.r<-6.5/);assert.match(SHIP_SURFACE_GLSL,/vec3\(\.94,\.07,\.22\):vec3\(\.10,\.75,\.98\)/);const renderer=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');assert.match(renderer,/color\[0\]===-7/);});
