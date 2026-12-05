/* Optional preferences only. No tracking, identifiers, network or cookies. */
(()=>{
 const KEY='starfront.privacy-choice.v1',KEYS=['starfront.language','starfront.soundtrack-mode','starfront-ship-liveries'];
 const TTL=184*24*60*60*1000,session=new Map();
 let choice=null;
 const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
 const write=(k,v)=>{try{localStorage.setItem(k,v);return true;}catch{return false;}};
 const remove=k=>{try{localStorage.removeItem(k);}catch{}};
 const purge=()=>KEYS.forEach(remove);
 function valid(raw){try{const p=JSON.parse(raw);return p&&['remember','session'].includes(p.mode)&&Number.isFinite(p.expires)&&p.expires>Date.now()&&p.expires<=Date.now()+TTL?p:null;}catch{return null;}}
 choice=valid(read(KEY));
 if(!choice||choice.mode!=='remember')purge();
 if(!choice)remove(KEY);
 function active(){
  if(choice&&choice.expires<=Date.now()){choice=null;purge();remove(KEY);}
  return choice?.mode==='remember';
 }
 function get(k){if(!KEYS.includes(k))return null;const remember=active();if(session.has(k))return session.get(k);return remember?read(k):null;}
 function set(k,v){if(!KEYS.includes(k))return;session.set(k,String(v));if(active())write(k,String(v));}
 function choose(mode){
  if(!['remember','session'].includes(mode))return;
  // Retain already selected values in this tab on withdrawal, not on disk.
  for(const k of KEYS){const v=get(k);if(v!==null)session.set(k,v);}
  choice={mode,expires:Date.now()+TTL};
  if(!write(KEY,JSON.stringify(choice))&&mode==='remember')choice={...choice,mode:'session'};
  if(choice.mode==='remember'){for(const [k,v] of session)write(k,v);}
  else purge();
  refresh();
 }
 const copy={
  it:{title:'Privacy e preferenze',intro:'Nessun cookie pubblicitario o tracciamento nel codice del gioco. Vuoi ricordare lingua, livree e musica su questo dispositivo?',session:'Solo sessione',remember:'Ricorda preferenze',policy:'Privacy e cookie',saved:'Preferenze memorizzate su questo dispositivo.',off:'Preferenze valide solo in questa scheda.',manage:'Modifica preferenze',reset:'Cancella preferenze salvate',cleared:'Preferenze salvate cancellate. Le impostazioni correnti restano fino alla chiusura della pagina.'},
  en:{title:'Privacy and preferences',intro:'No advertising cookies or tracking in the game code. Remember language, liveries and music on this device?',session:'Session only',remember:'Remember preferences',policy:'Privacy and cookies',saved:'Preferences saved on this device.',off:'Preferences apply to this tab only.',manage:'Change preferences',reset:'Clear saved preferences',cleared:'Saved preferences cleared. Current settings remain until the page closes.'}
 };
 function refresh(){
  active();
  const c=copy[(window.StarfrontI18n?.language??document.documentElement.lang)==='en'?'en':'it'];
  for(const el of document.querySelectorAll('[data-privacy-copy]'))el.textContent=c[el.dataset.privacyCopy];
  for(const el of document.querySelectorAll('[data-privacy-state]'))el.textContent=choice?.mode==='remember'?c.saved:choice?.mode==='session'?c.off:'';
  for(const el of document.querySelectorAll('[data-privacy-choice]'))el.setAttribute('aria-pressed',String(choice?.mode===el.dataset.privacyChoice));
  for(const el of document.querySelectorAll('[data-privacy-notice]'))el.hidden=!!choice;
 }
 window.StarfrontPreferences=Object.freeze({get,set,choose,get mode(){active();return choice?.mode??null;}});
 window.addEventListener('storage',e=>{
  if(e.key!==KEY&&e.key!==null)return;
  choice=valid(read(KEY));if(!choice||choice.mode!=='remember')purge();if(!choice)remove(KEY);refresh();
 });
 window.addEventListener('starfront-languagechange',refresh);
 document.addEventListener('DOMContentLoaded',()=>{
  for(const el of document.querySelectorAll('[data-privacy-choice]'))el.addEventListener('click',()=>choose(el.dataset.privacyChoice));
  for(const el of document.querySelectorAll('[data-privacy-reset]'))el.addEventListener('click',()=>{choose('session');const c=copy[document.documentElement.lang==='en'?'en':'it'];for(const s of document.querySelectorAll('[data-privacy-state]'))s.textContent=c.cleared;});
  refresh();
 });
})();
