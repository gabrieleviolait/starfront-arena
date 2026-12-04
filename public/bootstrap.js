import {nextPaint} from './preparation.js?v=1';
const screen=document.getElementById('boot-screen');
const status=document.getElementById('boot-status');
const retry=document.getElementById('boot-retry');
retry.onclick=()=>location.reload();
await nextPaint();
try{
 status.textContent='Inizializzazione motore di volo…';
 await nextPaint();
 await import('./game.js?v=overdrive-combat2');
 document.getElementById('game').inert=false;
 screen.hidden=true;
}catch(error){
 console.error('Starfront startup',error);
 status.textContent='Impossibile inizializzare il gioco.';
 document.getElementById('boot-detail').textContent='Verifica la connessione e riprova.';
 retry.hidden=false;
}
