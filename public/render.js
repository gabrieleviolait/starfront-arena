import {createInfernoGL,createInfernoCanvas} from './inferno-scene.js?v=1';
import {lightSource,lightRayEnd,raySphereBlocks,flareElements,createFlareResponse,scenicLightBlocked,OPTICAL_FLARE_KIND,OPTICAL_FLARE_GLSL,paintOpticalFlare} from './optical-flare.js?v=3';
import {combatGlowVisual,engineGlowProfile,COMBAT_GLOW_GLSL,GLOW_KIND,RIPPLE_KIND,SHIELD_IMPACT_KIND,shieldImpactRings,BLAST_GLOW_KIND,LASER_GLOW_KIND} from './combat-vfx.js?v=3';
import {stealthAmount,stealthHullOpacity,STEALTH_RULES} from './stealth.js?v=1';
import {createCityFireGL} from './city-fire.js?v=city-skyline2';
import {createHorizonArtGL,createHorizonArtCanvas} from './horizon-art.js?v=egypt-distant1';
import {packStaticBatches} from './static-batch.js?v=1';
import {indexExactMesh,drawMesh} from './indexed-mesh.js?v=performance8c';
import {geometryJob} from './geometry-client.js?v=2';
import {laserLength} from './projectile-presentation.js?v=1';
import {createInstanceGroups,resetInstanceGroups,appendInstance,createInstanceBatch} from './instance-batch.js?v=performance8c';
import {CARRIER_FLEET,fleetPose,fleetGeometry,fleetWorldPoint} from './scenic-fleet.js?v=1';
import {SCENIC_GEOMETRY} from './scenic-world.js?v=1';
import {sampleSkyStreaks,drawSkyStreakCanvas} from './sky-streaks.js?v=2';
import {CARRIER_SUN,CARRIER_CELESTIAL} from './galactic-sky.js?v=1';
import {createOpenSpaceGL,createOpenSpaceCanvas} from './open-space-panorama.js?v=6';
import {OPEN_SPACE_FLEET} from './open-space-fleet.js?v=4';
import {VIPER_CANNONS,SENTINEL_CANNONS,RENEGADE_OUTER_CANNONS} from './laser-mounts.js?v=heavy85';
import {laserCannonFaces} from './laser-cannon-geometry.js?v=2';
import {createMissileTrails} from './missile-trails.js?v=2';
import {createPlanetTextures,createCanvasPlanets} from './planet-textures.js?v=6';
import {PLANET_UNIFORMS,PLANET_GLSL,PLANET_SURFACE_GLSL,PLANET_VISUALS,planetAngle} from './planet-materials.js?v=4';
import {asteroidGeometry,createAsteroidLODCache,createCanvasAsteroidCache} from './asteroid-geometry.js?v=4';
import {spaceStarField,STAR_COUNT,starTwinkleProfiles,starTwinkle,STAR_TWINKLE_GLSL} from './space-atmosphere.js?v=2';
import {turtleGeometry} from './turtle-geometry.js?v=10';
import {titanGeometry,TITAN_MOUNTS,TITAN_BARRELS} from './titan-geometry.js?v=7';
import {shipLamps,shipLedIntensity} from './ship-lights.js?v=6';
import {SHIP_NOZZLES,nozzleFaces,nozzlePlumes,shipVisualScale} from './ship-engines.js?v=realism1';
import {SOLAR_RADIUS,SOLAR_HALO_RADIUS,SOLAR_HALO_KIND,SOLAR_HALO_GLSL,drawSolarHalo,drawSolarDisk} from './solar-light.js?v=1';
import {SUN,CELESTIAL,stationPosition,SATELLITES,satellitePosition} from './space-scene.js?v=2';
import {SPACE_SURFACE_GLSL,createSpaceStructuresGL,createSpaceStructuresCanvas} from './space-structures.js?v=10';
import {loadAsset} from './asset-loader.js?v=2';
import {orbitFrame} from './hangar-orbit.js?v=12';
import {cockpitGeometry} from './fuselage.js';
import {hullDetailVertices,detailFaces,faceSource} from './hull-detail.js?v=10';
import {conceptFighter,conceptModules,raptorWeaponMounts,rearDorsalModules} from './concept-hulls.js?v=renegade-tail3-sentinel2';
import {raptorGeometry} from './raptor-geometry.js?v=4';
import {plasmaGeometry,plasmaState,plasmaDimensions,prunePlasma,PLASMA_GLSL} from './plasma.js?v=7';
import {markImportedCockpit,isGlassColor} from './cockpit.js';
import {SHIP_MATERIALS,SHIP_SURFACE_GLSL,SHIP_LIGHT_COLORS,cannonSteel,rackPaint,canvasCannonColor,canvasEngineColor,canvasCamouflageColor,canvasMetalColor,canvasBlackColor,canvasSpecialPaintable,canvasSpecialColor,COCKPIT_TINTS} from './ship-materials.js?v=21';
import {cleanLivery,CAMOUFLAGE_PALETTES,camouflageColorAt,specialLiveryCode} from './ship-liveries.js?v=7';
import {mapCamera,mapLineClear,SPACE_RADIUS,CARRIER_FAR} from './maps.js?v=9';
import {createJungleMountainMistGL} from './jungle-waterfall.js?v=jungle-water5';
import {createJungleGL,createJungleCanvas} from './jungle-scene.js?v=jungle-water5';
import {createEgyptGL,createEgyptCanvas} from './egypt-scene.js?v=egypt-distant1';
import {createCityGL,createCityCanvas,cityLights} from './city-view.js?v=city-skyline2';
import {createArcticGL,drawArcticCanvas} from './arctic-scene.js?v=fjord-woods6';
import {INTERIOR_WALLS,INTERIOR_GLSL,bakeInterior,flowIntensity,FLOW_PERIOD,FLOW_SPEED,COMMAND_VIEW_Z} from './carrier-interior.js?v=2';
import {LOWER_DECK_PROPS,lowerDeckArcs} from './carrier-lower-deck.js';
import {DOME_BASE,DOME_HATCH,DOME_ROOM,DOME_GLASS,DOME_FRAMES,DOME_FLOOR} from './carrier-dome.js';
import {CARGO_ROOT} from './carrier-cargo.js';
import {CARGO_SCENES} from './carrier-cargo-scene.js?v=2';
import {add,sub,mul,dot,cross,length,unit,basis,shipRoll,SHIPS,MAX_BANK,wreckClearance,barrierActive} from './sim.js?v=renegade77';
import {laserSightCenter} from './laser-sight.js?v=32';
import {MISSILE_FACES,MISSILE_NOZZLE,MISSILE_EXHAUST_LENGTH,MISSILE_EXHAUST_RADIUS,projectileBasis,missileVisualScale,missileFaceColor} from './missile-visual.js?v=4';
import {mountedMissileRack,hasMountedMissiles} from './missile-racks.js?v=4';

import {createWreckSmoke,createDamageSmoke,damageSeverity,particleVisual} from './ship-destruction.js?v=damage1';
import {createFloatStaging} from './effect-workspace.js?v=performance8b';
import {shieldEnvelope,trackShieldCharge,shieldArcs,shieldArcVertices,stormCharges,stormChargeArcs,STORM_ARC_PALETTE,DAMAGE_ARC_PALETTE,damageFaultArcs,BARRIER_KIND,BARRIER_GLSL} from './shield-electric.js?v=7';

// Test the emitter ray, not the position of individual optical ghosts.
function visibleFlare(map,eye,players,time,project,width,height,response,dt,cloudTime){
 const source=lightSource(map,eye,SUN,CARRIER_SUN),screen=source&&project(source);
 const elements=flareElements(map,screen,width,height);
 const hidden=()=>{response(map,dt,false,eye,source,cloudTime);return [];};
 if(!elements.length)return hidden();
 const endpoint=lightRayEnd(map,eye,source);
 if(!mapLineClear(map,eye,endpoint,time)||scenicLightBlocked(map,eye,source))return hidden();
 if(players.some(p=>stealthAmount(p,time)<=0&&raySphereBlocks(eye,source,p.pos,SHIPS[p.ship]?.radius||2)))return hidden();
 if(map==='space'&&CELESTIAL.some(p=>raySphereBlocks(eye,source,p.pos,p.radius)))return hidden();
 if(map==='carrier'&&CARRIER_CELESTIAL.some(p=>raySphereBlocks(eye,source,p.pos,p.radius)))return hidden();
 const amount=response(map,dt,true,eye,source,cloudTime);
 return elements.map(e=>({...e,opacity:e.opacity*amount})).filter(e=>e.opacity>.002);
}
const CARRIER_NEAR = .5;
const DOME_APPROACH=192;

// The camera follows the aircraft's local up, even through the vertical
// poles. If clipping aligns the sight with up, use the local right instead.
export function chaseFrame(b,focus,eye){
 const delta=sub(focus,eye),forward=length(delta)>1e-8?unit(delta):b.f;
 let right=cross(forward,b.u);
 if(length(right)<1e-5)right=sub(b.r,mul(forward,dot(b.r,forward)));
 if(length(right)<1e-5)right=cross(forward,Math.abs(forward[1])<.9?[0,1,0]:[1,0,0]);
 right=unit(right);
 return {forward,right,up:unit(cross(right,forward))};
}
// Smooth only the relative chase offset. Translational motion follows the
// ship immediately, so accelerating vertically cannot drag the camera
// behind the ship or force a sudden recenter near the ceiling.
export function smoothChaseOffset(previous,desired,dt){
 if(!previous||length(sub(previous,desired))>85)return [...desired];
 return add(previous,mul(sub(desired,previous),-Math.expm1(-Math.max(0,dt)*9)));
}
// Restore the speed sensation explicitly, without world-space camera lag.
// boostBlend already eases in/out during thrust, release and overheat.
export function chaseDistance(ship,rearView=false){
 const base=ship.ship==='turtle'?25:ship.ship==='heavy'?21:17;
 if(rearView||ship.dead||ship.id==='preview'||ship.stopped)return base;
 const blend=Number.isFinite(ship.boostBlend)?Math.max(0,Math.min(1,ship.boostBlend)):0;
 return base*(1+.45*blend);
}
function chasePose(ship,rearView){
 const turtle=ship.ship==='turtle',heavy=ship.ship==='heavy';
 const b=ship.dead?basis(ship.yaw,0,0):basis(ship.yaw,ship.pitch,ship.roll+.76*(ship.bank||0)*MAX_BANK);
 const distance=chaseDistance(ship,rearView);
 const offset=ship.dead
  ? add(add(mul(b.f,turtle?-27:heavy?-23:-18),mul(b.r,8)),mul(b.u,turtle?9.8:heavy?8.6:7.3))
  : add(mul(b.f,rearView?distance:-distance),mul(b.u,turtle?7.4:heavy?6.1:5.3));
 const focus=ship.dead?ship.pos:rearView?add(ship.pos,mul(b.f,-120)):laserSightCenter(ship,basis(ship.yaw,ship.pitch,ship.roll));
 return {b,desired:add(ship.pos,offset),focus};
}

// Inspection orbit is relative to the stopped ship's full attitude, not world yaw.
export function stoppedOrbitPose(ship,b,orbit){
 const az=orbit.azimuth,el=orbit.elevation,ce=Math.cos(el);
 const distance=chaseDistance(ship)*1.12;
 const offset=add(add(mul(b.r,Math.sin(az)*ce*distance),mul(b.u,Math.sin(el)*distance)),mul(b.f,-Math.cos(az)*ce*distance));
 return {desired:add(ship.pos,offset),focus:ship.pos};
}
function stoppedOrbitFrame(ship,b,orbit,map,mapTime){
 const {desired,focus}=stoppedOrbitPose(ship,b,orbit);
 const eye=mapCamera(map,ship.pos,desired,mapTime);
 // Collision clipping can return the exact origin; avoid a degenerate camera.
 return {eye,...chaseFrame(b,length(sub(focus,eye))>1e-6?focus:sub(eye,sub(desired,focus)),eye)};
}
function wreckDeckPosition(p){
 return add(p.pos,[0,.04-wreckClearance(p.ship),0]);
}

function particleDepth(p,eye,forward){
 return dot(sub(p.pos,eye),forward);
}

