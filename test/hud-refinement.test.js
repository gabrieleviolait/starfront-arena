import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
test('flight commands default hidden and H toggles without auto-repeat',()=>{
 assert.match(html,/<details id="control-guide" hidden>/);
 assert.match(html,/id="control-toggle" aria-controls="control-guide" aria-expanded="false"/);
 assert.match(js,/function launch\(m\)\{[^\n]*setControlsVisible\(false\)/);
 assert.match(js,/if\(e\.code==='KeyH'\)\{\s*e.preventDefault\(\);\s*if\(!e.repeat\)setControlsVisible\(controlGuide.hidden\)/);
 assert.match(css,/#control-guide\[hidden\]\{display:none!important\}/);
});
test('both overlays share team score header and local sci-fi font',()=>{
 assert.equal((html.match(/class="duel-banner" hidden/g)||[]).length,2);
 assert.match(js,/renderScoreHeader\(\$\('live-scoreboard'\),liveMatch\)/);
 assert.match(js,/renderScoreHeader\(matchResults,match\)/);
 assert.match(css,/font:800 clamp\(16px,2.4vw,25px\)\/1.2 Orbitron/);
 assert.match(css,/#live-scoreboard\{background:rgba\(3,9,17,.14\)/);
});

test('laser reticle has no diagonal muzzle guide while preserving target colors and hit markers',()=>{
 const reticle=js.slice(js.indexOf('function drawLaserReticle('),js.indexOf('function contactProjection('));
 assert.match(reticle,/function drawLaserReticle\(x,y,state\)/);
 assert.doesNotMatch(reticle,/muzzle|createLinearGradient|laserFiredAt/);
 assert.match(reticle,/state==='target'/);
 assert.match(reticle,/if\(hit\)/);
 assert.match(js,/drawLaserReticle\(cx,cy,state\)/);
});
