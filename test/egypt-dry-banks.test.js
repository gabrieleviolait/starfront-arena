import test from 'node:test';
import assert from 'node:assert/strict';
import {nile,nileHalf,EGYPT_PYRAMIDS,EGYPT_SOLIDS,EGYPT_FLOOR} from '../public/egypt-map.js';
import {buildEgyptScene} from '../public/egypt-scene.js';
import {egyptExterior} from '../public/scenic-terrain.js';
import {egyptDunePanels,egyptFeaturePanels} from '../public/horizon-art.js';
import {egyptDryFootprint,egyptDryX,NILE_SCENIC_BOUNDS,NILE_SCENIC_MARGIN} from '../public/egypt-dry-banks.js';
test('The entire Nile meander lies inside the conservative scenery exclusion corridor',()=>{
 for(let z=-6200;z<=6200;z+=5){assert.ok(nile(z)-nileHalf(z)>=NILE_SCENIC_BOUNDS[0]);assert.ok(nile(z)+nileHalf(z)<=NILE_SCENIC_BOUNDS[1]);}
 for(const x of [-2000,400,900,1100,1500,2500]){const safe=egyptDryX(x,300);assert.ok(egyptDryFootprint([[safe-300,0,0],[safe+300,0,0]]));}
});
test('Pyramids, playable dunes, remote dune triangles and horizon features remain on dry banks',()=>{
 for(const p of EGYPT_PYRAMIDS)assert.ok(egyptDryFootprint([[p.x-p.half,0,p.z-p.half],[p.x+p.half,0,p.z+p.half]]));
 for(const s of EGYPT_SOLIDS.filter(s=>s.style==='dune'))assert.ok(egyptDryFootprint([s.min,s.max]));
 const dunes=egyptExterior(EGYPT_FLOOR,nile,nileHalf).filter(f=>f.material===8);assert.ok(dunes.length>1000);
 for(const face of dunes)assert.ok(egyptDryFootprint(face.points));
 for(const face of buildEgyptScene(false).filter(f=>f.material===8))assert.ok(egyptDryFootprint(face.points));
 for(const panel of [...egyptDunePanels(365,50),...egyptFeaturePanels('cliff',294,50),...egyptFeaturePanels('settlement',185,50)])assert.ok(egyptDryFootprint(panel.cells.flatMap(c=>c.points)));
});