function reverseQuad([a,b,c,d]){return [a,d,c,b]}
const wingCannonFaces=(x,type='assault')=>laserCannonFaces(x,-.12,.96,type);
const strikeCannonFaces=x=>laserCannonFaces(x,-.10,2.65,'renegade');
const renegadeCannonFaces=()=>[-1,1].flatMap(side=>{
 const [x,y,z,scale]=RENEGADE_OUTER_CANNONS;
 return [...strikeCannonFaces(side*1.72),...laserCannonFaces(side*x,y,z,'renegade',true,scale)];
});
// Forward cannon pair fitted to the mounting points on each hull.
function cannonPairFaces(offsetX,y,baseZ,scale=1){
 const receiver=[.49,.57,.65],accent=[.17,.66,.94];
 const mount=[.22,.27,.33];
 // Each section gives the fore-aft offset, half-width, half-height and incoming surface color.
 const sections=[
  [0,.33,.23,mount],[.20,.43,.33,receiver],[.68,.43,.33,receiver],
  [.80,.43,.33,accent],[1.08,.38,.26,receiver],[1.26,.21,.19,mount]
 ];
 const angles=Array.from({length:8},(_,i)=>(i+.5)*Math.PI/4);
 const faces=[];
 for(const side of [-1,1]){
  const x=side*offsetX;
  const rings=sections.map(([z,w,h])=>angles.map(a=>[x+w*scale*Math.cos(a),y+h*scale*Math.sin(a),baseZ+z*scale]));
  faces.push({points:[...rings[0]].reverse(),color:mount});
  for(let i=1;i<rings.length;i++){
   const back=rings[i-1],front=rings[i],color=sections[i][3];
   for(let j=0;j<angles.length;j++){
    const next=(j+1)%angles.length;
    faces.push({points:[back[j],back[next],front[next],front[j]],color});
   }
  }
  faces.push(...laserCannonFaces(x,y,baseZ+2.74*scale,scale<1?'interceptor':'sentinel',true,scale));
 }
 return faces;
}
export function createRenderer(canvas,forceCPU=false){
if(forceCPU)return createFallback(canvas);
const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return createFallback(canvas);
const horizonArt=createHorizonArtGL(gl,program);
const fragmentPrecision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision ? 'highp' : 'mediump';
const vert=`precision highp float;attribute vec3 aPos,aNormal,aColor;attribute vec4 aInstanceCenterScale;attribute vec3 aInstanceR,aInstanceU,aInstanceF;uniform float uInstanced;uniform vec3 uCenter,uR,uU,uF,uScale,uRight,uUp,uForward;uniform ${fragmentPrecision} vec3 uEye;uniform float uAspect,uFocal;uniform vec2 uDepth;varying mediump vec3 vNormal,vColor,vWorld,vLocal;void main(){vec3 center=uCenter,r=uR,u=uU,f=uF,scale=uScale;if(uInstanced>.5){center=aInstanceCenterScale.xyz;scale=vec3(aInstanceCenterScale.w);r=aInstanceR;u=aInstanceU;f=aInstanceF;}vec3 p=aPos*scale;vec3 world=center+r*p.x+u*p.y+f*p.z;vWorld=world;vLocal=aPos;vNormal=normalize(r*aNormal.x+u*aNormal.y+f*aNormal.z);vColor=aColor;vec3 d=world-uEye;float z=dot(d,uForward);gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,dot(vec2(z,1.),uDepth),z);}`;
const frag=`precision mediump float;varying vec3 vNormal,vColor,vWorld,vLocal;uniform vec3 uTint;uniform ${fragmentPrecision} vec3 uEye;uniform float uKind,uTime;uniform vec2 uFx,uStealth;uniform vec3 uSolarPosition;uniform float uSolarBoost;uniform vec3 uImpactDirection,uImpactShape,uImpactRight,uImpactUp,uImpactForward;${SHIP_SURFACE_GLSL}${PLASMA_GLSL}${PLANET_GLSL}float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.37,.69))*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){return n(p)*.57+n(p*2.03)*.28+n(p*4.11)*.15;}void shadeShip(){vec3 c=vColor*uTint,normal=normalize(vNormal),light=normalize(vec3(-.6,.8,-.4)),view=normalize(uEye-vWorld);if(uKind==17.){gl_FragColor=plasmaSurface(vLocal,vColor.r,uTint,normal,view);return;}if(uKind==14.){vec3 hullColor=shipSurface(c,normal,view,vLocal);if(c.r>=0.&&uSolarBoost>0.){float direct=max(0.,dot(normal,normalize((uSolarPosition-vWorld)*.001)));vec3 bounded=clamp(hullColor,0.,1.);hullColor+=bounded*(1.-bounded)*vec3(.72,.64,.48)*direct*uSolarBoost;}gl_FragColor=vec4(hullColor,1.);return;}
if(uKind==37.){gl_FragColor=vec4(engineSurface(c,normal,view),1.);return;}
${COMBAT_GLOW_GLSL}
${OPTICAL_FLARE_GLSL}
${BARRIER_GLSL}
${SOLAR_HALO_GLSL}
${SPACE_SURFACE_GLSL}
${PLANET_SURFACE_GLSL}
if(uKind==18.){
 float ash=fb(vLocal*1.7);
 float soot=smoothstep(.28,.65,ash+.12*smoothstep(0.,4.,-vLocal.z));
 vec3 alloy=c.r<-2.5?vec3(.085):shipSurface(c,normal,view,vLocal);
 vec3 charred=mix(alloy*.48,vec3(.065,.054,.047),.38+.53*soot);
 float hot=pow(max(0.,1.-abs(ash-.44)*52.),2.)*smoothstep(2.4,4.8,-vLocal.z);
 gl_FragColor=vec4(charred+vec3(.38,.09,.019)*hot,1.);
 return;
}
 if(uKind==21.||uKind==22.){
  vec3 q=normalize(vLocal),sun=normalize(vec3(-.65,.42,.65));
  float light=.18+.82*max(dot(normal,sun),0.);
  float dust=fb(q*9.);
  if(uKind==22.){
   gl_FragColor=vec4(vec3(.67,.72,.81)*light*(.48+.65*dust),1.);
   return;
  }
  float bands=.5+.5*sin(q.y*32.+dust*7.);
  vec3 ocean=mix(vec3(.055,.16,.34),vec3(.31,.60,.83),bands*.65+dust*.35);
  float rim=pow(1.-max(dot(normal,view),0.),3.);
  gl_FragColor=vec4(ocean*light+vec3(.16,.42,.69)*rim*.55,1.);
  return;
 }
 // A separate delicate celestial streak shader: no smoke or combat effects.
 if(uKind==33.){
  float a=clamp((vLocal.y+1.)*.5,0.,1.);
  float width=mix(.18,.78,a);
  float x=abs(vLocal.x)/width;
  float fade=pow(a,1.2)*(1.-smoothstep(.94,1.,a));
  float core=exp(-x*x*15.);
  float halo=exp(-x*x*3.)*.34;
  gl_FragColor=vec4(mix(c,vec3(1.,.98,.9),core*.65),(core+halo)*fade*uFx.x);
  return;
 }
 // Tapered, view-facing dust/ion ribbons. Local y runs from tail (-1) to nucleus (+1).
 if(uKind==23.||uKind==31.){
  float along=clamp((vLocal.y+1.)*.5,0.,1.);
  float back=1.-along;
  float seed=uFx.y*19.;
  float turbulence=fb(vec3(vLocal.x*4.,along*13.-uTime*.65,seed));
  float bend=sin(along*12.+seed+uTime*.65)*back*.17;
  float width=mix(.12,.95,pow(along,.38));
  float across=abs(vLocal.x-bend)/max(.06,width);
  float fade=pow(along,.70)*(1.-smoothstep(.88,1.,along));
  float envelope=(1.-smoothstep(.18,1.,across))*fade;
  float filament=.55+.45*sin(vLocal.x*26.+turbulence*6.+seed);
  float core=exp(-across*across*12.)*fade;
  vec3 heat=mix(c,uKind==31.?vec3(.91,.97,1.):vec3(1.,.92,.68),core*.83);
  float alpha=(envelope*(.35+.65*turbulence)*(.60+.40*filament)+core*.48)*uFx.x;
  gl_FragColor=vec4(heat,clamp(alpha,0.,1.));
  return;
 }
 // Dedicated icy dust/halo shader; 24–26 belong to space structures, 27–30 to planets.
 if(uKind==32.){
  float r=length(vLocal.xy);
  float cloud=fb(vec3(vLocal.xy*4.2,uFx.y*23.));
  float edge=r*(.86+.25*cloud);
  float haze=(1.-smoothstep(.06,.91,edge))*(1.-smoothstep(.72,1.,r));
  float density=haze*(.45+.55*cloud);
  vec3 ice=mix(c,vec3(.96,.985,1.),(1.-smoothstep(0.,.70,r))*.52);
  gl_FragColor=vec4(ice,density*uFx.x);
  return;
 }
 if(uKind==19.||uKind==20.){
 float r=length(vLocal.xy);
 // Advect the smoke density inside its existing billboard. Preserve its
 // outer size, opacity envelope and particle lifetime.
 vec2 cloudUV=vLocal.xy;
 if(uKind==19.){
  float twist=.22*sin(uTime*.72+uFx.y*17.+r*3.);
  cloudUV=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*cloudUV;
  cloudUV+=vec2(.13*sin(uTime*.55+uFx.y*31.),.12*cos(uTime*.43+uFx.y*21.))*(1.-smoothstep(.65,1.,r));
 }
 float cloud=fb(vec3(cloudUV*3.4,uFx.y*37.));
 float edge=r*(.84+.37*cloud);
 float haze=1.-smoothstep(.15,.94,edge);
 if(uKind==19.){
  float density=haze*(.60+.40*smoothstep(.23,.72,cloud));
  gl_FragColor=vec4(c*(.55+.85*cloud),density*uFx.x);
 }else{
  float glow=haze*(.69+.31*cloud);
  vec3 heat=mix(c,vec3(1.,.92,.74),(.70+.30*cloud)*(1.-smoothstep(0.,.54,r)));
  gl_FragColor=vec4(heat,glow*uFx.x);
 }
 return;
}if(uKind==1.){gl_FragColor=vec4(c,1);return;}if(uKind==2.){vec3 q=normalize(vLocal);vec3 warp=vec3(fb(q*4.+3.),fb(q*4.+9.),fb(q*4.+17.));float terrain=fb(q*3.4+warp*.9+vec3(3.1,7.2,1.));float detail=fb(q*35.);float coast=terrain+.055*detail;float land=smoothstep(.50,.53,coast);vec3 ocean=mix(vec3(.012,.065,.19),vec3(.035,.22,.43),smoothstep(.36,.52,coast));ocean=mix(ocean,vec3(.05,.42,.49),smoothstep(.475,.515,coast)*.6);float dry=smoothstep(.45,.72,fb(q*8.+7.)+abs(q.y)*.13);vec3 ground=mix(vec3(.065,.24,.095),vec3(.55,.38,.20),dry);ground=mix(ground,vec3(.62,.60,.52),smoothstep(.66,.79,terrain+.11*detail));float ice=smoothstep(.81,.96,abs(q.y)+.08*detail);c=mix(mix(ocean,ground,land),vec3(.84,.91,.96),ice);float cloudNoise=fb(q*10.+vec3(fb(q*4.)*.8,uTime*.0006,2.));float clouds=smoothstep(.51,.68,cloudNoise+.06*fb(q*48.));c=mix(c,vec3(.91,.95,.99),clouds*.87);vec3 solar=normalize(vec3(2600.,700.,-3400.)-vWorld);float day=max(dot(normal,solar),0.);float edge=pow(1.-max(dot(normal,view),0.),3.);float spec=pow(max(dot(normal,normalize(solar+view)),0.),90.)*(1.-land)*(1.-clouds);float cities=smoothstep(.79,.89,n(q*150.))*land*(1.-smoothstep(-.25,.04,dot(normal,solar)));gl_FragColor=vec4(c*(.035+1.05*day)+vec3(.16,.42,.85)*edge*(.18+.82*day)+vec3(.5,.7,.9)*spec*.4+vec3(.9,.55,.18)*cities*.5,1.);return;}if(uKind==3.){vec3 q=normalize(vLocal);float a=fb(q*18.+uTime*.006);float granule=fb(q*65.);c=mix(vec3(.92,.25,.025),vec3(1.,.94,.72),smoothstep(.18,.78,a*.78+granule*.22));float limb=.78+.22*max(dot(normal,view),0.);gl_FragColor=vec4(min(vec3(1.),(c*.28+vec3(.84,.78,.62))*limb),1.);return;}if(uKind==13.){float r=length(vLocal.xy);float halo=exp(-r*r*5.5)*(1.-smoothstep(.70,1.,r));gl_FragColor=vec4(c,halo*.72);return;}if(uKind==10.){vec3 q=normalize(vLocal);float terrain=fb(q*8.);float pits=n(q*39.);float shade=.55+.65*terrain-.22*smoothstep(.65,.85,pits);float sun=max(dot(normal,normalize(vec3(2600.,700.,-3400.)-vWorld)),0.);gl_FragColor=vec4(c*shade*(.055+.945*sun),1.);return;}if(uKind==11.||uKind==12.){vec3 q=normalize(vLocal);float turbulence=fb(q*9.);float band=.5+.5*sin(q.y*(uKind==11.?42.:24.)+turbulence*4.);vec3 a=uKind==11.?vec3(.33,.19,.12):vec3(.025,.12,.43);vec3 b=uKind==11.?vec3(.91,.76,.55):vec3(.24,.57,.91);c=mix(a,b,band*.72+turbulence*.28);if(uKind==11.){float spot=length(vec2((q.x-.55)*4.,(q.y+.22)*10.));c=mix(c,vec3(.72,.31,.16),(1.-smoothstep(.55,1.,spot))*smoothstep(.1,.4,q.z));}float sun=max(dot(normal,normalize(vec3(2600.,700.,-3400.)-vWorld)),0.);gl_FragColor=vec4(c*(.05+.95*sun)+b*.15*pow(1.-max(dot(normal,view),0.),4.),1.);return;}if(uKind==6.){float rr=length(vLocal.xz);float band=.55+.45*sin(rr*145.+sin(rr*57.));c*=.6+.4*band;gl_FragColor=vec4(c*(.25+.75*abs(dot(normal,light))),1.);return;}if(uKind==7.){vec3 q=normalize(vLocal);float n1=fb(q*7.);float band=.5+.5*sin(q.y*32.+n1*5.);c=mix(vec3(.21,.16,.13),vec3(.76,.60,.39),band);c=mix(c,vec3(.56,.43,.29),n1*.45);gl_FragColor=vec4(c*(.035+.965*max(dot(normal,light),0.)),1.);return;}if(uKind==4.){vec3 q=normalize(vLocal);float a=fb(vLocal*5.);float grain=fb(vLocal*39.);float pits=smoothstep(.18,.49,n(q*21.));float seams=n(vLocal*12.+vec3(a*2.));float veins=1.-smoothstep(.012,.065,abs(seams-.48));float strata=.5+.5*sin(dot(vLocal,vec3(19.,-8.,12.))+a*6.);c*=.49+.70*a+.20*grain;c*=.68+.32*pits;c*=1.-veins*.18;c+=vec3(.065,.046,.032)*strata*smoothstep(.61,.87,a);vec3 sl=normalize((vec3(2600.,700.,-3400.)-vWorld)*.001);float key=max(dot(normal,sl),0.);float rim=pow(1.-max(dot(normal,view),0.),4.);float glint=pow(max(dot(normal,normalize(sl+view)),0.),32.)*smoothstep(.70,.94,grain);float mineral=smoothstep(-.025,.075,c.b-c.r);gl_FragColor=vec4(c*(.15+1.10*key)+vec3(.06,.085,.12)*rim+glint*mix(.055,.20,mineral),1.);return;}if(uKind==8.||uKind==9.){float edge=pow(1.-abs(dot(normal,view)),2.8);float pulse=.5+.5*sin(vLocal.y*25.-uTime*10.);gl_FragColor=vec4(c,edge*(.16+.30*pulse));return;}if(uKind==0.){vec3 reflection=reflect(-view,normal);float env=.5+.5*reflection.y;c=c*.94+mix(vec3(.045,.065,.09),vec3(.30,.39,.49),env)*.24;}float l=max(dot(normal,light),0.);float solarFill=uSolarBoost*.16*max(0.,dot(normal,normalize((uSolarPosition-vWorld)*.001)));float spec=pow(max(dot(normal,normalize(light+view)),0.),uKind==0.?55.:18.);float rim=pow(1.-max(dot(normal,view),0.),3.);gl_FragColor=vec4(c*(.23+.82*l+solarFill)+spec*(uKind==0.?.72:.22)+vec3(.10,.19,.28)*rim,1.);}`;
// Apply the longitudinal stealth wipe only to ship draws. Keep every other material unchanged.
const cloakFrag=frag.replaceAll('gl_FragColor','stealthColor').replace('void shadeShip(){','vec4 stealthColor;void shadeShip(){')+`\nvoid main(){shadeShip();if(uStealth.x>0.){float edge=-7.+14.*uStealth.x;float visible=uStealth.x>=1.?0.:smoothstep(edge-.45,edge+.45,vLocal.z);float opacity=mix(uStealth.y,1.,visible);stealthColor.a*=opacity;if(stealthColor.a<.01)discard;}gl_FragColor=stealthColor;}`;
const carrierVaryings = `varying ${fragmentPrecision} vec3 vWorld,vColor,vNormal;
 varying mediump float vMaterial;`;
const carrierVert = `precision highp float;
 attribute vec3 aPos,aColor;
 attribute vec4 aSurface;
 uniform ${fragmentPrecision} vec3 uEye;
 uniform vec3 uRight,uUp,uForward;
 uniform float uAspect,uFocal;
 uniform vec2 uDepth;
 ${carrierVaryings}
 void main(){
  vWorld=aPos;
  vColor=aColor;
  vNormal=aSurface.xyz;
  vMaterial=aSurface.w;
  vec3 d=aPos-uEye;
  float z=dot(d,uForward);
  gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,dot(vec2(z,1.),uDepth),z);
 }`;
const carrierFrag = `precision ${fragmentPrecision} float;
 uniform vec3 uEye;
 uniform float uFlowOffset;
 ${carrierVaryings}
 ${INTERIOR_GLSL}
 void main(){
  vec3 color=vColor;
  vec3 view=normalize(uEye-vWorld);
  if(vMaterial>7.5){
   // Smooth anodised canopy metal, without high-frequency brushing.
   vec3 N=normalize(vNormal);
   float rim=pow(1.-clamp(abs(dot(N,view)),0.,1.),3.);
   float highlight=pow(max(dot(reflect(-view,N),normalize(vec3(.25,.91,.32))),0.),20.);
   color*=.78+.22*(.5+.5*N.y);
   gl_FragColor=vec4(color+vec3(.055,.085,.12)*rim+vec3(.15,.19,.23)*highlight,1.);return;
  }
  if(vMaterial>6.5){
   gl_FragColor=vec4(cargoMetal(color,vNormal,view),1.);return;
  }
  if(vMaterial>5.5){
   float grazing=pow(1.-clamp(dot(vNormal,view),0.,1.),2.);
   float haze=exp(-abs(view.y+.35+view.x*.17)*16.)*(.6+.4*sin(view.x*5.+view.z*4.));
   vec3 glass=mix(vec3(.16,.42,.58),vec3(.39,.30,.64),haze);
   gl_FragColor=vec4(glass,.055+grazing*.25+haze*.09);
   return;
  }
  if(vMaterial>4.5){
   vec2 p=vWorld.xz;
   vec2 seam=abs(mod(p+vec2(23.,26.),vec2(46.,52.))-vec2(23.,26.));
   float panels=1.-smoothstep(.15,.80,min(seam.x,seam.y));
   color=carrierMetal(color,vNormal,view)*(1.-panels*.21);
   float rail=1.-smoothstep(.30,1.15,abs(abs(p.x)-62.));
   float dash=1.-smoothstep(10.,11.,abs(mod(p.y+16.,32.)-16.));
   float hatch=1.-smoothstep(.55,1.6,abs(max(abs(p.x),abs(p.y))-48.));
   color=mix(color,vec3(.17,.62,.86),rail*dash);
   color=mix(color,vec3(.94,.59,.22),hatch);
  }else if(vMaterial>3.5) discard;
  else if(vMaterial<.5) color=carrierMetal(color,vNormal,view);
  else if(vMaterial>1.5) color=carrierFlow(color,vMaterial<2.5?vWorld.x:vWorld.z);
  gl_FragColor=vec4(color,1.);
 }`;
const sv=`precision highp float;attribute vec3 p;attribute vec2 extra;attribute vec4 twinkle;uniform vec3 eye,right,up,forward;uniform float aspect,focal,t,dpr;varying mediump float alpha,spectral;${STAR_TWINKLE_GLSL}void main(){vec3 d=p;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*focal/aspect,dot(d,up)*focal,.99999*z,z);float shimmer=starTwinkle(t,twinkle);gl_PointSize=(.62+extra.x*1.9)*(1.+.14*max(0.,shimmer-1.))*dpr;alpha=min(.99,extra.x*shimmer);spectral=extra.y;}`;
const sf=`precision mediump float;varying float alpha,spectral;void main(){float a=1.-smoothstep(.07,.5,length(gl_PointCoord-.5));vec3 tint=mix(vec3(.70,.82,1.),vec3(1.,.83,.64),smoothstep(.18,.88,spectral));gl_FragColor=vec4(tint,alpha*a);}`;
function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function program(v,f){const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,v));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const main=program(vert,cloakFrag),carrierProgram=program(carrierVert,carrierFrag),starsProgram=program(sv,sf);const uniforms=(p,n)=>Object.fromEntries(n.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]));const u=uniforms(main,'uInstanced uCenter uR uU uF uScale uEye uRight uUp uForward uAspect uFocal uDepth uTint uKind uTime uHull uFinish uAccent uGlassTint uShipDetail uWoodland uUrban uNaval uDesert uTotalBlack uSpecialLivery uShipLed uPlasma uFx uStealth uSolarPosition uSolarBoost uImpactDirection uImpactShape uImpactRight uImpactUp uImpactForward '+PLANET_UNIFORMS),su=uniforms(starsProgram,'eye right up forward aspect focal t dpr');const attrs=['aPos','aNormal','aColor'].map(n=>gl.getAttribLocation(main,n)),sa=[gl.getAttribLocation(starsProgram,'p'),gl.getAttribLocation(starsProgram,'extra')],twinkleAttr=gl.getAttribLocation(starsProgram,'twinkle');
const instanceExt=typeof location!=='undefined'&&new URLSearchParams(location.search).get('instancing')==='off'?null:gl.getExtension('ANGLE_instanced_arrays');
const instanceAttrs=['aInstanceCenterScale','aInstanceR','aInstanceU','aInstanceF'].map(n=>gl.getAttribLocation(main,n));
const instanceBatch=instanceExt&&instanceAttrs.every(a=>a>=0)?createInstanceBatch(gl,instanceExt,instanceAttrs,44):null;
const rockGroups=instanceBatch?createInstanceGroups(12,44):null,carrierGroups=instanceBatch?createInstanceGroups(3,44):null;
const carrierTypes=['capital','frigate','escort'];
const cu = uniforms(carrierProgram, 'uEye uRight uUp uForward uAspect uFocal uDepth uFlowOffset');
const carrierAttrs = ['aPos','aColor','aSurface'].map(name => gl.getAttribLocation(carrierProgram, name));
const spaceFar=8500,spaceNear=.48;
const spaceDepth=[(spaceFar+spaceNear)/(spaceFar-spaceNear),-2*spaceFar*spaceNear/(spaceFar-spaceNear)];
const cityFar=9000,cityNear=.5;
const egyptFar=18000;
const cityDepth=[(cityFar+cityNear)/(cityFar-cityNear),-2*cityFar*cityNear/(cityFar-cityNear)];
const egyptDepth=[(egyptFar+cityNear)/(egyptFar-cityNear),-2*egyptFar*cityNear/(egyptFar-cityNear)];
const arcticFar=20500;
const arcticDepth=[(arcticFar+cityNear)/(arcticFar-cityNear),-2*arcticFar*cityNear/(arcticFar-cityNear)];
// The ground reaches +/-6600; keep its far corners visible across the flight area.
const jungleFar=11500;
const jungleDepth=[(jungleFar+cityNear)/(jungleFar-cityNear),-2*jungleFar*cityNear/(jungleFar-cityNear)];

