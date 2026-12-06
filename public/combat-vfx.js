// Original, client-only combat effects. No textures, network fields or FBOs.
export const COMBAT_VFX_LIMIT=96;
export const GLOW_KIND=38, RIPPLE_KIND=39;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const norm=v=>{const n=Math.hypot(...v);return n>1e-6?v.map(x=>x/n):[0,0,0];};
const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const times=(a,k)=>a.map(v=>v*k);
const profiles={
 shield:{life:.36,radius:1.0,growth:2.0,color:[.17,.65,1]},
 barrier:{life:.40,radius:1.0,growth:2.2,color:[.22,.75,1]},
 muzzle:{life:.09,radius:.35,growth:.15,color:[.35,1,.48]},
 blast:{life:.48,radius:2.4,growth:8.0,color:[1,.49,.15]}
};
export function combatVisualEvent(e,players,muzzleOrigins,shipRadius){
 if(!finitePoint(e.pos)&&e.type!=='kill')return [];
 const p=players.find(p=>p.id===e.id);
 const make=(style,pos,scale,extra={})=>({kind:'combatGlow',style,pos:[...pos],age:0,seed:0,scale,life:profiles[style].life,...extra});
 if(e.type==='kill'&&finitePoint(e.blast))return [make('blast',e.blast,Math.max(.5,(shipRadius(e.ship)||3.3)/3.3))];
 if(!p||p.dead||p.id==='preview'||!finitePoint(p.pos))return [];
 if(e.type==='fire'&&!e.missile){
  return muzzleOrigins(p).filter(finitePoint).map((pos,mount)=>make('muzzle',pos,1,{owner:p.id,mount}));
 }
 if((e.type==='hit'&&e.shield>0)||e.type==='barrierBlock'){
  const source=players.find(q=>q.id===e.owner),radius=shipRadius(p.ship)||3.3;
  const direction=source&&finitePoint(source.pos)?norm(delta(source.pos,p.pos)):[0,0,0];
  const offset=times(direction,radius*.80);
  const style=e.type==='barrierBlock'?'barrier':'shield';
  return [make(style,plus(p.pos,offset),radius/3.3*(e.missile?1.27:1),{owner:p.id,offset})];
 }
 return [];
}
export function advanceCombatVisuals(items,dt,players,muzzleOrigins){
 let write=0;
 for(let i=Math.max(0,items.length-COMBAT_VFX_LIMIT);i<items.length;i++){
  const p=items[i];p.age+=Math.max(0,dt);
  if(p.age>=p.life)continue;
  if(p.owner!=null){
   const owner=players.find(q=>q.id===p.owner&&!q.dead);
   if(!owner)continue;
   const pos=p.style==='muzzle'?muzzleOrigins(owner)[p.mount]:plus(owner.pos,p.offset);
   if(!finitePoint(pos))continue;
   p.pos=pos;
  }
  items[write++]=p;
 }
 items.length=write;return items;
}
export function combatGlowVisual(p){
 const profile=profiles[p.style],phase=clamp(p.age/p.life,0,1);
 return {radius:(profile.radius+profile.growth*phase)*p.scale,opacity:(1-phase)**1.65,color:profile.color,phase};
}
export function engineGlowProfile(boost,speed,facing){
 const b=clamp(boost,0,1),s=clamp(speed,0,1.3),f=clamp((facing-.12)/.65,0,1);
 return {radius:2.15+.95*b+.15*s,opacity:f*(.26+.32*b)};
}
export const COMBAT_GLOW_GLSL=`
if(uKind==38.){
 float r=length(vLocal.xy);
 float halo=exp(-r*r*5.5)*(1.-smoothstep(.72,1.,r));
 float core=exp(-r*r*32.);
 float angle=atan(vLocal.y,vLocal.x+.00001);
 float rays=pow(abs(cos(angle*4.+uFx.y)),12.)*exp(-r*4.5)*(1.-smoothstep(.55,1.,r));
 gl_FragColor=vec4(mix(c,vec3(.93,.98,1.),core*.85),clamp((halo*.62+core*.48+rays*.34)*uFx.x,0.,1.));
 return;
}
if(uKind==39.){
 float r=length(vLocal.xy);
 float phase=clamp(uFx.y,0.,1.);
 float front=.62+.17*phase;
 float ring=exp(-pow(abs(r-front)/.055,2.));
 float soft=exp(-pow(abs(r-front)/.17,2.))*.28;
 float inner=exp(-pow(abs(r-front*.62)/.055,2.))*.46;
 float edge=1.-smoothstep(.88,1.,r);
 gl_FragColor=vec4(mix(c,vec3(.84,.96,1.),ring*.55),clamp((ring*.72+soft+inner)*edge*uFx.x,0.,1.));
 return;
}
`;
