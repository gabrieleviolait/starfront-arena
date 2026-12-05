import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMOUFLAGE_PALETTES,cleanLivery,camouflageColorAt,specialLiveryCode,hungerMask,beastMask,frenzyMask,chaozPaint,CHAOZ_PALETTE,specialColorAt,SPECIAL_PAINT} from '../public/ship-liveries.js';
import {SHIP_SURFACE_GLSL,canvasSpecialPaintable,canvasSpecialColor} from '../public/ship-materials.js';
import {SHIPS,makeWorld,spawn,snapshot,makeFreeFlight,makeMatch,joinMatch,matchSnapshot} from '../public/sim.js';

test('naval and desert palettes are valid and available on all ships and modes',()=>{
 for(const id of ['naval','desert']){
  const palette=CAMOUFLAGE_PALETTES.get(id);
  assert.equal(cleanLivery(id),id);
  assert.equal(palette.length,4);
  assert.ok(palette.every(rgb=>rgb.length===3&&rgb.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
  assert.equal(new Set(palette.map(rgb=>rgb.join(','))).size,4);
  const points=[[1,2,3],[2,3,4],[3,4,5]];
  assert.ok(palette.includes(camouflageColorAt(points,palette)));
  assert.deepEqual(camouflageColorAt(points,palette),camouflageColorAt(points,palette));
  for(const ship of Object.keys(SHIPS)){
   const world=makeWorld();
   assert.equal(spawn(world,'pilot','Pilot',ship,false,id).livery,id);
   assert.equal(snapshot(world).players.find(p=>p.id==='pilot').livery,id);
   assert.equal(makeFreeFlight('space','pilot','Pilot',ship,id).players.get('pilot').livery,id);
   const match=makeMatch('space',7);
   assert.equal(joinMatch(match,'pilot','Pilot',ship,id,100).livery,id);
   assert.equal(matchSnapshot(match,100).players.find(p=>p.id==='pilot').livery,id);
  }
 }
 assert.notDeepEqual(CAMOUFLAGE_PALETTES.get('naval'),CAMOUFLAGE_PALETTES.get('desert'));
 for(const id of ['base','woodland','urban','total-black'])assert.equal(cleanLivery(id),id);
 for(const id of ['constructor','__proto__',null,undefined,'unknown'])assert.equal(cleanLivery(id),'base');
 assert.match(SHIP_SURFACE_GLSL,/uWoodland\|\|uUrban\|\|uNaval\|\|uDesert/);
});

test('five special liveries survive all ship and match paths',()=>{
 for(const [id,code] of [['white',1],['hunger',2],['beast',3],['frenzy',4],['chaoz',5]]){
  assert.equal(cleanLivery(id),id);
  assert.equal(specialLiveryCode(id),code);
  for(const ship of Object.keys(SHIPS)){
   const world=makeWorld();
   assert.equal(spawn(world,'pilot','Pilot',ship,false,id).livery,id);
   assert.equal(snapshot(world).players.find(p=>p.id==='pilot').livery,id);
   assert.equal(makeFreeFlight('space','pilot','Pilot',ship,id).players.get('pilot').livery,id);
   const match=makeMatch('space',7);
   assert.equal(joinMatch(match,'pilot','Pilot',ship,id,100).livery,id);
   assert.equal(matchSnapshot(match,100).players.find(p=>p.id==='pilot').livery,id);
  }
 }
 for(const v of ['constructor','__proto__',['white'],{},null,undefined])assert.equal(cleanLivery(v),'base');
});

test('special decals are deterministic, sparse, and preserve protected Canvas surfaces',()=>{
 for(const mask of [hungerMask,beastMask]){
  let painted=0,n=0;
  for(let x=-5;x<=5;x+=.1)for(let z=-6;z<=6;z+=.1){
   const p=[x,.4,z],v=mask(p);
   assert.ok(Number.isFinite(v)&&v>=0&&v<=1);
   assert.equal(v,mask(p));
   painted+=Number(v>.5);n++;
  }
  assert.ok(painted/n>.08&&painted/n<.35);
 }
 const points=[[0,0,0],[1,0,0],[0,0,1]];
 assert.deepEqual(specialColorAt(points,'white'),[1,1,1]);
 assert.equal(specialColorAt(points,'base'),null);
 for(const color of ['#17384e','#040404',[-2,.4,0],[-3,0,0],[-6,0,0]]){
  assert.equal(canvasSpecialPaintable(color),false);
  for(const id of ['white','hunger','beast','frenzy','chaoz'])assert.equal(canvasSpecialColor(color,[0,1,0],points,id),null);
 }
 assert.equal(canvasSpecialPaintable([-4,0,0]),true);
 assert.match(canvasSpecialColor('#999999',[0,1,0],points,'white'),/^rgb\(\d+,\d+,\d+\)$/);
 assert.match(SHIP_SURFACE_GLSL,/uniform int uSpecialLivery/);
 assert.match(SHIP_SURFACE_GLSL,/hungerMask\(local\)/);
 assert.match(SHIP_SURFACE_GLSL,/beastMask\(local\)/);
});

test('Frenzy has finer, lateral, asymmetric deterministic traces compared with Hunger',()=>{
 let total=0,frenzy=0,hunger=0,asymmetry=0,lateral=0,center=0,lc=0,cc=0;
 for(let ix=-100;ix<=100;ix++)for(let iz=-120;iz<=120;iz++){
  const x=ix*.05,z=iz*.05,p=[x,.4,z],v=frenzyMask(p);
  assert.ok(Number.isFinite(v)&&v>=0&&v<=1);
  assert.equal(v,frenzyMask(p));
  total++;frenzy+=Number(v>.5);hunger+=Number(hungerMask(p)>.5);
  asymmetry+=Math.abs(v-frenzyMask([-x,.4,z]));
  if(Math.abs(x)>1.45){lateral+=v;lc++;}
  if(Math.abs(x)<.5){center+=v;cc++;}
 }
 assert.ok(frenzy/total>.035&&frenzy<hunger*.65);
 assert.ok(lateral/lc>center/cc*3);
 assert.ok(asymmetry/total>.05);
 assert.match(SHIP_SURFACE_GLSL,/frenzyMask\(local\)/);
 const points=[[2.63,0,.4],[2.65,0,.4],[2.63,0,.42]];
 assert.ok(specialColorAt(points,'frenzy').every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 assert.match(canvasSpecialColor('#999999',[0,1,0],points,'frenzy'),/^rgb\(\d+,\d+,\d+\)$/);
});

test('Chaoz electrical paint has all five hues, bounded smooth animation and no mode coupling',()=>{
 const counts=Array(5).fill(0);
 let lit=0,total=0,changed=false;
 for(let ix=-80;ix<=80;ix+=2)for(let iz=-100;iz<=100;iz+=2){
  const pos=[ix*.05,.4,iz*.05],a=chaozPaint(pos,.3),b=chaozPaint(pos,.8),c=chaozPaint(pos,.301);
  assert.deepEqual(a,chaozPaint(pos,.3));
  assert.ok(a.color.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  assert.ok(a.energy>=0&&a.energy<=1);
  assert.equal(a.kind,b.kind);
  assert.ok(a.color.every((v,i)=>Math.abs(v-c.color[i])<.002));
  if(a.kind>=0)counts[a.kind]++;
  if(a.energy>.5)lit++;
  if(a.color.some((v,i)=>Math.abs(v-b.color[i])>.005))changed=true;
  total++;
 }
 assert.equal(CHAOZ_PALETTE.length,5);
 assert.ok(counts.every(n=>n>20));
 assert.ok(lit/total>.035&&lit/total<.30);
 assert.ok(changed);
 const w=makeWorld('space',false),p=spawn(w,'pilot','Pilot','assault',false,'chaoz');
 assert.equal(p.livery,'chaoz');assert.equal(p.chaoz,false);
 const q=spawn(makeWorld('space',true),'pilot','Pilot','assault',false,'base');
 assert.equal(q.livery,'base');assert.equal(q.chaoz,true);
 const points=[[2.63,0,.4],[2.65,0,.4],[2.63,0,.42]];
 assert.match(canvasSpecialColor('#999999',[0,1,0],points,'chaoz',1),/^rgb\(\d+,\d+,\d+\)$/);
 assert.match(SHIP_SURFACE_GLSL,/chaozPaint\(local,uTime\)/);
});
