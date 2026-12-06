import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=(await readFile(new URL('../server/worker.js',import.meta.url),'utf8')).replace("import {DurableObject} from 'cloudflare:workers';","class DurableObject {}").replace("'../public/sim.js'",JSON.stringify(new URL('../public/sim.js',import.meta.url).href)).replace("'../public/maps.js'",JSON.stringify(new URL('../public/maps.js',import.meta.url).href)).replace("'../public/stealth.js'",JSON.stringify(new URL('../public/stealth.js',import.meta.url).href));
const {rankRooms,roomCandidates,roomKey}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('automatic discovery honors explicit map and channel',()=>{
 assert.equal(roomCandidates('auto','auto').length,28);
 assert.equal(roomCandidates('arctic','auto').length,4);
 assert.equal(roomCandidates('auto','alpha').length,7);
 assert.deepEqual(roomCandidates('city','bravo'),[{map:'city',room:'bravo'}]);
});
test('matchmaker prefers occupied active rooms, excludes full rooms and prefers reserved room over empty',()=>{
 const r=[{map:'city',room:'public',joined:0,connected:0,phase:'waiting'},{map:'arctic',room:'bravo',joined:2,connected:2,phase:'playing'},{map:'space',room:'alpha',joined:15,connected:16,phase:'playing'},{map:'egypt',room:'charlie',joined:5,connected:5,phase:'intermission'}];
 assert.equal(rankRooms(r,()=>.5)[0].map,'arctic');
 assert.ok(rankRooms(r).every(x=>x.map!=='space'));
 assert.equal(rankRooms([r[0],{...r[1],joined:0,connected:1,phase:'waiting'}])[0].map,'arctic');
});

test('empty arenas retain a random map choice and manual channel constraints',()=>{
 const empty=roomCandidates('auto','alpha').map(r=>({...r,joined:0,connected:0,phase:'waiting'}));
 let n=0;assert.equal(rankRooms(empty,()=>++n)[0].map,empty[0].map);
 n=0;assert.equal(rankRooms(empty,()=>--n)[0].map,empty.at(-1).map);
 assert.ok(rankRooms(empty).every(r=>r.room==='alpha'));
});


test('CHAOZ uses isolated room identities for both match types',()=>{
 for(const mode of ['ffa','tdm'])for(const {map,room} of roomCandidates('auto','auto')){
  assert.notEqual(roomKey(mode,map,room,true),roomKey(mode,map,room,false));
  assert.equal(roomKey(mode,map,room),roomKey(mode,map,room,false));
 }
 assert.notEqual(roomKey('ffa','space','public',true),roomKey('tdm','space','public',true));
});

test('matchmaker rejects full arenas at each map-specific capacity',()=>{
 const caps={space:16,carrier:12,city:14,arctic:14,jungle:14,egypt:16,inferno:16};
 for(const [map,capacity] of Object.entries(caps)){
  const room={map,room:'public',joined:capacity,connected:capacity,phase:'playing'};
  assert.equal(rankRooms([room]).length,0);
  assert.equal(rankRooms([{...room,connected:capacity-1,joined:capacity-1}]).length,1);
 }
});
