import {nextPaint} from './preparation.js?v=1';
import {registerPublicAssets} from './cache-controls.js?v=1';
void registerPublicAssets();
const screen=document.getElementById('boot-screen');
const status=document.getElementById('boot-status');
const retry=document.getElementById('boot-retry');
retry.onclick=()=>location.reload();
await nextPaint();
try{
 status.textContent='Inizializzazione motore di volo…';
 await nextPaint();
 await import('./game.js?v=renegade-tail3-sentinel2');
 document.getElementById('game').inert=false;
 screen.hidden=true;
}catch(error){
 console.error('Starfront startup',error);
 status.textContent='Impossibile inizializzare il gioco.';
 document.getElementById('boot-detail').textContent='Verifica la connessione e riprova.';
 retry.hidden=false;
}
