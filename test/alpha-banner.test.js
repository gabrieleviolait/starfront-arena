import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');

test('localized alpha banners use real local WebP assets and follow selected language',()=>{
 const html=read('index.html'),css=read('style.css'),i18n=read('i18n.js');
 const panel=html.match(/<div class="alpha-banner"[^>]*>([\s\S]*?)<\/div>/)?.[1];
 assert.ok(panel);assert.ok(html.indexOf('class="alpha-banner"')>html.indexOf('id="lobby"'));
 assert.ok(html.indexOf('class="alpha-banner"')>html.indexOf('id="chaoz-mode"'));
 assert.match(html,/<div class="orbit-extra"><label class="chaoz-option"[^]*?<\/label><div class="orbit-development"><div class="alpha-banner"[^]*?<\/div><\/div><\/div>/);
 assert.ok(html.indexOf('class="alpha-banner"')<html.indexOf('class="hangar-side"'));
 for(const [lang,alt] of [['it','Gioco in fase di sviluppo'],['en','Game in development']]){
  const path='assets/ui/alpha-banner-'+lang+'.webp',bytes=readFileSync(new URL('../public/'+path,import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(panel.includes('src="/'+path+'"'));assert.ok(panel.includes('lang="'+lang+'" alt="Alpha Testing — '+alt+'"'));
 }
 assert.match(css,/\.alpha-banner \.alpha-banner-en\{display:none\}/);
 assert.match(css,/html\[lang="en"\] \.alpha-banner \.alpha-banner-it\{display:none\}/);
 assert.match(css,/html\[lang="en"\] \.alpha-banner \.alpha-banner-en\{display:block\}/);
 assert.ok(i18n.includes('document.documentElement.lang=language'));
});

test('discovery links are in the footer and alpha banner has extra clearance below OVERDRIVE',()=>{
 const html=read('index.html'),css=read('style.css');
 const footer=html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];assert.ok(footer);
 assert.match(footer,/<a id="footer-about" href="\/it\/"[^>]*>Scopri il gioco<\/a>/);
 assert.doesNotMatch(footer,/About (?:IT|EN)/);
 assert.doesNotMatch(footer,/Devlog (?:IT|EN)/);
 assert.doesNotMatch(html,/<p class="seo-discover"/);
 assert.match(css,/\.orbit-development\{margin-top:20px;/);
});
