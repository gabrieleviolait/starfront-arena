import {infernoZone} from './inferno-map.js';
import {setupPilotEconomy} from './pilot-economy.js?v=community-scope1';
import {isStealthed,isCloaked} from './stealth.js?v=3';
import {attachLocalBenchmark} from './performance-benchmark.js?v=performance8c';
import {createFrameLimiter} from './frame-limiter.js?v=performance8a';
const localizeHUD=value=>globalThis.StarfrontI18n?.t(value)??value;
import {FEED_TTL,FEED_CAP,combatFeedEntry,visibleCombatFeed,createFeedRow,isEnemyKill,killNoticeText,KILL_NOTICE_SECONDS} from './combat-feed.js?v=2';
import {launchDurations,launchVisual,launchOrbit} from './launch-transition.js?v=2';
import {createPreparation} from './preparation.js?v=1';
import {createShipPresentation} from './ship-presentation.js?v=performance8b';
const shipPresentation=createShipPresentation();
import {createAudio} from './audio.js?v=multirack69';
import {projectShot} from './projectile-presentation.js?v=1';
import {createLocalLasers} from './local-lasers.js?v=1';
const localLasers=createLocalLasers();
import {mapWallHit} from './maps.js?v=9';
import {damageFeedback,isSecondMissileHit} from './damage-feedback.js?v=3';
import {drawNavigation} from './navigation.js?v=hotspots93t1';
import {CONTACT_COLORS,contactState,hudContactState,missileReady,missileLocked} from './contact-colors.js?v=skill78';
import {arcticZone} from './arctic-map.js?v=2';
import {jungleZone} from './jungle-map.js?v=2';
import {egyptZone} from './egypt-map.js?v=7';
import {mouseAxes,smoothAxes,blendSteering,touchFlightAxes} from './flight-controls.js?v=2';
import {MAPS,cleanMap,zoneName,hasCover,mapLineClear,moveOnMap,altitudeLimits,SPACE_ALTITUDE} from './maps.js?v=9';
import {SHIPS,flightStats,makeWorld,makeFreeFlight,spawn,setInput,step,snapshot,makeMatch,arenaCapacity,joinMatch,stepMatch,matchSnapshot,rankPilots,pilotScore,cleanMode,drive,moveShipOnMap,wrapAngle,angleDelta,basis,add,sub,mul,dot,length,unit,clamp,neutral,TICK,ARENA,findLock,FLIGHT_VERSION,isRolling,predictWreck,hasAtmosphericFlight,DIVE_GAIN,hasBarrierSkill,barrierActive,SKILL_UNLOCK_KILLS,skillUnlocked,laserMuzzleOrigins} from './sim.js?v=khemet96';
import {laserSightStatus} from './laser-sight.js?v=32';
import {setupShipRadar} from './ship-radar.js?v=khemet96';
import {createTutorial} from './tutorial.js?v=locklesson1';
import {setupHangarOrbit,hangarSceneYaw,moveOrbit} from './hangar-orbit.js?v=13';
import {createRenderer} from './render.js?v=khemet96';
import {resolveServerConnection,guestJoinMessage} from './server-selection.js?v=community-scope1';
import {cleanLivery} from './ship-liveries.js?v=7';
import {advanceParticles,deckBurst,destructionBurst,sparks,barrageBurst,missileStorm} from './ship-destruction.js?v=damage1';
import {combatVisualEvent,advanceCombatVisuals} from './combat-vfx.js?v=3';
import {retainCombatParticles,sortedIncomingMissiles} from './effect-workspace.js?v=performance8b';
const $=id=>document.getElementById(id),hud=$('hud'),ctx=hud.getContext('2d');let canvas=$('scene'),renderer;try{renderer=createRenderer(canvas)}catch(e){const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;try{renderer=createRenderer(canvas,true)}catch(err){$('message').textContent='Renderer non disponibile: '+err.message;$('join').disabled=$('practice').disabled=true;throw err}}
const modelStatus=$('model-status'),preparation=createPreparation();
const mapTasks=map=>renderer.preparationTasks(map);
function reportProgress(prefix,{done,total,label,degraded}){
 const bar=$(prefix+'-progress'),percent=total?Math.round(done/total*100):100;
 bar.max=100;bar.value=percent;$(prefix+'-percent').textContent=percent+'%';
 $(prefix+'-detail').textContent=label+(degraded?' · fallback: '+degraded:'');
}
if(renderer.fallback)modelStatus.textContent='Modelli semplificati · modalità CPU';
const touch=matchMedia('(pointer:coarse)').matches;
const gameEl=$('game'),touchHud=$('touch'),portrait=matchMedia('(orientation: portrait)');
setupPilotEconomy(document);
const rotateScreen=$('rotate-screen'),rotateFull=$('rotate-full');
const touchButtons=new Map([...touchHud.querySelectorAll('[data-touch]')].map(button=>[button.dataset.touch,button]));
const touchPresses=new Map(),queuedWeapons=new Set();
let pendingLaunch=null,rotationPausedAt=null,radarBottom=12,launchSequence=null;
gameEl.classList.toggle('touch-device',touch);
let selectedMap='auto',activeMap='space',selectedMode='tdm',activeMode='ffa',activeRoom='public',activeChaoz=false;
const randomMap=()=>Object.keys(MAPS)[Math.floor(Math.random()*Object.keys(MAPS).length)];
let liveMatch=null;let pendingStop=null;const emptyActions=()=>({repairHp:false,repairShield:false,evasiveRoll:false,changeLock:false,skill:false});
let queuedAction=emptyActions(),lastAction=emptyActions(),tutorial=null,localState=null,localRevision=-1,scoreSignature='',liveScoreSignature='',scoreboardRows=[],feedSignature='',qualityMode='auto',renderScale=1,frameCount=0,frameWindow=0,slowWindows=0,fastWindows=0;let mode='lobby',ship='assault',world=null,myId='local',ws=null,remote=null,received=0,pred=null,seq=0,sendTimer=0,inputSum=[0,0,0],inputDt=0,acc=0,now=0,last=0,localInput=neutral(),keys=new Set(),mouse=[0,0],buttons=new Set(),fx=[],combatVfx=[],feed=[],hitFlash=0;let chargeState=null,hitMarkerAt=-Infinity,hitMarkerMissile=false;
const sound=createAudio('space');
let localTickInput=neutral();
const DAMAGE_FLOAT_LIFE=.9, INCOMING_FLOAT_LIFE=1.35;
let damageFloats=[],laserFiredAt=-Infinity;
if(renderer.fallback){document.body.classList.add('cpu-renderer');$('net').textContent='STANDBY · CPU'}const preview={id:'preview',ship,livery:'base',missileLivery:'base',pos:[0,0,0],yaw:0,pitch:0,roll:0,vel:[0,0,0],dead:0};const serverKind=$('server-kind'),communityEndpoint=$('community-endpoint'),endpoint=$('endpoint');
function syncServerChoice(){const community=serverKind.value==='community';communityEndpoint.hidden=!community;endpoint.disabled=!community||serverKind.disabled;}
serverKind.value='official';endpoint.value='';serverKind.addEventListener('change',syncServerChoice);syncServerChoice();$('pilot').value='Pilot-'+Math.floor(Math.random()*900+100);
function note(s){$('message').textContent=s}function net(s){$('net').dataset.state=s==='STANDBY'?'standby':'active';$('net').textContent=s+(renderer.fallback?' · CPU':'')}
const soundButton=$('sound');
function updateSoundButton(){
 soundButton.textContent=sound.enabled?'♪ ON':'♪ OFF';
 soundButton.setAttribute('aria-pressed',String(sound.enabled));
}
function setAudio(on){
 const pending=sound.enable(on);
 updateSoundButton();
 pending.then(updateSoundButton);
}
function resumeAudio(){
 if(sound.enabled)setAudio(true);
}
soundButton.onclick=()=>{
 if(flying())soundButton.blur();
 setAudio(!sound.enabled);
};
for(const kind of ['fx','music'])$('volume-'+kind).oninput=e=>sound.volume(kind,e.target.value/100);
const settings=$('settings'),settingsToggle=$('settings-toggle'),soundtrackMode=$('soundtrack-mode');
const soundtrackStorageKey='starfront.soundtrack-mode';
try{
 if(window.StarfrontPreferences.get(soundtrackStorageKey)==='original')soundtrackMode.value='original';
}catch{}
const soundtrackMap=()=>activeChaoz&&mode!=='lobby'&&mode!=='tutorial'?'special-chaoz':soundtrackMode.value==='original'?undefined:mode==='lobby'?'space':activeMap;
sound.setSoundtrackMap(soundtrackMap());
soundtrackMode.onchange=()=>{
 sound.setSoundtrackMap(soundtrackMap());
 try{window.StarfrontPreferences.set(soundtrackStorageKey,soundtrackMode.value);}catch{}
};
settings.addEventListener('toggle',()=>{
 if(!settings.open||!flying())return;
 clearFlightInput();
 if(mouseLocked())document.exitPointerLock();
});
settings.addEventListener('focusout',e=>{
 if(e.relatedTarget&&!settings.contains(e.relatedTarget))settings.open=false;
});
document.addEventListener('click',e=>{
 if(settings.open&&!settings.contains(e.target))settings.open=false;
});
const fullscreenButton=$('full');
const fullscreenHint=document.createElement('div');
fullscreenHint.id='fullscreen-hint';
fullscreenHint.setAttribute('role','status');
fullscreenHint.hidden=true;
gameEl.append(fullscreenHint);
let fullscreenHintTimer;
function hideFullscreenHint(){
 clearTimeout(fullscreenHintTimer);
 fullscreenHint.hidden=true;
}
function showFullscreenHint(){
 hideFullscreenHint();
 if(!document.fullscreenEnabled)return;
 fullscreenHint.textContent=document.fullscreenElement
  ? (touch?'Schermo intero consigliato per una migliore esperienza di gioco. Usa i comandi del browser per uscire.':'Schermo intero consigliato per una migliore esperienza di gioco. Premi ESC per uscire.')
  : (touch?'Per una migliore esperienza di gioco, attiva lo schermo intero con ⛶.':'Per una migliore esperienza di gioco, attiva lo schermo intero con ⛶. Premi ESC per uscire.');
 fullscreenHint.hidden=false;
 fullscreenHintTimer=setTimeout(hideFullscreenHint,6500);
}
fullscreenButton.hidden=!document.fullscreenEnabled;
rotateFull.hidden=!document.fullscreenEnabled||!screen.orientation?.lock;

async function enterFullscreen(){
 try{
  if(!document.fullscreenElement)await gameEl.requestFullscreen();
  if(touch&&(pendingLaunch||launchSequence||flying()||ws))await screen.orientation?.lock?.('landscape');
 }catch{
  // Browsers can deny the lock. The rotate prompt stays available.
 }
}
fullscreenButton.onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
 else enterFullscreen();
};
rotateFull.onclick=enterFullscreen;

