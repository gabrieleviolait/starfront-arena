import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMatch,joinMatch,leaveMatch,stepMatch,matchSnapshot,findLock,laserAim,step,TICK,teamWinner,pilotScore} from '../public/sim.js';
test('TDM equal slots and real players balance even through replacements',()=>{
 const w=makeMatch('space',12,'tdm');
 const a=joinMatch(w,'a','A','assault','base',0),b=joinMatch(w,'b','B','assault','base',1),c=joinMatch(w,'c','C','assault','base',2),d=joinMatch(w,'d','D','assault','base',3);
 assert.deepEqual([a.team,b.team,c.team,d.team],['blue','red','blue','red']);
 for(const team of ['blue','red'])assert.equal([...w.players.values()].filter(p=>p.team===team).length,6);
 leaveMatch(w,'a',4);const e=joinMatch(w,'e','E','assault','base',5);assert.equal(e.team,'blue');
});
test('allies are not locked or hit; enemy kills count for team',()=>{
 const w=makeMatch('space',4,'tdm');w.disableHazards=true;
 const a=joinMatch(w,'a','A','assault','base',0),b=joinMatch(w,'b','B','assault','base',1),c=joinMatch(w,'c','C','assault','base',2),d=joinMatch(w,'d','D','assault','base',3);
 for(const [p,pos] of [[a,[0,0,0]],[c,[0,-.2,-40]],[b,[0,-.2,-100]],[d,[300,0,0]]])Object.assign(p,{pos,protect:0,anchored:true,yaw:0,pitch:0,roll:0,vel:[0,0,0]});
 assert.equal(findLock(w.players.values(),a),b);assert.equal(laserAim(a,w.players.values()).target,b);
 const hp=c.hp,shield=c.shield;
 w.shots.push({id:1,owner:a.id,team:a.team,pos:[0,-.2,-30],vel:[0,0,-2000],life:1,damage:500,missile:false});
 step(w,TICK);assert.equal(c.hp,hp);assert.equal(c.shield,shield);assert.ok(b.dead);assert.equal(a.kills,1);assert.equal(w.match.teamKills.blue,1);
});
test('team kills survive replacement and determine winner independently of score; round resets',()=>{
 const w=makeMatch('space',4,'tdm'),a=joinMatch(w,'a','A','assault','base',0),b=joinMatch(w,'b','B','assault','base',1);
 w.match.teamKills={blue:4,red:3};Object.assign(a,{kills:1,deaths:20});Object.assign(b,{kills:3});
 leaveMatch(w,'a',2);assert.equal(w.match.teamKills.blue,4);
 stepMatch(w,600000);const end=matchSnapshot(w,600000).match;
 assert.equal(end.winner,'blue');assert.equal(end.standings[0].id,'b');assert.equal(end.teamKills.blue,4);
 assert.equal(teamWinner({blue:5,red:5}),'draw');
 stepMatch(w,610000);const next=matchSnapshot(w,610000);
 assert.deepEqual(next.match.teamKills,{blue:0,red:0});assert.equal(next.match.winner,null);assert.ok(next.players.every(p=>pilotScore(p)===0&&p.team));
});
