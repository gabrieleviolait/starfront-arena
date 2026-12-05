import {SHIPS,ATTACK_RANGES,missileReload} from './sim.js?v=missilepaint89';
import {LASER_MUZZLES} from './laser-mounts.js?v=heavy85';
import {PROFILES} from './ship-profiles.js?v=2';
export {PROFILES};
// Identical axes and scale for every class; values are actual simulation parameters.
export const AXES=[
 {label:'VELOCITÀ',unit:'u/s',value:s=>s.speed},
 {label:'BOOST',unit:'u/s',value:s=>s.boost},
 {label:'AGILITÀ',unit:'rad/s',precision:2,value:s=>s.turn},
 {label:'FUOCO',unit:'DPS',precision:2,value:s=>s.damage/s.rate},
 {label:'SCAFO',unit:'HP',value:s=>s.hp},
 {label:'SCUDO',unit:'SP',value:s=>s.shield}
];
export function radarValues(type){const s=SHIPS[type]||SHIPS.assault;return AXES.map(axis=>{const max=Math.max(...Object.values(SHIPS).map(axis.value));const value=axis.value(s);return {...axis,value,ratio:value/max}})}
export function radarPoint(index,ratio=1){const a=-Math.PI/2+index*Math.PI/3;return [180+Math.cos(a)*92*ratio,126+Math.sin(a)*92*ratio]}
export function radarPolygon(ratios){return ratios.map((r,i)=>radarPoint(i,r).map(v=>v.toFixed(2)).join(',')).join(' ')}
export function setupShipRadar(root,initial='assault'){
 const ns='http://www.w3.org/2000/svg',svg=root.querySelector('svg'),grid=svg.querySelector('[data-grid]'),labels=svg.querySelector('[data-labels]'),poly=svg.querySelector('[data-profile]'),dots=svg.querySelector('[data-dots]');
 function el(tag,attrs,parent){const n=root.ownerDocument.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n}
 for(let i=1;i<=5;i++)el('polygon',{points:radarPolygon(Array(6).fill(i/5)),class:'radar-grid'},grid);
 const texts=[],points=[];
 AXES.forEach((axis,i)=>{const [x,y]=radarPoint(i);el('line',{x1:180,y1:126,x2:x,y2:y,class:'radar-axis'},grid);
 const [lx,ly]=radarPoint(i,1.22);const anchor=i===0||i===3?'middle':i<3?'start':'end';
 const text=el('text',{x:lx,y:ly-3,'text-anchor':anchor,class:'radar-label'},labels);el('tspan',{x:lx},text).textContent=axis.label;
 texts.push(el('tspan',{x:lx,dy:14,class:'radar-value'},text));points.push(el('circle',{r:3,class:'radar-dot'},dots));});
 let selected=initial;
 const view=root.ownerDocument.defaultView;
 function update(type){
  selected=Object.hasOwn(SHIPS,type)?type:'assault';
  const s=SHIPS[selected],p=PROFILES[selected],range=ATTACK_RANGES[selected];
  const i18n=view?.StarfrontI18n;
  const language=(i18n?.language??root.ownerDocument.documentElement.lang)==='en'?'en':'it';
  const copy=language==='en'?p.en:p;
  const number=(value,max=0,min=max)=>new Intl.NumberFormat(language,{
   minimumFractionDigits:min,maximumFractionDigits:max,useGrouping:false
  }).format(value);
  root.style.setProperty('--ship-accent','rgb('+s.color.map(x=>Math.round(x*255)).join(',')+')');
  root.querySelector('[data-ship-name]').textContent=s.name.toUpperCase();
  root.querySelector('[data-role]').textContent=i18n?.t(p.tag)??p.tag;
  root.querySelector('[data-description]').textContent=copy.desc;
  root.querySelector('[data-strength]').textContent=copy.strength;
  root.querySelector('[data-weakness]').textContent=copy.weakness;
  const weapons={
   'laser-cannons':LASER_MUZZLES[selected].length,
   'laser-damage':s.damage,
   'laser-interval':number(s.rate,3,2)+' s',
   'laser-range':range.laser+' u',
   'missile-damage':s.missileDamage,
   'missile-reload':number(missileReload(selected),3,1)+' s',
   'missile-range':range.missile+' u'
  };
  for(const [field,value] of Object.entries(weapons))root.querySelector('[data-'+field+']').textContent=String(value);
  const values=radarValues(selected);
  poly.setAttribute('points',radarPolygon(values.map(v=>v.ratio)));
  const radarLabels=values.map((entry,i)=>{
   const display=number(entry.value,entry.precision??0)+' '+entry.unit;
   texts[i].textContent=display;
   const [x,y]=radarPoint(i,entry.ratio);
   points[i].setAttribute('cx',x);
   points[i].setAttribute('cy',y);
   return (i18n?.t(entry.label)??entry.label)+' '+display;
  });
  svg.setAttribute('aria-label',[s.name,...radarLabels].join(', '));
 }
 view?.addEventListener('starfront-languagechange',()=>update(selected));
 update(initial);return update;
}