let drawCity,drawArctic,drawSpaceStructures,drawOrbitalFleet,drawCityFire;
let drawJungle,drawEgypt,drawInferno,drawMountainMist;
// The clipped indoor camera stays inside the hull.
const far = CARRIER_FAR, near = CARRIER_NEAR;
const carrierDepth = [(far + near) / (far - near), -2 * far * near / (far - near)];
let staticMeshBytes=0,originalMeshBytes=0,indexedMeshCount=0;
const exactIndexing=typeof location==='undefined'||new URLSearchParams(location.search).get('indexedmesh')!=='off';
function mesh(data){
 const source=data instanceof Float32Array?data:new Float32Array(data),count=source.length/9;
 const packed=exactIndexing?indexExactMesh(source):null;
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
 gl.bufferData(gl.ARRAY_BUFFER,packed?packed.vertices:source,gl.STATIC_DRAW);
 originalMeshBytes+=source.byteLength;
 if(packed){
  const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,packed.indices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
  staticMeshBytes+=packed.vertices.byteLength+packed.indices.byteLength;indexedMeshCount++;
  return {b,index,count};
 }
 staticMeshBytes+=source.byteLength;return {b,count};
}
const staticBatch=typeof location==='undefined'||new URLSearchParams(location.search).get('staticbatch')!=='off';
if(staticBatch)mesh.pack=group=>{const packed=packStaticBatches(group),buffer=mesh(packed.vertices);return packed.ranges.map(({kind,first,count})=>({kind,model:{b:buffer.b,index:buffer.index,first,count}}));};
const orbitalGroup=instanceBatch&&staticBatch?createInstanceGroups(1,44)[0]:null;
function tri(a,b,c,col,data){let n=unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])data.push(...p,...n,...col)}
function quad(a,b,c,d,col,arr){tri(a,b,c,col,arr);tri(a,c,d,col,arr)}
function box(arr,c,s,col){const p=(x,y,z)=>[c[0]+x*s[0],c[1]+y*s[1],c[2]+z*s[2]];quad(p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1),col,arr);quad(p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1),col,arr);quad(p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1),col,arr);quad(p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1),col,arr);quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),col,arr);quad(p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1),col,arr)}
function hull(arr,sections,col){const ring=([z,x,y])=>[[-x,0,z],[-x*.65,y*.83,z],[0,y,z],[x*.65,y*.83,z],[x,0,z],[x*.65,-y*.83,z],[0,-y,z],[-x*.65,-y*.83,z]];for(let i=0;i<sections.length-1;i++){const a=ring(sections[i]),b=ring(sections[i+1]);for(let j=0;j<8;j++){const c=col.map(v=>v*(j===1||j===2?1:j===5||j===6?.77:.92));quad(a[j],b[j],b[(j+1)%8],a[(j+1)%8],c,arr)}}for(const end of [0,sections.length-1]){const a=ring(sections[end]),c=[0,0,sections[end][0]];for(let j=0;j<8;j++)tri(c,a[j],a[(j+1)%8],col.map(v=>v*.6),arr)}}
function appendFaces(vertices,faces){
 for(const {points,color} of faces){
  for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],color,vertices);
 }
}
function appendShipLamps(vertices,ship,model){
 for(const {faces} of shipLamps(ship,model))appendFaces(vertices,faces);
}
// Bevelled hull panels, recessed thrusters and class-specific silhouette.
function shipVertices(type){if(type==='turtle')return Array.from(turtleGeometry());if(type==='raptor')return raptorGeometry();const concept=conceptFighter(type);if(concept){const k=type==='falcon'?.83:1;for(const side of [-1,1])appendFaces(concept,wingCannonFaces(side*2.28*k,type));return concept;}if(type==='heavy')return Array.from(titanGeometry(true,false));if(type==='sentinel'){const arr=Array.from(titanGeometry(true,false,false,false));for(let i=0;i<arr.length;i+=9){arr[i]*=.89;arr[i+2]*=.92;if(arr[i+6]<0||isGlassColor(arr[i+6],arr[i+7],arr[i+8]))continue;const l=(arr[i+6]+arr[i+7]+arr[i+8])/3;arr[i+6]=l*.65;arr[i+7]=l*.95;arr[i+8]=Math.min(1,l*1.25);}appendFaces(arr,cannonPairFaces(...SENTINEL_CANNONS));return arr;}let arr=[],metal=[.57,.64,.74],dark=[.14,.20,.27],bright=[.86,.89,.93],accent=SHIPS[type].color,originalType=type;if(type==='falcon')type='interceptor';let k=type==='heavy'?1.32:type==='interceptor'?.83:1;const sections=type==='interceptor'?[[-3.85,.58,.38],[-1.85,.78,.62],[1.6,.55,.44],[5.0,.04,.04]]:type==='heavy'?[[-3.85,1.38,.79],[-1.85,1.66,1.05],[1.5,1.48,.86],[3.6,.88,.48],[4.1,.48,.28]]:[[-3.85,.76,.52],[-1.85,1.08,.86],[1.25,.86,.66],[4.1,.07,.06]];hull(arr,sections,metal);cockpitGeometry(arr,originalType,type==='interceptor'?.78:1.08,type==='interceptor'?.62:.86);hull(arr,[[-3.72,.38*k,.31],[-3.1,.48*k,.46],[-2.15,.42*k,.42]],dark);for(const sign of [-1,1]){box(arr,[sign*.51*k,.30,-.85],[.10,.10,1.08],bright);box(arr,[sign*.52*k,.24,-.85],[.12,.06,.96],dark);}for(const sign of [-1,1])box(arr,[sign*.36*k,.48,-1.7],[.14,.026,.64],dark);box(arr,[0,.52,-1.42],[.46,.10,.82],accent);tri([0,1.22,-1.82],[-.46,.42,-2.72],[.46,.42,-2.72],accent,arr);
for(let sign of [-1,1]){let x=sign*k;let wing=type==='interceptor'?[[x*.72,.02,1.6],[x*2.35,-.10,-2.1],[x*3.25,-.18,-3.5],[x*1.04,-.06,-2.8]]:type==='heavy'?[[x*.72,.02,1.18],[x*3.0,.04,.45],[x*3.28,-.05,-2.8],[x*1.04,-.06,-2.8]]:[[x*.72,.02,1.18],[x*3.25,-.10,-2.08],[x*3.62,-.18,-2.88],[x*1.04,-.06,-2.66]];
 const falcon=originalType==='falcon',ravenOrFalcon=originalType==='assault'||originalType==='renegade'||falcon;
 // Start at the leading-edge inset so the diagonal stays inside the concave Falcon wing.
 const perimeter=falcon?[...wing.slice(1),wing[0]]:wing;
 const mirrored=ravenOrFalcon&&sign<0;
 const top=mirrored?reverseQuad(perimeter):perimeter;
 const bottom=top.map(([x,y,z])=>[x,y-.26,z]);
 // Neutral underside armor takes the camouflage without the shader's blue glass tint.
 const underside=ravenOrFalcon?[.22,.24,.26]:dark;
 quad(...top,metal,arr);
 quad(...(ravenOrFalcon?reverseQuad(bottom):[...bottom].reverse()),underside,arr);
 for(let j=0;j<4;j++)quad(top[j],bottom[j],bottom[(j+1)%4],top[(j+1)%4],underside,arr);
 const edge=wing.map((v,j)=>[v[0]*(j===0||j===3?1.09:.93),v[1]+.025,v[2]*.94]);const stripe=edge.map((v,j)=>{const a=wing[j===0||j===3?0:3];return [a[0]+(v[0]-a[0])*.42,v[1]+.008,a[2]+(v[2]-a[2])*.42]});
 // Keep the Falcon stripe corners in perimeter order.
 const stripePerimeter=falcon?[stripe[0],stripe[2],stripe[1],stripe[3]]:stripe;
 quad(...(mirrored?reverseQuad(stripePerimeter):stripePerimeter),accent.map(v=>v*.65),arr);
 box(arr,[x*1.35,-.03,-2.08],[.45,.40,1.25],dark);box(arr,[x*1.35,.10,-1.44],[.32,.29,.65],bright);box(arr,[x*2.43,-.10,-1.46],[.12,.12,.80],dark);box(arr,[x*1.82,.18,-2.58],[.12,.20,.34],[.74,.79,.84]);tri([x*.94,.34,-2.0],[x*1.25,1.22,-3.12],[x*1.06,.28,-3.34],accent,arr);tri([x*.94,.34,-2.0],[x*1.06,.28,-3.34],[x*1.25,1.22,-3.12],accent,arr);for(let j=0;j<3;j++)box(arr,[x*1.35,.39,-2.65+j*.25],[.26,.025,.055],dark);box(arr,[x*2.64,-.20,-2.18],[.12,.16,.34],[.22,.27,.34]);box(arr,[x*1.35,.43,-2.48],[.27,.035,.31],[.40,.46,.51]);box(arr,[x*1.75,.15,-1.62],[.16,.16,.7],dark);box(arr,[x*1.75,.32,-1.62],[.14,.025,.23],metal);box(arr,[x*1.35,.16,-2.62],[.25,.04,.47],accent);if(type!=='renegade'&&originalType!=='interceptor'){box(arr,[x*2.28,-.12,-.75],[.10,.10,.55],dark);appendFaces(arr,wingCannonFaces(x*2.28));}if(type==='heavy'){box(arr,[x*.87,.38,-.24],[.42,.43,1.0],dark);box(arr,[x*2.1,.13,-.65],[.38,.29,1.27],metal);box(arr,[x*2.1,.42,-.45],[.16,.06,.65],accent);box(arr,[x*2.1,-.04,.85],[.14,.14,.95],dark)}else if(type==='interceptor'){tri([x*.57,.28,.4],[x*1.1,.48,-2.65],[x*.65,.25,-2.85],bright,arr)}}
// Additional canopy frames, segmented leading edges and shoulder armour on Viper/Raven.
for(const side of [-1,1]){const x=side*k;box(arr,[x*1.24,.28,-.35],[.27,.12,.55],metal);box(arr,[x*1.24,.42,-.45],[.18,.025,.38],dark);box(arr,[x*1.24,.46,-.48],[.15,.022,.18],[.66,.72,.77]);box(arr,[x*2.08,.07,-2.14],[.22,.075,.46],metal);box(arr,[x*2.08,.15,-2.14],[.18,.025,.31],accent)}
if(type==='renegade'){arr.push(...conceptModules(arr,type,'procedural'));for(const v of raptorWeaponMounts(arr))arr.push(v);appendFaces(arr,renegadeCannonFaces());}if(originalType==='assault')for(const side of [-1,1]){box(arr,[side*1.12,.33,.15],[.19,.10,.46],[.42,.48,.53]);box(arr,[side*1.12,.44,.22],[.12,.02,.22],accent);}if(originalType==='falcon')for(const side of [-1,1]){box(arr,[side*.43,.46,.62],[.055,.028,.48],[.72,.69,.49]);}
if(originalType==='interceptor')appendFaces(arr,cannonPairFaces(...VIPER_CANNONS));
return arr}
function tube(arr,x,y,z0,z1,r0,r1,col){for(let j=0;j<16;j++){let a=j*Math.PI/8,b=(j+1)*Math.PI/8;const p=(z,r,t)=>[x+r*Math.cos(t),y+r*Math.sin(t),z];quad(p(z0,r0,a),p(z1,r1,a),p(z1,r1,b),p(z0,r0,b),col,arr)}}
function missileMesh(faces=MISSILE_FACES,livery='base'){
 const vertices=[];
 for(const face of faces){const {points}=face,color=missileFaceColor(face,livery);
  for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],color,vertices);
 }
 return mesh(vertices);
}
function asteroidMesh(seed,n=13,m=20){let arr=[];const craters=Array.from({length:6},(_,i)=>{const a=seed*4.31+i*2.39996,y=Math.sin(seed*3.4+i*1.71)*.88,k=Math.sqrt(1-y*y);return {p:[Math.cos(a)*k,y,Math.sin(a)*k],size:.18+.1*(i%3)}});function point(i,j){const a=i*Math.PI/n,b=j*Math.PI*2/m,q=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];let f=1+.13*Math.sin(q[0]*9+q[1]*6+seed)+.10*Math.cos(q[2]*8-q[0]*4+seed)+.055*Math.sin(q[1]*23+q[2]*14);for(const c of craters){const d=length(sub(q,c.p))/c.size;f-=.13*Math.exp(-d*d*2);f+=.045*Math.exp(-Math.pow(d-1,2)*16)}return [q[0]*f*(1+.11*Math.sin(seed)),q[1]*f*.88,q[2]*f*(1+.12*Math.cos(seed))]}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);if(i>0)tri(a,b,d,[1,1,1],arr);if(i<n-1)tri(b,c,d,[1,1,1],arr)}return mesh(arr)}
function sphere(n=20,m=28,rough=0){const arr=[],p=(i,j)=>{let a=i*Math.PI/n,b=j*Math.PI*2/m,r=1+rough*(Math.sin(b*5+a*7)*.4+Math.cos(b*3-a*8)*.6);return [r*Math.sin(a)*Math.cos(b),r*Math.cos(a),r*Math.sin(a)*Math.sin(b)]};for(let i=0;i<n;i++)for(let j=0;j<m;j++){let a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);for(const v of [a,b,c,a,c,d])arr.push(...v,...unit(v),1,1,1)}return mesh(arr)}
function carrierFace(data,points,normal,color,material){
 for(let i=1;i<points.length-1;i++){
  for(const p of [points[0],points[i],points[i+1]])data.push(...p,...color,...normal,material);
 }
}
function makeCarrierMesh(data){
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 return {buffer,count:data.length/10};
}
const carrierMesh = (() => {
 const data = [];
 const materials = {shell:0, trim:0, staticLights:1, flowX:2, flowZ:3, window:4};
 for (const {points, wall, kind, color} of bakeInterior()) {
  const normal = [0,0,0];
  normal[wall.axis] = wall.normal;
   carrierFace(data,points,normal,color,materials[kind]);
 }
 for(const {faces} of LOWER_DECK_PROPS)for(const {points,color,lit} of faces){
  const normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
  carrierFace(data,points,normal,color,lit?1:0);
 }
 for(const {shell,trim,freight} of CARGO_SCENES)for(const batch of [shell,trim,...freight.map(c=>c.faces)]){
  for(const {points,normal,color,lit} of batch)carrierFace(data,points,normal,color,lit?1:7);
 }
 return makeCarrierMesh(data);
})();
const domeMeshes=(()=>{
 const solid=[],glass=[];
 for(const points of DOME_FLOOR)carrierFace(solid,points,[0,1,0],[.21,.28,.34],5);
 for(const {points,normal,color,lit} of DOME_FRAMES)carrierFace(solid,points,normal,color,lit?1:8);
 for(const {points,normal} of DOME_GLASS)carrierFace(glass,points,normal,[1,1,1],6);
 return {solid:makeCarrierMesh(solid),glass:makeCarrierMesh(glass)};
})();
function engineModel(nozzles,ship,detailed=false){
 const vertices=[];
 appendFaces(vertices,nozzleFaces(nozzles,16,detailed,ship));
 return {mesh:mesh(vertices),mounts:nozzlePlumes(nozzles,ship)};
}
const rearEngines=Object.fromEntries(Object.entries(SHIP_NOZZLES).map(([ship,models])=>[
 ship,{asset:models.asset&&engineModel(models.asset,ship,ship!=='interceptor'),procedural:engineModel(models.procedural,ship,ship!=='interceptor')}
]));
const plasmaMesh=mesh(plasmaGeometry(12,20,true)),viperPlasmaMesh=mesh(plasmaGeometry(6,8,true)),missilePlasmaMesh=mesh(plasmaGeometry()),plasmaFrames=new Map(),shieldFrames=new Map(),electricMesh=mesh([]);
function shipMesh(vertices,rack){
 const appendRack=faces=>appendFaces(vertices,faces.map(({points,color})=>({points,color:rackPaint(color)})));
 appendRack(rack.pylons);
 const model=mesh(vertices);
 const variants=new Map();
 return {...model,unloaded:model,missileVariant(livery){const id=cleanLivery(livery);if(!variants.has(id))variants.set(id,missileMesh(rack.missiles,id));return variants.get(id);}};
}
const ships=Object.fromEntries(Object.keys(SHIPS).map(ship=>{
 const vertices=shipVertices(ship);
 const rack=mountedMissileRack(vertices,ship,shipVisualScale(ship));
 if(ship==='heavy'||ship==='turtle')vertices.push(...rearDorsalModules(vertices,ship));
 if(ship!=='raptor')for(const v of conceptModules(vertices,ship))vertices.push(v);
 if(ship!=='interceptor')for(const v of hullDetailVertices(vertices,ship))vertices.push(v);
 appendShipLamps(vertices,ship,'procedural');
 return [ship,shipMesh(vertices,rack)];
})),missileVariants=new Map(),planet=sphere(40,64),planetLow=sphere(20,32),planetHigh=sphere(64,96),rock=asteroidMesh(1,8,12),rockVariants=[asteroidMesh(2),asteroidMesh(5),asteroidMesh(9)],ball=sphere(5,8),cube=(()=>{let a=[];box(a,[0,0,0],[1,1,1],[1,1,1]);return mesh(a)})();
// Local CC0 models load asynchronously, once per renderer. Failure preserves procedural meshes.
const specialShips={},cc0Environment={};let assetLoading=null;
function loadSpecialShips(){if(!assetLoading){const viperLOD=Promise.allSettled(['optimized','low'].map(async lod=>{
 const data=await loadAsset('viper-'+lod,9.5,true,'viper');
 const vertices=Array.from(markImportedCockpit(data.vertices,'interceptor').vertices);
 const rack=mountedMissileRack(vertices,'interceptor',shipVisualScale('interceptor'));
 appendFaces(vertices,cannonPairFaces(...VIPER_CANNONS));
 appendShipLamps(vertices,'interceptor','asset');
 return {mesh:shipMesh(vertices,rack),engine:data.engine};
})).then(results=>{const [high,low]=results.map(x=>x.status==='fulfilled'?x.value:null);if(high||low)specialShips.interceptor={...(high||low),low:low||high};return !!(high&&low);});assetLoading=Promise.allSettled([['renegade','raven',9.4],['sentinel','titan',10.2]].map(async ([type,name,size])=>{
 const data=await loadAsset(name,size,true),legacy=type==='renegade',vertices=Array.from(markImportedCockpit(data.vertices,legacy?'raptor':type).vertices);
 const rack=mountedMissileRack(vertices,type,shipVisualScale(type));
 // Keep contrasting blue canopy surfaces; adapt remaining geometry to each class livery.
 for(let i=0;i<vertices.length;i+=9){const r=vertices[i+6],g=vertices[i+7],b=vertices[i+8],lum=.2126*r+.7152*g+.0722*b;if(isGlassColor(r,g,b))continue;if(b>r*1.3&&b>g*1.15)continue;const accent=Math.max(r,g,b)-Math.min(r,g,b)>.16&&lum>.19;const color=accent?(legacy?[.85,.075,.14]:[.16,.60,.92]):[lum*.69+.08,lum*.72+.08,lum*.78+.10];for(let j=0;j<3;j++)vertices[i+6+j]=color[j];}
 if(legacy){
  hull(vertices,[[-.70,.30,.16],[.60,.31,.19],[2.30,.13,.10],[2.68,.06,.06]],[.30,.34,.39]);
  for(const v of raptorWeaponMounts(vertices))vertices.push(v);
  appendFaces(vertices,renegadeCannonFaces());
 }else{
  for(const side of [-1,1])appendSentinelShieldPod(vertices,side*2.1);
  appendFaces(vertices,cannonPairFaces(...SENTINEL_CANNONS));
 }
 for(const v of conceptModules(vertices,type))vertices.push(v);
 for(const v of hullDetailVertices(vertices,type))vertices.push(v);
 appendShipLamps(vertices,type,'asset');
 specialShips[type]={mesh:shipMesh(vertices,rack),engine:data.engine};
 })).then(async()=>{const viperReady=await viperLOD;return !!(specialShips.renegade&&specialShips.sentinel&&viperReady)});}return assetLoading}
