// Original procedural audio. No external audio, samples, downloads or copyrighted melodies.
export function engineTarget(active,boosting,speed,cruise,boostMax){
 const ratio=Math.max(0,Math.min(1,(Number(speed)||0)/(boostMax||1))),thrust=Math.max(0,Math.min(1,(Number(speed)||0)/(cruise||1)));
 return {gain:active?(boosting?.075+.025*ratio:.006+.009*thrust):0,pitch:boosting?190-55*ratio:55+15*thrust,cutoff:boosting?440-120*ratio:180};
}
export function createAudio(){
 let ac,master,fx,music,noise,engine,enabled=false,next=0,beat=0,voices=0,lastBoost=false;
 const levels={fx:.65,music:.24},last=new Map();
 function init(){if(ac)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio non disponibile');ac=new C();master=ac.createGain();master.gain.value=0;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=8;master.connect(limiter);limiter.connect(ac.destination);fx=ac.createGain();music=ac.createGain();fx.gain.value=levels.fx;music.gain.value=levels.music;fx.connect(master);music.connect(master);noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;initEngine();}
 function initEngine(){
 const gain=ac.createGain(),filter=ac.createBiquadFilter(),whine=ac.createOscillator(),hum=ac.createOscillator(),w=ac.createGain(),h=ac.createGain();
 gain.gain.value=0;filter.type='lowpass';filter.frequency.value=180;filter.Q.value=.35;
 // Pure, soft harmonics instead of a continuous noise/airflow loop.
 whine.type='sine';whine.frequency.value=120;hum.type='sine';hum.frequency.value=55;w.gain.value=.13;h.gain.value=.65;
 whine.connect(w);w.connect(filter);hum.connect(h);h.connect(filter);filter.connect(gain);gain.connect(fx);whine.start();hum.start();engine={gain,filter,whine,hum};
 }
 function updateEngine(active,boosting,speed,cruise,boostMax){
 if(!ac||!engine)return;const on=enabled&&active&&!document.hidden&&ac.state==='running',boost=on&&boosting===true,t=ac.currentTime,target=engineTarget(on,boost,speed,cruise,boostMax);
 engine.gain.gain.setTargetAtTime(target.gain,t,boost?.095:.18);
 engine.filter.frequency.setTargetAtTime(target.cutoff,t,.14);engine.whine.frequency.setTargetAtTime(target.pitch*1.5,t,.18);engine.hum.frequency.setTargetAtTime(target.pitch*.5,t,.20);
 if(boost&&!lastBoost)play('boostIgnition');if(!boost&&lastBoost&&on)play('boostRelease');lastBoost=boost;
 }
 function volume(kind,value){levels[kind]=Math.max(0,Math.min(1,Number(value)||0));if(ac)(kind==='fx'?fx:music).gain.setTargetAtTime(levels[kind],ac.currentTime,.04)}
 async function enable(on){enabled=!!on;if(!enabled){if(ac){master.gain.setTargetAtTime(0,ac.currentTime,.05);engine?.gain.gain.setTargetAtTime(0,ac.currentTime,.05)}lastBoost=false;return false}try{init();await ac.resume();if(!enabled)return false;master.gain.setTargetAtTime(.8,ac.currentTime,.05);next=ac.currentTime+.04;return true}catch{enabled=false;return false}}
 function voice(bus,t,dur,amp,attack=.008){if(voices>=38)return null;voices++;const gain=ac.createGain();gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),t+attack);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);gain.connect(bus);return gain}
 function osc(bus,type,a,b,dur,amp,t,attack=.008){const g=voice(bus,t,dur,amp,attack);if(!g)return;const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+dur);o.connect(g);o.onended=()=>{voices--;o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01)}
 function hiss(t,dur,amp,f1,f2,type='lowpass'){const g=voice(fx,t,dur,amp);if(!g)return;const n=ac.createBufferSource(),filter=ac.createBiquadFilter();n.buffer=noise;filter.type=type;filter.Q.value=.85;filter.frequency.setValueAtTime(f1,t);filter.frequency.exponentialRampToValueAtTime(f2,t+dur);n.connect(filter);filter.connect(g);n.onended=()=>{voices--;n.disconnect();filter.disconnect();g.disconnect()};n.start(t,Math.random()*.4);n.stop(t+dur+.01)}
 // One-shot passing-air effect: a broad filtered gust, swelling then rapidly receding.
 function whoosh(t,level=1,release=false){
 const dur=release?.28:.65,peak=release?.045:.115,attack=release?.035:.105;
 const g=voice(fx,t,dur,peak*level,attack);if(!g)return;
 const n=ac.createBufferSource(),hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter();
 n.buffer=noise;n.loop=false;hp.type='highpass';hp.Q.value=.45;lp.type='lowpass';lp.Q.value=.45;
 hp.frequency.setValueAtTime(release?280:180,t);hp.frequency.exponentialRampToValueAtTime(90,t+dur);
 lp.frequency.setValueAtTime(release?1450:650,t);lp.frequency.exponentialRampToValueAtTime(release?1750:3600,t+attack);lp.frequency.exponentialRampToValueAtTime(260,t+dur);
 n.connect(hp);hp.connect(lp);lp.connect(g);
 n.onended=()=>{voices--;n.disconnect();hp.disconnect();lp.disconnect();g.disconnect()};
 n.start(t,Math.random()*.5);n.stop(t+dur+.01);
 }
 function play(kind,level=1){if(!enabled||ac?.state!=='running')return;const t=ac.currentTime,limit={laser:.085,enemyLaser:.18,wall:.3,damage:.10,hit:.08,recharge:.7,shieldCharge:.7}[kind]||.12;if(t-(last.get(kind)??-10)<limit)return;last.set(kind,t);const v=Math.max(.08,Math.min(1,level)),o=(type,a,b,dur,amp,delay=0)=>osc(fx,type,a,b,dur,amp*v,t+delay),n=(dur,amp,a,b,delay=0,type)=>hiss(t+delay,dur,amp*v,a,b,type);
 switch(kind){
 case 'boostIgnition':
 // Fast cinematic fly-by, with a quiet descending tonal accent rather than a dominant whistle.
 whoosh(t,v);o('sine',720,1000,.09,.019);o('sine',1000,190,.34,.031,.07);
 o('sine',130,48,.43,.031,.17);break;
 case 'boostRelease':whoosh(t,v,true);o('sine',170,86,.26,.014);break;
 case 'laser':case 'enemyLaser':o('sawtooth',1320,170,.13,.115);o('sine',710,95,.17,.13);break;
 case 'missile':n(.45,.23,2500,260);o('triangle',110,46,.42,.18);o('sine',360,120,.18,.07);break;
 case 'hit':o('triangle',1050,600,.08,.11);o('sine',1650,1200,.08,.09,.045);break;
 case 'damage':n(.17,.18,3100,380);o('triangle',155,55,.20,.18);break;
 case 'shieldHit':o('sine',510,170,.21,.17);n(.12,.12,4500,900,0,'bandpass');break;
 case 'kill':n(.55,.18,1600,130);o('sine',104,42,.5,.18);[392,523,659].forEach((a,i)=>o('triangle',a,a,.16,.12,.13+i*.11));break;
 case 'death':n(1.05,.32,2100,70);o('sine',100,26,.95,.25);o('triangle',260,55,.65,.13);break;
 case 'wall':n(.24,.23,2300,260);o('triangle',125,42,.24,.20);break;
 case 'lock':o('square',540,540,.09,.065);o('sine',810,810,.10,.10,.16);break;
 case 'incoming':o('triangle',940,680,.15,.17);o('triangle',940,680,.15,.17,.24);break;
 case 'hazard':o('triangle',350,350,.15,.12);o('triangle',490,490,.17,.12,.20);break;
 case 'evade':case 'boostReady':o('sine',440,660,.19,.11);o('sine',660,880,.19,.09,.13);break;
 case 'overheat':o('square',230,110,.25,.075);o('triangle',180,90,.32,.13,.24);break;
 case 'repair':o('sine',200,450,.35,.15);o('triangle',330,660,.30,.09,.13);break;
 case 'shieldRepair':n(.45,.08,1200,5200,0,'bandpass');o('sine',420,1200,.4,.12);o('triangle',630,1600,.3,.07,.14);break;
 case 'recharge':o('sine',310,460,.27,.055);break;
 case 'shieldCharge':o('sine',490,740,.35,.065);break;
 case 'full':o('sine',660,660,.12,.075);o('sine',880,880,.23,.09,.12);break;
 case 'spawn':o('sine',130,390,.45,.10);break;
 }}
 // Original light space-cyberpunk score: 104 BPM, 8-bar progression.
 const bpm=104,step=60/bpm/4,hz=n=>440*Math.pow(2,(n-69)/12);
 const progression=[[45,57,60,64,67],[41,53,57,60,64],[48,55,60,64,71],[43,55,59,62,69],[45,57,60,64,71],[41,53,57,60,67],[50,57,62,65,69],[43,55,59,62,67]];
 function synth(note,t,dur,amp,cutoff=1150,attack=.012){
 if(voices>=30)return;const g=voice(music,t,dur,amp,attack);if(!g)return;
 const o=ac.createOscillator(),f=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=hz(note);f.type='lowpass';f.Q.value=.65;f.frequency.setValueAtTime(cutoff,t);f.frequency.exponentialRampToValueAtTime(Math.max(100,cutoff*.42),t+dur);o.connect(f);f.connect(g);o.onended=()=>{voices--;o.disconnect();f.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01);
 }
 function percussion(t,dur,amp,f1,f2){
 if(voices>=30)return;const g=voice(music,t,dur,amp,.004);if(!g)return;const n=ac.createBufferSource(),f=ac.createBiquadFilter();n.buffer=noise;f.type='highpass';f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(f2,t+dur);n.connect(f);f.connect(g);n.onended=()=>{voices--;n.disconnect();f.disconnect();g.disconnect()};n.start(t,Math.random()*.4);n.stop(t+dur+.01);
 }
 function tick(){
 if(!enabled||ac?.state!=='running'||document.hidden)return;const t=ac.currentTime;
 if(next<t-.4)next=t+.03;
 while(next<t+.13){
 const bar=Math.floor(beat/16)%progression.length,i=beat%16,chord=progression[bar],root=chord[0],mel=chord.slice(1);
 if(i===0&&voices<22){for(const note of mel){osc(music,'sine',hz(note),hz(note),step*16+.40,.039,next,.48);osc(music,'triangle',hz(note)*1.003,hz(note)*1.003,step*16+.25,.014,next,.53)}}
 if([0,3,6,8,11,14].includes(i)){const note=root-12+(i===14&&bar%2?7:i===6?12:0);synth(note,next,step*(i%2?1.5:2.2),.14,520);if(voices<30)osc(music,'sine',hz(note),hz(note),step*1.7,.09,next,.012)}
 if([0,8,10].includes(i)&&voices<30)osc(music,'sine',100,39,.18,.16,next,.005);
 if(i===4||i===12){percussion(next,.14,.075,900,450);if(voices<30)osc(music,'triangle',180,95,.12,.038,next,.005)}
 if(i%2===0)percussion(next,.052,i%4===2?.042:.022,6500,4100);
 const pattern=[0,2,1,3,2,1,0,2],note=mel[pattern[(i+bar)%8]]+12;
 if(i%2===0||bar%4===3&&i%4===3){synth(note,next,step*2.4,.039,1450,.018);if(voices<30)osc(music,'sine',hz(note),hz(note),step*2.2,.020,next+step*1.5,.015)}
 if(bar%4>=2&&[2,7,10].includes(i)&&voices<30){const lead=mel[(i+bar)%4]+12;osc(music,'triangle',hz(lead),hz(lead),step*3.1,.035,next,.08)}
 next+=step;beat++;
 }
 }
 return {enable,volume,play,tick,updateEngine};
}
