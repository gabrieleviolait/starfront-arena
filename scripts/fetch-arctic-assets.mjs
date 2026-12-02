import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {TREE_ASSETS,treeURL,ROCK_ASSETS} from '../public/arctic-assets.js';
const dest=new URL('../public/assets/arctic/',import.meta.url);await mkdir(dest,{recursive:true});
const entries=[...Object.entries(TREE_ASSETS).flatMap(([s,lods])=>lods.map(([file,sha],i)=>({file,sha,url:treeURL(s,i)}))),...ROCK_ASSETS];
for(const {file,sha,url} of entries){
 const path=new URL(file,dest);let data;
 try{data=await readFile(path);if(!sha||createHash('sha256').update(data).digest('hex')===sha){console.log('cached',file);continue;}}catch{}
 const r=await fetch(url);if(!r.ok)throw Error(file+': '+r.status);data=Buffer.from(await r.arrayBuffer());
 if(sha&&createHash('sha256').update(data).digest('hex')!==sha)throw Error('SHA-256 mismatch '+file);
 if(file.endsWith('.glb')&&data.toString('ascii',0,4)!=='glTF')throw Error('Not GLB');
 if(file.endsWith('.ktx2')&&data[0]!==171)throw Error('Not KTX2');
 await writeFile(path,data);console.log('saved',file,data.length);
}
