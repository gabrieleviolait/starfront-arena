import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ECONOMY_POLICY,createGuestEconomy,setupPilotEconomy} from '../public/pilot-economy.js';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');

test('guest economy is an immutable non-spendable preview without account identity',()=>{
 const p=createGuestEconomy();
 assert.equal(p.status,'guest');assert.equal(p.accountId,null);assert.equal(p.preview,true);
 assert.deepEqual(p.balances,{SC:0,NC:0});assert.deepEqual(p.inventory,[]);
 assert.equal(ECONOMY_POLICY.enabled,false);assert.equal(ECONOMY_POLICY.authenticationEnabled,false);assert.equal(ECONOMY_POLICY.purchasesEnabled,false);
 assert.equal(ECONOMY_POLICY.freeToPlay,true);assert.equal(ECONOMY_POLICY.payToWin,false);
 assert.equal(ECONOMY_POLICY.currencies.SC.source,'gameplay');assert.equal(ECONOMY_POLICY.currencies.NC.source,'premium');
 assert.ok(Object.values(ECONOMY_POLICY.currencies).every(c=>c.cosmeticOnly));assert.equal(ECONOMY_POLICY.cosmeticCategories.length,7);
 assert.throws(()=>{p.balances.SC=100},TypeError);
 assert.doesNotMatch(read('pilot-economy.js'),/localStorage|sessionStorage|document\.cookie|fetch\(|WebSocket|XMLHttpRequest/);
});
test('economy preview renders the same zero balance across all display locations',()=>{
 const nodes=['SC','NC','SC','NC','invalid'].map(code=>({dataset:{creditBalance:code},textContent:'—'}));
 const doc={getElementById:()=>null,querySelectorAll:()=>nodes};
 setupPilotEconomy(doc);assert.deepEqual(nodes.map(el=>el.textContent),['0','0','0','0','—']);
});
test('account replaces standby visually and the cosmetic shop follows missions',()=>{
 const h=read('index.html'),css=read('style.css'),game=read('game.js'),i18n=read('i18n.js');
 assert.ok(h.indexOf('id="pilot-economy"')<h.indexOf('id="net"'));
 assert.ok(h.indexOf('id="mission-preview"')<h.indexOf('id="shop-preview"'));
 const shop=h.match(/<section id="shop-preview"[\s\S]*?<\/section>/)[0];
 assert.match(shop,/COMING SOON/);assert.match(shop,/Free to Play\. Never Pay to Win\./);
 assert.doesNotMatch(shop,/<(?:button|a|input|form)\b/i);
 assert.match(h,/id="net" data-state="standby"/);assert.match(css,/#net\[data-state=standby\]\{display:none\}/);
 assert.match(css,/#game\.in-flight #pilot-economy/);assert.match(game,/setupPilotEconomy\(document\)/);
 assert.match(i18n,/\["NEGOZIO","SHOP"\]/);assert.match(i18n,/\["ACCOUNT PILOTA","PILOT ACCOUNT"\]/);
});
