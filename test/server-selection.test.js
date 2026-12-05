import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SERVER_URL} from '../public/config.js';
import {resolveServerConnection,guestJoinMessage} from '../public/server-selection.js';
import {ECONOMY_POLICY,createGuestEconomy} from '../public/pilot-economy.js';
const page='https://starfront-arena.pages.dev/';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');

test('official endpoint ignores custom input; community connections are explicit and isolated',()=>{
 const official=resolveServerConnection('official','https://untrusted.example',page);
 assert.equal(official.scope,'official');
 assert.equal(official.socketURL,SERVER_URL.replace('https:','wss:')+'/socket');
 const custom=resolveServerConnection('community','https://example.net',page);
 assert.deepEqual(custom,{scope:'community',socketURL:'wss://example.net/socket'});
 assert.throws(()=>resolveServerConnection('community',SERVER_URL,page));
 assert.throws(()=>resolveServerConnection('other','https://example.net',page));
 for(const url of ['','javascript:alert(1)','http://example.net','ws://example.net','https://user:pass@example.net','https://example.net/?token=abc','https://example.net/#x','https://example.net/another'])assert.throws(()=>resolveServerConnection('community',url,page),url);
 assert.throws(()=>resolveServerConnection('community','http://localhost:8787',page));
 assert.equal(resolveServerConnection('community','http://localhost:8787','http://localhost:8788/').socketURL,'ws://localhost:8787/socket');
});
test('guest join never serializes account credentials or official economy claims',()=>{
 const loadout={ship:'assault',livery:'woodland',missileLivery:'naval',token:'secret',accountId:'account',balances:{SC:1000,NC:1000},official:true,serverScope:'official'};
 assert.deepEqual(guestJoinMessage('Pilot',loadout),{type:'join',name:'Pilot',ship:'assault',livery:'woodland',missileLivery:'naval'});
 assert.equal(ECONOMY_POLICY.enabled,false);
 assert.equal(ECONOMY_POLICY.officialProgressionOnly,true);
 assert.equal(ECONOMY_POLICY.communityRewards,false);
 assert.equal(ECONOMY_POLICY.offlineRewards,false);
 assert.deepEqual(createGuestEconomy().balances,{SC:0,NC:0});
});
test('public client defaults to official, hides custom URL, and labels independent sessions',()=>{
 const html=read('index.html'),game=read('game.js');
 assert.match(html,/<option value="official" selected>/);
 assert.match(html,/<div id="community-endpoint" hidden>/);
 assert.match(html,/<input id="endpoint"[^>]+ disabled>/);
 assert.match(game,/resolveServerConnection\(serverKind.value,endpoint.value,location.href\)/);
 assert.match(game,/guestJoinMessage\(\$\('pilot'\).value,loadout\)/);
 assert.match(game,/gameEl.dataset.serverScope=connection.scope/);
 assert.match(game,/delete gameEl.dataset.serverScope/);
 assert.match(game,/ONLINE · COMMUNITY · OSPITE/);
});
