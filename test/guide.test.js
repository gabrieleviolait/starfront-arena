import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {guideFleet,guideRules,guideBarrageValues} from '../public/guide/guide.js';
import {SHIPS,SHIP_SKILLS,ATTACK_RANGES,BARRAGE_RULES,barrageDamage,BARRIER_RULES,STEALTH_RULES} from '../public/sim.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('guide uses authoritative starship statistics and abilities',()=>{const fleet=guideFleet();assert.equal(fleet.length,Object.keys(SHIPS).length);for(const s of fleet){assert.equal(s.hp,SHIPS[s.id].hp);assert.equal(s.dps,SHIPS[s.id].damage/SHIPS[s.id].rate);assert.equal(s.laserRange,ATTACK_RANGES[s.id].laser);assert.equal(s.missileRange,ATTACK_RANGES[s.id].missile);assert.equal(s.skill,SHIP_SKILLS[s.id].id);assert.ok(s.ability&&s.description);}});
test('guide timing and damage come from simulation rules',()=>{const r=guideRules();assert.equal(r['range.laser'],'90%');assert.equal(r['range.missile'],'100%');assert.equal(r['missile.life'],'7.5 s');assert.equal(r['stealth.duration'],STEALTH_RULES.duration+' s');assert.equal(r['stealth.cooldown'],'40 s');assert.equal(r['barrier.cooldown'],BARRIER_RULES.cooldown+' s');assert.equal(r['barrier.duration'],BARRIER_RULES.duration+' s');assert.equal(r['barrage.splash'],10);assert.equal(r['barrage.count'],18);for(const key of ['damage','total'])assert.deepEqual(r['barrage.'+key],guideBarrageValues().map(({id,name,...stats})=>({id,name,value:stats[key]})));for(const v of guideBarrageValues()){assert.deepEqual({damage:v.damage,total:v.total,splash:v.splash},barrageDamage(v.id));}for(const [,key] of read('public/guide/index.html').matchAll(/data-rule="([^"]+)"/g))assert.ok(Object.hasOwn(r,key),key);});
test('English guide is linked and Pilot Legacy is planned in both roadmap languages',()=>{const guide=read('public/guide/index.html'),road=read('public/roadmap/index.html');assert.match(guide,/<html lang="en">/);assert.match(read('public/index.html'),/href="\/guide\/?"/);assert.match(road,/href="\/guide\/?"/);for(const lang of ['it','en']){const phase=road.match(new RegExp('<section class="phase" id="'+lang+'-phase-3">[\\s\\S]*?<\\/section>'))?.[0];assert.ok(phase?.includes('Pilot Legacy'));assert.ok(phase.includes('Raven'));assert.ok(phase.includes('Turtle'));assert.ok(phase.includes(lang==='en'?'PLANNED':'PIANIFICATA'));}});

test('guide damage values link to class profiles and expose class-name tooltips',()=>{
 const js=read('public/guide/guide.js');
 assert.deepEqual(guideBarrageValues().map(v=>v.name),['Raven','Raptor','Falcon','Renegade']);
 assert.deepEqual(guideRules()['barrage.damage'].map(v=>v.value),[12,21,11,14]);
 assert.deepEqual(guideRules()['barrage.total'].map(v=>v.value),[216,378,198,252]);
 assert.ok(js.includes("card.id='ship-'+s.id"));
 assert.ok(js.includes("link.href='#ship-'+item.id"));
 assert.ok(js.includes('link.title=item.name'));
 assert.ok(js.includes("link.setAttribute('aria-label'"));
});
