import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pilotScore,rankPilots,makeMatch,joinMatch,stepMatch,matchSnapshot} from '../public/sim.js';
test('weighted score is signed and points outrank raw kills',()=>{
 assert.equal(pilotScore({kills:3,assists:4,deaths:2}),330);
 assert.equal(pilotScore({kills:0,assists:0,deaths:3}),-75);
 assert.equal(pilotScore({kills:0,deaths:0}),0);
 const pilots=[{id:'a',kills:4,assists:0,deaths:8},{id:'b',kills:3,assists:3,deaths:1}];
 assert.deepEqual(rankPilots(pilots).map(p=>p.id),['b','a']);
 assert.equal(pilots[0].id,'a');
});
test('ties use kills then assists then deaths, with deterministic ID ordering',()=>{
 const pilots=[{id:'z',kills:1,assists:0,deaths:0},{id:'a',kills:1,assists:0,deaths:0},{id:'b',kills:0,assists:5,deaths:0},{id:'c',kills:0,assists:10,deaths:4}];
 assert.ok(pilots.every(p=>pilotScore(p)===100));
 assert.deepEqual(rankPilots(pilots).map(p=>p.id),['a','z','c','b']);
});
test('authoritative final scoreboard includes points and reset clears them',()=>{
 const w=makeMatch('space',2),p=joinMatch(w,'a','A','assault','base',0);
 Object.assign(p,{kills:2,assists:3,deaths:1});
 stepMatch(w,600001);
 const final=matchSnapshot(w,600001).match.standings;
 assert.equal(final[0].id,'a');assert.equal(final[0].score,235);
 stepMatch(w,w.match.endsAt+1);
 assert.ok(matchSnapshot(w,0).players.every(p=>pilotScore(p)===0));
});
test('live scoreboard is hold-only, shows all pilots, and compact scoreboard is top five',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(html,/id="live-scoreboard" hidden/);
 assert.match(html,/id="live-standings"/);
 assert.match(js,/scoreboardRows\.slice\(0,5\)/);
 assert.match(js,/groupedScoreRows\(scoreboardRows,liveMatch\)/);
 assert.match(js,/keys\.add\('Tab'\);setScoreboardHeld\(true\)/);
 assert.match(js,/if\(e\.code==='Tab'\).*setScoreboardHeld\(false\)/);
 assert.match(js,/function clearFlightInput\(\)\{\s*keys\.clear\(\);\s*setScoreboardHeld\(false\)/);
});
