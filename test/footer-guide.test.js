import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');

test('footer has one guide and one About link with Italian fallbacks',()=>{
 const footer=read('index.html').match(/<footer>[\s\S]*?<\/footer>/)[0];
 assert.equal((footer.match(/href="\/(?:it\/)?guide\/?"/g)||[]).length,1);
 assert.match(footer,/<a id="footer-guide" href="\/it\/guide\/"[^>]*>Guida<\/a>/);
 assert.doesNotMatch(footer,/Guida IT|Guide EN|About IT|About EN/);
 assert.equal((footer.match(/href="\/(?:it|en)\/"/g)||[]).length,1);
 assert.match(footer,/<a id="footer-about" href="\/it\/"[^>]*>Scopri il gioco<\/a>/);
});

test('footer links follow saved language, URL override and live language selection',()=>{
 for(const [saved,search,expected] of [['it','','it'],['en','','en'],['it','?lang=en','en']]){
  const guide={},about={},document={documentElement:{},body:{nodeType:0},readyState:'complete',querySelectorAll:()=>[],getElementById:id=>id==='footer-guide'?guide:id==='footer-about'?about:null};
  const window={StarfrontPreferences:{get:()=>saved,set:()=>{}},dispatchEvent:()=>{}};
  runInNewContext(read('i18n.js'),{document,window,navigator:{language:'it-IT'},location:{search},URLSearchParams,CustomEvent:class{}});
  function check(lang){assert.equal(guide.href,lang==='it'?'/it/guide/':'/guide/');assert.equal(guide.textContent,lang==='it'?'Guida':'Guide');assert.equal(guide.hreflang,lang);assert.equal(guide.lang,lang);assert.equal(about.href,lang==='it'?'/it/':'/en/');assert.equal(about.textContent,lang==='it'?'Scopri il gioco':'About');assert.equal(about.lang,lang);assert.equal(about.hreflang,lang);}
  check(expected);window.StarfrontI18n.setLanguage('en');check('en');window.StarfrontI18n.setLanguage('it');check('it');
 }
});
