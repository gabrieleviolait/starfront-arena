import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');

test('footer has one guide link with Italian fallback',()=>{
 const footer=read('index.html').match(/<footer>[\s\S]*?<\/footer>/)[0];
 assert.equal((footer.match(/href="\/(?:it\/)?guide\/?"/g)||[]).length,1);
 assert.match(footer,/<a id="footer-guide" href="\/it\/guide\/"[^>]*>Guida<\/a>/);
 assert.doesNotMatch(footer,/Guida IT|Guide EN/);
});

test('footer guide follows saved language, URL override and live language selection',()=>{
 for(const [saved,search,expected] of [['it','','it'],['en','','en'],['it','?lang=en','en']]){
  const guide={},document={documentElement:{},body:{nodeType:0},readyState:'complete',querySelectorAll:()=>[],getElementById:id=>id==='footer-guide'?guide:null};
  const window={StarfrontPreferences:{get:()=>saved,set:()=>{}},dispatchEvent:()=>{}};
  runInNewContext(read('i18n.js'),{document,window,navigator:{language:'it-IT'},location:{search},URLSearchParams,CustomEvent:class{}});
  function check(lang){assert.equal(guide.href,lang==='it'?'/it/guide/':'/guide/');assert.equal(guide.textContent,lang==='it'?'Guida':'Guide');assert.equal(guide.hreflang,lang);assert.equal(guide.lang,lang);}
  check(expected);window.StarfrontI18n.setLanguage('en');check('en');window.StarfrontI18n.setLanguage('it');check('it');
 }
});