function requestFlight(start){
 if(launchSequence||pendingLaunch||ws||mode!=='lobby')return;
 resumeAudio(); // user gesture, before the presentation starts
 const begin=()=>beginLaunch(start);
 if(touch&&portrait.matches){
  pendingLaunch=begin;
  syncOrientation();
 }else{
  begin();
 }
 // Fullscreen must be requested inside the original Play/Join/Tutorial gesture.
 // Do not await it or interrupt loading when a browser rejects the request.
 if(document.fullscreenEnabled)void enterFullscreen();
}
function beginLaunch(start){
 if(launchSequence||mode!=='lobby')return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const targetMap=start===startTutorial?'space':(start===startPractice||start===startFreeFlight)&&selectedMap==='auto'?randomMap():selectedMap;
 launchSequence={phase:'approach',at:performance.now(),start,reduced,targetMap};
 $('launch-progress-panel').hidden=true;
 hangarOrbit.stop();
 const el=$('launch-transition');
 el.style.setProperty('--launch-cover','0');
 gameEl.style.setProperty('--launch-ui','1');
 el.hidden=false;gameEl.classList.add('launching');
 $('hangar-play').disabled=true;
 $('launch-status').textContent='PREPARAZIONE AL LANCIO';
 $('launch-detail').textContent=SHIPS[ship].name.toUpperCase()+' / '+(start===startTutorial?'TUTORIAL':selectedMap==='auto'?'MAPPA AUTOMATICA':MAPS[selectedMap].name.toUpperCase());
 $('launch-cancel').hidden=true;
 $('lobby').inert=true;
}
function endLaunch(){
 hideFullscreenHint();
 launchSequence=null;
 $('launch-transition').hidden=true;
 $('launch-progress-panel').hidden=true;
 $('launch-cancel').hidden=true;
 $('hangar-play').disabled=false;
 $('lobby').inert=!rotateScreen.hidden;
 gameEl.classList.remove('launching');
 gameEl.style.removeProperty('--launch-ui');
}
function advanceLaunch(t,rendered=false){
 const s=launchSequence;if(!s)return;
 if(!rotateScreen.hidden)return;
 const elapsed=Math.max(0,t-s.at),duration=launchDurations(s.reduced);
 const v=launchVisual(s.phase,elapsed,s.reduced);
 $('launch-transition').style.setProperty('--launch-cover',String(v.cover));
 gameEl.style.setProperty('--launch-ui',String(v.ui));
 if(s.phase==='approach'&&elapsed>=duration.approach){
  s.phase='prepare';s.at=t;
  $('launch-transition').style.setProperty('--launch-cover','1');
  $('launch-cancel').hidden=false;
  const start=()=>{
   if(launchSequence!==s)return;
   s.phase='wait';s.at=performance.now();$('launch-progress-panel').hidden=true;
   $('launch-status').textContent=s.start===startOnline?'CONNESSIONE ALL’ARENA':'INGRESSO IN ARENA';
   try{s.start()}catch(error){console.error(error);leave('Avvio non riuscito. Riprova.');return;}
   if(mode==='lobby'&&!ws){endLaunch();$('hangar-play').focus();}
  };
  if(s.targetMap==='auto'||preparation.ready(mapTasks(s.targetMap)))start();
  else{
   $('launch-status').textContent='CARICAMENTO ARENA';$('launch-progress-panel').hidden=false;
   preparation.run(mapTasks(s.targetMap),progress=>{if(launchSequence===s)reportProgress('launch',progress);}).then(start,error=>{console.error(error);if(launchSequence===s)leave('Preparazione arena non riuscita. Riprova.');});
  }
 }else if(s.phase==='wait'&&rendered&&!s.preparing){
  s.phase='reveal';s.at=t;
  $('launch-status').textContent='AUTORIZZAZIONE AL VOLO';
  $('launch-cancel').hidden=true;
 }else if(s.phase==='wait'&&!s.preparing&&elapsed>12000){
  leave('Avvio non riuscito. Verifica la connessione o prova Addestramento.');
 }else if(s.phase==='reveal'&&elapsed>=duration.reveal){endLaunch();if(flying())showFullscreenHint();}
}
$('hangar-play').onclick=()=>$('join').click();
$('launch-cancel').onclick=()=>leave('Lancio annullato.');

function syncOrientation(){
 if(!touch)return;
 radarBottom=parseFloat(getComputedStyle(touchHud).bottom)||12;
 const blocked=portrait.matches&&!!(pendingLaunch||ws||flying());
 if(blocked){
  $('rotate-detail').textContent=mode==='online'?'Ruota il dispositivo per riprendere i comandi. La partita online continua.':
   flying()?'Partita in pausa. Ruota il dispositivo per riprendere.':'Gira il dispositivo in orizzontale per giocare.';
  if(rotateScreen.hidden){
   clearFlightInput();
   localInput=neutral();
   acc=0;
   rotationPausedAt=performance.now();
   sound.updateEngine(false);
   sound.updateMissiles();
  }
 }else if(rotationPausedAt!==null){
  if(mode==='practice')world.match.endsAt+=performance.now()-rotationPausedAt;
  rotationPausedAt=null;
  last=0;
 }
 if(rotateScreen.hidden===blocked){
  rotateScreen.hidden=!blocked;
  for(const element of [gameEl.querySelector('header'),$('lobby'),$('flight-ui'),touchHud,gameEl.querySelector('footer')]){
   element.inert=blocked;
  }
  if(blocked)rotateScreen.firstElementChild.focus();
 }
 if(!blocked&&pendingLaunch){
  const start=pendingLaunch;
  pendingLaunch=null;
  start();
 }
}

$('rotate-back').onclick=()=>{
 pendingLaunch=null;
 leave();
 $('practice').focus();
};
portrait.addEventListener('change',syncOrientation);
window.addEventListener('resize',syncOrientation);

const updateShipRadar=setupShipRadar($('ship-profile'),ship);
const hangarOrbit=setupHangarOrbit($('hangar-orbit'),$('orbit-reset'),()=>mode==='lobby');
$('map-select').onchange=event=>{
  const select=event.currentTarget;
  selectedMap=select.value==='auto'?'auto':cleanMap(select.value);
  $('map-info').textContent=selectedMap==='auto'?'Matchmaking rapido: arena attiva compatibile oppure mappa casuale.':MAPS[selectedMap].description;
  const sector=String(Object.keys(MAPS).indexOf(selectedMap)+1).padStart(2,'0');
  $('map-sector').textContent=selectedMap==='auto'?'SECTOR / AUTO':'SECTOR '+sector+' / '+MAPS[selectedMap].name.toUpperCase();
};
$('match-mode').onchange=e=>{selectedMode=cleanMode(e.currentTarget.value);};
const liveryStorageKey = 'starfront-ship-liveries';
const liveryOptions = [...document.querySelectorAll('input[name="livery"]')];
const liveries = {}, missileLiveries = {};
const missileLiveryOptions = [...document.querySelectorAll('input[name="missile-livery"]')];
try {
  const saved = JSON.parse(window.StarfrontPreferences.get(liveryStorageKey));
  for (const id of Object.keys(SHIPS)) {liveries[id] = cleanLivery(saved?.[id]);missileLiveries[id]=cleanLivery(saved?.missiles?.[id]);}
} catch {}

function updateLivery() {
  preview.livery = cleanLivery(liveries[ship]);
  preview.missileLivery=cleanLivery(missileLiveries[ship]);
  for(const option of missileLiveryOptions)option.checked=option.value===preview.missileLivery;
  for (const option of liveryOptions) option.checked = option.value === preview.livery;
}

