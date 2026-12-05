// Pilot Legacy preparation only. These values are NOT spendable balances or account credentials.
// Future balances, inventories and purchases must be issued and validated by an authenticated server.
export const ECONOMY_POLICY=Object.freeze({
 enabled:false,authenticationEnabled:false,purchasesEnabled:false,
 freeToPlay:true,payToWin:false,
 officialProgressionOnly:true,communityRewards:false,offlineRewards:false,walletAuthority:'official-backend',
 statement:'Free to Play. Never Pay to Win.',
 currencies:Object.freeze({
  SC:Object.freeze({code:'SC',name:'Star Credits',source:'gameplay',cosmeticOnly:true}),
  NC:Object.freeze({code:'NC',name:'Nova Credits',source:'premium',cosmeticOnly:true})
 }),
 cosmeticCategories:Object.freeze(['starship-liveries','missile-liveries','engine-colors','destruction-effects','flight-trails','pilot-emblems','profile-titles-badges'])
});
export function createGuestEconomy(){
 return Object.freeze({status:'guest',accountId:null,preview:true,balances:Object.freeze({SC:0,NC:0}),inventory:Object.freeze([])});
}
export function setupPilotEconomy(doc){
 const state=createGuestEconomy(),account=doc.getElementById('pilot-account');
 for(const el of doc.querySelectorAll('[data-credit-balance]')){
  const code=el.dataset.creditBalance;
  if(Object.hasOwn(state.balances,code))el.textContent=String(state.balances[code]);
 }
 if(account){
  doc.addEventListener('click',e=>{if(account.open&&!account.contains(e.target))account.open=false;});
  account.addEventListener('keydown',e=>{if(e.key==='Escape'&&account.open){account.open=false;account.querySelector('summary')?.focus();}});
 }
 return state;
}
