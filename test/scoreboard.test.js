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
 assert.match(js,/groupedScoreRows\(scoreboardRows,liveMatch,true\)/);
 assert.match(js,/keys\.add\('Tab'\);setScoreboardHeld\(true\)/);
 assert.match(js,/if\(e\.code==='Tab'\).*setScoreboardHeld\(false\)/);
 assert.match(js,/function clearFlightInput\(\)\{\s*keys\.clear\(\);\s*setScoreboardHeld\(false\)/);
});

test('TAB shows ship names and highlighted bots without combat HUD labels',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
 assert.match(html,/id="live-score-title">SCOREBOARD<\/h2>/);
 assert.match(js,/const pilotName=p=>p\.name;/);
 assert.doesNotMatch(js,/\[BOT\]/);
 assert.match(js,/ctx\.fillText\(p\.name,pr\.x,pr\.y-size-6\)/);
 assert.match(js,/scoreboardRows\.map\(p=>\[p\.id,p\.name,p\.ship,p\.bot/);
 assert.match(js,/groupedScoreRows\(rankPilots\(match\.standings\),match\)/);
 assert.match(css,/#live-scoreboard \.score-bot-label\{/);
 const source=js.slice(js.indexOf('const pilotName='),js.indexOf('function renderScoreHeader'));
 const makeElement=()=>({children:[],textContent:'',className:'',dataset:{},append(...nodes){this.children.push(...nodes);}});
 const rows=new Function('document','SHIPS','myId','pilotScore',source+'\nreturn groupedScoreRows;')({createElement:makeElement},{assault:{name:'Raven'},heavy:{name:'Titan'}},'human',()=>0);
 const players=[{id:'human',name:'Pilot',ship:'assault',team:'blue'},{id:'ai',name:'Nova',ship:'heavy',team:'red',bot:true}];
 for(const match of [{mode:'ffa'},{mode:'tdm',teamKills:{blue:0,red:0}}]){
  const cells=rows(players,match,true).filter(row=>row.children.length===6).map(row=>row.children[1]);
  assert.equal(cells[0].textContent,'Pilot');assert.equal(cells[0].children[0].textContent,' - Raven');assert.equal(cells[0].children.length,1);
  assert.equal(cells[1].textContent,'Nova');assert.equal(cells[1].children[0].textContent,' - Titan');assert.equal(cells[1].children[1].textContent,'BOT');assert.equal(cells[1].children[1].className,'score-bot-label');
  assert.ok(rows(players,match).filter(row=>row.children.length===6).every(row=>row.children[1].children.length===0));
 }
});