updateLivery();
for (const option of liveryOptions) option.onchange = () => {
  liveries[ship] = cleanLivery(option.value);
  updateLivery();
  try { window.StarfrontPreferences.set(liveryStorageKey, JSON.stringify({...liveries,missiles:missileLiveries})); } catch {}
};
for(const option of missileLiveryOptions)option.onchange=()=>{missileLiveries[ship]=cleanLivery(option.value);updateLivery();try{window.StarfrontPreferences.set(liveryStorageKey,JSON.stringify({...liveries,missiles:missileLiveries}));}catch{}};
function localizeMissileLivery(){const el=$('missile-livery-label');el.textContent=(globalThis.StarfrontI18n?.language??document.documentElement.lang)==='en'?'MISSILE LIVERY':'LIVREA MISSILI';}
window.addEventListener('starfront-languagechange',localizeMissileLivery);localizeMissileLivery();
for(const b of document.querySelectorAll('[data-ship]'))b.onclick=()=>{ship=b.dataset.ship;preview.ship=ship;updateLivery();updateShipRadar(ship);for(const x of document.querySelectorAll('[data-ship]'))x.setAttribute('aria-pressed',String(x===b))};
const exitButton=$('exit');
const controlGuide=$('control-guide'),controlToggle=$('control-toggle');
function setControlsVisible(show){
 controlGuide.hidden=!show;
 controlGuide.open=show;
 controlToggle.setAttribute('aria-expanded',String(show));
 controlToggle.textContent=show?'H · NASCONDI COMANDI':'H · MOSTRA COMANDI';
}
controlToggle.addEventListener('click',()=>{setControlsVisible(controlGuide.hidden);controlToggle.blur();});
controlGuide.addEventListener('toggle',()=>{if(!controlGuide.open&&!controlGuide.hidden)setControlsVisible(false);});
setControlsVisible(false);
function launch(m){$('pilot-account').open=false;clearKillNotice();localLasers.reset();shipPresentation.reset();resetStopUI();$('tutorial-complete').hidden=true;hangarOrbit.stop();chargeState=null;hitMarkerAt=laserFiredAt=-Infinity;damageFloats=[];mode=m;if(m!=='online')gameEl.dataset.serverScope='local';gameEl.classList.add('in-flight');gameEl.classList.toggle('free-exploration',m==='free');$('free-flight-indicator').hidden=m!=='free';if(m==='tutorial'){activeMap='space';activeMode='ffa';activeChaoz=false;}gameEl.classList.toggle('chaoz-active',activeChaoz);$('chaoz-indicator').hidden=!activeChaoz;sound.setSoundtrackMap(soundtrackMap());liveMatch=null;$('map-status').textContent=MAPS[activeMap].name.toUpperCase();localState=null;localRevision=-1;scoreSignature='';liveScoreSignature='';scoreboardRows=[];feedSignature='';$('tutorial-guide').hidden=m!=='tutorial';setControlsVisible(false);$('lobby').hidden=true;$('flight-ui').hidden=false;exitButton.hidden=false;canvas.classList.add('free-flight');$('touch').hidden=!touch;clearFlightInput();feed=[];fx=[];combatVfx=[];pred=null;acc=0;sendTimer=0;updateMatchUI(null);net(m==='online'?'ONLINE':m==='tutorial'?'TUTORIAL':m==='free'?'GIRO LIBERO · LOCALE':'ADDESTRAMENTO · PRIVATO');mouseLockButton.hidden=touch||!canvas.requestPointerLock;flightHelp.textContent=freeMouseHelp;syncOrientation()}
function leave(msg=''){clearKillNotice();localLasers.reset();damageFloats=[];shipPresentation.reset();endLaunch();resetStopUI();$('tutorial-complete').hidden=true;let old=ws;ws=null;if(old)old.close();mode='lobby';delete gameEl.dataset.serverScope;serverKind.disabled=false;syncServerChoice();activeChaoz=false;gameEl.classList.remove('in-flight','chaoz-active','free-exploration');$('free-flight-indicator').hidden=true;$('chaoz-indicator').hidden=true;sound.setSoundtrackMap(soundtrackMap());activeMap='space';fx=[];combatVfx=[];tutorial=null;localState=null;$('tutorial-guide').hidden=true;world=null;remote=null;pred=null;clearFlightInput();if(mouseLocked())document.exitPointerLock();mouseLockButton.hidden=true;$('flight-ui').hidden=true;exitButton.hidden=true;updateMatchUI(null);canvas.classList.remove('free-flight');$('touch').hidden=true;$('lobby').hidden=false;$('join').disabled=$('practice').disabled=$('tutorial').disabled=$('free-flight').disabled=$('map-select').disabled=false;net('STANDBY');if(msg)note(msg);if(touch)screen.orientation?.unlock?.();syncOrientation()}exitButton.onclick=()=>leave();
$('practice').onclick=()=>requestFlight(startPractice);
function startPractice(){
  resumeAudio();
  activeMap=launchSequence?.targetMap??(selectedMap==='auto'?randomMap():selectedMap);activeMode=selectedMode;activeChaoz=$('chaoz-mode').checked;
  world=makeMatch(activeMap,arenaCapacity(activeMap,activeMode,true),activeMode,activeChaoz);
  myId='local';
  joinMatch(world,myId,$('pilot').value,ship,preview.livery,performance.now(),preview.missileLivery);
  launch('practice');
}
$('free-flight').onclick=()=>requestFlight(startFreeFlight);
function startFreeFlight(){
 resumeAudio();
 activeMap=launchSequence?.targetMap??(selectedMap==='auto'?randomMap():selectedMap);
 activeMode='ffa';activeChaoz=false;myId='local';tutorial=null;
 world=makeFreeFlight(activeMap,myId,$('pilot').value,ship,preview.livery,preview.missileLivery);
 launch('free');
}
$('join').onclick=()=>requestFlight(startOnline);
function startOnline(){const requestedChaoz=$('chaoz-mode').checked;let u,connection;try{connection=resolveServerConnection(serverKind.value,endpoint.value,location.href);u=new URL(connection.socketURL);u.searchParams.set('room',$('room').value.trim()||'auto');u.searchParams.set('map',selectedMap);u.searchParams.set('mode',selectedMode);u.searchParams.set('chaoz',requestedChaoz?'1':'0')}catch{note('Indirizzo server non valido. Usa un server community HTTPS/WSS distinto da quello ufficiale.');return}serverKind.disabled=true;syncServerChoice();resumeAudio();$('join').disabled=true;$('practice').disabled=true;$('tutorial').disabled=true;$('free-flight').disabled=true;$('map-select').disabled=true;note('Connessione al server…');let s;try{s=new WebSocket(u)}catch(e){leave('Connessione non riuscita.');return}ws=s;const loadout={ship,livery:preview.livery,missileLivery:preview.missileLivery};let timer=setTimeout(()=>{if(ws===s&&mode!=='online'){leave('Server non raggiungibile. Verifica endpoint e stanza.')}},9000);s.onopen=()=>s.send(JSON.stringify(guestJoinMessage($('pilot').value,loadout)));s.onmessage=e=>{if(ws!==s)return;let m;try{m=JSON.parse(e.data)}catch{return}if(m.type==='welcome'){clearTimeout(timer);if(m.flightVersion!==FLIGHT_VERSION){leave('Server incompatibile: versione ricevuta '+(m.flightVersion??'non dichiarata')+', richiesta '+FLIGHT_VERSION+'. Endpoint: '+u.host+'. Prova una nuova connessione dopo il deploy.');return}if(!Object.hasOwn(MAPS,m.map)||(selectedMap!=='auto'&&m.map!==selectedMap)||m.mode!==selectedMode||m.chaoz!==requestedChaoz||($('room').value!=='auto'&&m.room!==$('room').value)){leave('Arena incompatibile con la selezione.');return}activeMap=m.map;activeMode=m.mode;activeChaoz=m.chaoz===true;activeRoom=m.room;myId=m.id;gameEl.dataset.serverScope=connection.scope;launch('online');net((connection.scope==='official'?'ONLINE · UFFICIALE':'ONLINE · COMMUNITY · OSPITE')+' · '+activeMode.toUpperCase()+' · '+activeRoom.toUpperCase());prepareAssignedMap()}else if(m.type==='state'){const changed=onMatchUpdate(remote?.match,m.match);const previousShots=remote?.shots||[];remote=m;received=performance.now();shipPresentation.capture(m);events(m.events||[],m.players,previousShots);let p=m.players.find(p=>p.id===myId);if(p){if(changed||p.dead||pred?.dead)resetStopUI();if(pendingStop!==null&&p.stopped===pendingStop)pendingStop=null;if(changed||!pred||p.dead||pred.dead||length(sub(pred.pos,p.pos))>45)pred={...p,livery:cleanLivery(p.livery??loadout.livery),pos:[...p.pos],vel:[...p.vel]};else {pred.stopped=pendingStop??!!p.stopped;pred.hp=p.hp;pred.shield=p.shield;pred.hpFx=p.hpFx;pred.shieldFx=p.shieldFx;pred.energy=p.energy;pred.boostBlend+=( (p.boostBlend||0)-(pred.boostBlend||0))*.25;pred.gravityFactor=hasAtmosphericFlight(p.map)?(Number.isFinite(pred.gravityFactor)?pred.gravityFactor:1)+((p.gravityFactor??1)-(Number.isFinite(pred.gravityFactor)?pred.gravityFactor:1))*.12:1;pred.team=p.team;pred.kills=p.kills;pred.assists=p.assists;pred.deaths=p.deaths;pred.dead=p.dead;pred.protect=p.protect;pred.missileCd=p.missileCd;pred.skillCd=p.skillCd;pred.barrierUntil=p.barrierUntil;pred.stealthActive=p.stealthActive;pred.stealthHidden=p.stealthHidden;pred.stealthSince=p.stealthSince;pred.stealthUntil=p.stealthUntil;pred.stealthRevealAt=p.stealthRevealAt;pred.stealthRevealFrom=p.stealthRevealFrom;pred.hpCd=p.hpCd;pred.shieldCd=p.shieldCd;pred.boosting=p.boosting;pred.boostLocked=p.boostLocked;pred.boostOverheat=p.boostOverheat;pred.lockId=p.lockId;pred.lockTime=p.lockTime;pred.manualLockId=p.manualLockId;pred.map=cleanMap(p.map||m.map);pred.wallContact=p.wallContact;pred.wallReleaseTime=p.wallReleaseTime||0;pred.wallReleaseNormal=p.wallReleaseNormal||null;const projected=moveShipOnMap(p,p.pos,p.vel,.05,m.time).pos;pred.correction=sub(projected,pred.pos);pred.velCorrection=sub(p.vel,pred.vel);if(!mapLineClear(pred.map,pred.pos,projected,m.time)){pred.pos=[...p.pos];pred.correction=[0,0,0];pred.vel=[...p.vel];pred.velCorrection=[0,0,0]}pred.attitudeCorrection=[angleDelta(p.yaw,pred.yaw)*.3,angleDelta(p.pitch,pred.pitch)*.3];pred.bankError=(p.bank||0)-pred.bank;pred.bankRateError=(p.bankRate||0)-(pred.bankRate||0)}}}};s.onerror=()=>{if(ws===s)note('Errore di rete o stanza piena.')};s.onclose=()=>{clearTimeout(timer);if(ws===s)leave('Disconnesso dal server. Puoi rientrare o allenarti offline.')}}
function prepareAssignedMap(){
 const s=launchSequence,tasks=mapTasks(activeMap);
 if(!s||preparation.ready(tasks))return;
 s.preparing=true;$('launch-status').textContent='CARICAMENTO ARENA';$('launch-progress-panel').hidden=false;
 preparation.run(tasks,progress=>{if(launchSequence===s)reportProgress('launch',progress);}).then(()=>{
  if(launchSequence!==s)return;s.preparing=false;s.at=performance.now();$('launch-progress-panel').hidden=true;$('launch-status').textContent='INGRESSO IN ARENA';
 },error=>{console.error(error);if(launchSequence===s)leave('Preparazione arena non riuscita. Riprova.');});
}
function queueDamage(e){
 const info=damageFeedback(e,myId);if(!info)return;
 const time=performance.now()/1000;
 damageFloats=damageFloats.filter(item=>time-item.time<(item.incoming?INCOMING_FLOAT_LIFE:DAMAGE_FLOAT_LIFE));
 const last=damageFloats.findLast(item=>item.target===info.target&&item.incoming===info.incoming);
 const lane=last?(last.lane+1)%5:0;
 if(info.incoming||info.pos)damageFloats.push({...info,lane,time,secondMissile:isSecondMissileHit(info,damageFloats)});
 damageFloats=damageFloats.slice(-48);
 sound.play(info.sound);
}
let killNoticeUntil=-Infinity;
function clearKillNotice(){killNoticeUntil=-Infinity;$('kill-notice').hidden=true;}
function refreshKillNotice(){const el=$('kill-notice');if(now>=killNoticeUntil){if(!el.hidden)clearKillNotice();return;}const label=$('kill-notice-title');const text=killNoticeText(globalThis.StarfrontI18n?.language??document.documentElement.lang);if(label.textContent!==text)label.textContent=text;}
function showKillNotice(){const el=$('kill-notice');killNoticeUntil=now+KILL_NOTICE_SECONDS;refreshKillNotice();el.hidden=true;void el.offsetWidth;el.hidden=false;}
function events(list,players=[],previousShots=[]){for(const e of list){const local=e.id===myId,own=e.owner===myId,listener=pred||localState?.players.find(p=>p.id===myId),dist=e.pos&&listener?length(sub(e.pos,listener.pos)):100,near=local?1:Math.max(0,1-dist/240);
 if(e.type==='hit'||e.type==='barrierBlock'||e.type==='kill'||(e.type==='fire'&&!e.missile)){
  const visiblePlayers=players.filter(p=>!isCloaked(p));
  combatVfx.push(...combatVisualEvent(e,visiblePlayers,laserMuzzleOrigins,ship=>SHIPS[ship]?.radius,previousShots));
  if(combatVfx.length>96)combatVfx.splice(0,combatVfx.length-96);
 }
 if(e.type==='hazardHit'&&local){hitFlash=.32;feed.push({t:now,text:e.kind==='comet'?'IMPATTO COMETA':'IMPATTO METEORITE'});queueDamage(e)}
 if(e.type==='evade'&&local){feed.push({t:now,text:'AGGANCIO MISSILE PERSO'});sound.play('evade')}
 if(e.type==='wallhit'||e.type==='impact'){if(fx.length<100)fx.push(...sparks(e.pos));if(e.type==='impact'&&local){hitFlash=.28;queueDamage(e);feed.push({t:now,text:'IMPATTO SCAFO −'+(e.amount??e.damage)+' HP/SHD'})}else if(local||near>.15)sound.play('wall',local?1:near*.4);}
 if(e.type==='repair'&&local){sound.play(e.kind==='hp'?'repair':'shieldRepair');feed.push({t:now,text:(e.kind==='hp'?'HP':'SHIELD')+' +'+e.amount})}
 const combatEntry=combatFeedEntry(e,players,myId,now);
 if(combatEntry)feed.push(combatEntry);
 if(e.type==='kill'){
  if(isEnemyKill(e,players,myId))showKillNotice();
  fx.push(...destructionBurst(e.blast,e.vel,SHIPS[e.ship].radius/3.3));
  if(local)sound.play('death');else if(own)sound.play('kill');else if(near>.15)sound.play('remoteExplosion',near*.32);
 }
 if(e.type==='wreckImpact'){
  fx.push(...deckBurst(e.pos,SHIPS[e.ship].radius/3.3));
  if(near>.15)sound.play('wall',near*.7);
 }
 if(e.type==='hit'){
  if(local){hitFlash=.22;queueDamage(e)}
  else if(own){
   const time=performance.now()/1000;
   if(e.missile)hitFlash=.10;
   hitMarkerAt=time;
   hitMarkerMissile=!!e.missile;
   queueDamage(e);
  }
 }
 if(e.type==='skillExplosion'){
  fx.push(...barrageBurst(e.pos));
  if(own||near>.15)sound.play('remoteExplosion',own?.72:near*.65);
 }
 if(e.type==='fire'){
  if(e.skill==='barrage'&&e.stormOrigin&&e.stormBasis)fx.push(missileStorm(e.stormOrigin,e.stormBasis,e.stormScale,e.id));
  if(local&&!e.missile)laserFiredAt=performance.now()/1000;
  if(local||near>.25)sound.play(e.missile?(local?'missile':'enemyMissile'):local?'laser':'enemyLaser',local?1:near*.35,e.launchCount??2);
 }
 if(e.type==='spawn'&&local){resetStopUI();chargeState=null;hitMarkerAt=laserFiredAt=-Infinity;sound.play('spawn')}
}}
function chargeAudio(p,s){const old=chargeState;chargeState={energy:p.energy,shield:p.shield,hot:p.boostOverheat>0,charging:old? p.energy>old.energy+.05:false,shielding:old?p.shield>old.shield+.05:false,dead:!!p.dead};if(!old||p.dead||old.dead)return;const n=chargeState;if(n.hot&&!old.hot)sound.play('overheat');if(!n.hot&&old.hot)sound.play('boostReady');if(n.charging&&!old.charging&&!n.hot&&p.energy<99)sound.play('recharge');if(n.shielding&&!old.shielding&&p.shield<s.shield-.01&&!p.shieldFx)sound.play('shieldCharge');if((p.energy>=99.99&&old.energy<99.99)||(p.shield>=s.shield-.01&&old.shield<s.shield-.01))sound.play('full')}

