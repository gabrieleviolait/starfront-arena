// Original procedural audio. No external audio, samples, downloads or copyrighted melodies.
export function createAudio(){
 let ac,master,fx,music,noise,enabled=false,next=0,beat=0,voices=0;
 const levels={fx:.65,music:.24},last=new Map();
 function init(){if(ac)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio non disponibile');ac=new C();master=ac.createGain();master.gain.value=0;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=8;master.connect(limiter);limiter.connect(ac.destination);fx=ac.createGain();music=ac.createGain();fx.gain.value=levels.fx;music.gain.value=levels.music;fx.connect(master);music.connect(master);noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}
 function volume(kind,value){levels[kind]=Math.max(0,Math.min(1,Number(value)||0));if(ac)(kind==='fx'?fx:music).gain.setTargetAtTime(levels[kind],ac.currentTime,.04)}
 async function enable(on){enabled=!!on;if(!enabled){if(ac)master.gain.setTargetAtTime(0,ac.currentTime,.05);return false}try{init();await ac.resume();if(!enabled)return false;master.gain.setTargetAtTime(.8,ac.currentTime,.05);next=ac.currentTime+.04;return true}catch{enabled=false;return false}}
 function voice(bus,t,dur,amp,attack=.008){if(voices>=38)return null;voices++;const gain=ac.createGain();gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),t+attack);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);gain.connect(bus);return gain}
 function osc(bus,type,a,b,dur,amp,t,attack=.008){const g=voice(bus,t,dur,amp,attack);if(!g)return;const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+dur);o.connect(g);o.onended=()=>{voices--;o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01)}
 function hiss(t,dur,amp,f1,f2,type='lowpass'){const g=voice(fx,t,dur,amp);if(!g)return;const n=ac.createBufferSource(),filter=ac.createBiquadFilter();n.buffer=noise;filter.type=type;filter.Q.value=.85;filter.frequency.setValueAtTime(f1,t);filter.frequency.exponentialRampToValueAtTime(f2,t+dur);n.connect(filter);filter.connect(g);n.onended=()=>{voices--;n.disconnect();filter.disconnect();g.disconnect()};n.start(t,Math.random()*.4);n.stop(t+dur+.01)}
 function play(kind,level=1){if(!enabled||ac?.state!=='running')return;const t=ac.currentTime,limit={laser:.085,enemyLaser:.18,wall:.3,damage:.10,hit:.08,recharge:.7,shieldCharge:.7}[kind]||.12;if(t-(last.get(kind)??-10)<limit)return;last.set(kind,t);const v=Math.max(.08,Math.min(1,level)),o=(type,a,b,dur,amp,delay=0)=>osc(fx,type,a,b,dur,amp*v,t+delay),n=(dur,amp,a,b,delay=0,type)=>hiss(t+delay,dur,amp*v,a,b,type);
 switch(kind){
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
 // Quiet original ambient score, evolving harmonic pads and sparse arpeggios.
 const chords=[[110,164.81,220,261.63],[82.41,123.47,164.81,196],[98,146.83,196,246.94],[73.42,110,146.83,174.61]];
 function tick(){if(!enabled||ac?.state!=='running'||document.hidden)return;const t=ac.currentTime;if(next<t-.4)next=t+.03;while(next<t+.16){const chord=chords[Math.floor(beat/8)%chords.length];if(beat%8===0){for(const f of chord)osc(music,'sine',f,f,4.7,.065,next,1.1);osc(music,'sine',chord[0]/2,chord[0]/2,4.6,.09,next,.75)}if(beat%2===0){const f=chord[(beat/2)%4]*2;osc(music,'triangle',f,f,1.4,.03,next,.035)}next+=.58;beat++}}
 return {enable,volume,play,tick};
}
