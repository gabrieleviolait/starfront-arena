import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SHIPS,makeWorld,spawn,setInput,step,TICK} from '../public/sim.js';
import {radarValues,radarPolygon,AXES,setupShipRadar} from '../public/ship-radar.js';
test('class tradeoffs and actual radar data use one scale',()=>{const v=SHIPS.interceptor,r=SHIPS.assault,t=SHIPS.heavy;for(const k of ['speed','boost','turn','response'])assert.ok(v[k]>r[k]&&r[k]>t[k]);for(const k of ['hp','shield','damage','missileDamage','radius'])assert.ok(v[k]<r[k]&&r[k]<t[k]);assert.ok(r.damage/r.rate<v.damage/v.rate&&v.damage/v.rate<t.damage/t.rate);assert.ok(Math.abs(v.damage/v.rate-15/.13)<1e-10);for(const type of Object.keys(SHIPS)){const values=radarValues(type);assert.equal(values.length,6);assert.ok(values.every(x=>x.ratio>0&&x.ratio<=1));assert.equal(values[0].value,SHIPS[type].speed);assert.equal(values[3].value,SHIPS[type].damage/SHIPS[type].rate);assert.equal(radarPolygon(values.map(x=>x.ratio)).split(' ').length,6)}for(let i=0;i<AXES.length;i++)assert.equal(Math.max(...Object.keys(SHIPS).map(k=>radarValues(k)[i].ratio)),1)});

test('hangar reports each ship weapon timing and translates the selected profile on language change',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const markup=html.match(/<aside id="ship-profile"[\s\S]*?<\/aside>/)[0];
 const node=()=>({textContent:'',append(){},setAttribute(){}});
 const fields=new Map([...markup.matchAll(/\b(data-[a-z-]+)(?=[ =>])/g)].map(([,name])=>['['+name+']',node()]));
 const view=new EventTarget();
 view.StarfrontI18n={language:'it',t:label=>label};
 const svg={...node(),querySelector:selector=>fields.get(selector)};
 const root={ownerDocument:{defaultView:view,documentElement:{lang:'it'},createElementNS:node},
  style:{setProperty(){}},querySelector:selector=>selector==='svg'?svg:fields.get(selector)};
 const select=setupShipRadar(root,'turtle');
 const displayed=name=>fields.get('[data-'+name+']').textContent;
 const stats=()=>['laser-cannons','laser-damage','laser-interval','laser-range',
  'missile-damage','missile-reload','missile-range'].map(displayed);
 assert.deepEqual(stats(),['8','68','0,29 s','627 u','76','1,6 s','630 u']);
 assert.match(displayed('description'),/Una fortezza volante/);
 select('assault');
 assert.deepEqual(stats(),['2','22','0,21 s','511 u','48','3,0 s','620 u']);
 assert.match(displayed('description'),/Versatilità, precisione e potenza di fuoco/);
 select('raptor');
 assert.equal(displayed('missile-reload'),'2,7 s');
 select('renegade');
 assert.equal(displayed('missile-reload'),'2,9 s');
 select('heavy');
 assert.equal(displayed('missile-reload'),'1,6 s');
 select('falcon');
 assert.equal(displayed('laser-interval'),'0,189 s');
 assert.equal(displayed('missile-reload'),'3,0 s');
 select('turtle');
 view.StarfrontI18n.language='en';
 view.dispatchEvent(new Event('starfront-languagechange'));
 assert.deepEqual(stats(),['8','68','0.29 s','627 u','76','1.6 s','630 u']);
 assert.match(displayed('description'),/A flying fortress/);
});