const flying=()=>mode==='online'||mode==='practice'||mode==='tutorial'||mode==='free';
const currentPilot=()=>mode==='online'?pred:world?.players.get(myId);
const stopOpen=()=>$('stop-prompt').hidden===false;
const completed=()=>$('tutorial-complete').hidden===false;
const isStopped=()=>pendingStop??!!currentPilot()?.stopped;
let stoppedOrbit={azimuth:0,elevation:.30},stoppedCamera=false;
const stoppedOrbitHelp='VISUALE LIBERA · MOUSE PER RUOTARE · K/W/BOOST PER RIPARTIRE';
function resetStoppedOrbit(){stoppedOrbit={azimuth:0,elevation:.30};}
function refreshFlightHelp(){flightHelp.textContent=stoppedCamera?stoppedOrbitHelp:mouseLocked()?'MOUSE BLOCCATO · ESC PER LIBERARLO':freeMouseHelp;}
function resetStopUI(){pendingStop=null;resetStoppedOrbit();if(stoppedCamera){stoppedCamera=false;refreshFlightHelp();}$('stop-prompt').hidden=true;gameEl.classList.remove('stopped-flight');}
function closeStop(){ $('stop-prompt').hidden=true;resetAim(); }
function toggleStop(){
 const p=currentPilot(),match=mode==='online'?remote?.match:world?.match;
 if(!flying()||!p||p.dead||completed()||match?.phase==='intermission')return;
 if(stopOpen()){closeStop();return;}
 if(isStopped()){pendingStop=false;resetStoppedOrbit();resetAim();return;}
 clearFlightInput();
 if(mouseLocked())document.exitPointerLock();
 $('stop-prompt').hidden=false;$('cancel-stop').focus();
}
function confirmStop(){
 const p=currentPilot();
 if(!stopOpen()||!p||p.dead){closeStop();return;}
 clearFlightInput();resetStoppedOrbit();pendingStop=true;closeStop();
}
$('stop-toggle').onclick=toggleStop;
$('touch-stop').onclick=toggleStop;
$('confirm-stop').onclick=confirmStop;
$('cancel-stop').onclick=closeStop;
const mouseLockButton=$('mouse-lock'), flightHelp=$('flighthelp');
const mouseLocked=()=>document.pointerLockElement===canvas;
const aimRadius=()=>Math.min(canvas.clientWidth,canvas.clientHeight)*.32;
const freeMouseHelp='MOUSE LIBERO · W/S VELOCITÀ · A/D BANK';
let filteredAim=[0,0];

function resetAim(){
 mouse=[0,0];
 filteredAim=[0,0];
 inputSum=[0,0,0];
 inputDt=0;
}

function clearFlightInput(){
 keys.clear();
 setScoreboardHeld(false);
 buttons.clear();
 resetAim();
 queuedAction=emptyActions();
 lastAction=emptyActions();
 queuedWeapons.clear();
 resetStick();
 for(const [action,pointerId] of touchPresses){
  const button=touchButtons.get(action);
  if(button.hasPointerCapture(pointerId))button.releasePointerCapture(pointerId);
  button.classList.remove('on');
 }
 touchPresses.clear();
}

window.addEventListener('keydown',e=>{
 // Native Escape normally exits fullscreen; handle it too if delivered to the game.
 if(e.code==='Escape'&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
 if(settings.open){
  if(e.code==='Escape'){
   e.preventDefault();
   settings.open=false;
   settingsToggle.focus();
  }
  return;
 }
 if(e.target===settingsToggle&&(e.code==='Space'||e.code==='Tab'))return;
 if(!flying()||launchSequence||!rotateScreen.hidden||completed())return;
 if(stopOpen()){
  if(e.code==='Escape'||e.code==='KeyK'){e.preventDefault();if(!e.repeat)closeStop();}
  return;
 }
 if(e.code==='Tab'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault();
  if(!e.repeat&&$('match-results').hidden){keys.add('Tab');setScoreboardHeld(true);}
  return;
 }
 if(e.code==='KeyK'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(!e.repeat)toggleStop();return;}
 // Space belongs to the flight controls even when a cockpit button has focus.
 if(e.code==='Space'){
  e.preventDefault();
  if(!e.repeat)keys.add(e.code);
  return;
 }
 if(e.code==='Escape'){
  keys.delete('KeyA');keys.delete('KeyD');
  resetAim();
  buttons.clear();
  if(mouseLocked())document.exitPointerLock();
  return;
 }
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
  if(!e.repeat)queuedAction.evasiveRoll=true;
  return;
 }
 if(e.code==='KeyH'){
  e.preventDefault();
  if(!e.repeat)setControlsVisible(controlGuide.hidden);
  return;
 }
 if(e.code==='KeyR'){
  e.preventDefault();
  if(!e.repeat)keys.add(e.code);
  return;
 }
 if(['Digit1','Numpad1','Digit2','Numpad2'].includes(e.code)){
  if(!e.repeat)queuedAction[e.code.endsWith('1')?'repairHp':'repairShield']=true;
  e.preventDefault();
  return;
 }
 if(['Digit3','Numpad3'].includes(e.code)){e.preventDefault();if(!e.repeat)queuedAction.skill=true;return;}
 if(e.code==='KeyF'){e.preventDefault();if(!e.repeat&&!keys.has('KeyR'))queuedAction.changeLock=true;return;}
 if(['KeyW','KeyS','KeyA','KeyD'].includes(e.code)){keys.add(e.code);e.preventDefault();}
},true);
window.addEventListener('keyup',e=>{
 if(e.code==='Space'&&flying()&&!settings.open&&e.target!==settingsToggle)e.preventDefault();
 if(e.code==='Tab'){if(flying()&&keys.has('Tab'))e.preventDefault();setScoreboardHeld(false);}
 keys.delete(e.code);
},true);
window.addEventListener('blur',clearFlightInput);

mouseLockButton.onclick=async()=>{
 if(!flying()||touch)return;
 if(mouseLocked()){
  document.exitPointerLock();
  return;
 }
 try{await canvas.requestPointerLock()}catch{
  // The pointerlockerror handler also covers browsers that return no promise.
 }
};
document.addEventListener('pointerlockchange',()=>{
 if(mouseLocked()&&!flying()){
  document.exitPointerLock();
  return;
 }
 resetAim();
 buttons.clear();
 mouseLockButton.setAttribute('aria-pressed',String(mouseLocked()));
 refreshFlightHelp();
});
document.addEventListener('pointerlockerror',()=>{
 if(flying()&&!mouseLocked())flightHelp.textContent='BLOCCO MOUSE NON DISPONIBILE · MOUSE LIBERO';
});

// Orbit is exclusively a camera input: never write mouse aim or ship attitude.
document.addEventListener('mousemove',e=>{
 if(touch||!flying()||!stoppedCamera||!isStopped()||settings.open||stopOpen()||completed()||launchSequence||!rotateScreen.hidden)return;
 if(!mouseLocked()&&e.target.closest?.('button,input,select,textarea,a,[role=dialog]'))return;
 const dx=clamp(e.movementX||0,-120,120),dy=clamp(e.movementY||0,-120,120);
 stoppedOrbit=moveOrbit(stoppedOrbit,dx,dy);
},true);
function aimAt(e){const rect=canvas.getBoundingClientRect();mouse=[e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2]}
// Keep steering across the HUD, while weapon presses still start on the canvas.
document.addEventListener('pointermove',e=>{
 if(flying()&&!settings.open&&!stopOpen()&&!completed()&&!isStopped()&&!touch&&e.pointerType==='mouse'&&!mouseLocked())aimAt(e);
},true);
document.addEventListener('pointerout',e=>{
 if(flying()&&!touch&&e.pointerType==='mouse'&&!mouseLocked()&&!e.relatedTarget){
  resetAim();
  buttons.clear();
 }
},true);
canvas.addEventListener('mousemove',e=>{
 if(!flying()||settings.open||stopOpen()||completed()||isStopped()||!mouseLocked())return;
 const x=mouse[0]+e.movementX,y=mouse[1]+e.movementY;
 const scale=Math.min(1,aimRadius()/Math.max(1,Math.hypot(x,y)));
 mouse=[x*scale,y*scale];
});
// Mouse events report each button transition, including when another button is held.
canvas.addEventListener('mousedown',e=>{
 if(!flying()||settings.open||launchSequence||touch||stopOpen()||completed()||isStopped())return;
 if(!mouseLocked())aimAt(e);
 if(e.button===0||e.button===2){buttons.add(e.button);e.preventDefault()}
});
window.addEventListener('mouseup',e=>buttons.delete(e.button),true);
window.addEventListener('pointercancel',()=>buttons.clear());
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const stickEl=$('stick'),stickKnob=stickEl.querySelector('i');
const releaseEvents=['pointerup','pointercancel','lostpointercapture'];
let stickId=null,stickAim=[0,0],stickThrottle=0,stickBank=0;

function resetStick(){
 const pointerId=stickId;
 stickId=null;
 if(pointerId!==null&&stickEl.hasPointerCapture(pointerId))stickEl.releasePointerCapture(pointerId);
 stickAim=[0,0];
 stickThrottle=0;
 stickBank=0;
 delete stickEl.dataset.bank;
 stickEl.querySelector('.stick-bank-status').textContent='BANK';
 delete stickEl.dataset.throttle;
 stickKnob.style.transform='';
}

function moveStick(e){
 const bounds=stickEl.getBoundingClientRect(),inner=bounds.width*.29,radius=bounds.width*.43;
 const x=e.clientX-bounds.left-bounds.width/2;
 const y=stickThrottle?0:e.clientY-bounds.top-bounds.height/2;
 const input=touchFlightAxes(x,y,inner,radius);
 stickAim=input.aim;
 stickBank=stickThrottle?0:input.bank;
 if(Math.abs(stickBank)>.02)stickEl.dataset.bank=stickBank<0?'left':'right';else delete stickEl.dataset.bank;
 stickEl.querySelector('.stick-bank-status').textContent=Math.abs(stickBank)>.02?(stickBank<0?'L ':'R ')+Math.round(Math.abs(stickBank)*86)+'°':'BANK';
 const travel=Math.min(1,radius/Math.max(1,Math.hypot(x,y)));
 stickKnob.style.transform='translate('+x*travel+'px,'+y*travel+'px)';
}
stickEl.addEventListener('pointerdown',e=>{
 if(settings.open||stickId!==null||e.button!==0)return;
 stickId=e.pointerId;
 stickThrottle=Number(e.target.dataset.throttle)||0;
 if(stickThrottle)stickEl.dataset.throttle=stickThrottle;
 stickEl.setPointerCapture(stickId);
 moveStick(e);
});
stickEl.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e)});
for(const type of releaseEvents)stickEl.addEventListener(type,e=>{if(e.pointerId===stickId)resetStick()});

function queueTouchAction(action){
 if(settings.open)return;
 if(action in queuedAction)queuedAction[action]=true;
 if(action==='fire'||action==='missile')queuedWeapons.add(action);
}
for(const [action,button] of touchButtons){
 button.addEventListener('pointerdown',e=>{
  if(settings.open||e.button!==0||touchPresses.has(action))return;
  touchPresses.set(action,e.pointerId);
  button.setPointerCapture(e.pointerId);
  queueTouchAction(action);
  button.classList.add('on');
 });
 for(const type of releaseEvents)button.addEventListener(type,e=>{
  if(touchPresses.get(action)!==e.pointerId)return;
  touchPresses.delete(action);
  button.classList.remove('on');
 });
 button.addEventListener('click',e=>{if(e.detail===0)queueTouchAction(action)});
}
touchHud.addEventListener('contextmenu',e=>e.preventDefault());

function readInput(dt){
 if(settings.open||stopOpen()||completed())return neutral();
 const key=code=>keys.has(code)?1:0;
 filteredAim=smoothAxes(filteredAim,touch?stickAim:mouseAxes(mouse[0],mouse[1],aimRadius()),dt);
 const throttle=clamp(key('KeyW')-key('KeyS')+stickThrottle,-1,1),boost=keys.has('Space')||touchPresses.has('boost');
 if(isStopped()&&(throttle>.35||boost)){pendingStop=false;resetAim();}
 if(isStopped())return {...neutral(),stopFlight:pendingStop===true};
 return {
  ...neutral(),resumeFlight:pendingStop===false,yaw:filteredAim[0],pitch:filteredAim[1],bank:touch?stickBank:key('KeyD')-key('KeyA'),
  throttle:clamp(key('KeyW')-key('KeyS')+stickThrottle,-1,1),
  boost:keys.has('Space')||touchPresses.has('boost'),
  fire:buttons.has(0)||touchPresses.has('fire'),
  missile:buttons.has(2)||touchPresses.has('missile')
 };
}

