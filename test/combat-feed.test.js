import test from 'node:test';
import assert from 'node:assert/strict';
import {feedPilot,combatFeedEntry,visibleCombatFeed,createFeedRow,FEED_TTL,FEED_ROWS,isEnemyKill,killNoticeText,KILL_NOTICE_SECONDS} from '../public/combat-feed.js';
const roster=[{id:'me',name:'Pilot',team:'blue'},{id:'a',name:'Echo',team:'blue'},{id:'b',name:'Echo',team:'red'}];
test('identity uses IDs rather than duplicate names, and colors are relative to the viewer',()=>{
 assert.equal(feedPilot('me','Pilot',roster,'me').relation,'self');
 assert.equal(feedPilot('a','Echo',roster,'me').relation,'ally');
 assert.equal(feedPilot('b','Echo',roster,'me').relation,'enemy');
 assert.equal(feedPilot(null,'Meteorite',roster,'me').relation,'neutral');
 assert.equal(feedPilot('a','Echo',roster.map(p=>({...p,team:null})),'me').relation,'enemy');
});
test('kill and local assist preserve both participant identities; environment stays neutral',()=>{
 const kill=combatFeedEntry({type:'kill',owner:'a',killer:'Echo',id:'me',victim:'Pilot'},roster,'me',1);
 assert.equal(kill.actor.relation,'ally');assert.equal(kill.target.relation,'self');
 const assist=combatFeedEntry({type:'assist',id:'me',victimId:'b',victim:'Echo'},roster,'me',2);
 assert.equal(assist.actor.name,'Pilot');assert.equal(assist.target.relation,'enemy');
 assert.equal(combatFeedEntry({type:'assist',id:'a',victimId:'b'},roster,'me',2),null);
 assert.equal(combatFeedEntry({type:'kill',owner:null,killer:'Meteorite',id:'me',victim:'Pilot'},roster,'me',2).actor.relation,'neutral');
});
test('feed retains six newest entries for ten seconds',()=>{
 assert.equal(FEED_TTL,10);assert.equal(FEED_ROWS,6);
 const rows=Array.from({length:12},(_,i)=>({t:i,text:String(i)}));
 assert.deepEqual(visibleCombatFeed(rows,12).map(e=>e.t),[6,7,8,9,10,11]);
 assert.deepEqual(visibleCombatFeed(rows,21),[]);
});
test('render creates a distinct vector blast and self name class without injecting HTML',()=>{
 function node(tag){return {tag,children:[],attributes:{},className:'',classList:{add(...names){this.names=names;}},setAttribute(k,v){this.attributes[k]=v;},append(...nodes){this.children.push(...nodes);}};}
 const doc={createElement:node,createElementNS:(_,tag)=>node(tag)};
 const row=createFeedRow(doc,combatFeedEntry({type:'kill',owner:'me',killer:'<Pilot>',id:'b',victim:'Echo'},roster,'me',1));
 assert.equal(row.children[0].className,'feed-pilot feed-self');
 assert.equal(row.children[0].textContent,'<Pilot>');
 assert.equal(row.children[1].children[0].tag,'svg');
 assert.equal(row.children[1].children[0].children.length,4);
 assert.equal(row.children[2].className,'feed-pilot feed-enemy');
});

test('kill confirmation triggers only for a personal hostile elimination and is localized',()=>{
 const event={type:'kill',owner:'me',id:'b',victim:'Echo'};
 assert.equal(isEnemyKill(event,roster,'me'),true);
 assert.equal(isEnemyKill({...event,id:'a'},roster,'me'),false);
 assert.equal(isEnemyKill({...event,id:'me'},roster,'me'),false);
 assert.equal(isEnemyKill({...event,owner:'a'},roster,'me'),false);
 assert.equal(isEnemyKill({...event,owner:null},roster,'me'),false);
 assert.equal(isEnemyKill({...event,type:'assist'},roster,'me'),false);
 assert.equal(killNoticeText('it'),'NEMICO DISTRUTTO');
 assert.equal(killNoticeText('en'),'ENEMY DESTROYED');
 assert.equal(KILL_NOTICE_SECONDS,2.2);
});
