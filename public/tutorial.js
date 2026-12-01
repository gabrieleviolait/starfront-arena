import {spawn,neutral,setInput,step,TICK,SHIPS} from './sim.js';
// Tutorial is strictly local; the multiplayer protocol is unchanged.
export function createTutorial(world,playerId,notify=()=>{}){
 let phase=0,done=false,revision=0,movement={accelerate:0,turn:0,strafe:0,brake:0},elapsed=0;
 const stages=[
 ['Controllo del velivolo','Accelera con W, frena con S, ruota con mouse o frecce e spostati lateralmente con A/D. Su touch usa joystick e trascinamento.'],
 ['Missile: bersaglio statico','Mantieni il drone nel mirino fino a LOCKED. Premi F o click destro (MISSILE su touch). Il laser è disabilitato in questa fase.'],
 ['Laser: bersaglio statico','Mira al secondo drone e spara con Space o click sinistro (FIRE su touch). Il missile è disabilitato in questa fase.'],
 ['Duello: nemico attivo','Distruggi il pilota avversario. Ora si muove, ti insegue e può sparare: usa laser, missili, boost e manovre.'],
 ['Tutorial completato','Hai completato il volo, i due esercizi di tiro e il duello contro un bot. Ora puoi passare all’addestramento libero o al multiplayer.']
 ];
 function publish(progress=0){notify({phase,done,revision,title:stages[phase][0],text:phase===0?stages[0][1]+' '+[['W / accelera','accelerate'],['S / frena','brake'],['Mira / ruota','turn'],['A-D / laterale','strafe']].map(([label,key])=>(movement[key]>=.599?'✓ ':'○ ')+label).join(' · '):stages[phase][1],progress:done?1:progress})}
 function reset(index=phase){
  phase=Math.max(0,Math.min(index,3));done=false;revision++;elapsed=0;movement={accelerate:0,turn:0,strafe:0,brake:0};
  const old=world.players.get(playerId),ship=old?.ship||'assault',name=old?.name||'Pilot';
  world.players.clear();world.shots=[];world.events=[];
  const p=spawn(world,playerId,name,ship);Object.assign(p,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,protect:phase===3?2:0,cd:0,missileCd:0});
  if(phase===1||phase===2){let target=spawn(world,'tutorial-target',phase===1?'Drone missile':'Drone laser','assault');Object.assign(target,{pos:[0,0,phase===1?-92:-80],vel:[0,0,0],yaw:0,pitch:0,roll:0,hp:phase===1?35:48,shield:0,protect:0,damageAgo:0});}
  if(phase===3){let target=spawn(world,'tutorial-target','Wraith','assault',true);Object.assign(target,{pos:[30,5,-150],vel:[0,0,0],yaw:Math.PI,pitch:0,roll:0,protect:0,cd:1,missileCd:2});}
  publish();
 }
 function tick(input,dt=TICK){
  if(done)return;
  elapsed+=dt;
  const p=world.players.get(playerId);if(!p)return;
  const i={...input};
  if(phase===0){
   i.fire=false;i.missile=false;
   for(const [key,active] of [['accelerate',i.throttle>.35],['brake',i.throttle<-.35],['turn',Math.abs(i.yaw)+Math.abs(i.pitch)>.18],['strafe',Math.abs(i.strafe)>.3]])if(active)movement[key]=Math.min(.6,movement[key]+dt);
  }
  if(phase===1)i.fire=false;if(phase===2)i.missile=false;
  const target=world.players.get('tutorial-target');
  if(target&&phase<3){target.pos=[0,0,phase===1?-92:-80];target.vel=[0,0,0];target.damageAgo=0;setInput(world,target,{...neutral(),throttle:-.32/.68});}
  setInput(world,p,i);step(world,dt);
  if(phase===0){const progress=Object.values(movement).reduce((a,b)=>a+b,0)/2.4;publish(progress);if(progress>=.999)reset(1);return;}
  if(target?.dead){if(phase===3){phase=4;done=true;revision++;publish(1)}else reset(phase+1);return;}
  if(p.dead&&phase===3){publish(Math.max(0,1-(target.hp+target.shield)/(SHIPS[target.ship].hp+SHIPS[target.ship].shield)));return;}
  const max=phase===1?35:phase===2?48:SHIPS[target.ship].hp+SHIPS[target.ship].shield;
  publish(Math.max(0,1-(target.hp+target.shield)/max));
 }
 reset(0);return {tick,retry(){reset(done?0:phase)},get phase(){return phase},get done(){return done},get revision(){return revision}};
}
