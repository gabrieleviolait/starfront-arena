import test from 'node:test';
import assert from 'node:assert/strict';
import {launchDurations,launchVisual,launchOrbit} from '../public/launch-transition.js';
import {readFileSync} from 'node:fs';
test('launch reaches an opaque cover before the scene changes and reveals progressively',()=>{
 const d=launchDurations();
 assert.deepEqual(launchVisual('approach',0),{cover:0,ui:1,orbit:0});
 assert.deepEqual(launchVisual('approach',d.approach),{cover:1,ui:0,orbit:1});
 assert.equal(launchVisual('wait',9000).cover,1);
 assert.equal(launchVisual('reveal',0).cover,1);
 assert.equal(launchVisual('reveal',d.reveal).cover,0);
 assert.ok(launchVisual('reveal',d.reveal/2).cover>.1&&launchVisual('reveal',d.reveal/2).cover<.9);
 assert.equal(launchVisual('approach',500,true).orbit,0);
 assert.ok(launchDurations(true).reveal<d.reveal);
});
test('camera approach preserves screen anchor and follows the shortest azimuth path',()=>{
 const o={azimuth:6.1,elevation:.48,fit:1.3,x:.2,y:.1},q=launchOrbit(o,1);
 assert.deepEqual(launchOrbit(o,0),o);
 assert.ok(q.azimuth>o.azimuth&&q.fit<o.fit&&q.elevation<o.elevation);
 assert.equal(q.x,o.x);assert.equal(q.y,o.y);
});
test('quick PLAY uses the existing online button and the first rendered pilot gates reveal',()=>{
 const h=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),g=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(h,/id="hangar-play"/);assert.match(h,/id="launch-transition"/);
 assert.ok(g.includes("$('hangar-play').onclick=()=>$('join').click()"));
 assert.ok(g.includes("flying()&&me.id===myId&&!rotationBlocked)advanceLaunch(t,true)"));
});
