import test from 'node:test';
import assert from 'node:assert/strict';
import {damageFeedback,DAMAGE_COLORS,isSecondMissileHit} from '../public/damage-feedback.js';
import {readFileSync} from 'node:fs';
test('standard and advanced outgoing numbers use orange and red and actual damage',()=>{
 const e={type:'hit',id:'enemy',owner:'pilot',damage:50,amount:9,pos:[0,0,1]};
 assert.deepEqual(damageFeedback(e,'pilot'),{target:'enemy',incoming:false,pos:e.pos,missile:false,label:'9',color:DAMAGE_COLORS.standard,sound:'hit'});
 assert.equal(damageFeedback({...e,missile:true},'pilot').color,DAMAGE_COLORS.advanced);
 assert.equal(damageFeedback({...e,missile:true},'pilot').sound,'hitMissile');
 assert.equal(damageFeedback(e,'other'),null);
});
test('all incoming damage uses dark red and a local impact sound',()=>{
 const e={id:'pilot',owner:'enemy',damage:20,amount:12,shield:12};
 for(const [type,extra,sound] of [
  ['hit',{},'shieldHit'],['hit',{shield:0},'damage'],['hit',{shield:0,missile:true},'damageHeavy'],
  ['impact',{},'damageHeavy'],['hazardHit',{},'damageHeavy']
 ]){
  const info=damageFeedback({...e,type,...extra},'pilot');
  assert.equal(info.incoming,true);assert.equal(info.label,'−12');assert.equal(info.color,DAMAGE_COLORS.incoming);assert.equal(info.sound,sound);
 }
 assert.equal(damageFeedback({type:'hazardHit',id:'pilot'},'pilot').label,'FATALE');
 assert.equal(damageFeedback({...e,type:'wallhit'},'pilot'),null);
 assert.equal(damageFeedback({...e,type:'hit',amount:0},'pilot'),null);
});
test('incoming HUD draws before projection and cover filtering and has a dedicated heavy impact sound',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),audio=readFileSync(new URL('../public/audio.js',import.meta.url),'utf8');
 const body=game.slice(game.indexOf('function drawDamageFloats'),game.indexOf('function drawLaserReticle'));
 assert.ok(body.indexOf('if(item.incoming)')>=0&&body.indexOf('if(item.incoming)')<body.indexOf('v.project(item.pos)'));
 assert.match(body,/ctx.fillStyle=item.color/);assert.match(audio,/combatSamples\?\.play\(kind,t,v\)/);
});

test('only the second wing missile hitting the same target gets staggered',()=>{
 const impact={type:'hit',id:'enemy',owner:'pilot',amount:42,missile:true,pos:[0,0,1]};
 const left=damageFeedback({...impact,shotId:20,side:-1},'pilot');
 const right=damageFeedback({...impact,shotId:21,side:1},'pilot');
 assert.equal(left.label,'42');
 assert.equal(right.label,'42');
 assert.equal(isSecondMissileHit(left,[]),false);
 assert.equal(isSecondMissileHit(right,[left]),true);
 assert.equal(isSecondMissileHit(left,[right]),true);
 assert.equal(isSecondMissileHit(left,[left]),false);
 assert.equal(isSecondMissileHit({...right,target:'other'},[left]),false);
 assert.equal(isSecondMissileHit(damageFeedback({...impact,shotId:23,side:1},'pilot'),[left]),false);
 assert.equal(isSecondMissileHit(damageFeedback({...impact,shotId:21,side:1,skill:'barrage'},'pilot'),[left]),false);
 assert.equal(isSecondMissileHit(damageFeedback({...impact,shotId:21,side:1},'enemy'),[left]),false);
});