// Deliver taps even when the pointer is released between simulation or network ticks.
function actionInput(input){
 const result={...input};
 if(stopOpen()||completed())return neutral();
 for(const action of queuedWeapons)result[action]=true;
 queuedWeapons.clear();
 for(const key of Object.keys(queuedAction)){
  result[key]=!lastAction[key]&&queuedAction[key];
  if(result[key])queuedAction[key]=false;
  lastAction[key]=result[key];
 }
 if(isStopped()){result.fire=false;result.missile=false;result.evasiveRoll=false;result.changeLock=false;if(currentPilot()?.ship!=='interceptor')result.skill=false;}
 return result;
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const remainingRollCooldown=(p,age)=>Math.max(0,p.rollCd-age);
function drawSpeedLines(me,w,h){
 if(me.dead||reducedMotion.matches)return;const ship=SHIPS[me.ship];if(!ship)return;
 const speed=length(me.vel),ratio=clamp(speed/ship.boost,0,1),boost=me.boosting===true;if(ratio<.12)return;
 const intensity=clamp((ratio-.12)/.88,0,1),count=Math.round(10+intensity*26+(boost?12:0)),cx=w/2,cy=h/2;
 ctx.save();ctx.lineCap='round';ctx.lineWidth=boost?1.6:1;ctx.beginPath();
 for(let j=0;j<count;j++){const angle=j*2.399963,phase=((now*(.3+ratio*1.25)+j*.61803398875)%1+1)%1,rad=.24+phase*.42,tail=.018+ratio*.085+(boost?.045:0);const dx=Math.cos(angle)*w,dy=Math.sin(angle)*h;ctx.moveTo(cx+dx*rad,cy+dy*rad);ctx.lineTo(cx+dx*(rad+tail),cy+dy*(rad+tail));}
 ctx.strokeStyle=boost?'rgba(152,231,255,'+(.18+intensity*.36)+')':'rgba(145,201,245,'+(.06+intensity*.19)+')';ctx.stroke();ctx.restore();
}
function drawDamageFloats(v,mapTime){
 damageFloats=damageFloats.filter(item=>now-item.time<(item.incoming?INCOMING_FLOAT_LIFE:DAMAGE_FLOAT_LIFE));
 if(!damageFloats.length)return;
 const laneOffsets=[0,24,-24,44,-44];
 ctx.save();
 ctx.textAlign='center';
 ctx.lineJoin='round';
 ctx.strokeStyle='#07101c';
 ctx.lineWidth=3.5;
 for(const item of damageFloats){
  if(item.incoming){
   // Screen-space feedback cannot disappear behind the cockpit, enemy or terrain.
   const age=clamp((now-item.time)/INCOMING_FLOAT_LIFE,0,1);
   const x=clamp(v.width*.5+laneOffsets[item.lane]*1.65,32,v.width-32);
   const y=v.height*.5+Math.min(96,v.height*.16)+(reducedMotion.matches?0:age*28)+item.lane%2*17;
   ctx.globalAlpha=clamp((1-age)*2.5,0,1);ctx.font='900 23px system-ui';
   ctx.strokeStyle='#ffe0d9';ctx.lineWidth=3.5;ctx.fillStyle=item.color;
   ctx.strokeText(localizeHUD(item.label),x,y);ctx.fillText(localizeHUD(item.label),x,y);
   continue;
  }
  const spot=v.project(item.pos);
  if(!spot||spot.x<0||spot.y<0||spot.x>v.width||spot.y>v.height)continue;
  if(!mapLineClear(activeMap,v.eye,item.pos,mapTime))continue;
  const age=clamp((now-item.time)/DAMAGE_FLOAT_LIFE,0,1);
  const x=clamp(spot.x+laneOffsets[item.lane],20,v.width-20);
  const rise=reducedMotion.matches?0:age*34;
  const markerSize=clamp(3.8*1.38/spot.z*v.height/2,11,45);
  const y=clamp(spot.y-markerSize-22-rise,70,v.height-24)+(item.secondMissile?16:0);
  ctx.globalAlpha=clamp((1-age)*2.1,0,1);
  ctx.font=item.missile?'bold 20px system-ui':'bold 17px system-ui';
  ctx.strokeStyle='#07101c';ctx.lineWidth=3.5;
  ctx.fillStyle=item.color;
  ctx.strokeText(localizeHUD(item.label),x,y);
  ctx.fillText(localizeHUD(item.label),x,y);
 }
 ctx.restore();
}

function drawLaserReticle(x,y,state){
 const outer=18;
 const hitAge=now-hitMarkerAt;
 const hit=hitAge<.2;
 const color=state==='target'?'#99ffb3':state==='wall'?'#ffbf74':'#edfbff';
 ctx.save();
 ctx.lineJoin='round';

 ctx.beginPath();
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
  ctx.moveTo(x+dx*6-dy*.85,y+dy*6+dx*.85);
  ctx.lineTo(x+dx*13-dy*.85,y+dy*13+dx*.85);
  ctx.lineTo(x+dx*outer-dy*1.9,y+dy*outer+dx*1.9);
  ctx.lineTo(x+dx*outer+dy*1.9,y+dy*outer-dx*1.9);
  ctx.lineTo(x+dx*13+dy*.85,y+dy*13-dx*.85);
  ctx.lineTo(x+dx*6+dy*.85,y+dy*6-dx*.85);
  ctx.closePath();
 }
 ctx.moveTo(x+1.6,y);
 ctx.arc(x,y,1.6,0,Math.PI*2);
 ctx.strokeStyle='#050b15';
 ctx.lineWidth=3.4;
 ctx.stroke();
 ctx.fillStyle=color;
 ctx.fill();

 if(hit){
  ctx.globalAlpha=clamp((.2-hitAge)/.11,0,1);
  ctx.lineCap='round';
  ctx.beginPath();
  for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
   ctx.moveTo(x+dx*6,y+dy*6);
   ctx.lineTo(x+dx*13,y+dy*13);
  }
  ctx.strokeStyle='#050b15';
  ctx.lineWidth=4.5;
  ctx.stroke();
  ctx.strokeStyle=hitMarkerMissile?'#ffd18d':'#bbffd1';
  ctx.lineWidth=2.2;
  ctx.stroke();
 }
 ctx.restore();
}

