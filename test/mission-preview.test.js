import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');

test('mission preview is a noninteractive bilingual entry immediately below hangar telemetry',()=>{
 const html=read('index.html'),css=read('style.css'),i18n=read('i18n.js');
 const panel=html.match(/<div class="hangar-side">\s*<aside id="ship-profile"[\s\S]*?<\/aside>\s*<section id="mission-preview"[^>]*>([\s\S]*?)<\/section>\s*<section id="shop-preview"/);
 assert.ok(panel,'telemetry and mission preview share the right column');
 assert.match(panel[1],/id="mission-heading">MISSIONI<\/h2>/);
 assert.match(panel[1],/COMING SOON/);
 assert.match(panel[1],/class="mission-emblem"/);
 assert.doesNotMatch(panel[1],/<(?:button|a|input)\b|onclick=/i);
 assert.match(i18n,/\["MISSIONI","MISSIONS"\]/);
 assert.match(i18n,/\["OPERAZIONI","OPERATIONS"\]/);
 assert.match(css,/\.hangar-side\{[^}]*flex-direction:column/);
 assert.match(css,/@media \(max-width:900px\), \(hover:none\) and \(pointer:coarse\)\{#lobby \.hangar-side\{width:min\(380px,100%\);flex:none/);
 assert.match(css,/#lobby \.hangar-side \.ship-profile\{width:100%;flex:none/);
});
