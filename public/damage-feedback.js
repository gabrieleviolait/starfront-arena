// Combat feedback uses actual shield + hull loss, independent of weapon visuals.
export const DAMAGE_COLORS=Object.freeze({standard:'#ff9b27',advanced:'#ff3038',incoming:'#a71926'});
export function damageFeedback(e,pilotId){
 const incoming=e.id===pilotId;
 if(e.type==='hit'){
  if(!incoming&&e.owner!==pilotId)return null;
 }else if(!incoming||!['impact','hazardHit'].includes(e.type))return null;
 const amount=e.amount??e.damage;
 const unknownFatal=e.type==='hazardHit'&&!Number.isFinite(amount);
 if(!unknownFatal&&(!Number.isFinite(amount)||amount<=0))return null;
 return {
  target:e.id,incoming,pos:e.pos,missile:!!e.missile,
  label:unknownFatal?'FATALE':(incoming?'−':'')+String(Math.round(amount)||'<1'),
  color:incoming?DAMAGE_COLORS.incoming:e.missile?DAMAGE_COLORS.advanced:DAMAGE_COLORS.standard,
  sound:!incoming?(e.missile?'hitMissile':'hit'):e.type==='hazardHit'?'damageHeavy':e.type==='impact'?'damageHeavy':e.shield>=amount?'shieldHit':e.missile?'damageHeavy':'damage'
 };
}
