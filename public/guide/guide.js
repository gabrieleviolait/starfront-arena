import {MISSILE_RULES} from '../missile-guidance.js?v=6';
import {LASER_MUZZLES} from '../laser-mounts.js?v=heavy85';
import {SHIPS,SHIP_SKILLS,ATTACK_RANGES,ATTACK_RANGE_MULTIPLIERS,STEALTH_RULES,BARRAGE_RULES,barrageDamage,BARRIER_RULES,REPAIR_HP,REPAIR_SHIELD,HP_COOLDOWN,SHIELD_COOLDOWN,missileReload} from '../sim.js?v=heavy85';
export const ABILITY_NAMES={stealth:'Stealth',barrage:'Missile Storm',barrier:'Energy Barrier'};
const profiles={
interceptor:'Fastest and most agile interceptor, with the lightest hull and shield. Strike from unexpected angles and disengage before a prolonged fight.',
assault:'Balanced multirole fighter with solid durability and consistent firepower. A versatile choice for learning and competitive duels.',
heavy:'Heavy gunship with strong hull and shield. Favor frontal exchanges and avoid long pursuits of faster opponents.',
raptor:'Offensive strike fighter with exceptionally high laser DPS and the strongest ordinary missile pair. Attack hard, then reposition before taking sustained damage.',
sentinel:'Shield-focused guardian with better mobility than Titan. Survive heavy attacks and time your barrier. Reinforced laser salvos improve sustained firepower at the cost of some boost speed and turning agility.',
falcon:'Fast tactical scout with good agility and more protection than Viper. Use speed and positioning to compensate for lighter firepower.',
renegade:'Reinforced raider with four functional laser cannons, three engines and improved shields. Strong concentrated fire; slightly slower and less agile than Raptor.',
turtle:'Super-heavy dreadnought with eight laser cannons, exceptional hull and shields, and the lowest speed and turning rate. Dominate frontal exchanges, but avoid tight spaces.'
};
export function guideFleet(){return Object.entries(SHIPS).map(([id,s])=>({...s,id,skill:SHIP_SKILLS[id].id,ability:ABILITY_NAMES[SHIP_SKILLS[id].id],dps:s.damage/s.rate,laserRange:ATTACK_RANGES[id].laser,missileRange:ATTACK_RANGES[id].missile,laserCannons:LASER_MUZZLES[id].length,missileReload:missileReload(id),description:profiles[id]||s.role}));}
export function guideBarrageValues(){return guideFleet().filter(s=>s.skill==='barrage').map(s=>({id:s.id,name:s.name,...barrageDamage(s.id)}));}
export function guideRules(){const barrage=guideBarrageValues(),values=key=>barrage.map(({id,name,...stats})=>({id,name,value:stats[key]}));const sec=n=>n+' s';return {'range.laser':Math.round(ATTACK_RANGE_MULTIPLIERS.laser*100)+'%','range.missile':Math.round(ATTACK_RANGE_MULTIPLIERS.missile*100)+'%','missile.life':sec(MISSILE_RULES.life),'stealth.duration':sec(STEALTH_RULES.duration),'stealth.cooldown':sec(STEALTH_RULES.cooldown),'stealth.transition':sec(STEALTH_RULES.transition),'barrage.count':BARRAGE_RULES.count,'barrage.damage':values('damage'),'barrage.total':values('total'),'barrage.splash':BARRAGE_RULES.splash,'barrage.range':BARRAGE_RULES.range+' u','barrage.cooldown':sec(BARRAGE_RULES.cooldown),'barrier.duration':sec(BARRIER_RULES.duration),'barrier.cooldown':sec(BARRIER_RULES.cooldown),'repair.hp':Math.round(REPAIR_HP*100)+'% of maximum hull','repair.shield':Math.round(REPAIR_SHIELD*100)+'% of maximum shield','repair.hpCooldown':sec(HP_COOLDOWN),'repair.shieldCooldown':sec(SHIELD_COOLDOWN)};}
export function renderGuide(doc){const fleet=guideFleet(),cards=doc.getElementById('fleet-cards'),body=doc.getElementById('stats-body');if(!cards||!body)return;const make=(tag,value,cls)=>{const e=doc.createElement(tag);if(value!=null)e.textContent=String(value);if(cls)e.className=cls;return e;};const cardNodes=[],rows=[];for(const s of fleet){const card=make('article',null,'panel '+({barrage:'storm',stealth:'stealth',barrier:'barrier'}[s.skill]||''));card.id='ship-'+s.id;card.append(make('p',s.role,'eyebrow'),make('h3',s.name),make('p',s.ability,'ships'),make('p',s.description));cardNodes.push(card);const row=make('tr'),name=make('th',s.name);name.scope='row';row.append(name);for(const v of [s.role,s.hp,s.shield,s.minSpeed,s.speed,s.boost,s.turn.toFixed(2),s.laserCannons,s.damage,s.rate.toFixed(3).replace(/0$/,''),s.dps.toFixed(1),s.missileDamage,s.missileReload,s.laserRange,s.missileRange,s.ability])row.append(make('td',v));rows.push(row);}cards.replaceChildren(...cardNodes);body.replaceChildren(...rows);const rules=guideRules();for(const el of doc.querySelectorAll('[data-rule]'))if(Object.hasOwn(rules,el.dataset.rule)){
 const value=rules[el.dataset.rule];
 if(!Array.isArray(value)){el.textContent=String(value);continue;}
 el.classList.add('ship-values');
 const nodes=[];
 for(const [index,item] of value.entries()){
  if(index)nodes.push(make('span',' / ','ship-value-separator'));
  const link=make('a',item.value,'ship-value');
  link.href='#ship-'+item.id;
  link.title=item.name;
  link.dataset.shipName=item.name;
  link.setAttribute('aria-label',item.name+': '+item.value+' — view starship');
  nodes.push(link);
 }
 el.replaceChildren(...nodes);
}for(const el of doc.querySelectorAll('[data-skill-ships]'))el.textContent=fleet.filter(s=>s.skill===el.dataset.skillShips).map(s=>s.name).join(' · ');doc.getElementById('telemetry-status').textContent=fleet.length+' starships · live values from the game simulation.';}
if(typeof document!=='undefined')renderGuide(document);