const crystalReady=loadAsset('crystal-rock',1).then(data=>{cc0Environment['crystal-rock']=mesh(data.vertices);return true;}).catch(()=>false);
function appendSentinelShieldPod(vertices,x){
 const z=-.45;
 box(vertices,[x,.22,z],[.52,.27,.90],[.25,.31,.40]);
 // A dark gasket separates the shield housing from its bevelled access cover.
 box(vertices,[x,.495,z],[.41,.006,.69],cannonSteel(.12));
 const base=[[x-.40,.501,z+.68],[x+.40,.501,z+.68],[x+.40,.501,z-.68],[x-.40,.501,z-.68]];
 const top=[[x-.35,.55,z+.63],[x+.35,.55,z+.63],[x+.35,.55,z-.63],[x-.35,.55,z-.63]];
 const coverSteel=cannonSteel(.24);
 for(let i=0;i<4;i++){
  const next=(i+1)%4;
  quad(base[i],base[next],top[next],top[i],coverSteel,vertices);
 }
 quad(...top,coverSteel,vertices);
 const fastenerSteel=cannonSteel(.34);
 for(const dx of [-.26,.26])for(const dz of [-.51,.51]){
  const cx=x+dx,cz=z+dz,y=.553;
  quad([cx-.027,y,cz],[cx,y,cz+.027],[cx+.027,y,cz],[cx,y,cz-.027],fastenerSteel,vertices);
 }
}
// Build complete spacecraft; antenna reflectors are attached to a bus, never free floating.
function satelliteMesh(type){
 const a=[],gold=[.64,.49,.18],white=[.72,.76,.80],dark=[.13,.17,.22],solar=[.045,.13,.32],grid=[.28,.39,.56];
 const probe=type==='probe';
 box(a,[0,0,0],[.57,.54,.75],probe?white:gold);
 box(a,[0,0,-.79],[.42,.4,.06],dark);
 box(a,[0,0,.79],[.43,.41,.06],white);
 for(const side of [-1,1]){
  box(a,[side*.6,0,0],[.06,.39,.57],white);
  box(a,[side*1.04,0,0],[.48,.06,.065],white);
  box(a,[side*2.08,0,0],[1.02,.04,.57],grid);
  for(let j=0;j<5;j++)for(let k=0;k<3;k++)box(a,[side*(1.28+j*.39),.049,-.37+k*.37],[.174,.012,.16],solar);
  box(a,[side*2.08,-.053,0],[.99,.016,.54],solar);
  box(a,[side*.34,-.53,.1],[.14,.055,.40],dark);
 }
 // Parabolic dish, open reflector facing +Z, bolted to a mast and feed horn.
 if(!probe){
  box(a,[0,0,1.02],[.13,.13,.25],white);
  for(let i=0;i<20;i++){const u=i*Math.PI/10,v=(i+1)*Math.PI/10;
   const p=(rad,t)=>[rad*Math.cos(t),rad*Math.sin(t),1.23+.46*rad*rad];
   tri(p(0,u),p(.43,u),p(.43,v),white,a);
   quad(p(.43,u),p(.87,u),p(.87,v),p(.43,v),white,a);
   // rear face adds a dark metallic backing, without an extra object in space
   const rear=(rad,t)=>[rad*Math.cos(t),rad*Math.sin(t),1.19+.46*rad*rad];
   tri(rear(0,u),rear(.43,v),rear(.43,u),dark,a);
   quad(rear(.43,u),rear(.43,v),rear(.87,v),rear(.87,u),dark,a);
  }
  tube(a,0,0,1.23,1.88,.047,.047,white);
  tube(a,0,0,1.85,1.98,.11,.08,gold);
 }else{
  tube(a,0,0,.84,1.28,.39,.39,dark);
  tube(a,0,0,1.28,1.36,.40,.34,white);
  box(a,[0,0,1.35],[.25,.25,.03],[.045,.10,.15]);
  box(a,[.30,.78,-.2],[.018,.28,.018],white);
  box(a,[-.30,-.78,-.2],[.018,.28,.018],white);
 }
 return mesh(a);
}
const satelliteModels={relay:satelliteMesh('relay'),probe:satelliteMesh('probe')};
function stationMesh(){
 const a=[],white=[.74,.78,.81],metal=[.38,.43,.48],solar=[.065,.16,.37],frame=[.48,.48,.43],dark=[.14,.18,.22],foil=[.62,.49,.28];
 function beam(from,to,r,col){
  const axis=unit(sub(to,from)),v=unit(cross(axis,Math.abs(axis[1])>.9?[0,0,1]:[0,1,0])),w=cross(axis,v);
  const point=(p,t)=>add(p,add(mul(v,r*Math.cos(t)),mul(w,r*Math.sin(t))));
  for(let j=0;j<6;j++){const t=j*Math.PI/3,u=(j+1)*Math.PI/3;quad(point(from,t),point(from,u),point(to,u),point(to,t),col,a);}
 }
 for(const y of [-.25,.25])for(const z of [-.25,.25])beam([-4.8,y,z],[4.8,y,z],.048,metal);
 for(let i=-5;i<5;i++){
  const x=i*.96,x1=x+.96;
  for(const y of [-.25,.25]){beam([x,y,-.25],[x,y,.25],.035,white);beam([x,y,-.25],[x1,y,.25],.035,metal);}
  for(const z of [-.25,.25]){beam([x,-.25,z],[x,.25,z],.035,white);beam([x,-.25,z],[x1,.25,z],.036,metal);}
 }
 for(let i=-2;i<=2;i++){
  const z=i*.74;
  tube(a,0,0,z-.35,z+.35,.38,.38,white);
  tube(a,0,0,z-.36,z-.30,.40,.40,metal);
  tube(a,0,0,z+.30,z+.36,.40,.40,metal);
  for(const side of [-1,1]){
   box(a,[side*.385,.03,z],[.025,.11,.21],i%2?foil:dark);
   box(a,[side*.41,.03,z],[.012,.076,.13],[.15,.35,.47]);
  }
 }
 for(const s of [-1,1]){
  const z=s*1.86;
  tube(a,0,0,Math.min(z,z+s*.24),Math.max(z,z+s*.24),.32,.32,metal);
  tube(a,0,0,Math.min(z+s*.23,z+s*.32),Math.max(z+s*.23,z+s*.32),.34,.34,white);
  box(a,[0,0,z+s*.31],[.20,.20,.014],dark);
 }
 box(a,[0,.40,0],[.28,.6,.28],white);box(a,[0,-.55,-.7],[.32,.42,.31],white);
 for(const side of [-1,1])for(const x of [1.8,3.8]){
  box(a,[side*x,0,0],[.12,.12,.55],frame);
  for(const z of [-1,1]){
   beam([side*x,0,z*.43],[side*x,0,z*.78],.065,metal);
   box(a,[side*x,0,z*1.45],[.70,.045,.95],frame);
   for(let j=0;j<7;j++)for(let k=0;k<6;k++){
    const c=solar.map(v=>v*(.83+.07*((j*3+k)%5)));
    box(a,[side*x+(j-3)*.19,.052,z*1.45+(k-2.5)*.29],[.088,.009,.136],c);
    box(a,[side*x+(j-3)*.19,-.052,z*1.45+(k-2.5)*.29],[.088,.009,.136],c.map(v=>v*.72));
   }
   for(const j of [-.68,.68])beam([side*x+j,.067,z*.51],[side*x+j,.067,z*2.39],.021,metal);
  }
 }
 beam([.22,.93,-.22],[.30,1.55,-.36],.021,white);
 beam([-.20,.79,.18],[-.45,1.37,.39],.020,white);
 box(a,[0,.995,0],[.055,.035,.055],foil);
 return mesh(a);
}
const station=stationMesh(),haloMesh=(()=>{let a=[];quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[1,1,1],a);return mesh(a)})();
function ringMesh(){let a=[];for(let i=0;i<96;i++){const x=i*Math.PI/48,y=(i+1)*Math.PI/48;for(const [lo,hi,c] of [[1.28,2.18,[1,1,1]]]){const p=(r,t)=>[r*Math.cos(t),0,r*Math.sin(t)];quad(p(lo,x),p(hi,x),p(hi,y),p(lo,y),c,a)}}return mesh(a)}const rings=ringMesh();
let seed=341;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}for(let i=0;i<2800;i++){random();if(i%3===0){random();random();random();}else random();random();}const starData=spaceStarField();const sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(starData),gl.STATIC_DRAW);const twinkleBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,twinkleBuffer);gl.bufferData(gl.ARRAY_BUFFER,starTwinkleProfiles(starData),gl.STATIC_DRAW);
const planetTextures=createPlanetTextures(gl),rockLOD=createAsteroidLODCache(mesh),planetMeshes=[planetLow,planet,planetHigh];
planetTextures.bind('Earth',0);
const rocks=Array.from({length:44},()=>{let a=random()*Math.PI*2,d=SPACE_RADIUS+50+random()*650;return {p:[Math.cos(a)*d,(random()-.5)*650,Math.sin(a)*d],r:5+random()*26,spin:random(),type:Math.floor(random()*3)}});let quality=1,autoDpr=1,boundMesh=null,submittedTriangles=0,submittedDraws=0;let width=1,height=1,dpr=1,aspect=1,focal=1.38,eye=[0,0,0],right=[1,0,0],up=[0,1,0],forward=[0,0,-1];const identity={r:[1,0,0],u:[0,1,0],f:[0,0,1]};
function size(){width=canvas.clientWidth||1;height=canvas.clientHeight||1;dpr=Math.min(devicePixelRatio||1,quality<.8?.85:1.25,Math.sqrt((quality<.8?900000:1600000)/(width*height)))*autoDpr;aspect=width/height;const w=Math.round(width*dpr),h=Math.round(height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}}
function project(p){const d=sub(p,eye),z=dot(d,forward);return z>.1?{x:(.5+dot(d,right)*focal/(z*aspect)*.5)*width,y:(.5-dot(d,up)*focal/z*.5)*height,z}:null}
function visible(p,r){const dx=p[0]-eye[0],dy=p[1]-eye[1],dz=p[2]-eye[2],z=dx*forward[0]+dy*forward[1]+dz*forward[2];if(z+r<.1)return false;const x=dx*right[0]+dy*right[1]+dz*right[2],y=dx*up[0]+dy*up[1]+dz*up[2];return Math.abs(x)<Math.max(0,z)*aspect/focal+r*(1+aspect/focal)&&Math.abs(y)<Math.max(0,z)/focal+r*(1+1/focal)}
function draw(m,p,b,s,c,kind=0,material=null,glassTint=null,livery='base'){if(material){gl.uniform1i(u.uWoodland,livery==='woodland');gl.uniform1i(u.uUrban,livery==='urban');gl.uniform1i(u.uNaval,livery==='naval');gl.uniform1i(u.uDesert,livery==='desert');gl.uniform1i(u.uTotalBlack,livery==='total-black');gl.uniform1i(u.uSpecialLivery,specialLiveryCode(livery));gl.uniform3fv(u.uGlassTint,glassTint||COCKPIT_TINTS.assault);gl.uniform1f(u.uShipDetail,material.detail||0);gl.uniform3fv(u.uHull,material.hull);gl.uniform3fv(u.uFinish,material.finish);gl.uniform3fv(u.uAccent,material.accent);}if(boundMesh!==m.b){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});boundMesh=m.b;}gl.uniform3fv(u.uCenter,p);gl.uniform3fv(u.uR,b.r);gl.uniform3fv(u.uU,b.u);gl.uniform3fv(u.uF,b.f);if(typeof s==='number')gl.uniform3f(u.uScale,s,s,s);else gl.uniform3fv(u.uScale,s);gl.uniform3fv(u.uTint,c);gl.uniform1f(u.uKind,kind);drawMesh(gl,m);submittedTriangles+=m.count/3;submittedDraws++;}
function drawInstances(m,group,kind){
 if(!group.count)return;
 // Same main shader/material and fixed geometry as individual submissions.
 gl.bindBuffer(gl.ARRAY_BUFFER,m.b);
 attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
 gl.uniform3fv(u.uTint,[1,1,1]);gl.uniform1f(u.uKind,kind);gl.uniform1f(u.uInstanced,1);
 try{if(m.index)instanceBatch.draw(group,m.count,m.first??0,m.index);else instanceBatch.draw(group,m.count,m.first??0);submittedTriangles+=m.count/3*group.count;submittedDraws++;}
 finally{gl.uniform1f(u.uInstanced,0);boundMesh=null;}
}
function drawOrbitalInstances(model,kind,shapes,visibleShapes){
 orbitalGroup.count=0;
 for(const shape of shapes)if(visibleShapes.has(shape))appendInstance(orbitalGroup,shape.origin,shape.axes,shape.scale??1);
 drawInstances(model,orbitalGroup,kind);
}
function drawDecorativeRocks(t){
 if(rockGroups)resetInstanceGroups(rockGroups);
 for(let j=0;j<rocks.length;j++){
  const r=rocks[j];if(!visible(r.p,r.r))continue;
  const variant=(j*7+r.type)%12,axes=basis(t*.025+r.spin,t*.013+r.spin,t*.017);
  if(rockGroups)appendInstance(rockGroups[variant],r.p,axes,r.r);
  else draw(rockLOD(variant,SCENIC_GEOMETRY.rockMesh),r.p,axes,r.r,[1,1,1],4);
 }
 if(rockGroups)for(let i=0;i<rockGroups.length;i++)if(rockGroups[i].count)drawInstances(rockLOD(i,SCENIC_GEOMETRY.rockMesh),rockGroups[i],4);
}
function resetInstanceAttributes(){
 for(const a of instanceAttrs){if(a<0)continue;instanceExt?.vertexAttribDivisorANGLE(a,0);gl.disableVertexAttribArray(a);}
 gl.uniform1f(u.uInstanced,0);
}
function cameraUniforms(loc, depth) {
 gl.uniform3fv(loc.uEye, eye);
 gl.uniform3fv(loc.uRight, right);
 gl.uniform3fv(loc.uUp, up);
 gl.uniform3fv(loc.uForward, forward);
 gl.uniform1f(loc.uAspect, aspect);
 gl.uniform1f(loc.uFocal, focal);
 gl.uniform2fv(loc.uDepth, depth);
}
function drawCarrier(t,showDome) {
 gl.useProgram(carrierProgram);
 cameraUniforms(cu, carrierDepth);
 gl.uniform1f(cu.uFlowOffset, (t * FLOW_SPEED) % FLOW_PERIOD);
 function paint(mesh){
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
  carrierAttrs.forEach((location,i)=>gl.vertexAttribPointer(location,i===2?4:3,gl.FLOAT,false,40,i*12));
  gl.drawArrays(gl.TRIANGLES,0,mesh.count);
 }
 carrierAttrs.forEach(location=>gl.enableVertexAttribArray(location));
 gl.enable(gl.CULL_FACE);
 paint(carrierMesh);
 if(showDome){
  paint(domeMeshes.solid);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  paint(domeMeshes.glass);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
 }
 gl.disable(gl.CULL_FACE);
 carrierAttrs.forEach(location => gl.disableVertexAttribArray(location));
}
const arcMesh={b:gl.createBuffer(),count:0},arcStaging=createFloatStaging(),electricStaging=createFloatStaging();
function drawCarrierArcs(time){
 const arcs=lowerDeckArcs(time,pos=>visible(pos,23)&&mapLineClear('carrier',eye,pos));
 if(!arcs.length)return;
 const vertices=[];
 for(const {points,intensity,period} of arcs){
  const glow=mul(period?[.20,.32,1]:[.06,.40,.96],intensity*.36);
  const core=mul(period?[.78,.76,1]:[.50,.90,1],intensity);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],side=unit(cross(sub(b,a),sub(eye,a)));
   for(const [width,color] of [[.66,glow],[.16,core]]){
    const edge=mul(side,width);
    quad(sub(a,edge),sub(b,edge),add(b,edge),add(a,edge),color,vertices);
   }
  }
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,arcMesh.b);
 gl.bufferData(gl.ARRAY_BUFFER,arcStaging.copy(vertices),gl.DYNAMIC_DRAW);
 arcMesh.count=vertices.length/9;
 gl.enable(gl.BLEND);
 gl.blendFunc(gl.ONE,gl.ONE);
 gl.depthMask(false);
 draw(arcMesh,[0,0,0],identity,1,[1,1,1],1);
 gl.depthMask(true);
 gl.disable(gl.BLEND);
}
let openSpaceGL,carrierFleetMeshes;
function drawSkyStreak(t,sunPos,seed){
 const streaks=sampleSkyStreaks(t,sunPos,seed).filter(s=>visible(s.center,s.length*.5+s.width));
 if(!streaks.length)return;
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
 for(const s of streaks){
  let lateral=cross(s.direction,sub(eye,s.center));
  if(length(lateral)<.001)lateral=cross(s.direction,Math.abs(s.direction[1])<.9?[0,1,0]:[1,0,0]);
  const r=unit(lateral),f=s.direction;
  const depth=dot(sub(s.center,eye),forward);
  // Keep the fine luminous core visible even on smaller mobile buffers.
  const width=Math.max(s.width,Math.max(0,depth)*4.0/(focal*Math.max(1,height)));
  gl.uniform2f(u.uFx,s.alpha,0);
  draw(haloMesh,s.center,{r,u:f,f:cross(r,f)},[width,s.length*.5,1],s.color,33);
 }
 gl.depthMask(true);gl.disable(gl.BLEND);
}
function drawSolarPanorama(t,sunPos=SUN,bodies=CELESTIAL){
 const setPlanet=(name,pos,axes=identity)=>{
  const v=PLANET_VISUALS[name],sun=unit(sub(sunPos,pos));
  gl.uniform3fv(u.uPlanetSun,name==='Sun'?[0,1,0]:sun);
  gl.uniform3fv(u.uPlanetAxis,[dot(sun,axes.r),dot(sun,axes.u),dot(sun,axes.f)]);
  gl.uniform3fv(u.uAtmosphereTint,v.air);gl.uniform1f(u.uPlanetMode,v.mode);
  gl.uniform1f(u.uPlanetAngle,planetAngle(name,t));gl.uniform1f(u.uCloudAngle,planetAngle(name,t)+(name==='Earth'?(t*.00009)%1:0));
  gl.uniform1i(u.uPlanetMap,0);gl.uniform1i(u.uNightMap,1);gl.uniform1i(u.uCloudMap,2);
  const ready=planetTextures.bind(name,0);
  const night=planetTextures.bind(name==='Earth'?'Night':name,1),cloud=planetTextures.bind(name==='Earth'?'Clouds':name==='Saturn'?'Rings':name,2);
  // All samplers must have a complete texture even if the branch is inactive.
  // Non-Earth bodies bind their own complete texture to unused units.
  gl.uniform1f(u.uPlanetReady,+ready);gl.uniform1f(u.uNightReady,+(name==='Earth'&&night));gl.uniform1f(u.uCloudReady,+(name==='Earth'||name==='Saturn')*Number(cloud));
  return {ready,cloud,v};
 };
 const meshFor=()=>planetMeshes[SCENIC_GEOMETRY.planetMesh];
 if(visible(sunPos,SOLAR_HALO_RADIUS)){
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);draw(haloMesh,sunPos,{r:right,u:up,f:forward},SOLAR_HALO_RADIUS,[1,1,1],SOLAR_HALO_KIND);gl.depthMask(true);gl.disable(gl.BLEND);
  const {ready}=setPlanet('Sun',sunPos);draw(meshFor(sunPos,SOLAR_RADIUS),sunPos,identity,SOLAR_RADIUS,[1,1,1],ready?27:3);
 }
 for(const p of bodies){
  if(!visible(p.pos,p.radius*(p.rings?2.2:1.03)))continue;
  const tilt=p.rings?{r:[1,0,0],u:[0,.906,.423],f:[0,-.423,.906]}:identity;
  const pm=meshFor(p.pos,p.radius),{ready,cloud,v}=setPlanet(p.name,p.pos,tilt);
  draw(pm,p.pos,tilt,p.radius,p.color,ready?27:p.kind);
  if(ready&&cloud&&p.name==='Earth'){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   gl.uniform1f(u.uPlanetAngle,planetAngle('Earth',t)+(t*.00009)%1);
   draw(pm,p.pos,tilt,p.radius*1.004,[1,1,1],28);
   gl.depthMask(true);gl.disable(gl.BLEND);
  }
  if(ready&&v.shell){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
   draw(pm,p.pos,tilt,p.radius*v.shell,[1,1,1],29);
   gl.depthMask(true);gl.disable(gl.BLEND);
  }
  if(p.rings){
   const ringReady=planetTextures.bind('Rings',0);gl.uniform1f(u.uPlanetReady,+ringReady);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   draw(rings,p.pos,tilt,p.radius,[1,1,1],30);gl.depthMask(true);gl.disable(gl.BLEND);
  }
 }

}
function prepareCarrierFleet(){
 carrierFleetMeshes??=Object.fromEntries(['capital','frigate','escort'].map(type=>{
  const geometry=fleetGeometry(type),models={};
  for(const key of ['faces','glow']){const data=[];appendFaces(data,geometry[key]);models[key]=mesh(data);}
  return [type,models];
 }));
}
function drawCarrierFleet(t){
 prepareCarrierFleet();
 if(carrierGroups)resetInstanceGroups(carrierGroups);
 for(const ship of CARRIER_FLEET){
  const pose=fleetPose(ship,t);
  if(!visible(pose.position,ship.scale*2.4))continue;
  const models=carrierFleetMeshes[ship.type],axes=basis(pose.yaw,0);
  if(carrierGroups)appendInstance(carrierGroups[carrierTypes.indexOf(ship.type)],pose.position,axes,ship.scale);
  else{draw(models.faces,pose.position,axes,ship.scale,[1,1,1],0);draw(models.glow,pose.position,axes,ship.scale,[1,1,1],1);}
 }
 if(carrierGroups)for(let i=0;i<carrierTypes.length;i++){
  const models=carrierFleetMeshes[carrierTypes[i]],group=carrierGroups[i];
  drawInstances(models.faces,group,0);drawInstances(models.glow,group,1);
 }
}
function drawCarrierSky(t,mapTime){
 openSpaceGL??=createOpenSpaceGL(gl,program);
 openSpaceGL({eye,right,up,forward,aspect,focal});
 drawStars(t);
 gl.useProgram(main);boundMesh=null;resetInstanceAttributes();cameraUniforms(u,spaceDepth);gl.uniform1f(u.uTime,t);
 gl.uniform3fv(u.uSolarPosition,CARRIER_SUN);gl.uniform1f(u.uSolarBoost,1);
 drawSkyStreak(t,CARRIER_SUN,9182);
 drawSolarPanorama(t,CARRIER_SUN,CARRIER_CELESTIAL);
 drawCarrierFleet(mapTime);
 // Celestial depth is independent of the interior collision/render depth.
 gl.clear(gl.DEPTH_BUFFER_BIT);
}
function drawStars(t) {
 gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(starsProgram);gl.uniform3fv(su.eye,eye);gl.uniform3fv(su.right,right);gl.uniform3fv(su.up,up);gl.uniform3fv(su.forward,forward);gl.uniform1f(su.aspect,aspect);gl.uniform1f(su.focal,focal);gl.uniform1f(su.t,t);gl.uniform1f(su.dpr,dpr);gl.bindBuffer(gl.ARRAY_BUFFER,sb);sa.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i?2:3,gl.FLOAT,false,20,i?12:0)});gl.bindBuffer(gl.ARRAY_BUFFER,twinkleBuffer);gl.enableVertexAttribArray(twinkleAttr);gl.vertexAttribPointer(twinkleAttr,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.POINTS,0,STAR_COUNT);gl.disableVertexAttribArray(twinkleAttr);sa.forEach(a=>gl.disableVertexAttribArray(a));
 gl.depthMask(true);
 gl.enable(gl.DEPTH_TEST);
 gl.disable(gl.BLEND);
}
const wreckSmoke=createWreckSmoke(),damageSmoke=createDamageSmoke(),missileTrails=createMissileTrails(),flareResponse=createFlareResponse();
 function drawParticles(particles){
  const clouds=[], lights=[];
  for(const p of particles){
   if(p.kind==='storm')continue; // Invisible weapon overload timer.
   const {radius,opacity,color}=p.kind==='combatGlow'?combatGlowVisual(p):particleVisual(p);
   if(!visible(p.style==='shield'&&p.frame?p.frame.center:p.pos,radius+2))continue;
   if(p.kind==='metal'){
    const spin=p.seed*6+p.age*8;
    draw(rockVariants[Math.floor(p.seed*3)],p.pos,basis(spin,spin*.78,spin*1.3),
      [radius,radius*.32,radius*1.8],color);
   }else if(p.kind==='smoke'){
    clouds.push({p,radius,opacity,color,z:particleDepth(p,eye,forward)});
   }else{
    lights.push({p,radius,opacity,color});
   }
  }
  if(!clouds.length&&!lights.length)return;
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  const billboard={r:right,u:up,f:forward};
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  clouds.sort((a,b)=>b.z-a.z);
  for(const {p,radius,opacity,color} of clouds){
   gl.uniform2f(u.uFx,opacity,p.seed);
   draw(haloMesh,p.pos,billboard,radius,color,19);
  }
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  for(const {p,radius,opacity,color} of lights){
   gl.uniform2f(u.uFx,opacity,p.seed);
   if(p.kind==='combatGlow'){
    if(p.style==='shield'&&p.frame){
     const {center,b,shape,direction}=p.frame;
     gl.uniform2f(u.uFx,opacity,p.age/p.life);
     gl.uniform3fv(u.uImpactDirection,direction);gl.uniform3fv(u.uImpactShape,shape);
     gl.uniform3fv(u.uImpactRight,b.r);gl.uniform3fv(u.uImpactUp,b.u);gl.uniform3fv(u.uImpactForward,b.f);
     draw(planetLow,center,b,shape,color,SHIELD_IMPACT_KIND);
    }else{
     const ring=p.style!=='muzzle'&&p.style!=='hull';
     gl.uniform2f(u.uFx,opacity,ring?p.age/p.life:p.seed);
     draw(haloMesh,p.pos,billboard,[radius,radius,1],color,p.style==='blast'?BLAST_GLOW_KIND:ring?RIPPLE_KIND:GLOW_KIND);
    }
   }else if(p.kind==='spark'){
    const tail=Math.max(radius*2,length(p.vel)*.019);
    const angle=Math.atan2(dot(p.vel,up),dot(p.vel,right));
    const r=add(mul(right,Math.cos(angle)),mul(up,Math.sin(angle)));
    const uAxis=add(mul(right,-Math.sin(angle)),mul(up,Math.cos(angle)));
    draw(haloMesh,p.pos,{r,u:uAxis,f:forward},[tail,radius*1.7,1],color,20);
   }else{
    draw(haloMesh,p.pos,billboard,radius,color,20);
   }
  }
  gl.depthMask(true);
  gl.disable(gl.BLEND);
 }
 let cam=null,camId=null,camDead=false,camRearView=false;function render(me,players,shots,t,dt,particles=[],map='space',hazards=[],orbit=null,mapTime=me.mapTime??0,rearView=false,stoppedOrbit=null){submittedTriangles=0;submittedDraws=0;size();const {b,desired,focus}=chasePose(me,rearView);
  const offset=sub(desired,me.pos);
  cam=smoothChaseOffset(camId!==me.id||camRearView!==rearView||(camDead&&!me.dead)?null:cam,offset,dt);camId=me.id;
  camDead=!!me.dead;camRearView=rearView;if(orbit&&me.id==='preview'){({eye,forward,right,up}=orbitFrame(me,orbit,width,height,focal));}else if(stoppedOrbit&&me.stopped&&!me.dead){({eye,forward,right,up}=stoppedOrbitFrame(me,b,stoppedOrbit,map,mapTime));}else{eye=mapCamera(map,me.pos,add(me.pos,cam),mapTime);({forward,right,up}=chaseFrame(b,focus,eye));}gl.clearColor(...(map==='space'?[.002,.004,.009,1]:[.008,.015,.031,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const indoors = map === 'carrier';
 const depth=indoors?carrierDepth:map==='space'?spaceDepth:map==='jungle'?jungleDepth:map==='arctic'?arcticDepth:map==='egypt'||map==='inferno'?egyptDepth:cityDepth;
 
 if (indoors) {
  const showDome=eye[1]>DOME_APPROACH;
  if(showDome||eye[1]<-90&&visible([-200,-151,COMMAND_VIEW_Z],90))drawCarrierSky(t,mapTime);
  gl.enable(gl.DEPTH_TEST);
  drawCarrier(t,showDome);
 } else if(map==='city'){
  drawCity??=createCityGL(gl,program,uniforms,fragmentPrecision);
  drawCity(t,loc=>cameraUniforms(loc,cityDepth));
 } else if(map==='arctic'){
  drawArctic??=createArcticGL(gl,program,fragmentPrecision);
  drawArctic({t,time:mapTime,quality:1,eye,setCamera:loc=>cameraUniforms(loc,depth),visible});
 } else if(map==='inferno'){
  drawInferno??=createInfernoGL(gl,program,fragmentPrecision);
  drawInferno(t,depth,{eye,right,up,forward,focal,aspect});
 } else if(map==='egypt'){
  drawEgypt??=createEgyptGL(gl,program,fragmentPrecision);
  drawEgypt(t,depth,{eye,right,up,forward,focal,aspect},1,visible);
 } else if(map==='jungle'){
  drawJungle??=createJungleGL(gl,program,fragmentPrecision);
  // Environment geometry and shading are independent of adaptive resolution.
  drawJungle(t,depth,{eye,right,up,forward,focal,aspect},1,visible);
 } else {
  if(map==='space'){openSpaceGL??=createOpenSpaceGL(gl,program);openSpaceGL({eye,right,up,forward,aspect,focal});}
  drawStars(t);
 }
 const artStats=horizonArt.draw(map,{eye,right,up,forward,aspect,focal},depth);submittedDraws+=artStats.draws;submittedTriangles+=artStats.triangles;
 if(map==='jungle'){drawMountainMist??=createJungleMountainMistGL(gl,program);drawMountainMist(t,depth,{eye,right,up,forward,focal,aspect},visible);}
 if(map==='city'){drawCityFire??=createCityFireGL(gl,program,uniforms);drawCityFire(t,{eye,right,up,forward},loc=>cameraUniforms(loc,depth));}
 gl.useProgram(main);
 boundMesh=null;
 resetInstanceAttributes();
 cameraUniforms(u, depth);
 gl.uniform1f(u.uTime, t);
 gl.uniform3fv(u.uSolarPosition,SUN);gl.uniform1f(u.uSolarBoost,map==='space'?1:0);
 gl.uniform1f(u.uShipLed, shipLedIntensity(t));
 if(map==='city'){
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
  const billboard={r:right,u:up,f:forward};
  for(const {pos,color,intensity} of cityLights(t)){
   if(visible(pos,14))draw(haloMesh,pos,billboard,10,color.map(c=>c*.55*intensity),13);
  }
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
 if(map==='space'){
 drawSkyStreak(t,SUN,44321);
 drawSolarPanorama(t);
 drawOrbitalFleet??=createSpaceStructuresGL(mesh,OPEN_SPACE_FLEET);
 drawOrbitalFleet(draw,visible,eye,quality,orbitalGroup?drawOrbitalInstances:null);
const sp=stationPosition(t);if(visible(sp,85))draw(station,sp,basis(.5+t*.018,.16,.1),12,[1,1,1],0);
for(const sat of SATELLITES){const p=satellitePosition(sat,t);if(visible(p,24))draw(satelliteModels[sat.type],p,basis(sat.phase+t*.014,.22*Math.sin(t*.013+sat.phase),.13),sat.scale,[1,1,1],0)}if(cc0Environment['crystal-rock'])for(const [i,p] of [[0,[-1540,-90,650]],[1,[700,120,1530]],[2,[-895,80,-1480]]])if(visible(p,35))draw(cc0Environment['crystal-rock'],p,basis(t*.04+i,.2+i*.4,t*.02),22+i*6,[.65,.78,.85]);drawDecorativeRocks(t)}
if(map==='space'&&me.id!=='preview'){
 drawSpaceStructures??=createSpaceStructuresGL(mesh);
 drawSpaceStructures(draw,visible,eye,quality);
}
if(map==='space'){
 const trails=[];
 for(const h of hazards){
  const comet=h.kind==='comet',speed=length(h.vel),f=unit(h.vel);
  if(speed<.01)continue;
  const tail=Math.max(h.radius*5,Math.min(comet?250:170,speed*(comet?1.95:1.04)));
  const center=add(h.pos,mul(f,-tail*.5));
  if(!visible(center,tail*.5+h.radius*4))continue;
  if(visible(h.pos,h.radius*2))draw(rockLOD(Math.floor(h.seed*12)%12,SCENIC_GEOMETRY.rockMesh),h.pos,basis(t*.4+h.seed,t*.21,t*.17),h.radius,comet?[.86,1.,1.]:[1.,.87,.69],4);
  trails.push({h,comet,f,tail,center});
 }
 if(trails.length){
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
  for(const {h,comet,f,tail,center} of trails){
   let lateral=cross(f,sub(eye,center));
   if(length(lateral)<.001)lateral=cross(f,Math.abs(f[1])<.9?[0,1,0]:[1,0,0]);
   const r=unit(lateral),ribbon={r,u:f,f:cross(r,f)},billboard={r:right,u:up,f:forward};
   const width=h.radius*(comet?1.85:1.60),kind=comet?31:23;
   gl.uniform2f(u.uFx,comet?.43:.56,h.seed);
   draw(haloMesh,center,ribbon,[width,tail*.5,1],comet?[.19,.47,.86]:[1.,.19,.025],kind);
   gl.uniform2f(u.uFx,comet?.67:.88,h.seed+.19);
   draw(haloMesh,add(h.pos,mul(f,-tail*.36)),ribbon,[width*.36,tail*.36,1],comet?[.68,.88,1.]:[1.,.58,.15],kind);
   if(comet){
    // Overlapping soft ice-dust wisps follow the tail, not a second flat ribbon.
    const puffs=quality<.8?5:10;
    for(let j=puffs-1;j>=0;j--){
     const q=(j+.5)/puffs,fade=Math.pow(1-q,1.45);
     const drift=Math.sin(q*15+h.seed*31+t*.65)*width*(.12+q*.22);
     const pos=add(add(h.pos,mul(f,-tail*q)),mul(r,drift));
     const rad=h.radius*(.85+q*.85);
     if(!visible(pos,rad*4))continue;
     gl.uniform2f(u.uFx,.22*fade,h.seed+j*.137);
     draw(haloMesh,pos,ribbon,[rad,Math.max(rad*1.6,tail/puffs*1.35),1],[.82,.91,1.],32);
    }
   }
   if(visible(h.pos,h.radius*3)){
    gl.uniform2f(u.uFx,comet?.56:.71,h.seed);
    draw(haloMesh,h.pos,billboard,h.radius*(comet?2.7:1.8),comet?[.67,.88,1.]:[1.,.34,.065],comet?32:20);
   }
   const count=quality<.8?3:comet?7:6;
   for(let j=0;j<count;j++){
    const phase=((t*(comet?.27:.62)+h.seed+j/count)%1+1)%1;
    const spread=width*(.12+phase*.55);
    const pos=add(add(h.pos,mul(f,-tail*phase)),mul(r,Math.sin(h.seed*43+j*7.9+phase*5)*spread));
    const radius=h.radius*(.10+.18*(1-phase));
    if(!visible(pos,radius*4))continue;
    gl.uniform2f(u.uFx,(1-phase)*.67,h.seed+j*.11);
    draw(haloMesh,pos,ribbon,[radius,radius*(comet?2.8:4.2),1],comet?[.84,.96,1.]:[1.,.52,.12],comet?32:20);
   }
  }
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
}
const trail=wreckSmoke.advance(players,dt,map),damageTrail=damageSmoke.advance(players,dt,map,mapTime,p=>stealthAmount(p,mapTime)<=0);
 prunePlasma(plasmaFrames,players);const shieldCharges=trackShieldCharge(shieldFrames,players,t),overloads=stormCharges(particles);for(const p of players){if(!visible(p.pos,p.ship==='turtle'?14:10))continue;const near=p.id===me.id||length(sub(p.pos,eye))<95;const b=basis(p.yaw,p.pitch,shipRoll(p));const asset=specialShips[p.ship]||null,imported=asset?.low&&p.id!==me.id&&length(sub(p.pos,eye))>=95?asset.low:asset,heavyOriginal=p.ship==='heavy'&&!imported;
 const scale=shipVisualScale(p.ship),engines=rearEngines[p.ship]?.[imported?'asset':'procedural'];
 const k=p.ship==='heavy'?1.32:(p.ship==='interceptor'||p.ship==='falcon')?.83:1;
 const mounts=engines?.mounts??(imported?imported.engine:heavyOriginal?TITAN_MOUNTS:[[-1.35*k,0,-3.83],[1.35*k,0,-3.83]]);
 const material=SHIP_MATERIALS[p.ship]||SHIP_MATERIALS.assault;
 const surface=p.dead?18:14;
 const model=imported?.mesh||ships[p.ship]||ships.assault;
 const hull=model.unloaded;
 const mounted=hasMountedMissiles(p)?model.missileVariant(p.missileLivery):null;
 const cloak=stealthAmount(p,mapTime);
 if(cloak>0){
  if(cloak>=1&&p.id!==me.id)continue;
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform2f(u.uStealth,cloak,p.id===me.id?STEALTH_RULES.ownOpacity:0);
  draw(hull,p.pos,b,scale,[1,1,1],surface,material,COCKPIT_TINTS[p.ship],p.livery);
 if(mounted)draw(mounted,p.pos,b,scale,[1,1,1]);
  if(engines)draw(engines.mesh,p.pos,b,scale,[1,1,1],37);
  gl.uniform2f(u.uStealth,0,0);gl.disable(gl.BLEND);
  continue;
 }
 if(p.wreckGrounded){
  const level=basis(p.yaw,0,0);
  const shadow={r:level.r,u:level.f,f:[0,1,0]};
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.uniform2f(u.uFx,.87,.13);
  const radius=SHIPS[p.ship].radius;
  draw(haloMesh,wreckDeckPosition(p),shadow,[radius*1.35,radius*1.52,1],[.012,.011,.01],19);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
 }
 draw(hull,p.pos,b,scale,[1,1,1],surface,material,COCKPIT_TINTS[p.ship],p.livery);
 if(mounted)draw(mounted,p.pos,b,scale,[1,1,1]);
 if(engines){
  if(p.dead)draw(engines.mesh,p.pos,b,scale,[1,1,1],surface,material,null,p.livery);
  else draw(engines.mesh,p.pos,b,scale,[1,1,1],37);
 }
 if(p.dead){
  wreckSmoke.emit(p,mounts,b,scale,dt,map);
  continue;
 }
 if(near)damageSmoke.emit(p,mounts,b,scale,dt,map);
 const charge=shieldCharges.get(p.id),overload=overloads.get(p.id),faults=near?damageFaultArcs(mounts,t,p.id,damageSeverity(p)):[];
 if(overload||faults.length||near&&(p.hpFx>0||charge)){
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
  if(near&&p.hpFx>0)draw(ball,p.pos,b,p.ship==='turtle'?[8.64,3.5,8.316]:heavyOriginal?[5.9,2.0,5.7]:[3.0*k*scale,1.4*scale,4.7*scale],[.95,.09,.13].map(x=>x*Math.min(1,p.hpFx/.45)),8);
  if(near&&charge){
   const {strength,manual}=charge,shape=shieldEnvelope(p.ship).map(v=>v*scale);
   // Subtle electric-field envelope; the jagged white/blue bolts dominate.
   draw(ball,p.pos,b,shape,[.045,.24,.64].map(v=>v*strength),9);
   const vertices=shieldArcVertices(shieldArcs(p.ship,t,p.id,strength,manual,quality));
   gl.bindBuffer(gl.ARRAY_BUFFER,electricMesh.b);
   gl.bufferData(gl.ARRAY_BUFFER,electricStaging.copy(vertices),gl.DYNAMIC_DRAW);
   electricMesh.count=vertices.length/9;boundMesh=null;
   if(electricMesh.count)draw(electricMesh,p.pos,b,scale,[1,1,1],1);
  }
  if(faults.length){
   const vertices=shieldArcVertices(faults,DAMAGE_ARC_PALETTE);
   gl.bindBuffer(gl.ARRAY_BUFFER,electricMesh.b);gl.bufferData(gl.ARRAY_BUFFER,electricStaging.copy(vertices),gl.DYNAMIC_DRAW);
   electricMesh.count=vertices.length/9;boundMesh=null;
   if(electricMesh.count)draw(electricMesh,p.pos,b,scale,[1,1,1],1);
  }
  if(overload){
   const arcs=stormChargeArcs(p.ship,overload.age,p.id,overload.strength,quality,scale);
   const vertices=shieldArcVertices(arcs,STORM_ARC_PALETTE);
   gl.bindBuffer(gl.ARRAY_BUFFER,electricMesh.b);
   gl.bufferData(gl.ARRAY_BUFFER,electricStaging.copy(vertices),gl.DYNAMIC_DRAW);
   electricMesh.count=vertices.length/9;boundMesh=null;
   if(electricMesh.count)draw(electricMesh,p.pos,b,scale,[1,1,1],1);
  }
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
 const state=plasmaState(plasmaFrames,p,dt),exhaust=p.ship==='interceptor'?viperPlasmaMesh:plasmaMesh;gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);for(let j=0;j<mounts.length;j++){const [x,y,z,nozzle=.30]=mounts[j],d=plasmaDimensions(p.ship,state,nozzle),pos=add(add(add(p.pos,mul(b.r,x*scale)),mul(b.u,y*scale)),mul(b.f,(z-.045)*scale));gl.uniform3fv(u.uPlasma,[d.boost,d.speed,(t%32)+j*.17]);draw(exhaust,pos,b,[d.radius*scale,d.radius*scale,d.length*scale],d.color,17);
 const glow=engineGlowProfile(d.boost,d.speed,-dot(unit(sub(eye,pos)),b.f));
 if(glow.opacity>.015&&d.radius*scale*focal*height/Math.max(1,length(sub(eye,pos)))>1.5){
  const center=add(pos,mul(b.f,-.16*scale));
  const radius=d.radius*scale*glow.radius;
  gl.uniform2f(u.uFx,glow.opacity,j*.74);
  draw(haloMesh,center,{r:right,u:up,f:forward},[radius,radius,1],d.color,GLOW_KIND);
 }
 }gl.depthMask(true);gl.disable(gl.BLEND);
 // Draw the shield over the hull and engine effects, not under their additive glow.
 if(barrierActive(p,mapTime)){
  const shape=shieldEnvelope(p.ship).map(v=>v*scale*1.13);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.uniform2f(u.uFx,1,Math.max(0,3-(p.barrierUntil-mapTime)));
  draw(planetLow,p.pos,b,shape,[1,1,1],BARRIER_KIND);
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
}
if(indoors&&eye[1]<-70)drawCarrierArcs(t);
const exhaustTrail=missileTrails.update(shots,dt,map,mapTime,quality,me.id==='preview');
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
for(const p of exhaustTrail.sort((a,b)=>particleDepth(b,eye,forward)-particleDepth(a,eye,forward))){
 if(!visible(p.pos,12))continue;
 const delta=sub(p.b,p.a),x=dot(delta,right),y=dot(delta,up),angle=Math.atan2(y,x);
 const axis=add(mul(right,Math.cos(angle)),mul(up,Math.sin(angle))),normal=add(mul(right,-Math.sin(angle)),mul(up,Math.cos(angle)));
 gl.uniform2f(u.uFx,p.opacity,p.seed);
 draw(haloMesh,p.pos,{r:axis,u:normal,f:forward},[Math.hypot(x,y)*.67+p.radius,p.radius,1],p.color,19);
}
gl.depthMask(true);gl.disable(gl.BLEND);
for(const s of shots){if(!visible(s.pos,s.missile?24:16))continue;const b=projectileBasis(s.vel),{f}=b;
 if(s.missile){
  const size=missileVisualScale(s.ship),id=cleanLivery(s.missileLivery);
  const nozzle=add(s.pos,mul(f,MISSILE_NOZZLE*size));
  if(!missileVariants.has(id))missileVariants.set(id,missileMesh(MISSILE_FACES,id));
  draw(missileVariants.get(id),s.pos,b,size,[1,1,1]);
  draw(ball,add(nozzle,mul(f,.04)),b,[.23*size,.23*size,.17*size],[1,.73,.32],1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  gl.depthMask(false);
  gl.uniform3fv(u.uPlasma,[.72,.8,(t+s.id*.07)%32]);
  draw(missilePlasmaMesh,nozzle,b,[MISSILE_EXHAUST_RADIUS*size,MISSILE_EXHAUST_RADIUS*size,MISSILE_EXHAUST_LENGTH*size],[1,.49,.19],17);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
 }else if(s.chaoz){const own=s.owner===me.id,len=laserLength(s,own);if(len<.01)continue;const center=add(s.pos,mul(f,-len/2)),tip=Math.min(len,1.3);draw(cube,center,b,[own?.14:.08,own?.14:.08,len/2],[.24,1,.38],1);if(own||quality>=.8)draw(cube,add(s.pos,mul(f,-tip/2)),b,[own?.15:.04,own?.15:.04,tip/2],[.81,1,.87],1)}else if(s.owner===me.id){draw(cube,add(s.pos,mul(f,-7.5)),b,[.14,.14,7.5],[.24,1,.38],1);draw(cube,add(s.pos,mul(f,-.65)),b,[.15,.15,.65],[.81,1,.87],1)}else{draw(cube,s.pos,b,[.08,.08,2.8],[.16,1,.23],1);if(quality>=.8)draw(cube,s.pos,b,[.032,.032,2.7],[.78,1,.82],1)}}
// Add a bounded soft ribbon over the existing laser geometry, never extend its range.
const glowingShots=shots.filter(s=>!s.missile&&visible(s.pos,16))
 .sort((a,b)=>Number(b.owner===me.id)-Number(a.owner===me.id)||length(sub(a.pos,eye))-length(sub(b.pos,eye))).slice(0,48);
if(glowingShots.length){
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
 for(const s of glowingShots){
  const own=s.owner===me.id,len=s.chaoz||own?laserLength(s,own):5.6;if(len<.01)continue;
  const f=unit(s.vel),center=s.chaoz||own?add(s.pos,mul(f,-len*.5)):s.pos;
  const lateral=cross(f,sub(eye,center));if(length(lateral)<.001)continue;
  const r=unit(lateral),ribbon={r,u:f,f:cross(r,f)};
  gl.uniform2f(u.uFx,own?.36:.29,0);
  draw(haloMesh,center,ribbon,[own?.48:.29,len*.5,1],[.12,.84,.27],LASER_GLOW_KIND);
 }
 gl.depthMask(true);gl.disable(gl.BLEND);
}
drawParticles([...particles,...trail,...damageTrail]);
 // Low-intensity lens ghosts are projected at a fixed near-camera depth.
 if(me.id!=='preview'){
  const elements=visibleFlare(map,eye,players,mapTime,project,width,height,flareResponse,dt,t);
  if(elements.length){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);
   const z=4,scale=2*z/(focal*height),billboard={r:right,u:up,f:forward};
   for(const e of elements){
    const center=add(add(add(eye,mul(forward,z)),mul(right,(e.x-width*.5)*scale)),mul(up,(height*.5-e.y)*scale));
    gl.uniform2f(u.uFx,e.opacity,e.ring?1:0);
    draw(haloMesh,center,billboard,[e.radius*scale,e.radius*scale,1],e.color,OPTICAL_FLARE_KIND);
   }
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.BLEND);
  }
 }
 return {project,eye,forward,right,up,width,height,stats:{triangles:submittedTriangles,draws:submittedDraws,meshBytes:staticMeshBytes,originalMeshBytes,indexedMeshCount}};}
function preparationTasks(map){
 const common=[{id:'ships',label:'Modelli delle astronavi',optional:true,run:loadSpecialShips},{id:'crystal',label:'Modelli ambientali',optional:true,run:()=>crystalReady}];
 const sky=[{id:'planets',label:'Texture planetarie e upload GPU',optional:true,run:()=>planetTextures.preload()},{id:'panorama',label:'Via Lattea, nebulose e galassie',optional:true,run:()=>{openSpaceGL??=createOpenSpaceGL(gl,program);return openSpaceGL.prepare();}}];
 if(map==='space')return [...common,...sky,...Array.from({length:12},(_,i)=>({id:'rock-'+i,label:'Geometria asteroidi '+(i+1)+'/12',run:()=>rockLOD.prepare(i,SCENIC_GEOMETRY.rockMesh)})),{id:'orbital-fleet',label:'Flotte orbitali',run:async()=>{if(!drawOrbitalFleet){try{drawOrbitalFleet=createSpaceStructuresGL(mesh,OPEN_SPACE_FLEET,await geometryJob('structures',{fleet:true}));}catch{drawOrbitalFleet=createSpaceStructuresGL(mesh,OPEN_SPACE_FLEET);}}}},{id:'space-structures',label:'Asteroidi attraversabili e collisioni',run:async()=>{if(!drawSpaceStructures){try{drawSpaceStructures=createSpaceStructuresGL(mesh,undefined,await geometryJob('structures',{fleet:false}));}catch{drawSpaceStructures=createSpaceStructuresGL(mesh);}}}}];
 if(map==='carrier')return [...common,...sky,{id:'carrier-fleet',label:'Flotta esterna Leviathan',run:prepareCarrierFleet}];
 return [...common,{id:'map-'+map,label:'Geometrie e shader '+map,run:()=>{
  if(map==='city'){drawCity??=createCityGL(gl,program,uniforms,fragmentPrecision);drawCityFire??=createCityFireGL(gl,program,uniforms);}
  if(map==='arctic')drawArctic??=createArcticGL(gl,program,fragmentPrecision);
  if(map==='inferno')drawInferno??=createInfernoGL(gl,program,fragmentPrecision);
  if(map==='egypt')drawEgypt??=createEgyptGL(gl,program,fragmentPrecision);
  if(map==='jungle')drawJungle??=createJungleGL(gl,program,fragmentPrecision);
 }},{id:'horizon-art-'+map,label:'Infinite Horizons · scenografia',optional:true,run:()=>horizonArt.prepare(map)}];
}
return {render,project,loadSpecialShips,preparationTasks,setQuality(v){quality=v},setScale(v){autoDpr=v},dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext();}};}
// CPU perspective fallback: same flight physics and 3D world, simplified meshes.
function createFallback(canvas){
const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas non disponibile');const horizonArt=createHorizonArtCanvas(ctx);let quality=1,autoDpr=1,neb=null,nebW=0,nebH=0;let width=1,height=1,dpr=1,eye=[0,0,0],right=[1,0,0],up=[0,1,0],forward=[0,0,-1],focal=1.38,cam=null,id=null,camDead=false,camRearView=false;
 const wreckSmoke=createWreckSmoke(),damageSmoke=createDamageSmoke(),missileTrails=createMissileTrails(),flareResponse=createFlareResponse();
 let drawCity,drawJungle,drawEgypt,drawInferno,drawSpaceStructures,drawOrbitalFleet;const canvasPlanets=createCanvasPlanets(),canvasRocks=createCanvasAsteroidCache();
const starData=spaceStarField(),twinkles=starTwinkleProfiles(starData),stars=Array.from({length:STAR_COUNT},(_,i)=>({p:starData.slice(i*5,i*5+3),alpha:starData[i*5+3],spectral:starData[i*5+4],r:.62+starData[i*5+3]*1.9,twinkle:twinkles.subarray(i*4,i*4+4)}));
let seed=341;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<2800;i++){rnd();if(i%3===0){rnd();rnd();rnd();}else rnd();rnd();}
const rocks=Array.from({length:44},()=>{let a=rnd()*Math.PI*2,d=SPACE_RADIUS+50+rnd()*650;return {p:[Math.cos(a)*d,(rnd()-.5)*650,Math.sin(a)*d],r:5+rnd()*26,spin:rnd(),type:Math.floor(rnd()*3)}});

function project(p){const d=sub(p,eye),z=dot(d,forward);return z>.1?{x:width/2+dot(d,right)*focal/z*height/2,y:height/2-dot(d,up)*focal/z*height/2,z}:null}
function drawMissile(s){
 const {f,r,u}=projectileBasis(s.vel),size=missileVisualScale(s.ship);
 const transform=([x,y,z])=>add(s.pos,add(add(mul(r,x*size),mul(u,y*size)),mul(f,z*size)));
 const center=project(s.pos);
 if(!center||center.x<-30||center.x>width+30||center.y<-30||center.y>height+30)return;
 const nozzle=project(transform([0,0,MISSILE_NOZZLE]));
 const tail=project(transform([0,0,MISSILE_NOZZLE-MISSILE_EXHAUST_LENGTH]));
 if(nozzle&&tail){
  const dx=tail.x-nozzle.x,dy=tail.y-nozzle.y,extent=Math.hypot(dx,dy);
  const radius=Math.max(1.25,MISSILE_EXHAUST_RADIUS*size*focal/nozzle.z*height/2);
  if(extent>.5){
   const nx=-dy/extent*radius,ny=dx/extent*radius;
   const glow=ctx.createLinearGradient(nozzle.x,nozzle.y,tail.x,tail.y);
   glow.addColorStop(0,'#fff2c4');
   glow.addColorStop(.24,'#ff934dcc');
   glow.addColorStop(.65,'#ef5c323e');
   glow.addColorStop(1,'#963d4100');
   ctx.fillStyle=glow;
   ctx.beginPath();
   ctx.moveTo(nozzle.x+nx*.65,nozzle.y+ny*.65);
   ctx.quadraticCurveTo(nozzle.x+dx*.27+nx,nozzle.y+dy*.27+ny,tail.x,tail.y);
   ctx.quadraticCurveTo(nozzle.x+dx*.27-nx,nozzle.y+dy*.27-ny,nozzle.x-nx*.65,nozzle.y-ny*.65);
   ctx.fill();
  }
 }
 if(focal/center.z*height/2<1.6){
  ctx.fillStyle='#c8c9c5';
  ctx.fillRect(center.x-1,center.y-1,2,2);
  return;
 }
 const faces=[];
 for(const face of MISSILE_FACES){const {points,normal}=face,color=missileFaceColor(face,s.missileLivery);
  const polygon=points.map(point=>project(transform(point)));
  if(polygon.some(p=>!p))continue;
  const [x,y,z]=normal;
  const worldNormal=add(add(mul(r,x),mul(u,y)),mul(f,z));
  const shade=.56+.44*Math.max(0,dot(worldNormal,[-.46,.78,-.42]));
  faces.push({polygon,depth:polygon.reduce((sum,p)=>sum+p.z,0)/polygon.length,color:color.map(c=>Math.round(c*shade*255))});
 }
 faces.sort((a,b)=>b.depth-a.depth);
 for(const {polygon,color} of faces){
  ctx.fillStyle='rgb('+color.join(',')+')';
  ctx.beginPath();
  polygon.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.fill();
 }
}
function sphere(p,r,color,light='#a9bfd0',target=ctx){const s=project(p);if(!s)return;let rr=r*focal/s.z*height/2;if(s.x+rr<0||s.x-rr>width||s.y+rr<0||s.y-rr>height)return;let g=target.createRadialGradient(s.x-rr*.3,s.y-rr*.35,rr*.08,s.x,s.y,rr);g.addColorStop(0,light);g.addColorStop(.4,color);g.addColorStop(1,'#080c14');target.fillStyle=g;target.beginPath();target.arc(s.x,s.y,rr,0,Math.PI*2);target.fill()}
function drawRock(pos,radius,variant,axes,tint=[1,1,1]){
 const s=project(pos);if(!s)return;
 const rr=radius*focal/s.z*height/2;
 if(rr<.6||s.x+rr<0||s.x-rr>width||s.y+rr<0||s.y-rr>height)return;
 const lod=SCENIC_GEOMETRY.canvasRockMesh,faces=canvasRocks(variant,lod),sun=unit(sub(SUN,pos)),visible=[];
 const transform=p=>add(pos,mul(add(add(mul(axes.r,p[0]),mul(axes.u,p[1])),mul(axes.f,p[2])),radius));
 for(const face of faces){
  const n=add(add(mul(axes.r,face.normal[0]),mul(axes.u,face.normal[1])),mul(axes.f,face.normal[2]));
  const points=face.points.map(transform),center=mul(add(add(points[0],points[1]),points[2]),1/3);
  if(dot(n,sub(eye,center))<=0)continue;
  const q=projectWall(points);if(!q)continue;
  const light= .19+.98*Math.max(0,dot(n,sun))+.08*Math.max(0,dot(n,up));
  visible.push({q,z:dot(sub(center,eye),forward),color:cssColor(face.color.map((v,i)=>Math.max(0,Math.min(1,v*tint[i]*light))))});
 }
 visible.sort((a,b)=>b.z-a.z);for(const v of visible)fillWall(v.q,v.color);
}
// Collision walls already end at the map's grid cuts, so no wall straddles a split.
function splitWalls(faces) {
 if (!faces.length) return null;
 const {axis, plane} = faces[faces.length >> 1].wall;
 const back = [], front = [], coplanar = [];
 for (const face of faces) {
  const {wall} = face;
  if (wall.min[axis] >= plane && wall.max[axis] <= plane) coplanar.push(face);
  else if (wall.max[axis] <= plane) back.push(face);
  else front.push(face);
 }
 return {axis, plane, coplanar, back: splitWalls(back), front: splitWalls(front)};
}
const cssColor = color => 'rgb(' + color.map(x => Math.round(x * 255)).join(',') + ')';
const carrierWalls = splitWalls(INTERIOR_WALLS.map(({wall, items}) => ({
 wall,
 surfaces: items.map(({points, color, kind, axis}) => ({
  points: points.map(point => point.map((value, i) => i === wall.axis ? wall.plane : value)),
  color,
  fill: cssColor(color),
   window: kind==='window',
  flowAt: kind === 'flowX' || kind === 'flowZ' ? (points[0][axis] + points[2][axis]) / 2 : null,
 })),
})));

function projectWall(points) {
 const near = CARRIER_NEAR, clipped = [];
 let a = points[points.length - 1], za = dot(sub(a, eye), forward);
 for (const b of points) {
  const zb = dot(sub(b, eye), forward);
  if ((za >= near) !== (zb >= near)) clipped.push(add(a, mul(sub(b, a), (near - za) / (zb - za))));
  if (zb >= near) clipped.push(b);
  a = b;
  za = zb;
 }
 if (clipped.length < 3) return null;
 const projected = clipped.map(project);
 if (projected.every(p => p.x < 0) || projected.every(p => p.x > width)
  || projected.every(p => p.y < 0) || projected.every(p => p.y > height)) return null;
 return projected;
}
function wallPath(points,begin=true) {
 if(begin)ctx.beginPath();
 ctx.moveTo(points[0].x, points[0].y);
 for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
 ctx.closePath();
}
function fillWall(points, color) {
 ctx.fillStyle = color;
 wallPath(points);
 ctx.fill();
}
let panorama;
const openSpaceCanvas=createOpenSpaceCanvas();
const canvasFleet=Object.fromEntries(['capital','frigate','escort'].map(type=>[type,fleetGeometry(type)]));
let carrierScenicTime=0;
function paintPanorama(t){
 panorama??=document.createElement('canvas');
 if(panorama.width!==canvas.width||panorama.height!==canvas.height){
  panorama.width=canvas.width;panorama.height=canvas.height;
 }
 const sky=panorama.getContext('2d');
 sky.setTransform(dpr,0,0,dpr,0,0);
 openSpaceCanvas(sky,{eye,right,up,forward,width,height,focal});
 for(const {p,r,alpha,spectral,twinkle} of stars){
  const z=dot(p,forward);if(z<=.1)continue;
  const x=width/2+dot(p,right)*focal/z*height/2,y=height/2-dot(p,up)*focal/z*height/2;
  if(x<0||x>width||y<0||y>height)continue;
  const shimmer=starTwinkle(t,twinkle),size=r*(1+.14*Math.max(0,shimmer-1));sky.globalAlpha=Math.min(.99,alpha*shimmer);sky.fillStyle=spectral>.67?'#ead9b9':spectral<.35?'#a9c5ff':'#dce7f1';sky.fillRect(x-size/2,y-size/2,size,size);
 }
 sky.globalAlpha=1;
 for(const streak of sampleSkyStreaks(t,CARRIER_SUN,9182))drawSkyStreakCanvas(sky,streak,project,height,focal);
 const sun=project(CARRIER_SUN);
 if(sun){
  const radius=SOLAR_RADIUS*focal/sun.z*height/2;
  drawSolarHalo(sky,sun,radius);
  if(!canvasPlanets('Sun',t,[0,1,0],{r:right,u:up,f:forward},{...sun,r:radius},sky))drawSolarDisk(sky,sun,radius);
 }
 for(const p of [...CARRIER_CELESTIAL].sort((a,b)=>dot(sub(b.pos,eye),forward)-dot(sub(a.pos,eye),forward))){
  const s=project(p.pos);if(!s)continue;const r=p.radius*focal/s.z*height/2;
  if(s.x+r*2.2<0||s.x-r*2.2>width||s.y+r*2.2<0||s.y-r*2.2>height)continue;
  if(!canvasPlanets(p.name,t,unit(sub(CARRIER_SUN,p.pos)),{r:right,u:up,f:forward},{...s,r},sky))sphere(p.pos,p.radius,...p.cpu,sky);
 }
 const visibleFleet=[];
 for(const ship of CARRIER_FLEET){
  const pose=fleetPose(ship,carrierScenicTime),geometry=canvasFleet[ship.type];
  for(const kind of ['faces','glow'])for(const {points,color} of geometry[kind]){
   const world=points.map(p=>fleetWorldPoint(p,ship,pose));
   const polygon=projectWall(world);if(!polygon)continue;
   const n=unit(cross(sub(world[1],world[0]),sub(world[2],world[0])));
   // Some hull sides have inward winding; sorting still keeps the solid silhouette.
   const shade=kind==='glow'?1:.52+.50*Math.abs(dot(n,unit(sub(CARRIER_SUN,pose.position))));
   visibleFleet.push({polygon,depth:polygon.reduce((a,p)=>a+p.z,0)/polygon.length,color:cssColor(color.map(v=>v*shade))});
  }
 }
 visibleFleet.sort((a,b)=>b.depth-a.depth);
 for(const {polygon,color} of visibleFleet){sky.fillStyle=color;sky.beginPath();polygon.forEach((p,i)=>i?sky.lineTo(p.x,p.y):sky.moveTo(p.x,p.y));sky.closePath();sky.fill();}
}
function deckRect(x0,z0,x1,z1){
 return [[x0,DOME_BASE,z0],[x0,DOME_BASE,z1],[x1,DOME_BASE,z1],[x1,DOME_BASE,z0]];
}
const domeDeckMarks=[];
const {min:[domeWest,,domeBow],max:[domeEast,,domeStern]}=DOME_ROOM;
for(let x=-276;x<=276;x+=46)domeDeckMarks.push({points:deckRect(x-.28,domeBow,x+.28,domeStern),fill:'#2b3742'});
for(let z=-520;z<=domeStern;z+=52)domeDeckMarks.push({points:deckRect(domeWest,z-.28,domeEast,z+.28),fill:'#2b3742'});
for(const x of [-62,62])for(let z=-544;z<domeStern;z+=32){
 domeDeckMarks.push({points:deckRect(x-.75,z-10,x+.75,z+10),fill:'#3099c9'});
}
const outer=DOME_HATCH+4,inner=DOME_HATCH+2;
for(const points of [deckRect(-outer,-outer,-inner,outer),deckRect(inner,-outer,outer,outer),
 deckRect(-inner,-outer,inner,-inner),deckRect(-inner,inner,inner,outer)]){
 domeDeckMarks.push({points,fill:'#e8a149'});
}
function drawDome(t){
 ctx.save();
 ctx.beginPath();
 let visibleRoof=false;
 for(const {points,normal} of DOME_GLASS){
  if(dot(sub(eye,points[0]),normal)<=0)continue;
  const projected=projectWall(points);
  if(!projected)continue;
  wallPath(projected,false);
  visibleRoof=true;
 }
 if(visibleRoof){
  ctx.clip();
  paintPanorama(t);
  ctx.drawImage(panorama,0,0,width,height);
  ctx.fillStyle='#4ab9de18';
  ctx.fillRect(0,0,width,height);
 }
 ctx.restore();
 const drawFrames=()=>{
  const visible=[];
  for(const {points,normal,color,lit} of DOME_FRAMES){
   if(dot(sub(eye,points[0]),normal)<=0)continue;
   const projected=projectWall(points);
   if(projected)visible.push({projected,color:cssColor(lit?color:mul(color,.76+.24*Math.max(0,normal[1]))),depth:projected.reduce((sum,p)=>sum+p.z,0)/projected.length});
  }
  visible.sort((a,b)=>b.depth-a.depth);
  for(const face of visible)fillWall(face.projected,face.color);
 };
 if(eye[1]<DOME_BASE){drawFrames();return;}
 ctx.save();
 ctx.beginPath();
 for(const points of DOME_FLOOR){
  const projected=projectWall(points);
  if(projected)wallPath(projected,false);
 }
 ctx.clip();
 ctx.fillStyle='#354553';
 ctx.fillRect(0,0,width,height);
 for(const {points,fill} of domeDeckMarks){
  const projected=projectWall(points);
  if(projected)fillWall(projected,fill);
 }
 ctx.restore();
 drawFrames();
}
const cargoScenes=CARGO_SCENES.map(({side,shell,trim,freight,portals})=>{
 function style({points,normal,color,lit}){
  const light=lit?1:.76+.24*Math.max(0,dot(normal,[-.42,.77,-.48]));
  return {points,normal,fill:cssColor(mul(color,light))};
 }
 return {side,shell:shell.map(style),trim:trim.map(style),portals,
  freight:freight.map(({center,radius,faces})=>({center,radius,faces:faces.map(style)}))};
});
function drawCargoWing(wing){
 if(eye[0]*wing.side<CARGO_ROOT&&!wing.portals.some(projectWall))return;
 function visibleFace({points,normal}){
  return dot(sub(eye,points[0]),normal)>0?projectWall(points):null;
 }
 for(const batch of [wing.shell,wing.trim])for(const face of batch){
  const polygon=visibleFace(face);
  if(polygon)fillWall(polygon,face.fill);
 }
 const faces=[];
 for(const {center,radius,faces:container} of wing.freight){
  const dir=sub(center,eye),depth=dot(dir,forward);
  if(depth+radius<CARRIER_NEAR||Math.abs(dot(dir,right))>(depth+radius)*width/(height*focal)+radius||
     Math.abs(dot(dir,up))>(depth+radius)/focal+radius)continue;
  for(const face of container){
   const points=visibleFace(face);
   if(points)faces.push({points,fill:face.fill,depth:points.reduce((sum,p)=>sum+p.z,0)/points.length});
  }
 }
 faces.sort((a,b)=>b.depth-a.depth);
 for(const {points,fill} of faces)fillWall(points,fill);
}
const deckProps=LOWER_DECK_PROPS.map(({pos,faces})=>({pos,faces:faces.map(({points,color,lit})=>{
 const normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
 const shade=lit?1:.62+.38*Math.max(0,dot(normal,[-.5,.7,-.5]));
 return {points,normal,fill:cssColor(mul(color,shade))};
})}));
function drawLowerDeckProps(){
 const faces=[];
 for(const prop of deckProps){
  if(dot(sub(prop.pos,eye),forward)<-40||!mapLineClear('carrier',eye,prop.pos))continue;
  for(const face of prop.faces){
   if(dot(sub(eye,face.points[0]),face.normal)<=0)continue;
   const points=projectWall(face.points);
   if(points)faces.push({points,fill:face.fill,depth:points.reduce((sum,p)=>sum+p.z,0)/points.length});
  }
 }
 faces.sort((a,b)=>b.depth-a.depth);
 for(const {points,fill} of faces)fillWall(points,fill);
}
function drawLowerDeckArcs(time){
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 ctx.lineJoin=ctx.lineCap='round';
 for(const {points,intensity,period} of lowerDeckArcs(time,pos=>mapLineClear('carrier',eye,pos))){
  const path=points.map(project);
  if(path.some(p=>!p))continue;
  ctx.beginPath();
  path.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  const scale=Math.min(8,focal*height/(2*path[0].z));
  ctx.strokeStyle=period?'#4248ef':'#1683fa';
  ctx.lineWidth=Math.max(2,scale*.95);
  ctx.globalAlpha=intensity*.48;
  ctx.stroke();
  ctx.strokeStyle=period?'#e4dfff':'#c6f5ff';
  ctx.lineWidth=Math.max(.65,scale*.22);
  ctx.globalAlpha=intensity;
  ctx.stroke();
 }
 ctx.restore();
}
function drawCarrier(t) {
 let skyReady=false;
 function paint(node) {
  if (!node) return;
  const {axis, plane, coplanar, back, front} = node;
  const facing = eye[axis] > plane ? 1 : -1;
  paint(facing > 0 ? back : front);
  for (const {wall, surfaces} of coplanar) {
   if (wall.normal !== facing) continue;
   const shell = surfaces[0];
   const outline = projectWall(shell.points);
   if (!outline) continue;
   fillWall(outline, shell.fill);
   for (let i = 1; i < surfaces.length; i++) {
    const surface = surfaces[i];
    const points = projectWall(surface.points);
    if (!points) continue;
    if(surface.window){
     if(!skyReady){paintPanorama(t);skyReady=true;}
     ctx.save();
     wallPath(points);
     ctx.clip();
     ctx.drawImage(panorama,0,0,width,height);
     ctx.restore();
     continue;
    }
    const intensity = surface.flowAt === null ? 1 : flowIntensity(surface.flowAt, t);
    fillWall(points, intensity === 1 ? surface.fill : cssColor(surface.color.map(c => c * intensity)));
   }
  }
  paint(facing > 0 ? front : back);
 }
 const nearCargo=Math.abs(eye[1])<94;
 const inWing=nearCargo&&cargoScenes.find(({side})=>eye[0]*side>=CARGO_ROOT);
 if(nearCargo)for(const wing of cargoScenes)if(wing!==inWing)drawCargoWing(wing);
 if(eye[1]>DOME_APPROACH&&eye[1]<DOME_BASE)drawDome(t);
 paint(carrierWalls);
 if(inWing)drawCargoWing(inWing);
 if(eye[1]>=DOME_BASE)drawDome(t);
 if(eye[1]<-70){
  drawLowerDeckProps();
  drawLowerDeckArcs(t);
 }
}
const cpuPlasmaFrames=new Map(),cpuHullDetails=new Map(),cpuMissileRacks=new Map(),cpuConcepts=new Map(),cpuShieldFrames=new Map();
const cpuRearEngines=Object.fromEntries(Object.entries(SHIP_NOZZLES).map(([ship,{canvas}])=>[
 ship,{faces:nozzleFaces(canvas,8,ship!=='interceptor',ship),mounts:nozzlePlumes(canvas,ship)}
]));
const cpuLights=Object.fromEntries(Object.keys(SHIPS).map(ship=>[ship,shipLamps(ship,'canvas')]));
const cpuCannons={
 sentinel:cannonPairFaces(...SENTINEL_CANNONS),
 interceptor:cannonPairFaces(...VIPER_CANNONS),
 turtle:[],
 assault:[-1,1].flatMap(side=>wingCannonFaces(side*2.28,'assault')),
 raptor:[],
 renegade:renegadeCannonFaces(),
 falcon:[-1,1].flatMap(side=>wingCannonFaces(side*2.28*.83,'falcon'))
};
// Painter sorting uses whole-face depth. Test the actual depth at each small lamp before painting it.
function coversLamp(point,polygon){
 const [a]=polygon;
 for(let i=1;i<polygon.length-1;i++){
  const b=polygon[i],c=polygon[i+1];
  const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
  const det=bx*cy-by*cx;
  if(Math.abs(det)<1e-6)continue;
  const px=point.x-a.x,py=point.y-a.y;
  const u=(px*cy-py*cx)/det,v=(bx*py-by*px)/det,w=1-u-v;
  if(Math.min(u,v,w)>=0&&w/a.z+u/b.z+v/c.z>1/(point.z-.025))return true;
 }
 return false;
}
function drawWreckShadow(p){
  const pos=wreckDeckPosition(p);
  const center=project(pos);
  if(!center)return;
  const radius=SHIPS[p.ship].radius*focal/center.z*height/2;
  ctx.save();
  ctx.translate(center.x,center.y);
  ctx.scale(1.47,.72);
  const shadow=ctx.createRadialGradient(0,0,0,0,0,radius);
  shadow.addColorStop(0,'rgba(4,4,4,.72)');
  shadow.addColorStop(1,'rgba(4,4,4,0)');
  ctx.fillStyle=shadow;
  ctx.fillRect(-radius,-radius,2*radius,2*radius);
  ctx.restore();
 }
 function drawShip(p,t,dt,map,cloak=0,own=false){let b=basis(p.yaw,p.pitch,shipRoll(p)),k=p.ship==='heavy'?1.32:(p.ship==='interceptor'||p.ship==='falcon')?.83:1;
const scale=shipVisualScale(p.ship),engines=cpuRearEngines[p.ship];
const accent=SHIPS[p.ship]?.color||[.8,.5,.3],faces=[];
let source=cpuMissileRacks.has(p.ship)?null:[];
const totalBlack=p.livery==='total-black',urban=p.livery==='urban',ledIntensity=shipLedIntensity(t);
const palette=CAMOUFLAGE_PALETTES.get(p.livery),special=specialLiveryCode(p.livery),patterned=special>1;
const nearPattern=patterned&&length(sub(p.pos,eye))<95;
const transform=([x,y,z])=>add(p.pos,add(add(mul(b.r,x*scale),mul(b.u,y*scale)),mul(b.f,z*scale)));
function face(points,color,engine=false,depth=0){
 if(source&&depth===0)faceSource(points,color,source);
 const vs=points.map(transform),pr=vs.map(project);
 if(pr.some(v=>!v))return;
 // Only subdivide coarse, nearby painted faces for the two patterned skins.
 // No new WebGL geometry or texture assets; limit Canvas work and keep depth order.
 if(!p.dead&&!engine&&nearPattern&&depth<(special>=4?4:3)&&canvasSpecialPaintable(color)&&
    Math.max(...pr.map(v=>v.x))-Math.min(...pr.map(v=>v.x))+Math.max(...pr.map(v=>v.y))-Math.min(...pr.map(v=>v.y))>(special>=4?10:14)&&
    points.some((v,i)=>length(sub(v,points[(i+1)%points.length]))>(special>=4?.35:.65))){
  if(points.length>3){for(let i=1;i<points.length-1;i++)face([points[0],points[i],points[i+1]],color,false,depth+1);}
  else{const [a,b,c]=points,ab=mul(add(a,b),.5),bc=mul(add(b,c),.5),ca=mul(add(c,a),.5);for(const tri of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])face(tri,color,false,depth+1);}
  return;
 }
 const windingNormal=unit(cross(sub(vs[1],vs[0]),sub(vs[2],vs[0])));
 // Ship space is reflected by the world basis, so nozzle winding reverses.
 const normal=engine?mul(windingNormal,-1):windingNormal;
 if(engine&&dot(normal,sub(eye,vs[0]))<=0)return;
 const specialColor=!p.dead&&!engine&&special?canvasSpecialColor(color,normal,points,p.livery,t):null;
 if(p.dead){
  const ash=.5+.5*Math.sin(points[0][0]*2.7+points[0][2]*3.7);
  const light=.48+.52*Math.max(0,dot(normal,[-.48,.76,-.44]));
  const shade=(.12+.15*ash)*light;
  color=cssColor([shade,shade*.9,shade*.82]);
 }else if(specialColor){color=specialColor;
 }else if(Array.isArray(color)){
  if(color[0]===-7){
    color=color[1]<.5?'#f01238':'#1abffa';
   }else if(color[0]===-6){
   color='#ff2529';
  }else if(color[0]===-5){
   color='#d9dfe4';
  }else if(color[0]===-4){
   color=cssColor(SHIP_MATERIALS[p.ship].accent.map(v=>Math.min(1,.16+v*.93)));
  }else if(color[0]===-3){
   const lightColor=SHIP_LIGHT_COLORS[color[1]];
   color=cssColor(color[1]===2?lightColor.map(v=>v*ledIntensity):lightColor);
  }else if(color[0]===-2)color=canvasCannonColor(color[1],normal,color[2]>.5);
  else if(engine){
   const facing=dot(normal,unit(sub(eye,vs[0])));
   color=cssColor(canvasEngineColor(color,normal,facing));
  }else if(totalBlack){
   const hex='#'+color.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
   color=canvasMetalColor(hex,normal,SHIP_MATERIALS[p.ship]||SHIP_MATERIALS.assault,false,null,true);
  }else if(urban)color=canvasCamouflageColor(color,normal,camouflageColorAt(points,palette));
  else if(p.livery==='naval'||p.livery==='desert'){
   const hex='#'+color.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
   color=canvasMetalColor(hex,normal,SHIP_MATERIALS[p.ship]||SHIP_MATERIALS.assault,false,camouflageColorAt(points,palette));
  }
  else color=cssColor(color);
 }else{
  color=canvasMetalColor(color,normal,SHIP_MATERIALS[p.ship]||SHIP_MATERIALS.assault,false,palette?camouflageColorAt(points,palette):null,totalBlack);
 }
 faces.push({pr,z:pr.reduce((s,v)=>s+v.z,0)/pr.length,color,opacity:stealthHullOpacity(points.reduce((sum,v)=>sum+v[2],0)/points.length,cloak,own)});
}
if(p.ship==='turtle'||p.ship==='assault'||p.ship==='falcon'||p.ship==='raptor'||p.ship==='heavy'){
 if(!cpuConcepts.has(p.ship)){
  const base=p.ship==='turtle'?Array.from(turtleGeometry(false)):p.ship==='raptor'?raptorGeometry():p.ship==='heavy'?Array.from(titanGeometry(false,false)):conceptFighter(p.ship);
  if(p.ship==='heavy'||p.ship==='turtle')base.push(...rearDorsalModules(base,p.ship));
  cpuConcepts.set(p.ship,detailFaces(base));
 }
 for(const {points,color} of cpuConcepts.get(p.ship))face(points,color[0]<0?color:isGlassColor(...color)?'#17384e':'#'+color.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join(''));
}else{
const nose=[0,0,(p.ship==='interceptor'||p.ship==='falcon')?5:p.ship==='heavy'?3.6:4],a=[-1.0*k,0,-1.7],c=[1.0*k,0,-1.7],top=[0,p.ship==='heavy'?1.18:(p.ship==='interceptor'||p.ship==='falcon')?.6:.84,-1.15],bottom=[0,-.55,-1.7],rear=[0,0,-3.4];face([nose,a,top],'#71879b');face([nose,top,c],'#a2b3c2');face([nose,c,bottom],'#536675');face([nose,bottom,a],'#35495a');face([a,rear,top],'#465d71');face([top,rear,c],'#758da0');face([a,bottom,rear],'#283949');face([bottom,c,rear],'#435564');face([[0,.87,-.4],[-.45,.65,1.05],[0,.43,2.4],[.45,.65,1.05]],'#266580');for(const sign of [-1,1]){let x=sign*k;const wing=p.ship==='heavy'?[[x*.68,0,1.05],[x*3.0,0,.4],[x*3.28,-.18,-2.8],[x*.86,-.05,-2.8]]:(p.ship==='interceptor'||p.ship==='falcon')?[[x*.68,0,1.6],[x*2.35,-.12,-2.1],[x*3.25,-.18,-3.5],[x*.86,-.05,-2.8]]:[[x*.68,0,1.05],[x*3.1,-.12,-2.05],[x*3.35,-.18,-2.75],[x*.86,-.05,-2.45]];
 const falcon=p.ship==='falcon';
 const perimeter=falcon?[...wing.slice(1),wing[0]]:wing;
 // The Canvas world transform flips handedness before computing face normals.
 const mirrored=(p.ship==='assault'||falcon)&&sign>0;
 face(mirrored?reverseQuad(perimeter):perimeter,'#7e93a6');
 face([[x*2.88,-.08,-1.98],[x*3.33,-.16,-2.71],[x*2.76,-.07,-2.61],[x*2.48,-.02,-2.12]],accent);face([[x*.81,.32,-1.9],[x*1.08,1.15,-3],[x*.98,.25,-3.22]],accent);face([[x*.96,-.3,-3.3],[x*1.72,-.3,-3.3],[x*1.72,.35,-3.3],[x*.96,.35,-3.3]],'#243a4b')}
}
if(source){
 cpuMissileRacks.set(p.ship,mountedMissileRack(source,p.ship,scale));
 if(p.ship!=='interceptor'){
  const mounts=p.ship==='renegade'?raptorWeaponMounts(source):[];
  const modules=p.ship==='raptor'?[]:[...mounts,...conceptModules(p.ship==='renegade'?source:[...source,...mounts],p.ship,'canvas')];
  const details=hullDetailVertices([...source,...modules],p.ship,{underside:false,maxTriangles:1050});
  cpuHullDetails.set(p.ship,detailFaces([...modules,...details]));
 }
 source=null;
}
for(const {points,color} of cpuHullDetails.get(p.ship)??[]){
 // Use the ordinary metallic paint path for non-emissive detail.
 const c=color[0]<0?color:'#'+color.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
 face(points,c);
}
for(const {points,color} of cpuCannons[p.ship]??[])face(points,color);
const rack=cpuMissileRacks.get(p.ship);
for(const {points,color} of rack.pylons)face(points,color,true);
if(hasMountedMissiles(p))for(const missileFace of rack.missiles)face(missileFace.points,missileFaceColor(missileFace,p.missileLivery),true);
if(engines)for(const {points,color} of engines.faces)face(points,color,true);
faces.sort((a,b)=>b.z-a.z);
const hullFaceCount=faces.length;
for(const lamp of p.dead?[]:(cpuLights[p.ship]??cpuLights.assault)){
 const point=project(transform(lamp.center));
 if(!point||faces.some((surface,i)=>i<hullFaceCount&&coversLamp(point,surface.pr)))continue;
 for(const {points,color} of lamp.faces)face(points,color);
}
ctx.save();
for(const f of faces){
 if(f.opacity<=0)continue;ctx.globalAlpha=f.opacity;
 ctx.fillStyle=f.color;ctx.beginPath();f.pr.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();ctx.fill();
}
ctx.restore();
if(cloak>0)return;
const mounts=engines?.mounts??(p.ship==='heavy'?TITAN_MOUNTS:[[-k*1.35,0,-3.83],[k*1.35,0,-3.83]]);
 if(p.dead){wreckSmoke.emit(p,mounts,b,scale,dt,map);return}
 if(cloak<=0&&length(sub(p.pos,eye))<95){
  damageSmoke.emit(p,mounts,b,scale,dt,map);
  const arcs=damageFaultArcs(mounts,t,p.id,damageSeverity(p));
  if(arcs.length){
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
   for(const arc of arcs){
    const points=arc.points.map(q=>project(transform(q)));
    for(const core of [false,true]){
     ctx.globalAlpha=arc.intensity*(core?.85:.30);ctx.strokeStyle=core?'#ffe6b4':'#e29447';
     ctx.lineWidth=core?1:3;ctx.beginPath();let started=false;
     for(const q of points){if(!q){started=false;continue;}if(started)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);started=true;}
     ctx.stroke();
    }
   }
   ctx.restore();
  }
 }
 const state=plasmaState(cpuPlasmaFrames,p,dt),rearFacing=Math.max(0,-dot(unit(sub(eye,p.pos)),b.f)),rearGlow=Math.min(1,Math.max(0,(rearFacing-.12)/.60));for(const [x,y,z,nozzle=.30] of mounts){const d=plasmaDimensions(p.ship,state,nozzle),a=project(transform([x,y,z-.045])),b=project(transform([x,y,z-.045-d.length]));if(!a||!b)continue;const r=Math.max(.65,d.radius*scale*focal/a.z*height/2),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),color=d.color.map(v=>Math.round(v*255)).join(',');ctx.save();ctx.globalCompositeOperation='lighter';const luminous=engineGlowProfile(d.boost,d.speed,rearFacing),halo=r*Math.max(engines?1.8:2.7,luminous.radius),glow=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,halo);glow.addColorStop(0,engines?'rgba(226,250,255,.62)':'rgba(226,250,255,.82)');glow.addColorStop(.38,'rgba('+color+','+(.32+luminous.opacity*.34)+')');glow.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(a.x,a.y,halo,0,Math.PI*2);ctx.fill();if(rearGlow>0){const disk=r*.90,hot=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,disk);hot.addColorStop(0,'rgba(235,250,255,'+(.96*rearGlow)+')');hot.addColorStop(.38,'rgba(214,243,255,'+(.90*rearGlow)+')');hot.addColorStop(.70,'rgba('+color+','+(.55*rearGlow)+')');hot.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=hot;ctx.beginPath();ctx.arc(a.x,a.y,disk,0,Math.PI*2);ctx.fill();}if(len>.5){const nx=-dy/len,ny=dx/len,pulse=.94+.06*Math.sin(t*7.85);for(const core of [false,true]){const w=r*(core?.39:1.0)*pulse,g=ctx.createLinearGradient(a.x,a.y,b.x,b.y);g.addColorStop(0,core?'rgba(234,252,255,.92)':'rgba('+color+',.35)');g.addColorStop(.34,core?'rgba('+color+',.67)':'rgba('+color+',.23)');g.addColorStop(1,'rgba(35,75,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(a.x+nx*w,a.y+ny*w);ctx.quadraticCurveTo(a.x+dx*.42+nx*w*.7,a.y+dy*.42+ny*w*.7,b.x,b.y);ctx.quadraticCurveTo(a.x+dx*.42-nx*w*.7,a.y+dy*.42-ny*w*.7,a.x-nx*w,a.y-ny*w);ctx.closePath();ctx.fill()}}ctx.restore()}}
function drawParticles(particles,map,mapTime){
  const visible=particles.filter(p=>p.kind!=='storm').map(p=>({p,center:project(p.pos)})).filter(({center})=>
   center&&center.x>-100&&center.x<width+100&&center.y>-100&&center.y<height+100);
  visible.sort((a,b)=>b.center.z-a.center.z);
  ctx.save();
  for(const {p,center:a} of visible){
   if(!mapLineClear(map,eye,p.pos,mapTime))continue;
   const {radius,opacity,color}=p.kind==='combatGlow'?combatGlowVisual(p):particleVisual(p);
   const size=Math.max(.35,radius*focal/a.z*height/2);
   const tint=color.map(v=>Math.round(v*255)).join(',');
   ctx.globalAlpha=opacity;
   ctx.globalCompositeOperation=p.kind==='smoke'||p.kind==='metal'?'source-over':'lighter';
   if(p.kind==='metal'){
    ctx.save();
    ctx.translate(a.x,a.y);
    ctx.rotate(p.age*8+p.seed*6);
    ctx.fillStyle=cssColor(color);
    ctx.beginPath();
    ctx.moveTo(-size*1.5,-size*.28);
    ctx.lineTo(size*.5,-size*.66);
    ctx.lineTo(size*1.3,size*.18);
    ctx.lineTo(-size*.3,size*.49);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
   }else if(p.kind==='combatGlow'){
    const phase=p.age/p.life;
    if(p.style==='shield'&&p.frame){
     // Draw the same 3D circular waves projected onto the shield surface.
     // Back-facing arcs cannot shine through the hull.
     ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
     for(const {points,alpha} of shieldImpactRings(p)){
      for(const [w,col,a] of [[2.7,'#2497ff',.30],[.9,'#b9edff',.85]]){
       ctx.globalAlpha=opacity*alpha*a;ctx.strokeStyle=col;ctx.lineWidth=Math.max(.65,Math.min(5,size*.013*w));
       ctx.beginPath();let started=false;
       for(const q of points){
        const z=project(q.pos);
        if(!z||dot(q.normal,sub(eye,q.pos))<=0){started=false;continue;}
        if(started)ctx.lineTo(z.x,z.y);else ctx.moveTo(z.x,z.y);started=true;
       }
       ctx.stroke();
      }
     }
     if(phase<.24&&dot(unit(sub(p.frame.surface,p.frame.center)),sub(eye,p.frame.surface))>0){
      const point=project(p.frame.surface);
      if(point){const r=Math.max(1,size*.12);const glow=ctx.createRadialGradient(point.x,point.y,0,point.x,point.y,r);
       glow.addColorStop(0,'rgba(215,250,255,.9)');glow.addColorStop(1,'rgba(30,130,255,0)');
       ctx.globalAlpha=opacity*(1-phase/.24);ctx.fillStyle=glow;ctx.fillRect(point.x-r,point.y-r,r*2,r*2);}
     }
     ctx.restore();
    }else if(p.style==='muzzle'||p.style==='hull'){
     const glow=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,size);
     glow.addColorStop(0,p.style==='hull'?'rgba(255,235,199,.95)':'rgba(235,255,240,.95)');glow.addColorStop(.32,'rgba('+tint+',.70)');glow.addColorStop(1,'rgba('+tint+',0)');
     ctx.fillStyle=glow;ctx.fillRect(a.x-size,a.y-size,size*2,size*2);
    }else{
     if(p.style==='blast'){
      const g=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,size);
      g.addColorStop(0,'rgba(255,238,180,'+(.60*(1-phase))+')');g.addColorStop(.4,'rgba(255,99,26,.17)');g.addColorStop(1,'rgba(255,90,10,0)');
      ctx.fillStyle=g;ctx.fillRect(a.x-size,a.y-size,size*2,size*2);
     }
     for(const [factor,alpha] of [[.62+.17*phase,.75],[.38+.10*phase,.43]]){
      const rr=size*factor;
      ctx.strokeStyle='rgba('+tint+','+alpha+')';ctx.lineWidth=Math.max(.65,size*.085);
      ctx.beginPath();ctx.arc(a.x,a.y,rr,0,Math.PI*2);ctx.stroke();
     }
    }
   }else if(p.kind==='spark'){
    const tail=project(add(p.pos,mul(p.vel,-.025)));
    if(!tail)continue;
    ctx.strokeStyle=cssColor(color);
    ctx.lineWidth=Math.max(.7,size*1.25);
    ctx.beginPath();
    ctx.moveTo(tail.x,tail.y);
    ctx.lineTo(a.x,a.y);
    ctx.stroke();
   }else{
    const smoke=p.kind==='smoke', lobes=smoke?3:1;
    for(let i=0;i<lobes;i++){
     const angle=p.seed*6+i*2.4;
     const x=a.x+Math.cos(angle)*size*(smoke?.31:0), y=a.y+Math.sin(angle)*size*(smoke?.28:0);
     const r=size*(smoke?.58+i*.09:1);
     const glow=ctx.createRadialGradient(x,y,0,x,y,r);
     glow.addColorStop(0,smoke?'rgba('+tint+',.65)':'rgba(255,230,178,.93)');
     glow.addColorStop(.43,'rgba('+tint+',.43)');
     glow.addColorStop(1,'rgba('+tint+',0)');
     ctx.fillStyle=glow;
     ctx.fillRect(x-r,y-r,2*r,2*r);
    }
   }
  }
  ctx.restore();
 }
 function render(me,players,shots,t,dt,particles=[],map='space',hazards=[],orbit=null,mapTime=me.mapTime??0,rearView=false,stoppedOrbit=null){width=canvas.clientWidth||1;height=canvas.clientHeight||1;dpr=Math.min(devicePixelRatio||1,quality<.8?.75:1,Math.sqrt(1000000/(width*height)))*autoDpr;if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);const {b,desired,focus}=chasePose(me,rearView);
 const offset=sub(desired,me.pos);
 cam=smoothChaseOffset(id!==me.id||camRearView!==rearView||(camDead&&!me.dead)?null:cam,offset,dt);id=me.id;
 camDead=!!me.dead;camRearView=rearView;if(orbit&&me.id==='preview'){({eye,forward,right,up}=orbitFrame(me,orbit,width,height,focal));}else if(stoppedOrbit&&me.stopped&&!me.dead){({eye,forward,right,up}=stoppedOrbitFrame(me,b,stoppedOrbit,map,mapTime));}else{eye=mapCamera(map,me.pos,add(me.pos,cam),mapTime);({forward,right,up}=chaseFrame(b,focus,eye));}if(!neb||nebW!==width||nebH!==height){neb=ctx.createRadialGradient(width*.72,height*.38,0,width*.72,height*.38,width*.75);neb.addColorStop(0,'#182c49');neb.addColorStop(.45,'#0b172a');neb.addColorStop(1,'#03060c');nebW=width;nebH=height;}ctx.fillStyle=neb;ctx.fillRect(0,0,width,height);if(map==='carrier'){carrierScenicTime=mapTime;drawCarrier(t);}else if(map==='inferno'){drawInferno??=createInfernoCanvas(ctx,project,projectWall,fillWall);drawInferno({eye,forward,width,height,time:t});}else if(map==='egypt'){drawEgypt??=createEgyptCanvas(ctx,project,projectWall,fillWall);drawEgypt({eye,forward,width,height,time:t,drawHorizon:()=>horizonArt.draw(map,{eye,right,up,forward,width,height,focal})});}else if(map==='jungle'){drawJungle??=createJungleCanvas(ctx,project,projectWall,fillWall);drawJungle({eye,forward,width,height,time:t,drawHorizon:()=>horizonArt.draw(map,{eye,right,up,forward,width,height,focal})});}else if(map==='city'){drawCity??=createCityCanvas(ctx);drawCity({width,height,eye,right,up,forward,focal,t,quality:1,drawHorizon:()=>horizonArt.draw(map,{eye,right,up,forward,width,height,focal})});}else if(map==='arctic'){drawArcticCanvas(ctx,{eye,right,up,forward,focal,width,height,quality:1,time:mapTime,project,projectWall,fillWall,drawHorizon:()=>horizonArt.draw(map,{eye,right,up,forward,width,height,focal})});}else if(map==='space'){openSpaceCanvas(ctx,{eye,right,up,forward,width,height,focal});for(let j=0;j<STAR_COUNT;j++){const s=stars[j],z=dot(s.p,forward);if(z<=.1)continue;let p={x:width/2+dot(s.p,right)*focal/z*height/2,y:height/2-dot(s.p,up)*focal/z*height/2};if(!p||p.x<0||p.x>width||p.y<0||p.y>height)continue;const shimmer=starTwinkle(t,s.twinkle),size=s.r*(1+.14*Math.max(0,shimmer-1));ctx.globalAlpha=Math.min(.99,s.alpha*shimmer);ctx.fillStyle=s.spectral>.67?'#ead9b9':s.spectral<.35?'#a9c5ff':'#dce7f1';ctx.fillRect(p.x-size/2,p.y-size/2,size,size)}ctx.globalAlpha=1;drawOrbitalFleet??=createSpaceStructuresCanvas(projectWall,fillWall,OPEN_SPACE_FLEET);drawOrbitalFleet(eye,forward,right,up,focal,width/height,quality);for(const streak of sampleSkyStreaks(t,SUN,44321))drawSkyStreakCanvas(ctx,streak,project,height,focal);const sun=project(SUN);if(sun){const radius=SOLAR_RADIUS*focal/sun.z*height/2;drawSolarHalo(ctx,sun,radius);if(!canvasPlanets('Sun',t,[0,1,0],{r:right,u:up,f:forward},{...sun,r:radius},ctx))drawSolarDisk(ctx,sun,radius)}for(const p of [...CELESTIAL].sort((a,b)=>dot(sub(b.pos,eye),forward)-dot(sub(a.pos,eye),forward))){const s=project(p.pos);if(!s)continue;const r=p.radius*focal/s.z*height/2;if(s.x+r<0||s.x-r>width||s.y+r<0||s.y-r>height)continue;if(!canvasPlanets(p.name,t,unit(sub(SUN,p.pos)),{r:right,u:up,f:forward},{...s,r},ctx))sphere(p.pos,p.radius,...p.cpu);}const sp=project(stationPosition(t));if(sp){const k=Math.max(1,12*focal/sp.z*height/2);ctx.save();ctx.translate(sp.x,sp.y);ctx.rotate(.2+t*.018);ctx.fillStyle='#9daebd';ctx.fillRect(-5*k,-.17*k,10*k,.34*k);ctx.fillRect(-.4*k,-2*k,.8*k,4*k);ctx.fillStyle='#285b9d';for(const x of [-4,-2,2,4])ctx.fillRect((x-.65)*k,-2*k,1.3*k,4*k);ctx.restore()}for(const sat of SATELLITES){const p=project(satellitePosition(sat,t));if(!p)continue;const k=sat.scale*focal/p.z*height/2;if(k<.35)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(sat.phase+t*.014);ctx.fillStyle='#8098ad';ctx.fillRect(-3.1*k,-.05*k,6.2*k,.1*k);for(const side of [-1,1]){ctx.fillStyle='#284d84';ctx.fillRect((side*2.08-1.02)*k,-.57*k,2.04*k,1.14*k);ctx.strokeStyle='#7b94b8';ctx.lineWidth=.5;ctx.strokeRect((side*2.08-1.02)*k,-.57*k,2.04*k,1.14*k)}ctx.fillStyle=sat.type==='relay'?'#bfa55a':'#d3d9df';ctx.fillRect(-.57*k,-.75*k,1.14*k,1.5*k);if(sat.type==='relay'){ctx.fillStyle='#b8c5cc';ctx.beginPath();ctx.ellipse(0,-1.55*k,.87*k,.32*k,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#a1aeb8';ctx.beginPath();ctx.moveTo(0,-.75*k);ctx.lineTo(0,-1.9*k);ctx.stroke()}else{ctx.fillStyle='#284759';ctx.fillRect(-.34*k,-1.35*k,.68*k,.6*k)}ctx.restore()}for(let j=0;j<rocks.length;j++){const r=rocks[j];drawRock(r.p,r.r,(j*7+r.type)%12,basis(t*.025+r.spin,t*.013+r.spin,t*.017));}for(const h of hazards){
 const comet=h.kind==='comet',speed=length(h.vel);
 if(speed<.01)continue;
 const f=unit(h.vel),tail=Math.max(h.radius*5,Math.min(comet?250:170,speed*(comet?1.95:1.04)));
 const a=project(h.pos);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const segments=quality<.8?10:18;
 for(let j=segments-1;j>=0;j--){
  const q=j/segments,next=(j+1)/segments;
  const p=project(add(h.pos,mul(f,-tail*q))),b=project(add(h.pos,mul(f,-tail*next)));
  if(!p||!b)continue;
  const rr=Math.min(80,Math.max(.7,h.radius*focal/p.z*height/2));
  if(Math.max(p.x,b.x)<-80||Math.min(p.x,b.x)>width+80||Math.max(p.y,b.y)<-80||Math.min(p.y,b.y)>height+80)continue;
  const fade=Math.pow(1-q,1.3),dx=b.x-p.x,dy=b.y-p.y,mag=Math.hypot(dx,dy)||1;
  for(let k=0;k<2;k++){
   ctx.globalAlpha=fade*(comet?(k?.38:.10):(k?.64:.20));
   ctx.strokeStyle=comet?(k?'#e1f5ff':'#548cde'):(k?'#ffd596':'#ff521b');
   ctx.lineWidth=Math.max(.6,rr*(k?.32:1.55)*(1-q*.75));
   ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  const drift=Math.sin(q*24+h.seed*31+t*.9)*rr*q*.62;
  if(comet){
   const x=p.x-dy/mag*drift,y=p.y+dx/mag*drift,rad=Math.max(1,rr*(.95+q*.7));
   const mist=ctx.createRadialGradient(x,y,0,x,y,rad);
   mist.addColorStop(0,'rgba(234,247,255,.62)');mist.addColorStop(.42,'rgba(186,221,255,.26)');mist.addColorStop(1,'rgba(186,221,255,0)');
   ctx.globalAlpha=fade*.38;ctx.fillStyle=mist;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=fade*.58;ctx.fillStyle=comet?'#e2f5ff':'#ffb055';
  ctx.beginPath();ctx.arc(p.x-dy/mag*drift,p.y+dx/mag*drift,Math.max(.55,rr*.11*fade),0,Math.PI*2);ctx.fill();
 }
 if(a){
  const rr=Math.min(100,Math.max(1,h.radius*focal/a.z*height/2)),radius=rr*(comet?2.8:1.9);
  const g=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,radius);
  g.addColorStop(0,comet?'#ddfaff':'#ffe3a3');g.addColorStop(.35,comet?'#9bd8ff70':'#ff671780');g.addColorStop(1,'#00000000');
  ctx.globalAlpha=.72;ctx.fillStyle=g;ctx.beginPath();ctx.arc(a.x,a.y,radius,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 if(a)drawRock(h.pos,h.radius,Math.floor(h.seed*12)%12,basis(t*.4+h.seed,t*.21,t*.17),comet?[.86,1.,1.]:[1.,.87,.69]);
}}
 if(map==='space'&&me.id!=='preview'){
  drawSpaceStructures??=createSpaceStructuresCanvas(projectWall,fillWall);
  drawSpaceStructures(eye,forward,right,up,focal,width/height,quality);
 }
 const trail=wreckSmoke.advance(players,dt,map),damageTrail=damageSmoke.advance(players,dt,map,mapTime,p=>stealthAmount(p,mapTime)<=0);prunePlasma(cpuPlasmaFrames,players);const shieldCharges=trackShieldCharge(cpuShieldFrames,players,t),overloads=stormCharges(particles);for(const p of [...players].filter(p=>{if(!mapLineClear(map,eye,p.pos,mapTime))return false;const s=project(p.pos);return s&&s.x>-100&&s.x<width+100&&s.y>-100&&s.y<height+100}).sort((a,b)=>dot(sub(b.pos,eye),forward)-dot(sub(a.pos,eye),forward))){const cloak=stealthAmount(p,mapTime);if(cloak>=1&&p.id!==me.id)continue;if(p.wreckGrounded)drawWreckShadow(p);drawShip(p,t,dt,map,cloak,p.id===me.id);if(p.dead||cloak>0)continue;if(p.hpFx>0){const a=project(p.pos);if(a){const rr=SHIPS[p.ship].radius*focal/a.z*height/2;ctx.save();ctx.globalAlpha=.55;ctx.strokeStyle='#ff5369';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(a.x,a.y,rr*1.35,rr*.8,0,0,Math.PI*2);ctx.stroke();ctx.restore();}}
 if(barrierActive(p,mapTime)){
  const a=project(p.pos);
  if(a){
   const b=basis(p.yaw,p.pitch,shipRoll(p)),shape=shieldEnvelope(p.ship).map(v=>v*shipVisualScale(p.ship)*1.13);
   const axes=[b.r,b.u,b.f],xx=axes.reduce((n,v,i)=>n+(dot(v,right)*shape[i])**2,0),yy=axes.reduce((n,v,i)=>n+(dot(v,up)*shape[i])**2,0),xy=-axes.reduce((n,v,i)=>n+dot(v,right)*dot(v,up)*shape[i]**2,0);
   const d=Math.hypot(xx-yy,2*xy),k=focal/a.z*height/2,rx=Math.sqrt((xx+yy+d)/2)*k,ry=Math.sqrt(Math.max(.01,(xx+yy-d)/2))*k;
   ctx.save();ctx.translate(a.x,a.y);ctx.rotate(.5*Math.atan2(2*xy,xx-yy));ctx.scale(rx,ry);
   const glow=ctx.createRadialGradient(0,0,0,0,0,1);glow.addColorStop(0,'rgba(12,79,255,.38)');glow.addColorStop(.7,'rgba(25,118,255,.48)');glow.addColorStop(.94,'rgba(65,181,255,.78)');glow.addColorStop(1,'rgba(115,224,255,.90)');
   ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
   const age=Math.max(0,3-(p.barrierUntil-mapTime));
   if(age<.58){ctx.strokeStyle='rgba(153,232,255,'+(.78*(1-age/.58))+')';ctx.lineWidth=.035;for(const delay of [0,.16]){const rr=(age-delay)/.42;if(rr<=0||rr>=1)continue;ctx.beginPath();ctx.arc(0,0,rr,0,Math.PI*2);ctx.stroke();}}
   ctx.restore();
  }
 }
 const charge=shieldCharges.get(p.id),overload=overloads.get(p.id);
 if(charge||overload){
  const b=basis(p.yaw,p.pitch,shipRoll(p)),scale=shipVisualScale(p.ship);
  const transform=q=>add(p.pos,add(add(mul(b.r,q[0]*scale),mul(b.u,q[1]*scale)),mul(b.f,q[2]*scale)));
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='miter';
  const blue=charge?shieldArcs(p.ship,t,p.id,charge.strength,charge.manual,quality):[];
  const red=overload?stormChargeArcs(p.ship,overload.age,p.id,overload.strength,quality,scale).map(a=>({...a,red:true})):[];
  for(const arc of [...blue,...red]){
   const points=arc.points.map(q=>project(transform(q)));
   for(const core of [false,true]){
    ctx.globalAlpha=arc.intensity*(core?.95:.48);ctx.strokeStyle=arc.red?(core?'#ffb18e':'#ff2520'):(core?'#dbf7ff':'#247bff');
    const z=points.find(q=>q)?.z||30;
    ctx.lineWidth=Math.max(core?.65:2,Math.min(core?3:9,arc.width*scale*focal/z*height*(core?1:3.5)));
    ctx.beginPath();let started=false;
    for(const q of points){if(!q){started=false;continue;}if(started)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);started=true;}
    ctx.stroke();
   }
  }
  ctx.restore();
 }
 }
 const exhaustTrail=missileTrails.update(shots,dt,map,mapTime,quality,me.id==='preview');
 ctx.save();ctx.lineCap='round';
 for(const p of exhaustTrail.sort((a,b)=>particleDepth(b,eye,forward)-particleDepth(a,eye,forward))){
  if(!mapLineClear(map,eye,p.pos,mapTime))continue;
  const a=project(p.a),b=project(p.b);if(!a||!b)continue;
  const radius=Math.max(.6,p.radius*focal/Math.max(.1,(a.z+b.z)*.5)*height/2);
  ctx.strokeStyle='rgb('+p.color.map(x=>Math.round(x*255)).join(',')+')';
  for(const layer of [1,.48]){
   ctx.globalAlpha=p.opacity*(layer===1?.36:.75);ctx.lineWidth=radius*2*layer;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
 }
 ctx.restore();
 for(const s of shots){if(!mapLineClear(map,eye,s.pos,mapTime))continue;if(s.missile){drawMissile(s);continue}
 const own=s.owner===me.id,len=laserLength(s,own);if(len<.01)continue;const a=project(s.pos),b=project(add(s.pos,mul(unit(s.vel),-len)));
 if(!a||!b||a.x<-30||a.x>width+30||a.y<-30||a.y>height+30)continue;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22;ctx.lineWidth=own?7:4.5;
 ctx.strokeStyle='#40ff75';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
 ctx.strokeStyle='#7dff79';
 ctx.shadowColor='#7dff79';
 ctx.shadowBlur=quality<.8?0:4;
 ctx.lineWidth=own?3.6:2.2;
 ctx.beginPath();
 ctx.moveTo(a.x,a.y);
 ctx.lineTo(b.x,b.y);
 ctx.stroke();
 ctx.shadowBlur=0;
 if(own){ctx.strokeStyle='#d8ffe1';ctx.lineWidth=1.5;ctx.stroke()}
 }drawParticles([...particles,...trail,...damageTrail],map,mapTime);
 if(me.id!=='preview')paintOpticalFlare(ctx,visibleFlare(map,eye,players,mapTime,project,width,height,flareResponse,dt,t));
 return {project,eye,forward,right,up,width,height};}function preparationTasks(map){
 const sky=[{id:'planets',label:'Texture planetarie',optional:true,run:()=>canvasPlanets.preload()},{id:'panorama',label:'Via Lattea, nebulose e galassie',optional:true,run:()=>openSpaceCanvas.prepare()}];
 if(map==='space')return [...sky,...Array.from({length:12},(_,i)=>({id:'rock-'+i,label:'Geometria asteroidi '+(i+1)+'/12',run:()=>{canvasRocks(i,SCENIC_GEOMETRY.canvasRockMesh);}})),{id:'orbital-fleet',label:'Flotte orbitali',run:()=>{drawOrbitalFleet??=createSpaceStructuresCanvas(projectWall,fillWall,OPEN_SPACE_FLEET);}},{id:'space-structures',label:'Asteroidi attraversabili e collisioni',run:()=>{drawSpaceStructures??=createSpaceStructuresCanvas(projectWall,fillWall);}}];
 if(map==='carrier')return sky;
 return [{id:'map-'+map,label:'Geometrie '+map,run:()=>{if(map==='city')drawCity??=createCityCanvas(ctx);if(map==='inferno')drawInferno??=createInfernoCanvas(ctx,project,projectWall,fillWall);if(map==='egypt')drawEgypt??=createEgyptCanvas(ctx,project,projectWall,fillWall);if(map==='jungle')drawJungle??=createJungleCanvas(ctx,project,projectWall,fillWall);}},{id:'horizon-art-'+map,label:'Infinite Horizons · scenografia',optional:true,run:()=>horizonArt.prepare(map)}];
}
return {render,project,preparationTasks,fallback:true,setQuality(v){quality=v},setScale(v){autoDpr=v}};}
