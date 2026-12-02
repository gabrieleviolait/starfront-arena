import {cleanMap,MAPS} from '../public/maps.js';
import {DurableObject} from 'cloudflare:workers';
import {makeMatch,joinMatch,leaveMatch,setInput,stepMatch,matchSnapshot,LIMIT,TICK,FLIGHT_VERSION} from '../public/sim.js';
export default {async fetch(req,env){const u=new URL(req.url);if(u.pathname==='/health')return Response.json({ok:true,service:'starfront-arena',maps:Object.keys(MAPS),flightVersion:FLIGHT_VERSION,roomProtocol:'v'+FLIGHT_VERSION},{headers:{'Cache-Control':'no-store'}});if(u.pathname!=='/socket')return new Response('Not found',{status:404});if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426});const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);if(allowed.length&&!allowed.includes(req.headers.get('Origin')))return new Response('Origin not allowed',{status:403});let room=u.searchParams.get('room')||'public';if(!['public','alpha','bravo','charlie'].includes(room.toLowerCase()))return new Response('Invalid room',{status:400});const map=u.searchParams.get('map')||'space';if(!Object.hasOwn(MAPS,map))return new Response('Invalid map',{status:400});return env.ARENA_ROOM.get(env.ARENA_ROOM.idFromName('v'+FLIGHT_VERSION+':'+map+':'+room.toLowerCase())).fetch(req)}};
export class ArenaRoom extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.world=makeMatch();
    this.clients=new Map();
    this.timer=null;
    this.ticks=0;
  }

  drop(id,now=Date.now()){
    if(!this.clients.delete(id))return;
    leaveMatch(this.world,id,now);
    if(!this.clients.size){
      clearInterval(this.timer);
      this.timer=null;
      this.ticks=0;
    }
  }

  async fetch(req){
    const map=req?.url?cleanMap(new URL(req.url).searchParams.get('map')):'space';
    if(!this.clients.size)this.world=makeMatch(map);
    if(this.world.map!==map)return new Response('Map mismatch',{status:409});
    if(this.clients.size>=LIMIT)return new Response('Room full',{status:503});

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
          joinMatch(this.world,id,m.name,m.ship,m.livery,now);
          entry.joined=true;
          server.send(JSON.stringify({type:'welcome',id,limit:LIMIT,map:this.world.map,flightVersion:FLIGHT_VERSION}));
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
    if(this.world.match.phase==='waiting')return;
    stepMatch(this.world,now);
    if(++this.ticks%2!==0)return;

    const data=JSON.stringify(matchSnapshot(this.world,now));
    for(const entry of this.clients.values()){
      if(entry.joined){
        try{entry.ws.send(data)}catch{this.drop(entry.id,now)}
      }
    }
  }
}
