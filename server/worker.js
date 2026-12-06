import {createSnapshotSerializer} from '../public/stealth.js';
import {cleanMap,MAPS} from '../public/maps.js';
import {DurableObject} from 'cloudflare:workers';
import {makeMatch,joinMatch,leaveMatch,setInput,stepMatch,matchSnapshot,arenaCapacity,TICK,FLIGHT_VERSION,cleanMode} from '../public/sim.js';
export const CHANNELS=['public','alpha','bravo','charlie'];
export function roomCandidates(map,room){
 return (map==='auto'?Object.keys(MAPS):[map]).flatMap(map=>(room==='auto'?CHANNELS:[room]).map(room=>({map,room})));
}
export function rankRooms(rooms,random=Math.random){
 return rooms.filter(r=>r.connected<arenaCapacity(r.map)).map(r=>({...r,random:random()})).sort((a,b)=>
  Number(b.joined>0)-Number(a.joined>0)||Number(b.phase==='playing')-Number(a.phase==='playing')||
  b.joined-a.joined||Number(b.connected>0)-Number(a.connected>0)||
  (a.joined===0&&b.joined===0?Number(b.room==='public')-Number(a.room==='public'):0)||a.random-b.random);
}
export const roomKey=(mode,map,room,chaoz=false)=>'v'+FLIGHT_VERSION+':'+mode+':'+(chaoz?'chaoz:':'')+map+':'+room;
const stubFor=(env,mode,map,room,chaoz=false)=>env.ARENA_ROOM.get(env.ARENA_ROOM.idFromName(roomKey(mode,map,room,chaoz)));
export default {async fetch(req,env){
 const u=new URL(req.url);
 if(u.pathname==='/health')return Response.json({ok:true,service:'starfront-arena',maps:Object.keys(MAPS),modes:['ffa','tdm'],variants:['chaoz'],flightVersion:FLIGHT_VERSION,roomProtocol:'v'+FLIGHT_VERSION},{headers:{'Cache-Control':'no-store'}});
 if(u.pathname!=='/socket')return new Response('Not found',{status:404});
 if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426});
 const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
 if(allowed.length&&!allowed.includes(req.headers.get('Origin')))return new Response('Origin not allowed',{status:403});
 const room=(u.searchParams.get('room')||'auto').toLowerCase(),map=u.searchParams.get('map')||'auto',mode=u.searchParams.get('mode')||'tdm',variant=u.searchParams.get('chaoz')??'0',chaoz=variant==='1';
 if(!['0','1'].includes(variant)||!['auto',...CHANNELS].includes(room)||map!=='auto'&&!Object.hasOwn(MAPS,map)||!['ffa','tdm'].includes(mode))return new Response('Invalid matchmaking selection',{status:400});
 u.searchParams.set('mode',mode);u.searchParams.set('map',map);u.searchParams.set('room',room);u.searchParams.set('chaoz',chaoz?'1':'0');
 if(map!=='auto'&&room!=='auto')return stubFor(env,mode,map,room,chaoz).fetch(new Request(u,req));
 u.pathname='/matchmake';
 return env.ARENA_ROOM.get(env.ARENA_ROOM.idFromName('v'+FLIGHT_VERSION+':matchmaker:'+mode+(chaoz?':chaoz':''))).fetch(new Request(u,req));
}};
export class ArenaRoom extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.env=env;this.matchmaking=Promise.resolve();
    // Matchmaker/status objects do not allocate a game until a socket joins.
    this.world=null;
    this.clients=new Map();
    this.timer=null;
    this.ticks=0;
  }

  drop(id,now=Date.now()){
    if(!this.clients.delete(id))return;
    if(this.world)leaveMatch(this.world,id,now);
    if(!this.clients.size){
      clearInterval(this.timer);
      this.timer=null;
      this.ticks=0;
    }
  }

  async quickJoin(req,u){
    const mode=cleanMode(u.searchParams.get('mode')),chaoz=u.searchParams.get('chaoz')==='1',candidates=roomCandidates(u.searchParams.get('map'),u.searchParams.get('room'));
    const statuses=await Promise.all(candidates.map(async c=>{
      try{
        const r=await stubFor(this.env,mode,c.map,c.room,chaoz).fetch('https://arena.internal/status');
        if(!r.ok)return null;
        return {...c,...await r.json()};
      }catch{return null;}
    }));
    for(const c of rankRooms(statuses.filter(Boolean))){
      const target=new URL(req.url);target.pathname='/socket';target.searchParams.set('map',c.map);target.searchParams.set('room',c.room);
      const response=await stubFor(this.env,mode,c.map,c.room,chaoz).fetch(new Request(target,req));
      if(response.status===101)return response;
      if(response.status!==503&&response.status!==409)return response;
    }
    return new Response('No compatible arena available',{status:503});
  }
  async fetch(req){
    const u=req?.url?new URL(req.url):null;
    if(u?.pathname==='/status')return Response.json({connected:this.clients.size,joined:[...this.clients.values()].filter(c=>c.joined).length,phase:this.world?.match.phase??'waiting'});
    if(u?.pathname==='/matchmake'){
      const task=this.matchmaking.then(()=>this.quickJoin(req,u));
      this.matchmaking=task.then(()=>{},()=>{});
      return task;
    }
    const map=u?cleanMap(u.searchParams.get('map')):'space',mode=u?cleanMode(u.searchParams.get('mode')):'ffa',room=u?.searchParams.get('room')||'public',chaoz=u?.searchParams.get('chaoz')==='1';
    if(!this.clients.size)this.world=makeMatch(map,arenaCapacity(map,mode),mode,chaoz);
    if(this.world.map!==map||this.world.match.mode!==mode||this.world.chaoz!==chaoz)return new Response('Arena mismatch',{status:409});
    if(this.clients.size>=this.world.match.slots)return new Response('Room full',{status:503});

    const [client,server]=Object.values(new WebSocketPair());
    server.accept();
    const id=crypto.randomUUID(),now=Date.now();
    const entry={id,ws:server,joined:false,window:now,count:0,last:now};
    this.clients.set(id,entry);
    server.addEventListener('close',()=>this.drop(id));
    server.addEventListener('error',()=>this.drop(id));
    server.addEventListener('message',e=>{
      if(!this.clients.has(id))return;
      try{
        if(typeof e.data!=='string'||e.data.length>1500){
          server.close(1009,'Message too large');
          return;
        }
        const now=Date.now();
        if(now-entry.window>=1000){entry.window=now;entry.count=0}
        if(++entry.count>45){server.close(1008,'Rate limit');return}
        entry.last=now;
        const m=JSON.parse(e.data);
        if(m.type==='join'&&!entry.joined){
          if(!joinMatch(this.world,id,m.name,m.ship,m.livery,now,m.missileLivery)){server.close(1013,'Room full');return;}
          entry.joined=true;
          server.send(JSON.stringify({type:'welcome',id,limit:this.world.match.slots,map:this.world.map,mode:this.world.match.mode,chaoz:this.world.chaoz,room,flightVersion:FLIGHT_VERSION}));
        }else if(m.type==='input'&&entry.joined){
          const p=this.world.players.get(id);
          if(p)setInput(this.world,p,m.input,m.seq);
        }else if(m.type==='ping'){
          server.send(JSON.stringify({type:'pong',t:m.t}));
        }
      }catch{server.close(1007,'Invalid message')}
    });
    if(!this.timer)this.timer=setInterval(()=>this.tick(),TICK*1000);
    return new Response(null,{status:101,webSocket:client});
  }

  tick(now=Date.now()){
    for(const entry of this.clients.values()){
      if(now-entry.last>(entry.joined?30000:10000)){
        this.drop(entry.id,now);
        try{entry.ws.close(1000,'Idle')}catch{}
      }
    }
    if(!this.world||this.world.match.phase==='waiting')return;
    stepMatch(this.world,now);
    if(++this.ticks%2!==0)return;

    const state=matchSnapshot(this.world,now),serialize=createSnapshotSerializer(state);
    for(const entry of this.clients.values()){
      if(entry.joined){
        try{entry.ws.send(serialize(entry.id))}catch{this.drop(entry.id,now)}
      }
    }
  }
}
