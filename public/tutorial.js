import {spawn,neutral,setInput,step,TICK,SHIPS,HP_COOLDOWN,SHIELD_COOLDOWN,isStealthed,barrierActive,STEALTH_RULES,BARRIER_RULES,LOCK_TRACK_SECONDS} from './sim.js?v=57';
// Tutorial is strictly local; the multiplayer protocol is unchanged.
const MISSILE_DRONE_DISTANCE=360, LASER_DRONE_DISTANCE=80;
export const TUTORIAL_LESSONS=10;
const STORM=5,STEALTH=6,BARRIER=7,TRACKING=8,DUEL=9;
const lessonShip=phase=>phase===STEALTH?'interceptor':phase===BARRIER?'sentinel':'assault';
export function createTutorial(world,playerId,notify=()=>{},{touch=false}={}){
 world.disableHazards=true;
 let phase=0,done=false,revision=0,movement={accelerate:0,turn:0,pitch:0,brake:0},elapsed=0,repairSuccess=0,skillSeen=false,skillHit=false,skillSuccess=0;
 let skillMessage='',trackingStep=0,trackingElapsed=0;
 const initial=world.players.get(playerId),pilotName=initial?.name||'Pilot',pilotLivery=initial?.livery||'base',pilotMissileLivery=initial?.missileLivery||'base';
 const stages=[
 ['Controllo del velivolo',touch?"Cerchio interno: direzione e quota. Spingi lateralmente nella fascia esterna per inclinarti e attraversare varchi stretti. Tieni premuto + o − per la velocità. Mantieni il joystick in alto o in basso per un looping completo.":'Accelera con W, frena con S fino alla velocità minima. Usa la barra spaziatrice per il boost. Sposta il mouse dal centro per virare o cambiare quota, riportalo al centro per volare dritto. Tieni A o D per inclinare le ali e rilascia per livellarti. Mantieni il mouse in alto o in basso per un looping verticale completo.'],
 ['Missile: bersaglio statico',touch?"Tieni il drone nel mirino. Quando MISSILI indica AGGANCIATO, tocca il pulsante.":"Mantieni il drone nel mirino fino a LOCKED, poi clic destro per lanciare una salva di due missili. Il laser è disabilitato in questa fase."],
 ['Laser: bersaglio statico',touch?"Mira al secondo drone e tieni premuto LASER.":'Mira al secondo drone e spara con il clic sinistro. Il missile è disabilitato in questa fase.'],
 ['Riparazione dello scafo',touch?"Tocca HP per ripristinare fino al 25% dello scafo.":`Lo scafo è danneggiato. Premi 1 per ripristinare il 25% dei punti vita massimi. Ricarica di ${HP_COOLDOWN} secondi.`],
 ['Rigenerazione scudo',touch?"Tocca SCUDO per ripristinare fino al 35% dello scudo.":`Lo scudo è danneggiato. Premi 2 per ripristinare il 35% dello scudo massimo. Ricarica di ${SHIELD_COOLDOWN} secondi.`],
 ["Missile Storm — Raven",touch?"Mira al drone e tocca MISSILE STORM: lancia 18 missili a rombo senza aggancio. Colpisci il drone.":"Mira al drone e premi 3: lancia 18 missili a rombo senza aggancio. Colpisci il drone con Missile Storm."],
 ["Stealth — Viper",touch?"Tocca STEALTH per attivare l’occultamento. La Viper scompare dai radar e dai sistemi di aggancio ostili. I missili già agganciati continuano a inseguirti.":"Premi 3 per attivare Stealth. La Viper scompare dai radar e dai sistemi di aggancio ostili. I missili già agganciati continuano a inseguirti."],
 ["Energy Barrier — Sentinel",touch?"Tocca ENERGY BARRIER. Il drone aprirà il fuoco: osserva che scudo e scafo non subiscono danni per 3 secondi.":"Premi 3 per attivare la barriera blu. Il drone aprirà il fuoco: osserva che scudo e scafo non subiscono danni per 3 secondi."],
 ["Lock persistente — radar","Attendi l’aggancio automatico del Drone A."],
 ['Duello: nemico attivo',touch?'Distruggi il pilota avversario. Se compare MISSILE IN ARRIVO, tocca SCHIVA. Usa BOOST per accelerare.':"Distruggi il pilota avversario. Ora si muove, ti insegue e può sparare: usa laser, missili, boost e manovre. Se compare MISSILE IN ARRIVO, premi Shift per una rollata evasiva. Puoi usarla ogni 5 secondi. Una virata brusca interrompe la mira dei missili, ma il bersaglio può restare tracciato per 5 secondi."],
 ['Tutorial completato','Hai completato il volo, gli esercizi di tiro e rigenerazione, tutte e tre le abilità speciali, il lock persistente e il duello contro un bot. Ora puoi passare all’addestramento libero o al multiplayer.']
 ];
 function publish(progress=0){notify({phase,total:TUTORIAL_LESSONS,ship:SHIPS[lessonShip(phase)].name,done,revision,title:stages[phase][0],text:skillMessage|| (repairSuccess>0&&(phase===3||phase===4)?'Rigenerazione riuscita.':phase===0?stages[0][1]+' '+[[touch?'+':'W / accelera','accelerate'],[touch?'−':'S / frena','brake'],[touch?'Virata':'Mouse / virata','turn'],[touch?'Quota':'Mouse / quota','pitch']].map(([label,key])=>(movement[key]>=.599?'✓ ':'○ ')+label).join(' · '):stages[phase][1]),progress:done?1:progress})}
 function reset(index=phase){
  phase=Math.max(0,Math.min(index,DUEL));done=false;revision++;elapsed=0;repairSuccess=0;skillSeen=false;skillHit=false;skillSuccess=0;skillMessage='';trackingStep=0;trackingElapsed=0;movement={accelerate:0,turn:0,pitch:0,brake:0};
  const ship=lessonShip(phase),name=pilotName;
  world.players.clear();world.shots=[];world.events=[];
  const p=spawn(world,playerId,name,ship,false,pilotLivery,world.players.size,pilotMissileLivery);Object.assign(p,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,protect:phase===DUEL?2:0,cd:0,missileCd:0});
  if(phase===1||phase===2){let target=spawn(world,'tutorial-target',phase===1?'Drone missile':'Drone laser','assault');Object.assign(target,{pos:[0,0,-(phase===1?MISSILE_DRONE_DISTANCE:LASER_DRONE_DISTANCE)],vel:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,hp:phase===1?Math.min(35,SHIPS[ship].missileDamage):48,shield:0,protect:0,damageAgo:0});}
  if(phase===3)p.hp=Math.round(SHIPS[ship].hp*.45);
  if(phase===4){p.shield=Math.round(SHIPS[ship].shield*.35);p.damageAgo=0;}
  if(phase===STORM||phase===STEALTH||phase===BARRIER){
   // Stable training positions isolate each ability from piloting skill.
   p.anchored=true;
   const target=spawn(world,'tutorial-target',phase===STORM?'Drone missile storm':phase===STEALTH?'Drone radar':'Drone difensivo','assault');
   Object.assign(target,{pos:[0,0,phase===STORM?-100:-65],vel:[0,0,0],yaw:Math.PI,pitch:0,roll:0,anchored:true,protect:0,damageAgo:0,cd:0,missileCd:0});
  }
  if(phase===TRACKING){
   // A stationary training rig demonstrates the real lock state without requiring precise turns.
   p.anchored=true;
   for(const [id,name,pos] of [['tutorial-target','Drone A',[0,0,-120]],['tutorial-target-b','Drone B',[150,0,-120]]]){
    const target=spawn(world,id,name,'assault');Object.assign(target,{pos,vel:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0,cd:100,missileCd:100});
   }
  }
  if(phase===DUEL){let target=spawn(world,'tutorial-target','Wraith','assault',true);Object.assign(target,{pos:[30,5,-150],vel:[0,0,0],yaw:Math.PI,pitch:0,roll:0,protect:0,cd:1,missileCd:2});}
  publish();
 }
 function tick(input,dt=TICK){
  if(done)return;
  elapsed+=dt;
  const p=world.players.get(playerId);if(!p)return;
  const i={...input};
  if(phase===0){
   i.fire=false;i.missile=false;
   for(const [key,active] of [['accelerate',i.throttle>.35],['brake',i.throttle<-.35],['turn',Math.abs(i.yaw)>.18],['pitch',Math.abs(i.pitch)>.18]])if(active)movement[key]=Math.min(.6,movement[key]+dt);
  }
  if(phase===1)i.fire=false;if(phase===2)i.missile=false;
  if(phase!==3&&phase!==DUEL)i.repairHp=false;if(phase!==4&&phase!==DUEL)i.repairShield=false;
  if(phase<STORM)i.skill=false;
  if(phase===3||phase===4){i.fire=false;i.missile=false;if(phase===4)p.damageAgo=0;}
  const target=world.players.get('tutorial-target');
  if(target&&(phase===1||phase===2)){target.pos=[0,0,-(phase===1?MISSILE_DRONE_DISTANCE:LASER_DRONE_DISTANCE)];target.vel=[0,0,0];target.damageAgo=0;setInput(world,target,{...neutral(),throttle:-1});}
  if(phase>=STORM&&phase<=BARRIER){
   // Lock the training pose, but leave the ability itself fully authoritative.
   Object.assign(i,{yaw:0,pitch:0,roll:0,bank:0,boost:false,throttle:0,stopFlight:false,resumeFlight:false,evasiveRoll:false,missile:false});
   if(phase!==STEALTH||!skillSeen||elapsed<1)i.fire=false;
   if(phase===STEALTH&&skillSeen&&isStealthed(p)&&world.time-p.stealthSince<STEALTH_RULES.transition){i.skill=false;i.fire=false;}
   if(target)setInput(world,target,{...neutral(),fire:phase===BARRIER&&((barrierActive(p,world.time)&&p.barrierUntil-world.time>.35)||(!skillSeen&&i.skill))});
  }
  if(phase===TRACKING){
   // Keep the pilot fixed; two scripted drones demonstrate the real simulation lock.
   Object.assign(i,{yaw:0,pitch:0,roll:0,bank:0,boost:false,throttle:0,fire:false,missile:false,skill:false,stopFlight:false,resumeFlight:false,evasiveRoll:false});
   const a=world.players.get('tutorial-target'),b=world.players.get('tutorial-target-b');
   const front=[0,0,-120],side=[140,0,0],otherSide=[-140,0,0];
   const poses=[[front,otherSide],[side,otherSide],[front,otherSide],[[-40,0,-120],front],[side,otherSide],[front,otherSide],[side,otherSide],[side,otherSide]];
   a.pos=[...poses[trackingStep][0]];b.pos=[...poses[trackingStep][1]];
   for(const drone of [a,b])setInput(world,drone,neutral());
  }
  setInput(world,p,i);step(world,dt);
  if(phase===TRACKING){
   trackingElapsed+=dt;
   const a='tutorial-target',b='tutorial-target-b';
   const next=()=>{trackingStep++;trackingElapsed=0;};
   if(trackingStep===0&&p.lockId===a&&p.lockTime>=1)next();
   else if(trackingStep===1&&trackingElapsed>=1.8&&p.lockId===a&&p.lockRetained&&p.lockTime===0)next();
   else if(trackingStep===2&&p.lockId===a&&p.lockTime>=1)next();
   else if(trackingStep===3&&p.lockId===b&&p.manualLockId===b&&p.lockTime>=1)next();
   else if(trackingStep===4&&i.changeLock&&!p.lockId)next();
   else if(trackingStep===5&&p.lockId===a&&p.lockTime>=1)next();
   else if(trackingStep===6&&trackingElapsed>=LOCK_TRACK_SECONDS-1e-8&&!p.lockId)next();
   else if(trackingStep===7&&trackingElapsed>=1.4){reset(DUEL);return;}
   // Allow recovery from premature F taps without advancing an uncompleted exercise.
   if(trackingStep===1&&!p.lockId){trackingStep=0;trackingElapsed=0;}
   if(trackingStep===2&&p.lockId&&p.lockId!==a){trackingStep=0;trackingElapsed=0;}
   if(trackingStep===6&&i.changeLock&&!p.lockId){trackingStep=5;trackingElapsed=0;}
   const prompts=["Attendi l’aggancio automatico del Drone A.","Il Drone A esce dal mirino. Il rombo arancione sul radar continua a indicarlo: non puoi ancora lanciare missili.","Il Drone A torna nel mirino: attendi il nuovo aggancio.",touch?"Il Drone B è ora al centro. Tocca CAMBIO LOCK per cambiare bersaglio.":"Il Drone B è ora al centro. Premi F per cambiare bersaglio.",touch?"I droni sono fuori dal mirino. Tocca CAMBIO LOCK a vuoto per tornare alla selezione automatica.":"I droni sono fuori dal mirino. Premi F a vuoto per tornare alla selezione automatica.","Il Drone A torna davanti: osserva la riacquisizione automatica.","Il drone esce dal campo visivo. Attendi 5 secondi: il tracciamento scadrà automaticamente.","Lock persistente completato. Ora affronta il duello finale."];
   skillMessage=prompts[trackingStep];publish(trackingStep===7?1:trackingStep/7);return;
  }
  if(phase===STORM){
   if(world.events.some(e=>e.type==='fire'&&e.id===playerId&&e.skill==='barrage'))skillSeen=true;
   if(world.events.some(e=>e.type==='hit'&&e.owner===playerId&&e.skill==='barrage'&&e.id===target?.id))skillHit=true;
   if(skillHit){skillSuccess+=dt;publish(1);if(skillSuccess>=1.2)reset(STEALTH);}
   else if(skillSeen&&p.skillCd>0&&!world.shots.some(s=>s.owner===playerId&&s.skill==='barrage')){reset(STORM);skillMessage="Missile Storm non ha colpito il drone. Riprova.";publish();}
   else publish(skillSeen?.5:0);
   return;
  }
  if(phase===STEALTH){
   if(isStealthed(p)){skillSeen=true;const ready=world.time-p.stealthSince>=STEALTH_RULES.transition;skillMessage=ready?(touch?"Stealth attivo. Tocca nuovamente STEALTH oppure spara con LASER per tornare visibile.":"Stealth attivo. Premi nuovamente 3 oppure spara con il laser per tornare visibile."):"Occultamento in corso. Osserva la nave diventare semitrasparente.";publish(ready?.65:.35);}
   else if(skillSeen&&p.skillCd>0){skillSuccess+=dt;skillMessage="Stealth disattivato. Inizia il cooldown di 40 secondi.";publish(1);if(skillSuccess>=1.1)reset(BARRIER);}
   else publish();
   return;
  }
  if(phase===BARRIER){
   if(barrierActive(p,world.time)){skillSeen=true;if(world.events.some(e=>e.type==='barrierBlock'&&e.id===playerId))skillHit=true;skillMessage="Barriera attiva: resisti alla raffica del drone per tutti i 3 secondi.";publish(Math.max(.05,1-(p.barrierUntil-world.time)/BARRIER_RULES.duration));}
   else if(skillSeen&&p.skillCd>0){
    if(!skillHit){reset(BARRIER);skillMessage="Nessun impatto registrato. Riprova la prova di difesa.";publish();return;}
    skillSuccess+=dt;skillMessage="Danni bloccati! La barriera è terminata e inizia il cooldown di 45 secondi.";publish(1);if(skillSuccess>=1.1)reset(TRACKING);
   }else publish();
   return;
  }
  if(phase===0){const progress=Object.values(movement).reduce((a,b)=>a+b,0)/2.4;publish(progress);if(progress>=.999)reset(1);return;}
  if(phase===3||phase===4){const cd=phase===3?p.hpCd:p.shieldCd;if(cd>0){repairSuccess+=dt;publish(1);if(repairSuccess>=1.2)reset(phase+1)}return;}
  if(target?.dead){
   if(phase===DUEL){phase=TUTORIAL_LESSONS;done=true;revision++;publish(1)}
   else{
    // Preserve damage feedback from the last shot when the next exercise begins.
    const hits=world.events.filter(e=>e.type==='hit');
    reset(phase+1);
    world.events.push(...hits);
   }
   return;
  }
  if(p.dead&&phase===DUEL){publish(Math.max(0,1-(target.hp+target.shield)/(SHIPS[target.ship].hp+SHIPS[target.ship].shield)));return;}
  const max=phase===1?35:phase===2?48:SHIPS[target.ship].hp+SHIPS[target.ship].shield;
  publish(Math.max(0,1-(target.hp+target.shield)/max));
 }
 reset(0);return {tick,retry(){reset(done?0:phase)},get phase(){return phase},get done(){return done},get revision(){return revision}};
}
