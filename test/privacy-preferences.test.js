import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/privacy-preferences.js',import.meta.url),'utf8'),key='starfront.language',choice='starfront.privacy-choice.v1';
function boot(storage,clock=Date){
 const window={addEventListener(){}},document={documentElement:{lang:'it'},querySelectorAll(){return []},addEventListener(){}};
 runInNewContext(source,{window,document,Date:clock,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
 return window.StarfrontPreferences;
}
test('preferences default to session memory, and opting in and withdrawing are reversible',()=>{
 const data=new Map([[key,'en'],['unrelated','safe']]);let p=boot(data);
 assert.equal(p.mode,null);assert.equal(p.get(key),null);p.set(key,'it');assert.equal(data.has(key),false);
 p.choose('remember');assert.equal(data.get(key),'it');assert.equal(boot(data).get(key),'it');
 p.choose('session');assert.equal(p.get(key),'it');assert.equal(data.has(key),false);assert.equal(boot(data).get(key),null);assert.equal(data.get('unrelated'),'safe');
});
test('expired choice removes only Starfront preferences',()=>{
 const data=new Map([[key,'en'],[choice,JSON.stringify({mode:'remember',expires:Date.now()-1})],['other','x']]);
 assert.equal(boot(data).mode,null);assert.equal(data.has(key),false);assert.equal(data.has(choice),false);assert.equal(data.get('other'),'x');
});
test('game and i18n route preferences through the gated store',()=>{
 for(const path of ['game.js','i18n.js']){const s=readFileSync(new URL('../public/'+path,import.meta.url),'utf8');assert.doesNotMatch(s,/localStorage\.(?:getItem|setItem)/);assert.match(s,/StarfrontPreferences/);}
});

test('expiry is enforced even when the value is already in tab memory',()=>{
 let now=Date.now();const data=new Map(),p=boot(data,{now:()=>now});
 p.set(key,'en');p.choose('remember');assert.equal(data.get(key),'en');
 now+=185*24*60*60*1000;assert.equal(p.get(key),'en');assert.equal(data.has(key),false);assert.equal(data.has(choice),false);
});
test('privacy notice discloses all external graphical providers and free flight in both languages',()=>{
 const html=readFileSync(new URL('../public/privacy.html',import.meta.url),'utf8');
 for(const term of ['esm.sh','jsDelivr','Tevy','184','16'])assert.ok(html.split(term).length>=3,term);
 assert.match(html,/volo libero/);assert.match(html,/free flight/);
});
