import {SHIPS,ATTACK_RANGES} from './sim.js?v=57';
// Identical axes and scale for every class; values are actual simulation parameters.
export const AXES=[
 {label:'VELOCITÀ',unit:'u/s',value:s=>s.speed},
 {label:'BOOST',unit:'u/s',value:s=>s.boost},
 {label:'AGILITÀ',unit:'rad/s',value:s=>s.turn},
 {label:'FUOCO',unit:'DPS',value:s=>s.damage/s.rate},
 {label:'SCAFO',unit:'HP',value:s=>s.hp},
 {label:'SCUDO',unit:'SP',value:s=>s.shield}
];
export const PROFILES={
 interceptor:{tag:'CACCIA LEGGERO',desc:'Intercetta, schiva e disimpegnati. La velocità è la tua difesa.',strength:'Velocità, manovrabilità e Stealth (12 s)',weakness:'Scafo e scudo ridotti'},
 assault:{tag:'CACCIA MULTIRUOLO',desc:'Alterna attacco e manovra. Una piattaforma versatile per ogni duello.',strength:'Equilibrio generale',weakness:'Nessuna specializzazione estrema'},
 turtle:{tag:'CORAZZATA D’ASSEDIO',desc:'Fortezza volante con sei cannoni laser funzionanti, sei propulsori e protezione superiore. Domina lo scambio frontale, ma soffre i caccia veloci e gli spazi stretti.',strength:'Massimo scafo, scudo, danno e DPS · Energy Barrier (3 s)',weakness:'Molto lenta, poco agile e bersaglio ingombrante'},
 heavy:{tag:'CANNONIERA CORAZZATA',desc:'Assorbi danni e domina gli scambi frontali. Evita inseguimenti prolungati.',strength:'Resistenza e potenza di fuoco · Energy Barrier (3 s)',weakness:'Accelerazione e virata lente'},
 raptor:{tag:'CACCIA D’ATTACCO',desc:'Cannoni potenti e missili ad alto danno. Colpisci e disimpegnati: uno scambio prolungato favorisce i velivoli più resistenti.',strength:'DPS laser al livello della Turtle, cadenza superiore e missili più potenti',weakness:'Scudo inferiore alle classi pesanti e agilità moderata'},
 sentinel:{tag:'GUARDIANO A SCUDI',desc:'Sfrutta il grande scudo per assorbire raffiche e ripararti. Un difensore resistente con potenza di fuoco moderata.',strength:'Scudo elevato e maggiore agilità del Titan · Energy Barrier (3 s)',weakness:'Danno moderato e scafo meno robusto del Titan'},
 falcon:{tag:'RICOGNITORE TATTICO',desc:'Il telaio originale della Viper, più robusto e versatile per incursioni rapide.',strength:'Agilità, velocità e resistenza leggera',weakness:'Meno rapido della Viper e meno potente del Raven'},
 renegade:{tag:'CACCIA DA INCURSIONE',desc:'Tre propulsori, quattro cannoni laser e creste corazzate. Attacchi concentrati e riposizionamento tattico.',strength:'Quattro laser, scudo rinforzato e Missile Storm',weakness:'Velocità e virata leggermente inferiori al Raptor; scafo meno resistente del Raven'}
};
export function radarValues(type){const s=SHIPS[type]||SHIPS.assault;return AXES.map(axis=>{const max=Math.max(...Object.values(SHIPS).map(axis.value));const value=axis.value(s);return {...axis,value,ratio:value/max}})}
export function radarPoint(index,ratio=1){const a=-Math.PI/2+index*Math.PI/3;return [180+Math.cos(a)*92*ratio,126+Math.sin(a)*92*ratio]}
export function radarPolygon(ratios){return ratios.map((r,i)=>radarPoint(i,r).map(v=>v.toFixed(2)).join(',')).join(' ')}
export function setupShipRadar(root,initial='assault'){
 const ns='http://www.w3.org/2000/svg',svg=root.querySelector('svg'),grid=svg.querySelector('[data-grid]'),labels=svg.querySelector('[data-labels]'),poly=svg.querySelector('[data-profile]'),dots=svg.querySelector('[data-dots]');
 function el(tag,attrs,parent){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n}
 for(let i=1;i<=5;i++)el('polygon',{points:radarPolygon(Array(6).fill(i/5)),class:'radar-grid'},grid);
 const texts=[],points=[];
 AXES.forEach((axis,i)=>{const [x,y]=radarPoint(i);el('line',{x1:180,y1:126,x2:x,y2:y,class:'radar-axis'},grid);
 const [lx,ly]=radarPoint(i,1.22);const anchor=i===0||i===3?'middle':i<3?'start':'end';
 const text=el('text',{x:lx,y:ly-3,'text-anchor':anchor,class:'radar-label'},labels);el('tspan',{x:lx},text).textContent=axis.label;
 texts.push(el('tspan',{x:lx,dy:14,class:'radar-value'},text));points.push(el('circle',{r:3,class:'radar-dot'},dots));});
 function update(type){const s=SHIPS[type]||SHIPS.assault,p=PROFILES[type]||PROFILES.assault,values=radarValues(type);const range=ATTACK_RANGES[type]||ATTACK_RANGES.assault;root.style.setProperty('--ship-accent','rgb('+s.color.map(x=>Math.round(x*255)).join(',')+')');root.querySelector('[data-ship-name]').textContent=s.name.toUpperCase();root.querySelector('[data-role]').textContent=p.tag;root.querySelector('[data-description]').textContent=p.desc;root.querySelector('[data-strength]').textContent=p.strength;root.querySelector('[data-weakness]').textContent=p.weakness;root.querySelector('[data-damage]').textContent=s.damage+' / '+s.missileDamage;root.querySelector('[data-reload]').textContent=s.rate.toFixed(2)+' s';root.querySelector('[data-laser-range]').textContent=range.laser+' u';root.querySelector('[data-missile-range]').textContent=range.missile+' u';poly.setAttribute('points',radarPolygon(values.map(v=>v.ratio)));values.forEach((v,i)=>{texts[i].textContent=(i===2?v.value.toFixed(2):Math.round(v.value))+' '+v.unit;const [x,y]=radarPoint(i,v.ratio);points[i].setAttribute('cx',x);points[i].setAttribute('cy',y)});svg.setAttribute('aria-label',s.name+': '+values.map(v=>v.label+' '+v.value.toFixed(2)+' '+v.unit).join(', '))}
 update(initial);return update;
}