function contactProjection(v,pos){
 const p=v.project(pos),pad=touch?25:38;
 return p&&p.x>=pad&&p.x<=v.width-pad&&p.y>=80&&p.y<=v.height-65?p:null;
}
function drawHud(me,players,v,mapTime,rearView){let w=v.width,h=v.height,dpr=Math.min(devicePixelRatio||1,1.25,Math.sqrt(1500000/(w*h)));if(hud.width!==Math.round(w*dpr)||hud.height!==Math.round(h*dpr)){hud.width=Math.round(w*dpr);hud.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);if(!flying()||!me||me.id!==myId)return;if(!rearView)drawSpeedLines(me,w,h);const b=basis(me.yaw,me.pitch,me.roll);
 const cx=w/2,cy=h/2;
 ctx.lineWidth=1.5;
 ctx.font='600 12px monospace';ctx.textAlign='center';const authoritative=typeof me.lockTime==='number';const target=rearView||me.stopped||me.dead?null:authoritative?players.find(p=>p.id===me.lockId&&!p.dead&&!p.protect&&contactState(me,p)!=='ally'):findLock(players,me,b,mapTime);const ready=missileReady(me,target),locked=missileLocked(me,target);let lockVisible=false;const progress=authoritative?clamp(me.lockTime,0,1):0;for(const p of players){if(p.id===me.id||p.dead||!mapLineClear(activeMap,v.eye,p.pos,mapTime))continue;let delta=sub(p.pos,me.pos),dist=length(delta),pr=contactProjection(v,p.pos),lock=p.id===target?.id;if(!pr)continue;if(lock)lockVisible=true;let size=clamp(3.8*1.38/pr.z*h/2,11,45);const state=hudContactState(me,p,rearView),color=lock&&!locked?'#ffad65':CONTACT_COLORS[state];ctx.strokeStyle=color;ctx.strokeRect(pr.x-size,pr.y-size,size*2,size*2);if(lock&&progress>0){ctx.beginPath();ctx.arc(pr.x,pr.y,size+8,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.strokeStyle=locked?CONTACT_COLORS.ready:CONTACT_COLORS.enemy;ctx.lineWidth=locked?3:2;ctx.stroke();ctx.lineWidth=1.5;}ctx.fillStyle=color;ctx.fillText(p.name,pr.x,pr.y-size-6);ctx.fillText(String(Math.round(dist)),pr.x,pr.y+size+13);ctx.fillStyle=color;ctx.fillRect(pr.x-size,pr.y+size+3,size*2*clamp(p.hp/SHIPS[p.ship].hp,0,1),2)}
 if(rearView){
  ctx.save();
  ctx.lineWidth=4;
  ctx.strokeStyle='#050b15';
  ctx.fillStyle='#edfbff';
  ctx.strokeText(localizeHUD('VISTA POSTERIORE'),cx,cy);
  ctx.fillText(localizeHUD('VISTA POSTERIORE'),cx,cy);
  ctx.restore();
 }
 if(!me.dead&&!me.stopped){
  if(!rearView){
   const {state}=laserSightStatus(me,players,b,mapTime);
   drawLaserReticle(cx,cy,state);
  }
  if(mouseLocked()&&Math.hypot(...mouse)>aimRadius()*.075){
   ctx.beginPath();
   ctx.arc(cx+mouse[0],cy+mouse[1],4,0,Math.PI*2);
   ctx.fillStyle='#061019';
   ctx.fill();
   ctx.strokeStyle='#91dff4';
   ctx.lineWidth=1.5;
   ctx.stroke();
  }
 }
 if(target){const color=locked?CONTACT_COLORS.ready:me.lockRetained?'#ffad65':CONTACT_COLORS.enemy,manual=me.manualLockId===target.id?localizeHUD('MANUALE')+' · ':'';
  ctx.save();ctx.fillStyle=color;ctx.strokeStyle='#050b15';ctx.lineWidth=4;ctx.font='700 13px monospace';
  const label=manual+(me.lockRetained&&progress===0?localizeHUD('BERSAGLIO TRACCIATO')+' · '+target.name+(me.lockLostTime>0?' · '+Math.max(0,5-me.lockLostTime).toFixed(1)+'s':''):ready?localizeHUD('MISSILE READY')+' · '+target.name:locked?localizeHUD('LOCK')+' · '+target.name+' · '+Math.max(0,me.missileCd||0).toFixed(1)+'s':localizeHUD('LOCKING')+' · '+target.name+' '+Math.round(progress*100)+'%');
  ctx.strokeText(label,cx,cy+47);ctx.fillText(label,cx,cy+47);
  if(locked&&!lockVisible){ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(cx,cy,34,0,Math.PI*2);ctx.stroke();}
  ctx.restore();}drawNavigation(ctx,me,players,activeMap,w,h,touch,mapTime,radarBottom);if(hasCover(activeMap)&&me.wallContact){ctx.fillStyle='#ffb566';ctx.fillText(localizeHUD(activeMap==='carrier'?'CONTATTO SCAFO · CORREGGI ROTTA':'OSTACOLO · CORREGGI ROTTA'),w/2,90)}else if(activeMap==='space'&&(Math.hypot(me.pos[0],me.pos[2])>ARENA-70||Math.abs(me.pos[1])>SPACE_ALTITUDE-70)){ctx.fillStyle='#ffb566';ctx.fillText(localizeHUD('LIMITE ARENA · INVERTI ROTTA'),w/2,90)}if(hitFlash>0){ctx.strokeStyle=`rgba(255,87,64,${hitFlash*2.7})`;ctx.lineWidth=12;ctx.strokeRect(0,0,w,h)}}
// Actual incoming missile targets and projected hazard crossing time, not generic enemy proximity.
let hazardWarningAt=-Infinity;
function drawThreats(me,players,shots,hazards,v,active,mapTime){
 const el=$('threat-alert');
 if(!active){
  el.hidden=true;
  hazardWarningAt=-Infinity;
  sound.updateMissiles();
  return;
 }
 const incoming=sortedIncomingMissiles(shots,me.id,me.pos);
 const locking=players.filter(p=>p.id!==me.id&&!p.dead&&p.lockId===me.id&&p.lockTime>0&&contactState(me,p)!=='ally').sort((a,b)=>b.lockTime-a.lockTime);
 sound.updateMissiles(incoming.length>0,locking[0]?.lockTime,me.missileCd<=0?me.lockId:null,me.lockTime,incoming.length?length(sub(incoming[0].pos,me.pos)):Infinity);
 const nearby=hazards.map(h=>{const d=sub(h.pos,me.pos),rel=sub(h.vel,me.vel),t=clamp(-dot(d,rel)/(dot(rel,rel)||1),0,4.5),miss=length(add(d,mul(rel,t)));return {h,t,miss,dist:length(d)}}).sort((a,b)=>a.t-b.t);
 const danger=nearby.find(o=>o.dist<650&&o.miss<o.h.radius+SHIPS[me.ship].radius+15&&o.t<=3.2);
 const threat=incoming.length?'missile':locking.length?'lock':danger?'hazard':'';
 if(threat){
  const title=incoming.length?'MISSILE IN ARRIVO':locking.length?(locking[0].lockTime>=1?'AGGANCIO NEMICO':'AGGANCIO OSTILE IN CORSO'):danger.h.kind==='comet'?'COMETA IN ROTTA DI COLLISIONE':'METEORITE IN ROTTA DI COLLISIONE';
  const detail=incoming.length?Math.round(length(sub(incoming[0].pos,me.pos)))+' u · VIRA E USA IL BOOST':locking.length?Math.round(locking[0].lockTime*100)+'% · INTERROMPI LA LINEA DI MIRA':'Impatto stimato '+danger.t.toFixed(1)+' s · CAMBIA ROTTA';
  if(el.dataset.kind!==threat)el.dataset.kind=threat;
  const titleEl=$('threat-title'),detailEl=$('threat-detail');
  if(titleEl.textContent!==title)titleEl.textContent=title;
  if(detailEl.textContent!==detail)detailEl.textContent=detail;
  if(el.hidden)el.hidden=false;
  if(v&&threat!=='missile'){
   const {width:w,height:h}=v;
   ctx.save();
   ctx.strokeStyle=threat==='hazard'?'rgba(255,172,78,.30)':'rgba(255,66,79,.32)';
   ctx.lineWidth=6;
   ctx.strokeRect(3,3,w-6,h-6);
   ctx.restore();
  }
 }else el.hidden=true;
 if(threat!=='hazard')hazardWarningAt=-Infinity;
 else if(now-hazardWarningAt>=2){sound.play('hazard');hazardWarningAt=now}
 if(!v)return; // audio and threat state run independently of rendering
 const contacts=[];
 for(const p of players){
  if(p.id===me.id||p.dead||contactProjection(v,p.pos)||!mapLineClear(activeMap,v.eye,p.pos,mapTime))continue;
  const state=contactState(me,p);
  contacts.push({pos:p.pos,label:state==='threat'?(p.lockId===me.id&&p.lockTime>0?'LOCK':'CODA'):state==='ally'?'ALLEATO':'NEMICO',color:CONTACT_COLORS[state],contact:true,state,dist:length(sub(p.pos,me.pos))});
 }
 // Draw threats above ordinary contacts; hazards and inbound missiles keep their own markers.
 contacts.sort((a,b)=>(a.state==='threat'?1:0)-(b.state==='threat'?1:0)||b.dist-a.dist);
 const marks=[...contacts,...incoming.slice(0,3).map(s=>({pos:s.pos,label:'MISSILE',color:'#ff6876'})),...nearby.filter(o=>o.dist<750).map(o=>({pos:o.h.pos,label:o.h.kind==='comet'?'COMETA':'METEORITE',color:'#ffc17d'}))];
 for(const item of marks){
  const d=sub(item.pos,v.eye),p=v.project(item.pos),w=v.width,h=v.height,pad=touch?25:38;
  let x,y,dx=0,dy=0;
  const off=item.contact||!p||p.x<pad||p.x>w-pad||p.y<80||p.y>h-65;
  if(off){
   dx=dot(d,v.right);dy=-dot(d,v.up);
   if(Math.abs(dx)+Math.abs(dy)<.01)dy=1;
   const sx=Math.max(1,w/2-pad)/Math.max(Math.abs(dx),.001);
   const sy=Math.max(1,dy<0?h/2-80:h/2-65)/Math.max(Math.abs(dy),.001);
   const scale=Math.min(sx,sy);
   x=w/2+dx*scale;y=h/2+dy*scale;
  }else{x=p.x;y=p.y}
  ctx.save();
  ctx.strokeStyle=item.color;ctx.fillStyle=item.color;ctx.lineWidth=item.state==='threat'?2:1.5;
  ctx.shadowColor='#000';ctx.shadowBlur=3;
  ctx.save();ctx.translate(x,y);
  if(item.contact)ctx.rotate(Math.atan2(dy,dx)+Math.PI/2);
  ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(7,6);ctx.lineTo(-7,6);ctx.closePath();ctx.stroke();
  ctx.restore();
  ctx.font='bold 11px monospace';ctx.textAlign='center';
  const label=localizeHUD(item.label)+' '+Math.round(item.dist??length(sub(item.pos,me.pos)))+'u';
  const half=ctx.measureText(label).width/2+5;
  const lx=clamp(x,half,Math.max(half,w-half)),ly=clamp(y+20,90,h-45);
  ctx.fillText(label,lx,ly);ctx.restore();
 }
}

const pilotName=p=>p.name;
const teamLabel=team=>team==='blue'?'SQUADRA BLU':'SQUADRA ROSSA';
function groupedScoreRows(players,match,showPilotDetails=false){
 if(match?.mode!=='tdm')return scoreRows(players,showPilotDetails);
 return ['blue','red'].flatMap(team=>{
  const row=document.createElement('tr');row.className='team-heading';row.dataset.team=team;
  const cell=document.createElement('th');cell.colSpan=6;cell.textContent=teamLabel(team)+' · '+(match.teamKills?.[team]??0)+' KILL';row.append(cell);
  return [row,...scoreRows(players.filter(p=>p.team===team),showPilotDetails)];
 });
}
function scoreRows(players,showPilotDetails=false){
 return players.map((p,index)=>{
  const row=document.createElement('tr');
  if(p.id===myId)row.className='me';
  if(p.team)row.dataset.team=p.team;
  for(const [i,value] of [index+1,pilotName(p),p.kills??0,p.assists??0,p.deaths??0,pilotScore(p)].entries()){
   const cell=document.createElement('td');cell.textContent=value;
   if(i===1&&showPilotDetails){
    const shipName=Object.hasOwn(SHIPS,p.ship)?SHIPS[p.ship].name:null;
    if(shipName){const shipLabel=document.createElement('span');shipLabel.className='score-ship-name';shipLabel.textContent=' - '+shipName;cell.append(shipLabel);}
    if(p.bot){const botLabel=document.createElement('span');botLabel.className='score-bot-label';botLabel.textContent='BOT';cell.append(botLabel);}
   }
   if(i===5)cell.className='score-points';
   row.append(cell);
  }
  return row;
 });
}
function renderScoreHeader(panel,match){
 const teamMode=match?.mode==='tdm';
 panel.dataset.mode=teamMode?'tdm':'ffa';
 panel.dataset.winner=match?.winner??'';
 panel.querySelector('.score-mode').textContent=(teamMode?'TEAM DEATHMATCH':'FREE FOR ALL')+(match?.round?' / ROUND '+String(match.round).padStart(2,'0'):'');
 const banner=panel.querySelector('.duel-banner');banner.hidden=!teamMode;
 if(teamMode)for(const team of ['blue','red'])banner.querySelector('[data-score-team="'+team+'"]').textContent=match.teamKills?.[team]??0;
}
function renderLiveScore(){
 const signature=JSON.stringify([liveMatch?.mode,liveMatch?.round,liveMatch?.teamKills,scoreboardRows.map(p=>[p.id,p.name,p.ship,p.bot,p.team,p.kills,p.assists,p.deaths])]);
 if(signature===liveScoreSignature)return;
 liveScoreSignature=signature;
 renderScoreHeader($('live-scoreboard'),liveMatch);
 $('live-standings').replaceChildren(...groupedScoreRows(scoreboardRows,liveMatch,true));
}
function setScoreboardHeld(held){
 const panel=$('live-scoreboard');
 panel.hidden=mode==='free'||!held||!$('match-results').hidden;
 if(!panel.hidden)renderLiveScore();
}
function updateScores(players){
 if(mode==='free')return;
 scoreboardRows=rankPilots(players);
 const top=scoreboardRows.slice(0,5);
 const signature=JSON.stringify(top.map(p=>[p.id,p.name,p.bot,p.team,p.kills,p.assists,p.deaths]));
 if(signature!==scoreSignature){
  scoreSignature=signature;
  $('scores').replaceChildren(...top.map((p,index)=>{
   const div=document.createElement('div'),name=document.createElement('span'),score=document.createElement('b');
   name.textContent=(index+1)+'. '+pilotName(p);
   score.textContent=pilotScore(p);score.title=(p.kills??0)+' K / '+(p.assists??0)+' A / '+(p.deaths??0)+' D';
   div.className=p.id===myId?'me':'';if(p.team)div.dataset.team=p.team;div.append(name,score);return div;
  }));
 }
 if(!$('live-scoreboard').hidden)renderLiveScore();
}
const matchClock=$('match-clock'),matchTime=$('match-time'),matchResults=$('match-results'),matchNext=$('match-next');

function onMatchUpdate(previous,next){
  if(!next||(previous?.phase===next.phase&&previous?.round===next.round))return false;
  if(previous||next.phase==='intermission'){
    resetStopUI();
    clearFlightInput();
    localInput=neutral();
    chargeState=null;
    hitMarkerAt=laserFiredAt=-Infinity;
    damageFloats=[];
    hitFlash=0;
    fx=[];combatVfx=[];
    feed=[];clearKillNotice();
  }
  shipPresentation.reset();localLasers.reset();
  $('touch').hidden=!touch||next.phase==='intermission';
  return true;
}

function updateMatchUI(match){
  liveMatch=match;
  const teamHud=$('team-score');teamHud.hidden=match?.mode!=='tdm'||match.phase==='intermission';
  if(!teamHud.hidden){$('blue-score').textContent=match.teamKills.blue;$('red-score').textContent=match.teamKills.red;const mine=scoreboardRows.find(p=>p.id===myId)?.team;$('your-team').textContent=mine?teamLabel(mine):'';$('your-team').dataset.team=mine||'';}
  if(!$('live-scoreboard').hidden)renderLiveScore();
  const intermission=match?.phase==='intermission';
  matchClock.hidden=!match||intermission;
  if(!intermission){
    matchResults.hidden=true;
    if(match){
      const seconds=Math.ceil(match.remainingMs/1000);
      matchTime.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    }
    return;
  }
  setScoreboardHeld(false);keys.delete('Tab');
  if(matchResults.hidden||matchResults.dataset.round!==String(match.round)){
    renderScoreHeader(matchResults,match);
    const rows=groupedScoreRows(rankPilots(match.standings),match);
    $('match-title').textContent=match.mode==='tdm'?(match.winner==='draw'?'PAREGGIO':teamLabel(match.winner)+' VINCE'):'Classifica finale';
    const standings=$('match-standings');
    standings.replaceChildren(...rows);
    standings.parentElement.parentElement.scrollTop=0;
    matchResults.dataset.round=match.round;
    matchResults.hidden=false;
  }
  matchNext.textContent=Math.ceil(match.remainingMs/1000)+' s';
}

function setTouchStatus(action,text,state=''){
 const button=touchButtons.get(action);
 if(button.lastElementChild.textContent!==text)button.lastElementChild.textContent=text;
 if(button.dataset.state!==state)button.dataset.state=state;
}

const combatSkillReady=p=>skillUnlocked(p,mode==='practice'||mode==='online');
const skillProgress=p=>Math.min(SKILL_UNLOCK_KILLS,p.kills??0)+'/'+SKILL_UNLOCK_KILLS+' KILLS';
function updateTouchUI(p,ship,mapTime){
 $('touch-hp').textContent=Math.round(p.hp);
 $('touch-shield').textContent=Math.round(p.shield);
 const seconds=remaining=>Math.ceil(remaining)+' s';
 if(p.dead){
  for(const action of touchButtons.keys())setTouchStatus(action,'INATTIVO');
  return;
 }
 setTouchStatus('rearView','');
 setTouchStatus('changeLock',p.lockId?'F':'AUTO',p.manualLockId?'active':'');
 const barrier=barrierActive(p,mapTime);
 touchButtons.get('skill').firstElementChild.textContent=p.ship==='interceptor'?'STEALTH · 3':hasBarrierSkill(p.ship)?'ENERGY BARRIER · 3':'MISSILE STORM · 3';
 setTouchStatus('skill',typeof p.skillCd!=='number'?'OFFLINE':!combatSkillReady(p)?skillProgress(p):isStealthed(p)?seconds(Math.max(0,p.stealthUntil-mapTime)):barrier?seconds(Math.max(0,p.barrierUntil-mapTime)):p.skillCd>0?seconds(p.skillCd):'READY',!combatSkillReady(p)?'charging':isStealthed(p)||barrier?'active':p.skillCd>0?'charging':'');
 for(const [action,value,max,cooldown,effect,restored] of [
  ['repairHp',p.hp,ship.hp,p.hpCd,p.hpFx,'RIPARATO'],
  ['repairShield',p.shield,ship.shield,p.shieldCd,p.shieldFx,'RICARICATO']
 ]){
  if(effect>0)setTouchStatus(action,restored,'active');
  else if(cooldown>0)setTouchStatus(action,seconds(cooldown),'charging');
  else setTouchStatus(action,value>=max?'PIENO':'PRONTO');
 }
 if(isRolling(p))setTouchStatus('evasiveRoll','ATTIVA','active');
 else if(p.rollCd>0)setTouchStatus('evasiveRoll',seconds(p.rollCd),'charging');
 else setTouchStatus('evasiveRoll','PRONTA');
 const effectTime=performance.now()/1000;
 const recentHit=effectTime-hitMarkerAt<.6;
 if(recentHit&&hitMarkerMissile)setTouchStatus('missile','COLPITO','active');
 else if(p.missileCd>0)setTouchStatus('missile',seconds(p.missileCd),'charging');
 else if(p.lockTime>=1)setTouchStatus('missile','AGGANCIATO','locked');
 else if(p.lockRetained&&p.lockTime===0)setTouchStatus('missile',localizeHUD('BERSAGLIO TRACCIATO'),'charging');
 else if(p.lockId)setTouchStatus('missile','MIRA '+Math.round(p.lockTime*100)+'%','charging');
 else setTouchStatus('missile','MIRA');
 if(p.boostOverheat>0)setTouchStatus('boost','CALDO '+seconds(p.boostOverheat),'charging');
 else setTouchStatus('boost',p.chaoz?'∞':Math.round(p.energy)+'%',p.boosting?'active':'');
 const hit=recentHit&&!hitMarkerMissile;
 const firing=effectTime-laserFiredAt<.25;
 setTouchStatus('fire',hit?'COLPITO':firing?'FUOCO':'PRONTO',hit||firing?'active':'');
 if(p.stopped)for(const action of ['fire','missile','evasiveRoll','skill'])if(action!=='skill'||!isStealthed(p))setTouchStatus(action,'BLOCCATO');
}

let uiAt=0;function updateUI(p,ps,mapTime){const s=flightStats(p);if(p.dead)resetStopUI();gameEl.classList.toggle('stopped-flight',!!p.stopped&&!p.dead);$('stop-toggle').disabled=$('touch-stop').disabled=!!p.dead;for(const id of ['stop-toggle','touch-stop'])$(id).setAttribute('aria-pressed',String(!!p.stopped&&!p.dead));$('stop-toggle').textContent=p.stopped?'K · RIPARTI':'K · STOP';$('touch-stop').querySelector('span').textContent=p.stopped?'RIPARTI':'STOP';if(touch)updateTouchUI(p,s,mapTime);chargeAudio(p,s);const [minAlt,maxAlt]=altitudeLimits(activeMap,p.pos,s.radius,mapTime);$('alt-current').textContent=(p.pos[1]>=0?'+':'')+Math.round(p.pos[1])+' u';$('alt-min').textContent=Math.ceil(minAlt);$('alt-max').textContent=Math.floor(maxAlt);const altRatio=clamp((p.pos[1]-minAlt)/Math.max(1,maxAlt-minAlt),0,1);$('alt-pointer').style.bottom=(altRatio*100)+'%';$('alt-gauge').classList.toggle('alt-warning',altRatio<.08||altRatio>.92);$('map-status').textContent=(activeMap==='carrier'?zoneName(p.pos):activeMap==='arctic'?arcticZone(p.pos):activeMap==='jungle'?jungleZone(p.pos):activeMap==='egypt'?egyptZone(p.pos):activeMap==='inferno'?infernoZone(p.pos):MAPS[activeMap].name).toUpperCase();for(const [id,ring,value,max] of [['hp','hp-ring',p.hp,s.hp],['shield','shield-ring',p.shield,s.shield],['energy','boost-ring',p.energy,100],['speed','speed-ring',length(p.vel),s.boost*(hasAtmosphericFlight(activeMap)?1+DIVE_GAIN:1)]]){$(id).textContent=id==='energy'&&p.chaoz?'∞':Math.round(value);$(ring).setAttribute('stroke-dasharray',clamp(value/max*100,0,100).toFixed(2)+' 100')}const stealth=isStealthed(p),isViper=p.ship==='interceptor',barrier=barrierActive(p,mapTime),barrierShip=hasBarrierSkill(p.ship);$('skill-name').textContent=isViper?'STEALTH':barrierShip?'BARRIER':'SKILL';$('skill-help').textContent=localizeHUD(!combatSkillReady(p)?'Abilità bloccata: 5 eliminazioni personali':isViper?'Stealth · 12s · 3 per disattivare · 40s':barrierShip?'Energy Barrier · 3s di invulnerabilità · 45s':'Missile Storm · 18 missili multi-rack senza aggancio · 30s');$('skill-cooldown').textContent=typeof p.skillCd!=='number'?'OFFLINE':p.dead?'—':!combatSkillReady(p)?skillProgress(p):stealth?Math.ceil(Math.max(0,p.stealthUntil-mapTime))+'s':barrier?Math.ceil(Math.max(0,p.barrierUntil-mapTime))+'s':p.stopped?'—':p.skillCd>0?Math.ceil(p.skillCd)+'s':'READY';$('skill-cooldown').parentElement.classList.toggle('skill-charging',!combatSkillReady(p)||p.skillCd>0);$('skill-cooldown').parentElement.classList.toggle('stealth-active',stealth);$('skill-cooldown').parentElement.classList.toggle('barrier-active',barrier);const supported=typeof p.hpCd==='number'&&typeof p.shieldCd==='number';$('hp-cooldown').textContent=!supported?'OFFLINE':p.hpCd>0?Math.ceil(p.hpCd)+'s':p.hp>=s.hp?'FULL':'READY';$('shield-cooldown').textContent=!supported?'OFFLINE':p.shieldCd>0?Math.ceil(p.shieldCd)+'s':p.shield>=s.shield?'FULL':'READY';$('cockpit').classList.toggle('boost-active',p.boosting===true);const hot=p.boostOverheat>0&&!p.dead;$('cockpit').classList.toggle('boost-overheat',hot);$('overheat-alert').hidden=!hot;$('overheat-count').textContent=hot?p.boostOverheat.toFixed(1)+' s':'';$('boost-state').textContent=p.dead?'MOTORI SPENTI':p.stopped?(length(p.vel)>.5?'STOPPING':'STOPPED'):hot?'OVERHEAT '+p.boostOverheat.toFixed(1)+'s':p.boosting?'AFTERBURNER':length(p.vel)<=s.minSpeed+.5?'MIN SPEED':'CRUISE';$('roll-cooldown').textContent=isRolling(p)?'ATTIVA':p.rollCd>0?p.rollCd.toFixed(1)+'s':'PRONTA';$('missile').textContent=p.missileCd>0?p.missileCd.toFixed(1)+'s':typeof p.lockTime!=='number'?'READY':p.lockTime>=1?'LOCKED':p.lockId?'LOCK '+Math.round(p.lockTime*100)+'%':'NO LOCK';$('death').hidden=!p.dead;$('respawn').textContent='Respawn tra '+Math.ceil(p.dead)+' s';updateScores(mode==='online'&&remote?.roster?remote.roster:ps);const visibleFeed=visibleCombatFeed(feed,now),fSig=JSON.stringify(visibleFeed);if(fSig!==feedSignature){feedSignature=fSig;$('feed').replaceChildren(...visibleFeed.map(e=>createFeedRow(document,e)))}}
function showTutorial(v){$('tutorial-complete').hidden=!v.done;$('tutorial-guide').hidden=v.done;if(v.done){resetStopUI();clearFlightInput();if(mouseLocked())document.exitPointerLock();$('touch').hidden=true;$('complete-hangar').focus();}else $('touch').hidden=!touch;const step=v.done?'MISSIONE COMPLETATA':'TUTORIAL · '+(v.phase+1)+' / '+v.total;for(const [id,value] of [['tutorial-step',step],['tutorial-title',v.title],['tutorial-text',v.text]])if($(id).textContent!==value)$(id).textContent=value;const width=Math.round(v.progress*100)+'%';if($('tutorial-progress').style.width!==width)$('tutorial-progress').style.width=width;$('tutorial-actions').hidden=false;$('tutorial-retry').textContent=v.done?'RICOMINCIA':'RIPETI FASE';}
$('tutorial').onclick=()=>requestFlight(startTutorial);
function startTutorial(){resumeAudio();world=makeWorld();myId='local';spawn(world,myId,$('pilot').value,ship,false,preview.livery,world.players.size,preview.missileLivery);launch('tutorial');tutorial=createTutorial(world,myId,showTutorial,{touch});localRevision=tutorial.revision}
$('tutorial-retry').onclick=()=>{if(tutorial){tutorial.retry();localState=null;acc=0;fx=[];combatVfx=[];clearFlightInput()}};
$('tutorial-finish').onclick=()=>leave();
$('complete-hangar').onclick=()=>leave();
$('complete-retry').onclick=()=>{resetStopUI();$('tutorial-retry').click();};
function quality(v){qualityMode=v;renderScale=1;slowWindows=fastWindows=0;renderer.setScale?.(1);renderer.setQuality?.(v==='low'||(v==='auto'&&renderer.fallback)?.7:1)}
$('quality').onchange=()=>quality($('quality').value);quality('auto');
const frameLimiter=createFrameLimiter();
const fpsLimit=$('fps-limit');fpsLimit.value='0';
let benchmarkCpu=0;
fpsLimit.onchange=()=>{frameLimiter.setLimit(fpsLimit.value);frameWindow=frameCount=slowWindows=fastWindows=0;benchmarkCpu=0;localBenchmark?.reset();};
function performanceTick(t,adapt){if(!frameWindow)frameWindow=t;frameCount++;const elapsed=t-frameWindow;if(elapsed<1200)return;const fps=Math.round(frameCount*1000/elapsed);$('fps').textContent=fps+' FPS';frameCount=0;frameWindow=t;if(qualityMode!=='auto'||!adapt)return;if(fps<42){slowWindows++;fastWindows=0}else if(fps>=56){fastWindows++;slowWindows=0}else{slowWindows=fastWindows=0}if(slowWindows>=2){renderScale=Math.max(.55,renderScale*.85);renderer.setScale?.(renderScale);slowWindows=0}else if(fastWindows>=4&&renderScale<1){renderScale=Math.min(1,renderScale+.1);renderer.setScale?.(renderScale);fastWindows=0}}
document.addEventListener('visibilitychange',()=>{
 last=0;frameWindow=0;frameCount=0;frameLimiter.reset();benchmarkCpu=0;acc=0;shipPresentation.reset();localLasers.reset();clearFlightInput();
 if(document.hidden){
  sound.updateEngine(false);
  sound.updateMissiles();
 }
});

const localBenchmark=attachLocalBenchmark();
function frame(t){
  const benchmarkStart=localBenchmark?.enabled?performance.now():0;
  sound.tick(soundtrackMap());
  now=t/1000;
  const dt=last?Math.min((t-last)/1000,.15):.016;
  last=t;
  advanceLaunch(t);
  if(launchSequence?.phase==='prepare'){frameLimiter.reset();benchmarkCpu=0;localBenchmark?.pause();requestAnimationFrame(frame);return;}
  const rotationBlocked=!rotateScreen.hidden;
  if(rotationBlocked&&mode!=='online'){
    frameLimiter.reset();benchmarkCpu=0;localBenchmark?.pause();requestAnimationFrame(frame);
    return;
  }
  let me=preview,ps=[preview],shots=[],hazards=[],match,mapTime=0;
  if(flying()){
    const frozen=(mode==='online'?remote?.match:world.match)?.phase==='intermission';
    localInput=frozen||rotationBlocked||launchSequence?neutral():readInput(dt);
    if(mode==='practice'||mode==='tutorial'||mode==='free'){
      const matchNow=performance.now();
      let remaining=Math.min(.15-acc,dt);
      let ticks=0;
      while(acc+remaining>=TICK&&ticks++<3){
        const elapsed=TICK-acc;
        const tickInput=blendSteering(localTickInput,localInput,acc,elapsed);
        remaining=Math.max(0,remaining-elapsed);
        acc=0;
        if(tutorial){
          tutorial.tick(actionInput(tickInput),TICK);
          if(tutorial.revision!==localRevision){
            resetStopUI();
            localRevision=tutorial.revision;
            shipPresentation.reset();
            clearFlightInput();
          }
        }else if(mode==='free'){
          setInput(world,world.players.get(myId),actionInput(tickInput));
          step(world,TICK);
        }else{
          if(world.match.phase==='playing')setInput(world,world.players.get(myId),actionInput(tickInput));
          stepMatch(world,matchNow);
        }
        const next=world.match?matchSnapshot(world,matchNow):snapshot(world);
        if(onMatchUpdate(localState?.match,next.match))remaining=0;
        events(next.events,next.players,localState?.shots||[]);
        localState=next;
        shipPresentation.capture(next);
      }
      localTickInput=blendSteering(localTickInput,localInput,acc,remaining);
      acc+=remaining;
      if(!localState)localState=world.match?matchSnapshot(world,matchNow):snapshot(world);
      const state=localState;
      shipPresentation.capture(state);
      match=state.match;
      const p=state.players.find(p=>p.id===myId);
      if(p&&(p.dead||pendingStop===p.stopped))pendingStop=null;
      const part=tutorial?.done||match?.phase==='intermission'?0:Math.min(acc,TICK);
      mapTime=state.time+part;
      const presentationFrozen=!!tutorial?.done||match?.phase==='intermission';
      shipPresentation.beginFrame(state.time,part,dt,TICK,presentationFrozen);
      if(p){
        me={...p,pos:[...p.pos],vel:[...p.vel],rollCd:remainingRollCooldown(p,part)};
        if(p.dead)me=predictWreck(me,part,state.time);
        else if(part>0)drive(me,localTickInput,part,state.time);
        ps=state.players.map(x=>{
          if(x.id===myId)return me;
          if(x.dead)return predictWreck(x,part,state.time);
          const projected={...x,pos:moveShipOnMap(x,x.pos,x.vel,part,state.time).pos};
          return presentationFrozen?projected:shipPresentation.present(x,projected,dt,(p,from,to)=>mapLineClear(p.map,from,to,mapTime));
        });
        shots=state.shots.map(x=>projectShot(x,part,(from,to)=>mapWallHit(activeMap,from,to,state.time,mapTime)));
        hazards=(state.hazards||[]).map(x=>({...x,pos:add(x.pos,mul(x.vel,part))}));
      }
    }else{
      match=remote?.match;
      sendTimer+=dt;
      inputDt+=dt;
      inputSum[0]+=localInput.yaw*dt;
      inputSum[1]+=localInput.pitch*dt;
      inputSum[2]+=localInput.bank*dt;
      if(sendTimer>=.05&&ws?.readyState===WebSocket.OPEN){
        sendTimer=0;
        const outgoing=frozen||rotationBlocked||launchSequence?localInput:{...actionInput(localInput),yaw:inputSum[0]/(inputDt||1),pitch:inputSum[1]/(inputDt||1),bank:inputSum[2]/(inputDt||1)};
        inputSum=[0,0,0];
        inputDt=0;
        ws.send(JSON.stringify({type:'input',seq:++seq,input:outgoing}));
      }
      if(pred&&remote){
        const age=frozen?0:clamp((performance.now()-received)/1000,0,.15);
        mapTime=remote.time+age;
        shipPresentation.capture(remote);
        shipPresentation.beginFrame(remote.time,age,dt,TICK*2,frozen);
        if(!frozen&&!pred.dead){
          if(pendingStop!==null){pred.stopped=pendingStop;if(pred.stopped){pred.lockId=null;pred.lockTime=0;pred.lockRetained=false;pred.lockLostTime=0;pred.manualLockId=null;}}
          // Ignore ordinary snapshot lag during a commanded transition. Correct
          // only sustained discrepancies, through angular velocity, not position.
          if(Math.abs(pred.bankError||0)>.12&&Math.abs(pred.bankRate||0)<.08){
            const correction=clamp(pred.bankError*1.6,-.5,.5)*(1-Math.exp(-dt*4));
            pred.bankRate=(pred.bankRate||0)+correction;
          }
          const k=1-Math.exp(-dt*7);
          // Decay rotation and position corrections over the rendered frames.
          if(pred.attitudeCorrection){
            const [yaw,pitch]=pred.attitudeCorrection;
            pred.yaw+=yaw*k;
            pred.pitch=wrapAngle(pred.pitch+pitch*k);
            pred.attitudeCorrection=mul(pred.attitudeCorrection,1-k);
          }
          drive(pred,localInput,dt,Math.max(0,mapTime-dt));
          if(pred.correction){
            const delta=mul(pred.correction,k);
            const dest=add(pred.pos,delta);
            if(mapLineClear(pred.map,pred.pos,dest,mapTime))pred.pos=moveShipOnMap(pred,pred.pos,mul(delta,1/Math.max(dt,.001)),dt,mapTime).pos;
            pred.correction=mul(pred.correction,1-k);
          }
          if(pred.velCorrection&&!pred.wallContact&&!pred.wallReleaseTime&&!pred.stopped){
            pred.vel=add(pred.vel,mul(pred.velCorrection,k));
            pred.velCorrection=mul(pred.velCorrection,1-k);
          }
        }
        me=pred.dead?predictWreck(pred,age,remote.time):pred;
        ps=remote.players.map(p=>{
          const rollCd=remainingRollCooldown(p,age);
          if(p.id===myId){me.rollCd=rollCd;return me}
          if(p.dead)return predictWreck(p,age,remote.time);
          const projected={...p,rollCd,pos:moveShipOnMap(p,p.pos,p.vel,age,remote.time).pos};
          return frozen?projected:shipPresentation.present(p,projected,dt,(ship,from,to)=>mapLineClear(ship.map,from,to,mapTime));
        });
        shots=remote.shots.map(s=>projectShot(s,age,(from,to)=>mapWallHit(activeMap,from,to,remote.time,mapTime)));
        hazards=(remote.hazards||[]).map(x=>({...x,pos:add(x.pos,mul(x.vel,age))}));
      }
    }
  }else{
    preview.roll=0;
    preview.yaw=hangarSceneYaw(now,reducedMotion.matches);
    preview.pitch=0;
  }
  const engineShip=flightStats(me),activeFlight=flying()&&!rotationBlocked&&me.id===myId&&!me.dead&&match?.phase!=='intermission';
  if(activeChaoz&&activeFlight&&!launchSequence){
    // Do not display the server copy of local bolts as well as the predicted copy.
    // Other pilots and all missiles continue using authoritative snapshots.
    const visual=localLasers.frame(me,!!localInput.fire,dt,mapTime,(from,to,start,end)=>mapWallHit(activeMap,from,to,start,end),ps);
    shots=shots.filter(s=>s.missile||s.owner!==myId).concat(visual);
  }else localLasers.reset();
  sound.updateEngine(activeFlight,me.boosting===true&&!(me.boostOverheat>0),length(me.vel||[0,0,0]),engineShip.speed,engineShip.boost);
  // Keep the invisible overload timers even under heavy explosion load.
  // Both renderers attach the electrical geometry to the owner's hull.
  retainCombatParticles(fx,ps);
  fx=advanceParticles(fx,dt,activeMap,true);
  if(combatVfx.length)advanceCombatVisuals(combatVfx,dt,ps.filter(p=>!isCloaked(p)),laserMuzzleOrigins);
  let feedWrite=0;for(const e of feed)if(now-e.t<FEED_TTL)feed[feedWrite++]=e;
  feed.length=feedWrite;if(feedWrite>FEED_CAP)feed.splice(0,feedWrite-FEED_CAP);
  refreshKillNotice();
  hitFlash=Math.max(0,hitFlash-dt);
  const orbitActive=activeFlight&&!!me.stopped&&isStopped()&&!touch&&!completed();
  if(orbitActive!==stoppedCamera){stoppedCamera=orbitActive;if(!orbitActive)resetStoppedOrbit();refreshFlightHelp();}
  const rearView=activeFlight&&!stoppedCamera&&(keys.has('KeyR')||touchPresses.has('rearView'));
  const orbit=mode==='lobby'?hangarOrbit.frame(canvas):null;
  const approach=launchSequence?.phase==='approach'?launchVisual('approach',t-launchSequence.at,launchSequence.reduced).orbit:0;
  if(launchSequence?.preparing){frameLimiter.reset();benchmarkCpu=0;localBenchmark?.pause();requestAnimationFrame(frame);return;}
  // Cap presentation only: all physics, input, network, audio and effects above
  // still run on every original animation callback. Never feed render dt into physics.
  const renderDt=frameLimiter.sample(t,dt);
  let v=null;
  if(renderDt!==null){
   performanceTick(t,flying());
   v=renderer.render(me,ps,shots,now,renderDt,combatVfx.length?fx.concat(combatVfx):fx,activeMap,hazards,orbit?launchOrbit(orbit,approach):null,mapTime,rearView,stoppedCamera?stoppedOrbit:null);
   if(launchSequence?.phase==='wait'&&flying()&&me.id===myId&&!rotationBlocked)advanceLaunch(t,true);
  }
  const contacts=ps.filter(p=>p.id===me.id||!isCloaked(p));
  if(v)drawHud(me,contacts,v,mapTime,rearView);
  drawThreats(me,contacts,shots,hazards,v,activeFlight,mapTime);
  if(flying()&&me.id===myId){
    if(v)drawDamageFloats(v,mapTime);
    if(now-uiAt>.10){
      uiAt=now;
      updateUI(me,ps,mapTime);
      updateMatchUI(match);
    }
  }
  if(localBenchmark?.enabled){
   if(activeFlight&&!launchSequence&&!document.hidden){
    benchmarkCpu+=performance.now()-benchmarkStart;
    if(v){
     localBenchmark.record(t,{map:activeMap,mode,chaoz:activeChaoz,quality:qualityMode,fpsLimit:frameLimiter.limit,renderer:renderer.fallback?'canvas':'webgl',cpuMs:benchmarkCpu,draws:v.stats?.draws,triangles:v.stats?.triangles,meshBytes:v.stats?.meshBytes,originalMeshBytes:v.stats?.originalMeshBytes,indexedMeshCount:v.stats?.indexedMeshCount,heapBytes:performance.memory?.usedJSHeapSize,renderScale});
     benchmarkCpu=0;
    }
   }else{benchmarkCpu=0;localBenchmark.pause();}
  }
  requestAnimationFrame(frame);
}
syncOrientation();
$('boot-status').textContent='PREPARAZIONE OPEN SPACE / LEVIATHAN';
const initialPreparation=await preparation.run([...mapTasks('space'),...mapTasks('carrier')],progress=>reportProgress('boot',progress));
if(!renderer.fallback){const modelsReady=await renderer.loadSpecialShips();modelStatus.textContent=modelsReady?'Modelli 3D · Concept Edition':'Alcuni modelli usano la geometria di riserva';}
if(initialPreparation.degraded)note('Caricamento completato con '+initialPreparation.degraded+' risorse di riserva.');
requestAnimationFrame(frame);
