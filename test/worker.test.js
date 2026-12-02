import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
// Exercise the real room implementation with in-memory WebSocket/Response adapters.
// This is not a substitute for a Wrangler/Cloudflare integration test.
test('two clients join the same room and receive authoritative state',async()=>{
const original={Response:globalThis.Response,WebSocketPair:globalThis.WebSocketPair};
class Sock{constructor(){this.handlers={};this.out=[]}accept(){}addEventListener(k,f){(this.handlers[k]??=[]).push(f)}emit(k,v){for(const f of this.handlers[k]||[])f(v)}send(v){this.peer.out.push(JSON.parse(v))}close(){this.emit('close',{})}}
class Pair{constructor(){let a=new Sock(),b=new Sock();a.peer=b;b.peer=a;this[0]=a;this[1]=b;}}
class UpgradeResponse{constructor(body,options){this.body=body;Object.assign(this,options)}}
globalThis.WebSocketPair=Pair;globalThis.Response=UpgradeResponse;
let source=await readFile(new URL('../server/worker.js',import.meta.url),'utf8');source=source.replace("import {DurableObject} from 'cloudflare:workers';","class DurableObject {constructor(){}}").replace("'../public/sim.js'",JSON.stringify(new URL('../public/sim.js',import.meta.url).href)).replace("'../public/maps.js'",JSON.stringify(new URL('../public/maps.js',import.meta.url).href));
let room;try{const {ArenaRoom}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));room=new ArenaRoom({},{});const a=(await room.fetch({})).webSocket,b=(await room.fetch({})).webSocket;clearInterval(room.timer);room.timer=null;a.peer.emit('message',{data:JSON.stringify({type:'join',name:'A',ship:'assault'})});b.peer.emit('message',{data:JSON.stringify({type:'join',name:'B',ship:'heavy'})});const id=a.out[0].id;a.peer.emit('message',{data:JSON.stringify({type:'input',seq:7,input:{throttle:1,fire:true}})});room.tick();room.tick();for(const sock of [a,b]){let state=sock.out.find(x=>x.type==='state');assert.equal(state.players.length,2);assert.equal(state.players.find(x=>x.id===id).seq,7);assert.equal(state.players.find(x=>x.id===id).kills,0);assert.ok(state.shots.length>0)}a.peer.close();assert.equal(room.world.players.size,1);b.peer.close();assert.equal(room.clients.size,0)}finally{if(room?.timer)clearInterval(room.timer);Object.assign(globalThis,original)}
});
