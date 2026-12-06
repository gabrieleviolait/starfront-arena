import test from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_CAPACITY,arenaCapacity,makeMatch,joinMatch,leaveMatch,stepMatch,SHIPS,chooseBotShip,LIMIT} from '../public/sim.js';
const counts=players=>Object.fromEntries(Object.keys(SHIPS).map(ship=>[ship,players.filter(p=>p.ship===ship).length]));
const spread=players=>{const values=Object.values(counts(players));return Math.max(...values)-Math.min(...values);};
test('map populations agree in practice, online and team modes',()=>{
 assert.equal(LIMIT,16);
 const expected={space:[16,10],carrier:[12,8],city:[14,10],arctic:[14,10],jungle:[14,10],egypt:[16,12],inferno:[16,12]};
 for(const [map,[online,practice]] of Object.entries(expected)){
  assert.equal(ARENA_CAPACITY[map].online,online);
  for(const mode of ['ffa','tdm'])for(const local of [false,true]){
   const n=local?(mode==='tdm'?12:practice):online;
   assert.equal(arenaCapacity(map,mode,local),n);
   const w=makeMatch(map,n,mode);
   joinMatch(w,'human','Human','turtle','base',0);
   const players=[...w.players.values()];
   assert.equal(players.length,n);
   assert.equal(new Set(players.map(p=>p.name)).size,n);
   assert.equal(players.filter(p=>p.bot).length,n-1);
   if(mode==='tdm')for(const team of ['blue','red']){
    const roster=players.filter(p=>p.team===team);
    assert.equal(roster.length,n/2);
    assert.equal(new Set(roster.map(p=>p.ship)).size,n/2);
   }
   assert.ok(spread(players)<=1,map+' '+mode+' '+local+' '+JSON.stringify(counts(players)));
  }
  assert.equal(makeMatch(map).match.slots,online);
  assert.equal(makeMatch(map,99,'tdm').match.slots,online);
 }
});
test('bot fleet tie breaking is random and respects human selections',()=>{
 assert.notEqual(chooseBotShip([],null,()=>0),chooseBotShip([],null,()=>.999));
 const players=[{ship:'turtle',team:'blue'},{ship:'assault',team:'blue'},{ship:'interceptor',team:'red'}];
 for(const value of [0,.5,.999])assert.ok(!['turtle','assault','interceptor'].includes(chooseBotShip(players,'blue',()=>value)));
});
test('new round and departures keep human ships and fill balanced rosters',()=>{
 const w=makeMatch('egypt',16,'tdm');
 const human=joinMatch(w,'a','A','turtle','base',0);
 joinMatch(w,'b','B','falcon','base',1);
 leaveMatch(w,'b',2);
 assert.equal(w.players.size,16);
 assert.equal(w.players.get('a').ship,'turtle');
 stepMatch(w,600000);stepMatch(w,610000);
 assert.equal(w.players.size,16);
 assert.equal(w.players.get('a').ship,human.ship);
 assert.ok(spread([...w.players.values()])<=1);
 for(const team of ['blue','red'])assert.equal(new Set([...w.players.values()].filter(p=>p.team===team).map(p=>p.ship)).size,8);
});
