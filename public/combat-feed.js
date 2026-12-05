// Identity is resolved when the event arrives, not when it is drawn.
export const FEED_TTL=10, FEED_ROWS=6, FEED_CAP=48;
export function feedPilot(id,name,players,myId){
 const player=players.find(p=>p.id===id),me=players.find(p=>p.id===myId);
 const relation=id==null?'neutral':id===myId?'self':me?.team&&player?.team===me.team?'ally':'enemy';
 return {name:String(name??player?.name??'Pilot'),relation};
}
export function combatFeedEntry(e,players,myId,t){
 if(e.type==='kill')return {t,kind:'kill',actor:feedPilot(e.owner,e.owner==null&&e.killer==='Unknown'?'Ambiente':e.killer,players,myId),target:feedPilot(e.id,e.victim,players,myId)};
 if(e.type==='assist'&&e.id===myId)return {t,kind:'assist',actor:feedPilot(e.id,null,players,myId),target:feedPilot(e.victimId,e.victim,players,myId)};
 return null;
}
export function visibleCombatFeed(feed,now){return feed.filter(e=>now-e.t<FEED_TTL).slice(-FEED_ROWS);}
const NS='http://www.w3.org/2000/svg';
function icon(doc,kind){
 const svg=doc.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('feed-symbol',kind);
 const path=(d,cls)=>{const p=doc.createElementNS(NS,'path');p.setAttribute('d',d);p.classList.add(cls);svg.append(p);};
 if(kind==='kill'){
  path('M4 16 2.8 12.8 5.2 10.1 4.7 7.5 8.1 7.8 10.2 4.6 13.6 6.3 16.8 5.6 17.4 9.1 21 10.5 19.3 13.6 20.1 16.3 16.3 16.9 14.3 20 10.8 17.7 7 19Z','blast-outer');
  path('M6.5 14.1 8.2 10.9 11.1 11.7 10.9 8.2 14 10.1 16.4 9.7 15.6 12.8 17.4 14.8 13.6 14.6 12.5 17 10.4 14.6 8.2 16.3Z','blast-core');
  path('M3 4 5 5.1 4.1 6.6 2 5.4Z M18 2.4 20.2 3.2 19.2 5.1 17.6 4.1Z M21.3 18.4 23 19.2 21.6 21.1 20.3 20.2Z M4.8 20.2 6.8 21.3 5.7 23 3.8 21.7Z','blast-debris');
  path('M1.4 9.2 3 8.9 M14.5 2 15.2 3.8 M22.1 6.6 21 8.3 M11 20.6 11.8 23','blast-sparks');
 }else{
  path('M12 4v16M4 12h16','assist-cross');
 }
 return svg;
}
export function createFeedRow(doc,e){
 const row=doc.createElement('div');row.className='feed-row feed-'+(e.kind||'notice');
 if(!e.actor||!e.target){row.textContent=e.text??'';return row;}
 const pilot=p=>{const span=doc.createElement('span');span.className='feed-pilot feed-'+p.relation;span.textContent=p.name;span.title=p.name;return span;};
 const action=doc.createElement('span');action.className='feed-action';action.append(icon(doc,e.kind));
 if(e.kind==='assist'){const label=doc.createElement('span');label.className='feed-assist-label';label.textContent='ASSIST';action.append(label);}
 row.setAttribute('aria-label',e.actor.name+(e.kind==='kill'?' elimina ':' assiste contro ')+e.target.name);
 row.append(pilot(e.actor),action,pilot(e.target));
 return row;
}

// Only a confirmed hostile kill credited to the local pilot triggers the HUD banner.
export const KILL_NOTICE_SECONDS=2.2;
export function isEnemyKill(e,players,myId){
 return e.type==='kill'&&myId!=null&&e.owner===myId&&e.id!=null&&e.id!==myId&&feedPilot(e.id,e.victim,players,myId).relation==='enemy';
}
export function killNoticeText(language){return language==='en'?'ENEMY DESTROYED':'NEMICO DISTRUTTO';}
