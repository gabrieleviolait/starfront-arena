import test from 'node:test';import assert from 'node:assert/strict';import {INTERIOR,INTERIOR_ITEMS,flowIntensity,FLOW_PERIOD,FLOW_SPEED,INTERIOR_GLSL,bakeInterior} from '../public/carrier-interior.js';import {WALLS,clearPosition} from '../public/maps.js';
import {LOWER_DECK_PROPS,lowerDeckArcs} from '../public/carrier-lower-deck.js';
test('all interior batches contain finite geometry that stays on exposed walls',()=>{assert.equal(INTERIOR.shell.length,WALLS.length);for(const list of Object.values(INTERIOR))assert.ok(list.length>0);assert.ok(INTERIOR_ITEMS.length<20000);for(const item of INTERIOR_ITEMS){const w=item.wall;assert.equal(item.points.length,4);for(const p of item.points){assert.ok(p.every(Number.isFinite));const offset=(p[w.axis]-w.plane)*w.normal;assert.ok(offset>=-1e-8&&offset<=.037);for(const a of [w.u,w.v])assert.ok(p[a]>=w.min[a]-1e-8&&p[a]<=w.max[a]+1e-8);}}});
test('light waves advance at fixed speed and wrap smoothly',()=>{assert.equal(flowIntensity(24,0),1);assert.equal(flowIntensity(24+FLOW_SPEED,1),1);assert.ok(flowIntensity(24,1)<.5);assert.ok(Math.abs(flowIntensity(17,2)-flowIntensity(17+FLOW_PERIOD,2))<1e-8);assert.ok(Math.abs(flowIntensity(17,2)-flowIntensity(17,50))<1e-8);assert.match(INTERIOR_GLSL,/carrierFlow/);for(const item of INTERIOR.flowX)assert.equal(item.axis,0);for(const item of INTERIOR.flowZ)assert.equal(item.axis,2)});

test('lower-deck fixtures and continuous and intermittent electrical arcs fit inside the hull',()=>{
 for(const {faces} of LOWER_DECK_PROPS)for(const {points} of faces){
  assert.ok(points.every(p=>clearPosition(p)));
 }
 const samples=Array.from({length:80},(_,i)=>lowerDeckArcs(i*.1,()=>true));
 assert.ok(samples.every(arcs=>arcs.some(arc=>!arc.period)));
 assert.ok(samples.some(arcs=>arcs.some(arc=>arc.period)));
 assert.ok(samples.some(arcs=>arcs.every(arc=>!arc.period)));
 assert.ok(samples.flat().every(arc=>arc.points.every(p=>clearPosition(p))));
});

test('baked interior covers each wall exactly once and preserves its visible material', () => {
 const byWall = new Map(WALLS.map(wall => [wall, []]));
 for (const tile of bakeInterior()) byWall.get(tile.wall).push(tile);

 function bounds(points, axis) {
  const values = points.map(point => point[axis]);
  return [Math.min(...values), Math.max(...values)];
 }
 for (const [wall, tiles] of byWall) {
  const {u, v, axis, plane, normal, min, max} = wall;
  const layers = INTERIOR_ITEMS.filter(item => item.wall === wall).map(item => ({
   ...item, u: bounds(item.points, u), v: bounds(item.points, v),
   inset: (item.points[0][axis] - plane) * normal,
  })).sort((a, b) => b.inset - a.inset);
  const rects = tiles.map(tile => {
   assert.ok(tile.points.every(point => point[axis] === plane));
   return {...tile, u: bounds(tile.points, u), v: bounds(tile.points, v)};
  });
  let area = 0;
  for (const [i, tile] of rects.entries()) {
   const [u0, u1] = tile.u, [v0, v1] = tile.v;
   assert.ok(u0 >= min[u] && u1 <= max[u] && v0 >= min[v] && v1 <= max[v]);
   assert.ok(u0 < u1 && v0 < v1);
   area += (u1 - u0) * (v1 - v0);
   for (let j = 0; j < i; j++) {
    const other = rects[j];
    assert.ok(u0 >= other.u[1] || u1 <= other.u[0] || v0 >= other.v[1] || v1 <= other.v[0]);
   }
   const x = (u0 + u1) / 2, y = (v0 + v1) / 2;
   const top = layers.find(layer => x > layer.u[0] && x < layer.u[1] && y > layer.v[0] && y < layer.v[1]);
   assert.equal(tile.kind, top.kind);
   assert.deepEqual(tile.color, top.color);
  }
  assert.ok(Math.abs(area - (max[u] - min[u]) * (max[v] - min[v])) < 1e-8);
 }
});
