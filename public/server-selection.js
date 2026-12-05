import {SERVER_URL} from './config.js?v=community-scope1';
// UI/transport isolation only. No browser flag, hostname or message is authorization
// to grant currency. Future official rewards must originate in the official backend.
const loopback=hostname=>['localhost','127.0.0.1','[::1]'].includes(hostname);
function socketEndpoint(raw,page){
 const u=new URL(String(raw).trim());
 if(!['https:','http:','wss:','ws:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||!['/','/socket'].includes(u.pathname))throw new Error('Invalid server URL');
 const secure=u.protocol==='https:'||u.protocol==='wss:';
 if(!secure&&!(page.protocol==='http:'&&loopback(page.hostname)&&loopback(u.hostname)))throw new Error('Secure WebSocket required');
 u.protocol=secure?'wss:':'ws:';
 u.pathname='/socket';
 return u.href;
}
export function resolveServerConnection(kind='official',custom='',pageURL='https://starfront-arena.pages.dev/'){
 const page=new URL(pageURL),official=socketEndpoint(SERVER_URL,page);
 if(kind==='official')return Object.freeze({scope:'official',socketURL:official});
 if(kind!=='community')throw new Error('Unknown server selection');
 const socketURL=socketEndpoint(custom,page);
 if(socketURL===official)throw new Error('Use official server selection');
 return Object.freeze({scope:'community',socketURL});
}
// Explicit allowlist: never spread an account/session/wallet object onto the wire.
// Callsign and cosmetic loadout are public gameplay data, not account credentials.
export function guestJoinMessage(name,loadout){
 return {type:'join',name:String(name),ship:loadout.ship,livery:loadout.livery,missileLivery:loadout.missileLivery};
}
