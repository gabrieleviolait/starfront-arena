import {preferredAudioURL,decodePreferredAudio} from './asset-formats.js?v=overdrive1';
import {createCombatSamples,COMBAT_SOUND_LIMITS} from './combat-audio.js?v=2';
// Procedural audio with locally bundled soundtracks and missile launch sample (see asset credits).
export function engineTarget(active,boosting,speed,cruise,boostMax){
 const ratio=Math.max(0,Math.min(1,(Number(speed)||0)/(boostMax||1)));
 const thrust=Math.max(0,Math.min(1,(Number(speed)||0)/(cruise||1)));
 return {
  gain:active?(boosting?.004:.006+.009*thrust):0,
  pitch:55+15*thrust,
  windGain:active&&boosting?.12+.06*ratio:0,
  windCutoff:900+700*ratio
 };
}
// Original cockpit warning patterns, inspired by RWR / arcade avionics.
// All timing is seconds; no recordings or game audio assets are used.
export function cockpitWarning(kind,progress=0,beat=0,distance=Infinity){
 const p=Math.max(0,Math.min(1,Number(progress)||0));
 const tone=(from,to,duration,amplitude,delay=0)=>({from,to,duration,amplitude,delay});
 switch(kind){
 case 'locking':
  return {interval:.82-.37*p,tones:[tone(470+80*p,470+80*p,.13,.14)]};
 case 'locked':
  return {interval:.43,tones:[tone(790,790,.22,.21),tone(790,790,.085,.16,.29)]};
 case 'incoming':{
  const urgency=Number.isFinite(distance)?1-Math.max(0,Math.min(1,(distance-22)/230)):0;
  // Stable lock-family carrier with a distinctly audible second harmonic.
  // A shallow, fast keyed emphasis signals launch without a siren sweep
  // or silent gaps; proximity only increases urgency, not musical pitch.
  return {interval:Infinity,tones:[],continuous:{frequency:790,amplitude:.36+.07*urgency,flutter:4.8+2.7*urgency,depth:.20+.06*urgency}};
 }
 default:return {interval:Infinity,tones:[]};
 }
}
// Short ejector thump followed by a rising ignition and a receding rocket hiss.
export function missileLaunchPattern(count=2){
 const n=Math.max(1,Math.min(18,Math.round(Number(count)||2)));
 const pulses=Array.from({length:n},(_,i)=>({delay:i*(n>6?.014:n>2?.022:.072),amplitude:n===1?1:n>6?.43*6/n:n>2?.43:.76}));
 return {pulses,tailDelay:.045,tailDuration:.48};
}
const AUDIO_ASSETS=new URL('./assets/audio/',import.meta.url);
export const MISSILE_SAMPLE_URL=new URL('missile-blast-2.mp3',AUDIO_ASSETS);
const SOUNDTRACKS=new Map([
 ['space',['freesound_community-space-traveller-62973.mp3']],
 ['carrier',['the_mountain-sci-fi-inspiring-158082.mp3','the_mountain-sci-fi-512284.mp3']],
 ['city',['yevhenastafiev-futuristic-sci-fi-music-639260.mp3','leberch-sci-fi-documentary-262608.mp3']],
 ['arctic',['kulakovka-sci-fi-281087.mp3']],
 ['jungle',['souravdasix0ii-jungle-hunt-606976.mp3']],
 ['egypt',['sonican-electronic-world-music-arabian-house-540142.mp3']],
 ['inferno',['leberch-sci-fi-documentary-262608.mp3']],
 ['special-chaoz',['paragonx9-chaoz-lyth3ro.mp3','avizura-chaoz-mirage.mp3','paragonx9-chaoz-fantasy.mp3']]
]);
export function createMissileSample(ac,bus,request=fetch){
 let buffer=null,pending=null;
 const live=new Set();
 function preload(){
  pending??=Promise.resolve().then(()=>decodePreferredAudio(ac,MISSILE_SAMPLE_URL,request)).then(decoded=>{buffer=decoded;return true;}).catch(()=>false);
  return pending;
 }
 function play(t,level,count){
  if(!buffer)return false;
  // A single recording per salvo avoids doubling the same transient.
  if(live.size>=8)return true;
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=buffer;gain.gain.value=(count===1?.72:.90)*Math.max(0,Math.min(1,level));
  source.connect(gain);gain.connect(bus);live.add(source);
  source.onended=()=>{live.delete(source);source.disconnect();gain.disconnect();};
  source.start(t);return true;
 }
 return {preload,play};
}
export function createAudio(initialMap){
 let ac,master,fx,music,musicDuck,score,noise,engine,missileSample,combatSamples,enabled=false,audioRequest=0,next=0,beat=0,voices=0;
 let soundtrack,playlist=SOUNDTRACKS.get(initialMap),trackIndex=0,trackPlaying=false,trackFailed=false,trackRequest=0;
 let soundtrackOverride=null, currentSoundtrackMap=initialMap;
 const originalAudio=new Set(),failedTracks=new Set();
 const trackURL=name=>{const original=new URL(name,AUDIO_ASSETS).href;return originalAudio.has(original)?original:preferredAudioURL(original,soundtrack);};
 let threat=null,nextThreat=0,incomingBeat=0,lockTarget=null,lockConfirmed=false,nextLock=0,alarmVoices=0;
 const alarms=new Set();
 let inboundAlarm=null;
 const levels={fx:.65,music:.24},last=new Map();
 function init(){
  if(ac)return;
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)throw Error('Web Audio non disponibile');
  ac=new C();
  master=ac.createGain();master.gain.value=0;
  const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=8;
  master.connect(limiter);limiter.connect(ac.destination);
  fx=ac.createGain();fx.gain.value=levels.fx;fx.connect(master);
  missileSample=createMissileSample(ac,fx);missileSample.preload();
  combatSamples=createCombatSamples(ac,fx);
  // Prepare the short original samples before combat, not on the first hit.
  if(ac.sampleRate>=8000)combatSamples.preload();
  music=ac.createGain();music.gain.value=levels.music;
  musicDuck=ac.createGain();musicDuck.gain.value=1;
  music.connect(musicDuck);musicDuck.connect(master);
  score=ac.createGain();score.connect(music);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  initEngine();
 }
 function initEngine(){
 const gain=ac.createGain(),whine=ac.createOscillator(),hum=ac.createOscillator(),w=ac.createGain(),h=ac.createGain();
 gain.gain.value=0;
 whine.type='sine';whine.frequency.value=120;hum.type='sine';hum.frequency.value=55;
 w.gain.value=.13;h.gain.value=.65;
 whine.connect(w);w.connect(gain);hum.connect(h);h.connect(gain);gain.connect(fx);
 whine.start();hum.start();

 const wind=ac.createBufferSource(),highpass=ac.createBiquadFilter(),windFilter=ac.createBiquadFilter(),windGain=ac.createGain();
 wind.buffer=noise;wind.loop=true;
 highpass.type='highpass';highpass.frequency.value=180;highpass.Q.value=.5;
 windFilter.type='lowpass';windFilter.frequency.value=900;windFilter.Q.value=.5;
 windGain.gain.value=0;
 wind.connect(highpass);highpass.connect(windFilter);windFilter.connect(windGain);windGain.connect(fx);
 wind.start();
 engine={gain,whine,hum,windFilter,windGain};
 }
 function audible(){return enabled&&ac?.state==='running'&&!document.hidden}
 function updateEngine(active,boosting,speed,cruise,boostMax){
 if(!engine)return;
 const on=active&&audible(),boost=on&&boosting===true,t=ac.currentTime;
 const target=engineTarget(on,boost,speed,cruise,boostMax);
 engine.gain.gain.setTargetAtTime(target.gain,t,.18);
 engine.whine.frequency.setTargetAtTime(target.pitch*1.5,t,.18);
 engine.hum.frequency.setTargetAtTime(target.pitch*.5,t,.20);
 engine.windGain.gain.setTargetAtTime(target.windGain,t,boost?.12:.17);
 engine.windFilter.frequency.setTargetAtTime(target.windCutoff,t,.18);
 }
 function volume(kind,value){levels[kind]=Math.max(0,Math.min(1,Number(value)||0));if(ac)(kind==='fx'?fx:music).gain.setTargetAtTime(levels[kind],ac.currentTime,.04)}
 function pauseSoundtrack(){
  if(!trackPlaying)return;
  trackPlaying=false;
  trackRequest++;
  soundtrack.pause();
  score.gain.setTargetAtTime(1,ac.currentTime,.025);
  next=ac.currentTime+.03;
 }
 function failSoundtrack(){
  trackFailed=true;
  pauseSoundtrack();
 }
 function nextTrack(){
  for(let offset=1;offset<=playlist.length;offset++){
   const index=(trackIndex+offset)%playlist.length;
   if(!failedTracks.has(playlist[index])){trackIndex=index;return true;}
  }
  return false;
 }
 function handleTrackFailure(error){
  if(!trackPlaying||!playlist)return;
  if(error?.name==='NotAllowedError'){failSoundtrack();return;}
  const name=playlist[trackIndex],original=new URL(name,AUDIO_ASSETS).href;
  if(soundtrack.src!==original&&!originalAudio.has(original)){
   originalAudio.add(original);pauseSoundtrack();syncSoundtrack();return;
  }
  failedTracks.add(name);
  if(!nextTrack()){
   console.warn('Starfront soundtrack unavailable:',currentSoundtrackMap,[...failedTracks]);
   failSoundtrack();return;
  }
  pauseSoundtrack();syncSoundtrack();
 }
 function syncSoundtrack(){
  if(!enabled||document.hidden||!playlist||trackFailed){
   pauseSoundtrack();
   return;
  }
  if(trackPlaying)return;
  if(!soundtrack){
   soundtrack=new Audio();
   soundtrack.addEventListener('ended',()=>{
    if(trackPlaying&&soundtrack.ended){
     pauseSoundtrack();
     syncSoundtrack();
    }
   });
   soundtrack.addEventListener('error',()=>{
    if(trackPlaying&&soundtrack.error){
     handleTrackFailure(soundtrack.error);
    }
   });
   ac.createMediaElementSource(soundtrack).connect(music);
  }
  soundtrack.loop=playlist.length===1;
  let url=trackURL(playlist[trackIndex]);
  // Advance on resume too if the track ended as audio was paused.
  if(!soundtrack.loop&&soundtrack.src===url&&soundtrack.ended){
   if(!nextTrack()){failSoundtrack();return;}
   url=trackURL(playlist[trackIndex]);
   if(soundtrack.src===url)soundtrack.currentTime=0;
  }
  if(soundtrack.src!==url||soundtrack.error)soundtrack.src=url;
  const request=++trackRequest;
  trackPlaying=true;
  score.gain.setTargetAtTime(0,ac.currentTime,.025);
  soundtrack.play().catch(error=>{if(request!==trackRequest)return;handleTrackFailure(error);});
 }
 async function enable(on){
 if(on&&enabled&&ac?.state==='running'&&!trackFailed)return;
 const request=++audioRequest;
 enabled=!!on;
 if(!enabled){
  pauseSoundtrack();
  if(master)master.gain.setTargetAtTime(0,ac.currentTime,.025);
  updateEngine(false);
  updateMissiles();
  return;
 }
 try{
  init();
  const resume=ac.state==='running'?null:ac.resume();
  trackFailed=false;failedTracks.clear();
  syncSoundtrack();
  if(resume)await resume;
  if(request!==audioRequest)return;
  master.gain.setTargetAtTime(.8,ac.currentTime,.05);
  next=ac.currentTime+.04;
 }catch{
  if(request===audioRequest){enabled=false;pauseSoundtrack();}
 }
 }
 function voice(bus,t,dur,amp,attack=.008){if(voices>=38)return null;voices++;const gain=ac.createGain();gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),t+attack);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);gain.connect(bus);return gain}
 function osc(bus,type,a,b,dur,amp,t,attack=.008){const g=voice(bus,t,dur,amp,attack);if(!g)return;const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+dur);o.connect(g);o.onended=()=>{voices--;o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01)}
 function hiss(t,dur,amp,f1,f2,type='lowpass'){const g=voice(fx,t,dur,amp);if(!g)return;const n=ac.createBufferSource(),filter=ac.createBiquadFilter();n.buffer=noise;filter.type=type;filter.Q.value=.85;filter.frequency.setValueAtTime(f1,t);filter.frequency.exponentialRampToValueAtTime(f2,t+dur);n.connect(filter);filter.connect(g);n.onended=()=>{voices--;n.disconnect();filter.disconnect();g.disconnect()};n.start(t,Math.random()*.4);n.stop(t+dur+.01)}
 // Dedicated avionics channel: reserve a small voice budget so explosions and
 // music cannot starve the threat alert. A band-limited pulse and a stable
 // carrier give it the dry, slightly buzzy character of a cockpit warning.
 function alarmTone({from,to,duration,amplitude,delay},now){
  if(alarmVoices>=8)return;
  const t=now+delay,attack=Math.min(.012,duration*.18),release=Math.min(.027,duration*.23);
  const gain=ac.createGain(),filter=ac.createBiquadFilter(),carrier=ac.createOscillator(),edge=ac.createOscillator(),edgeGain=ac.createGain();
  alarmVoices++;
  carrier.type='triangle';edge.type='square';edgeGain.gain.value=.18;
  for(const oscillator of [carrier,edge]){
   oscillator.frequency.setValueAtTime(from,t);
   oscillator.frequency.linearRampToValueAtTime(to,t+duration);
  }
  filter.type='lowpass';filter.frequency.value=Math.min(4800,from*3.1);filter.Q.value=.55;
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.linearRampToValueAtTime(amplitude,t+attack);
  gain.gain.setValueAtTime(amplitude*.86,t+duration-release);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  carrier.connect(filter);edge.connect(edgeGain);edgeGain.connect(filter);filter.connect(gain);gain.connect(fx);
  const item={carrier,edge,gain,start:t,end:t+duration};
  alarms.add(item);
  carrier.onended=()=>{alarmVoices--;alarms.delete(item);carrier.disconnect();edge.disconnect();edgeGain.disconnect();filter.disconnect();gain.disconnect();};
  for(const oscillator of [carrier,edge]){oscillator.start(t);oscillator.stop(t+duration+.01);}
 }
 // Original avionics-style warning. A separate modulation stage ensures
 // the master envelope always fades to silence, even while the alert pulses.
 function stopInbound(t){
  if(!inboundAlarm)return;
  const a=inboundAlarm;inboundAlarm=null;
  a.gain.gain.cancelScheduledValues(t);
  a.gain.gain.setTargetAtTime(0,t,.008);
  musicDuck.gain.setTargetAtTime(1,t,.18);
  for(const o of [a.carrier,a.edge,a.flutter])try{o.stop(t+.055);}catch{}
 }
 function sustainInbound(pattern,t){
  if(!inboundAlarm){
   const gain=ac.createGain(),mod=ac.createGain(),filter=ac.createBiquadFilter(),carrier=ac.createOscillator(),edge=ac.createOscillator(),edgeGain=ac.createGain(),flutter=ac.createOscillator(),depth=ac.createGain();
   // Clean fundamental + restrained harmonic: dry intercom-like tone,
   // no sci-fi glissando and no harsh square-wave buzzer.
   carrier.type='sine';edge.type='sine';flutter.type='triangle';edgeGain.gain.value=.29;
   filter.type='bandpass';filter.frequency.value=1120;filter.Q.value=.72;
   gain.gain.value=0;mod.gain.value=1;depth.gain.value=0;
   carrier.connect(filter);edge.connect(edgeGain);edgeGain.connect(filter);
   flutter.connect(depth);depth.connect(mod.gain);
   filter.connect(mod);mod.connect(gain);gain.connect(fx);
   const item={gain,mod,filter,carrier,edge,edgeGain,flutter,depth};inboundAlarm=item;
   carrier.onended=()=>{for(const n of [carrier,edge,edgeGain,filter,flutter,depth,mod,gain])n.disconnect();};
   carrier.frequency.value=pattern.frequency;edge.frequency.value=pattern.frequency*2;
   flutter.frequency.value=pattern.flutter;
   for(const o of [carrier,edge,flutter])o.start(t);
   musicDuck.gain.setTargetAtTime(.42,t,.045);
  }
  const a=inboundAlarm;
  a.gain.gain.setTargetAtTime(pattern.amplitude,t,.012);
  a.depth.gain.setTargetAtTime(pattern.depth,t,.025);
  a.flutter.frequency.setTargetAtTime(pattern.flutter,t,.065);
 }
 function clearAlarms(t){
  stopInbound(t);
  for(const a of alarms){
   a.gain.gain.cancelScheduledValues(t);
   a.gain.gain.setTargetAtTime(.0001,t,.004);
   const end=Math.max(t+.018,a.start+.001);
   for(const o of [a.carrier,a.edge])try{o.stop(Math.min(end,a.end+.01));}catch{}
  }
 }
 function updateMissiles(incoming=false,hostileProgress=0,target=null,progress=0,distance=Infinity){
 if(!audible()){
  if(ac&&(threat||inboundAlarm))clearAlarms(ac.currentTime);
  threat=lockTarget=null;lockConfirmed=false;nextThreat=nextLock=0;
  return;
 }
 const t=ac.currentTime,warning=incoming?'incoming':hostileProgress>=1?'locked':hostileProgress>0?'locking':null;
 if(warning!==threat){
  clearAlarms(t);
  threat=warning;nextThreat=0;incomingBeat=0;
 }
 if(threat==='incoming'){
  sustainInbound(cockpitWarning(threat,hostileProgress,0,distance).continuous,t);
 }else if(threat&&t>=nextThreat){
  const pattern=cockpitWarning(threat,hostileProgress,incomingBeat,distance);
  for(const tone of pattern.tones)alarmTone(tone,t);
  nextThreat=t+pattern.interval;
  incomingBeat=1-incomingBeat;
 }

 const confirmed=progress>=1;
 if(target!==lockTarget||confirmed!==lockConfirmed){
  lockTarget=target;
  lockConfirmed=confirmed;
  nextLock=0;
 }
 if(threat||!target||progress<=0||t<nextLock)return;
 if(confirmed){
  osc(fx,'sine',740,740,.065,.09,t);
  osc(fx,'triangle',1110,1110,.13,.085,t+.08);
  nextLock=Infinity;
 }else{
  const pitch=580+170*progress;
  osc(fx,'sine',pitch,pitch,.055,.065,t);
  nextLock=t+.27-.15*progress;
 }
 }
 function play(kind,level=1,launchCount=2){if(!audible())return;const t=ac.currentTime,limit=COMBAT_SOUND_LIMITS[kind]??({laser:.085,enemyLaser:.18,missile:.18,enemyMissile:.28,wall:.3,recharge:.7,shieldCharge:.7}[kind]||.12);if(t-(last.get(kind)??-10)<limit)return;last.set(kind,t);const v=Math.max(.08,Math.min(1,level)),o=(type,a,b,dur,amp,delay=0)=>osc(fx,type,a,b,dur,amp*v,t+delay),n=(dur,amp,a,b,delay=0,type)=>hiss(t+delay,dur,amp*v,a,b,type);
 if(combatSamples?.play(kind,t,v))return;
 switch(kind){
 case 'laser':case 'enemyLaser':o('sawtooth',1320,170,.13,.115);o('sine',710,95,.17,.13);break;
 case 'missile':case 'enemyMissile':{
  if(launchCount<=2&&missileSample?.play(t,v,launchCount))break;
  const {pulses,tailDelay,tailDuration}=missileLaunchPattern(launchCount);
  for(const {delay,amplitude:a} of pulses){
   // A mechanical ejector and sharp ignition, clearly unlike the laser zap.
   o('triangle',155,49,.16,.28*a,delay);
   n(.18,.30*a,3600,720,delay,'bandpass');
   o('sine',240,540,.115,.10*a,delay+.018);
  }
  n(tailDuration,.23,2100,390,tailDelay,'lowpass');
  o('triangle',97,43,.43,.115,tailDelay);
  break;
 }
 case 'wall':n(.24,.23,2300,260);o('triangle',125,42,.24,.20);break;
 case 'hazard':o('triangle',350,350,.15,.12);o('triangle',490,490,.17,.12,.20);break;
 case 'evade':o('sine',440,660,.19,.11);o('sine',660,880,.19,.09,.13);break;
 case 'boostReady':o('sine',440,640,.18,.05);break;
 case 'overheat':o('sine',300,170,.26,.085);break;
 case 'repair':o('sine',200,450,.35,.15);o('triangle',330,660,.30,.09,.13);break;
 case 'shieldRepair':n(.45,.08,1200,5200,0,'bandpass');o('sine',420,1200,.4,.12);o('triangle',630,1600,.3,.07,.14);break;
 case 'recharge':o('sine',310,460,.20,.035);break;
 case 'shieldCharge':o('sine',490,740,.35,.065);break;
 case 'full':o('sine',660,660,.12,.075);o('sine',880,880,.23,.09,.12);break;
 case 'spawn':o('sine',130,390,.45,.10);break;
 }}
 // Original light space-cyberpunk score: 104 BPM, 8-bar progression.
 const bpm=104,step=60/bpm/4,hz=n=>440*Math.pow(2,(n-69)/12);
 const progression=[[45,57,60,64,67],[41,53,57,60,64],[48,55,60,64,71],[43,55,59,62,69],[45,57,60,64,71],[41,53,57,60,67],[50,57,62,65,69],[43,55,59,62,67]];
 function synth(note,t,dur,amp,cutoff=1150,attack=.012){
 if(voices>=30)return;const g=voice(score,t,dur,amp,attack);if(!g)return;
 const o=ac.createOscillator(),f=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=hz(note);f.type='lowpass';f.Q.value=.65;f.frequency.setValueAtTime(cutoff,t);f.frequency.exponentialRampToValueAtTime(Math.max(100,cutoff*.42),t+dur);o.connect(f);f.connect(g);o.onended=()=>{voices--;o.disconnect();f.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01);
 }
 function percussion(t,dur,amp,f1,f2){
 if(voices>=30)return;const g=voice(score,t,dur,amp,.004);if(!g)return;const n=ac.createBufferSource(),f=ac.createBiquadFilter();n.buffer=noise;f.type='highpass';f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(f2,t+dur);n.connect(f);f.connect(g);n.onended=()=>{voices--;n.disconnect();f.disconnect();g.disconnect()};n.start(t,Math.random()*.4);n.stop(t+dur+.01);
 }
 function setSoundtrackMap(map){
  currentSoundtrackMap=map;
  const nextPlaylist=SOUNDTRACKS.get(soundtrackOverride??map);
  if(nextPlaylist===playlist)return;
  pauseSoundtrack();
  playlist=nextPlaylist;
  trackIndex=0;
  trackFailed=false;failedTracks.clear();
  syncSoundtrack();
 }
 function setSoundtrackOverride(key=null){
  if(key!==null&&!SOUNDTRACKS.has(key))throw new RangeError(`Unknown soundtrack: ${key}`);
  soundtrackOverride=key;
  setSoundtrackMap(currentSoundtrackMap);
 }
 function tick(map){
 setSoundtrackMap(map);
 if(trackPlaying||!audible())return;const t=ac.currentTime;
 if(next<t-.4)next=t+.03;
 while(next<t+.13){
 const bar=Math.floor(beat/16)%progression.length,i=beat%16,chord=progression[bar],root=chord[0],mel=chord.slice(1);
 if(i===0&&voices<22){for(const note of mel){osc(score,'sine',hz(note),hz(note),step*16+.40,.039,next,.48);osc(score,'triangle',hz(note)*1.003,hz(note)*1.003,step*16+.25,.014,next,.53)}}
 if([0,3,6,8,11,14].includes(i)){const note=root-12+(i===14&&bar%2?7:i===6?12:0);synth(note,next,step*(i%2?1.5:2.2),.14,520);if(voices<30)osc(score,'sine',hz(note),hz(note),step*1.7,.09,next,.012)}
 if([0,8,10].includes(i)&&voices<30)osc(score,'sine',100,39,.18,.16,next,.005);
 if(i===4||i===12){percussion(next,.14,.075,900,450);if(voices<30)osc(score,'triangle',180,95,.12,.038,next,.005)}
 if(i%2===0)percussion(next,.052,i%4===2?.042:.022,6500,4100);
 const pattern=[0,2,1,3,2,1,0,2],note=mel[pattern[(i+bar)%8]]+12;
 if(i%2===0||bar%4===3&&i%4===3){synth(note,next,step*2.4,.039,1450,.018);if(voices<30)osc(score,'sine',hz(note),hz(note),step*2.2,.020,next+step*1.5,.015)}
 if(bar%4>=2&&[2,7,10].includes(i)&&voices<30){const lead=mel[(i+bar)%4]+12;osc(score,'triangle',hz(lead),hz(lead),step*3.1,.035,next,.08)}
 next+=step;beat++;
 }
 }
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
  syncSoundtrack();
  if(document.hidden){updateMissiles();updateEngine(false);}
 });
 return {get enabled(){return enabled},enable,volume,play,tick,setSoundtrackMap,setSoundtrackOverride,updateEngine,updateMissiles};
}
