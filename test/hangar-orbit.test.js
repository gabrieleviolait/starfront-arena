import test from 'node:test';import assert from 'node:assert/strict';import {DEFAULT_ORBIT,moveOrbit,orbitFrame,hangarSceneYaw,orbitRegion} from '../public/hangar-orbit.js';import {dot,sub,length,basis,add,mul} from '../public/sim.js';
const p={id:'preview',ship:'interceptor',pos:[0,0,0],yaw:0};
test('orbit rotates horizontally, clamps vertical elevation and never mutates the ship',()=>{const a=moveOrbit(DEFAULT_ORBIT,500,500);assert.ok(Math.abs(a.azimuth-DEFAULT_ORBIT.azimuth)>1);assert.equal(a.elevation,1.3);assert.equal(moveOrbit(a,0,-500).elevation,-1.3);assert.equal(p.yaw,0)});
test('orbit frames point at the preview and remain orthonormal at every angle',()=>{for(const azimuth of [0,Math.PI/2,Math.PI,3*Math.PI/2])for(const elevation of [-1.3,0,1.3]){const v=orbitFrame(p,{azimuth,elevation},1600,900,1.38);assert.ok(Math.abs(length(v.eye)-19)<1e-8);assert.ok(dot(sub(p.pos,v.eye),v.forward)>18.99);assert.ok(Math.abs(dot(v.forward,v.up))<1e-8);assert.ok(Math.abs(dot(v.right,v.up))<1e-8);assert.ok(Math.abs(length(v.right)-1)<1e-8)}});
test('preview camera centers model on the chosen screen region',()=>{const v=orbitFrame(p,{...DEFAULT_ORBIT,x:.25,y:-.3},1600,900,1.38),d=sub(p.pos,v.eye),z=dot(d,v.forward);assert.ok(Math.abs(dot(d,v.right)*1.38/(z*1600/900)-.25)<1e-8);assert.ok(Math.abs(dot(d,v.up)*1.38/z+.3)<1e-8)});

test('idle hangar drift moves the background but preserves the selected ship view',()=>{const orbit={...DEFAULT_ORBIT,x:.2,y:-.1},ship1={...p,yaw:hangarSceneYaw(0)},ship2={...p,yaw:hangarSceneYaw(6)};const frame1=orbitFrame(ship1,orbit,1600,900,1.38),frame2=orbitFrame(ship2,orbit,1600,900,1.38);const view=(point,f)=>{const d=sub(point,f.eye);return [dot(d,f.right),dot(d,f.up),dot(d,f.forward)]};const local=(ship)=>{const b=basis(ship.yaw,0,0);return add(add(mul(b.r,2),mul(b.u,1)),mul(b.f,3))};const a=view(local(ship1),frame1),b=view(local(ship2),frame2);assert.ok(a.every((x,i)=>Math.abs(x-b[i])<1e-8));assert.ok(length(sub(view([0,100,-300],frame1),view([0,100,-300],frame2)))>10);assert.equal(hangarSceneYaw(6,true),0)});


test('responsive orbit centers the ship inside its dedicated preview, not over launch controls',()=>{
 for(const [w,h,top,stageHeight] of [[390,844,54,300],[844,390,54,170],[1536,690,54,248],[320,568,54,204]]){
  const canvas={left:0,top:0,width:w,height:h},stage={left:16,top,width:w-32,height:stageHeight};
  const region=orbitRegion(stage,canvas,true);
  assert.ok(Math.abs((1-region.y)*h/2-(top+stageHeight/2))<1e-8);
  assert.ok(Math.abs(region.x)<1e-8);
  assert.ok(region.fit>=1&&Number.isFinite(region.fit));
  for(const ship of ['interceptor','heavy','turtle']){
   const frame=orbitFrame({...p,ship},{...DEFAULT_ORBIT,...region},w,h,1.38);
   const v=sub(p.pos,frame.eye),z=dot(v,frame.forward);
   assert.ok(Math.abs(dot(v,frame.up)*1.38/z-region.y)<1e-8);
  }
 }
});
test('desktop region frames the ship closer while retaining the vertical offset',()=>{
 const a={left:600,top:85,width:360,height:580},c={left:0,top:0,width:1600,height:900};
 const r=orbitRegion(a,c,false);
 assert.ok(Math.abs(r.fit-.975)<1e-8);assert.equal(r.x,-.025000000000000022);
 assert.ok(Math.abs(r.y-(1-2*(85+290-32)/900))<1e-8);
});

import {readFileSync} from 'node:fs';
test('CHAOZ selector follows orbit controls and does not increase the desktop anchored stack height',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
 assert.match(html,/<select id="match-mode">[^]*?<\/select><\/div><div class="orbit-controls">[^]*?<\/div><div class="orbit-extra"><label class="chaoz-option" for="chaoz-mode">/);
 assert.match(css,/\.orbit-interface > \.orbit-extra\{position:absolute;top:calc\(100% \+ 8px\)/);
 assert.match(css,/#hangar-orbit \.orbit-interface > \.orbit-extra\{position:static;/);
 assert.match(html,/<input type="checkbox" id="chaoz-mode" autocomplete="off">/);
});
