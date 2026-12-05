import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {content} from '../scripts/seo-content.mjs';
import {guideFleet,guideRules} from '../public/guide/guide.js';
const origin='https://starfront-arena.pages.dev';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
const pages={'/':'index.html','/it/':'it/index.html','/en/':'en/index.html','/guide/':'guide/index.html','/it/guide/':'it/guide/index.html','/roadmap/':'roadmap/index.html','/privacy':'privacy.html'};
const catalogRoutes=['it','en'].flatMap(lang=>Object.entries({ships:content.ships,maps:content.maps,modes:content.modes,devlog:content.posts}).flatMap(([cat,rows])=>['/'+lang+'/'+cat+'/',...rows.map(row=>'/'+lang+'/'+cat+'/'+row[0]+'/')]));
for(const route of catalogRoutes)pages[route]=route.slice(1)+'index.html';
test('public sitemap contains each canonical page exactly once and robots advertises it',()=>{
 const sitemap=read('sitemap.xml'),urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 assert.deepEqual(new Set(urls),new Set(Object.keys(pages).map(p=>origin+p)));
 assert.equal(urls.length,Object.keys(pages).length);
 assert.ok(read('robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'));
 for(const [path,file] of Object.entries(pages)){
  const html=read(file);
  assert.equal((html.match(/rel="canonical"/g)||[]).length,1,file);
  assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'),file);
  for(const name of ['og:title','og:description','og:image','og:url'])assert.ok(html.includes('property="'+name+'"'),file+': '+name);
  assert.match(html,/<meta name="description" content="[^"]+">/);
 }
});
test('localized discovery pages and guides have reciprocal alternates and real static content',()=>{
 for(const [it,en] of [['/it/','/en/'],['/it/guide/','/guide/']]){
  for(const [lang,path] of [['it',it],['en',en]]){
   const html=read(pages[path]);
   assert.ok(html.includes('<html lang="'+lang+'">'));
   for(const [code,target] of [['it',it],['en',en],['x-default',en]])assert.ok(html.includes('hreflang="'+code+'" href="'+origin+target+'"'),path);
   for(const ship of ['Viper','Raven','Raptor','Falcon','Renegade','Sentinel','Titan','Turtle'])assert.ok(html.includes(ship),path+': '+ship);
  }
 }
 for(const path of ['/it/','/en/']){
  const html=read(pages[path]),schema=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  assert.equal(schema.mainEntity['@type'],'VideoGame');
  assert.equal(schema.mainEntity.isAccessibleForFree,true);
  assert.doesNotMatch(html,/bootstrap\.js|render\.js|game\.js/);
 }
});
test('Italian guide uses localized ship descriptions without changing telemetry',()=>{
 const en=guideFleet(),it=guideFleet('it');
 assert.equal(en.length,8);assert.equal(it.length,8);
 for(const [i,s] of en.entries()){
  assert.equal(it[i].id,s.id);assert.equal(it[i].missileReload,s.missileReload);assert.equal(it[i].dps,s.dps);
  assert.notEqual(it[i].description,s.description);
 }
 assert.match(guideRules('it')['repair.hp'],/scafo/);
 assert.match(guideRules()['repair.hp'],/hull/);
 const i18n=read('i18n.js');
 assert.doesNotMatch(i18n,/document\.title\s*=|desc\.content\s*=/);
 assert.ok(i18n.includes("get('lang')"));
});

test('catalog pages have reciprocal localization and direct navigation',()=>{
 for(const path of catalogRoutes){const html=read(pages[path]),lang=path.split('/')[1],other=lang==='it'?'en':'it',alternate=path.replace('/'+lang+'/','/'+other+'/');
  assert.ok(catalogRoutes.includes(alternate));assert.ok(html.includes('hreflang="'+other+'" href="'+origin+alternate+'"'));assert.ok(html.includes('href="'+alternate+'"'));
  assert.doesNotMatch(html,/bootstrap\.js|render\.js|game\.js/);
  assert.match(html,/<h1>[^<]+<\/h1>/);
  for(const href of [...html.matchAll(/href="(\/(?:it|en)\/[^"?#]+)"/g)].map(m=>m[1]))assert.ok(pages[href],path+' links to '+href);
 }
 assert.equal(catalogRoutes.length,2*(4+content.ships.length+content.maps.length+content.modes.length+content.posts.length));
 for(const lang of ['it','en'])for(const cat of ['ships','maps','modes','devlog'])assert.ok(read(lang+'/index.html').includes('href="/'+lang+'/'+cat+'/"'));
});

test('catalog visual elements and historical devlog are present in both languages',()=>{
 for(const lang of ['it','en']){
  const ship=read(lang+'/ships/viper/index.html');assert.match(ship,/class="catalog-radar"/);assert.match(ship,/class="ship-schematic"/);assert.match(ship,/class="trait-grid"/);
  const map=read(lang+'/maps/neon-ruins/index.html');assert.match(map,/assets\/screenshots\/maps\/neon-ruins\.webp/);assert.match(map,/class="capacity-grid"/);
  const index=read(lang+'/devlog/index.html');for(const post of content.posts)assert.ok(index.includes('/'+lang+'/devlog/'+post[0]+'/'));
  const dates=content.posts.map(p=>p[2]);assert.deepEqual(dates,[...dates].sort().reverse());assert.ok(dates.includes('2026-12-01')&&dates.includes('2026-12-02')&&dates.includes('2026-12-03')&&dates.includes('2026-12-04'));
  const historic=read(lang+'/devlog/2026-12-01-alpha-flight/index.html');assert.match(historic,/datetime="2026-12-01"/);assert.match(historic,/"datePublished":"2026-12-05"/);
 }
});

import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('generated catalog matches authoritative game stats and editorial data independently of checkout line endings',()=>{
 execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/build-seo.mjs',import.meta.url)),'--check'],{stdio:'pipe'});
});

test('all six map previews use original local gameplay screenshots and localized descriptions',()=>{
 for(const [slug] of content.maps){
  const asset='assets/screenshots/maps/'+slug+'.webp',bytes=readFileSync(new URL('../public/'+asset,import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  for(const lang of ['it','en']){
   const index=read(lang+'/maps/index.html'),detail=read(lang+'/maps/'+slug+'/index.html');
   assert.ok(index.includes('src="/'+asset+'"'));assert.ok(detail.includes('src="/'+asset+'"'));
   assert.ok(detail.includes('property="og:image" content="'+origin+'/'+asset+'"'));
   assert.match(detail,/fetchpriority="high" decoding="async"/);assert.match(index,/loading="lazy" decoding="async"/);
   assert.doesNotMatch(index,/--map-art:url|ARTE AMBIENTALE DEL GIOCO|IN-GAME ENVIRONMENT ART/);
  }
 }
});
