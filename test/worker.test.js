import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FLIGHT_VERSION,LIMIT} from '../public/sim.js';

// Exercise the room with in-memory WebSocket/Response adapters.
test('online rooms replace bots with pilots and restart together after the final standings',async()=>{
  const original={Response:globalThis.Response,WebSocketPair:globalThis.WebSocketPair};
  class Sock{
    constructor(){this.handlers={};this.out=[]}
    accept(){}
    addEventListener(k,f){(this.handlers[k]??=[]).push(f)}
    emit(k,v){for(const f of this.handlers[k]||[])f(v)}
    send(v){this.peer.out.push(JSON.parse(v))}
    close(){this.emit('close',{})}
  }
  class Pair{
    constructor(){
      const a=new Sock(),b=new Sock();
      a.peer=b;
      b.peer=a;
      this[0]=a;
      this[1]=b;
    }
  }
  class UpgradeResponse{
    constructor(body,options){Object.assign(this,options)}
  }
  globalThis.WebSocketPair=Pair;
  globalThis.Response=UpgradeResponse;
  let source=await readFile(new URL('../server/worker.js',import.meta.url),'utf8');
  source=source.replace("import {DurableObject} from 'cloudflare:workers';","class DurableObject {constructor(){}}")
    .replace("'../public/sim.js'",JSON.stringify(new URL('../public/sim.js',import.meta.url).href))
    .replace("'../public/stealth.js'",JSON.stringify(new URL('../public/stealth.js',import.meta.url).href))
    .replace("'../public/maps.js'",JSON.stringify(new URL('../public/maps.js',import.meta.url).href));

  let room;
  try{
    const {ArenaRoom}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
    room=new ArenaRoom({},{});
    const connect=async()=>{
      const {webSocket}=await room.fetch({});
      clearInterval(room.timer);
      return webSocket;
    };
    const send=(socket,message)=>socket.peer.emit('message',{data:JSON.stringify(message)});
    const state=socket=>socket.out.findLast(x=>x.type==='state');
    const tick=(now=Date.now())=>{
      for(const entry of room.clients.values())entry.last=now;
      room.tick(now);
      room.tick(now);
    };
    const a=await connect(), b=await connect();
    assert.equal(room.world.match.phase,'waiting');
    send(a,{type:'join',name:'A',ship:'assault',livery:'woodland',missileLivery:'naval',accountId:'forged',balances:{SC:999,NC:999},serverScope:'official'});
    const {id,flightVersion}=a.out[0];
    const end=room.world.match.endsAt;
    assert.equal(flightVersion,FLIGHT_VERSION);
    tick(end-600000);
    assert.equal(state(a).match.remainingMs,600000);
    assert.equal(state(a).players.length,LIMIT);
    assert.equal(state(a).players.filter(p=>p.bot).length,LIMIT-1);
    const replaced=room.world.players.get('bot-1');
    const local=room.world.players.get(id);
    const before=JSON.stringify(local);
    for(const type of ['reward','claimReward','credit','purchase','matchResult','economy','wallet'])send(a,{type,accountId:'forged',serverScope:'official',SC:999,NC:999,kills:100});
    assert.equal(JSON.stringify(local),before);
    for(const key of ['accountId','balances','SC','NC','serverScope'])assert.equal(Object.hasOwn(local,key),false,key);
    local.kills=3;
    local.deaths=2;
    local.lockId=replaced.id;
    local.lockTime=1;
    room.world.shots.push({owner:replaced.id});

    send(b,{type:'join',name:'B',ship:'heavy',livery:'constructor',missileLivery:'__proto__'});
    const otherId=b.out[0].id;
    assert.equal(room.world.players.get(otherId).slot,replaced.slot);
    assert.equal(room.world.shots.length,0);
    assert.equal(local.lockId,null);
    assert.equal(room.world.match.endsAt,end);
    assert.equal(local.kills,3);
    send(a,{type:'input',seq:6,input:{evasiveRoll:true}});
    send(a,{type:'input',seq:7,input:{throttle:1,fire:true}});
    tick();
    for(const socket of [a,b]){
      const current=state(socket);
      assert.equal(current.players.length,LIMIT);
      assert.equal(current.players.filter(p=>p.bot).length,LIMIT-2);
      assert.equal(current.players.find(p=>p.id===id).livery,'woodland');
      assert.equal(current.players.find(p=>p.id===id).missileLivery,'naval');
      assert.equal(current.players.find(p=>p.id===otherId).livery,'base');
      assert.equal(current.players.find(p=>p.id===otherId).missileLivery,'base');
      assert.equal(current.players.find(p=>p.id===id).seq,7);
      assert.equal(current.players.find(p=>p.id===id).rollCd,4.95);
      assert.ok(current.shots.some(s=>s.owner===id));
    }

    Object.assign(room.world.players.get(otherId),{kills:3,deaths:1});
    tick(end);
    const final=state(a).match;
    assert.deepEqual(final,state(b).match);
    assert.equal(final.phase,'intermission');
    assert.equal(final.remainingMs,10000);
    assert.equal(final.standings.length,LIMIT);
    assert.deepEqual(final.standings.slice(0,2).map(p=>p.id),[otherId,id]);

    const frozenTime=room.world.time;
    send(a,{type:'input',seq:8,input:{fire:true,evasiveRoll:true}});
    b.peer.close();
    tick(end+9999);
    assert.equal(room.world.time,frozenTime);
    assert.equal(room.world.players.get(id).seq,7);
    assert.equal(state(a).match.remainingMs,1);
    assert.deepEqual(state(a).match.standings,final.standings);
    assert.equal(state(a).players.filter(p=>p.bot).length,LIMIT-1);
    assert.equal(room.world.players.get(replaced.id).slot,replaced.slot);

    tick(end+10000);
    const next=state(a);
    assert.deepEqual(next.match,{round:2,phase:'playing',mode:'ffa',chaoz:false,remainingMs:600000,standings:[]});
    assert.ok(next.players.every(p=>p.kills===0&&p.deaths===0&&p.dead===0));
    assert.equal(next.players.find(p=>p.id===id).livery,'woodland');
    assert.equal(next.players.find(p=>p.id===id).missileLivery,'naval');
    assert.equal(next.shots.length,0);
    a.peer.close();
    assert.equal(room.clients.size,0);
    assert.equal(room.world.players.size,0);
    assert.equal(room.world.match.phase,'waiting');
  }finally{
    if(room?.timer)clearInterval(room.timer);
    Object.assign(globalThis,original);
  }
});
