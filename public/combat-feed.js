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
  path('M12 1.8 14.2 7.5 19.7 4.2 17 10.1 22.8 11.6 17 14.1 20.1 19.9 14.2 16.8 12 22.3 9.7 16.8 4 20 7 14.1 1.2 11.8 7 9.8 4.1 4.1 9.8 7.5Z','blast-outer');
  path('M12 6.8 13.5 10 17 10.8 14.1 13 14.5 16.7 12 14.6 9.4 16.7 9.9 13 7 10.8 10.5 10Z','blast-core');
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
