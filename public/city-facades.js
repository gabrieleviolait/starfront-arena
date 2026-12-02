// The same repeating panels supply the WebGL textures and the Canvas windows.
export const CITY_FACADES=[
 {span:90,rise:96,columns:6,floors:8,cladding:'#243b4c',frame:'#395669',glass:'#152a3a',rail:'#5496a8'},
 {span:96,rise:112,columns:4,floors:8,cladding:'#303849',frame:'#485267',glass:'#192c40',rail:'#637cac'},
 {span:108,rise:90,columns:6,floors:6,cladding:'#253e42',frame:'#3f5b5e',glass:'#142c35',rail:'#5aa298'},
];

export const FACADE_TEXTURE_SIZE=512;

export function createFacadePattern(style){
 const {columns,floors,cladding,frame,glass,rail}=CITY_FACADES[style];
 const windows=[],rects=[];
 const add=(x,y,w,h,color)=>rects.push({x,y,w,h,color});
 const w=1/columns,h=1/floors;
 const lamps=['#80b4c9','#a3c4ce','#659cac','#c8ae86','#a58167'];
 let seed=1903+style*137;
 const rand=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };

 add(0,0,1,1,cladding);
 for(let floor=0;floor<floors;floor++){
  const y=floor*h;
  const service=floor===floors-2;
  add(0,y,1,h*.095,'#101d2a');
  add(0,y+h*.095,1,h*.051,frame);
  for(let col=0;col<columns;col++){
   const x=col*w;
   const inset=(style===1?.08:.115)*w;
   const paneWidth=w-inset*2;
   const paneHeight=h*(service?.29:style===0?.73:.63);
   const paneY=y+h*(service?.43:.19);
   const occupied=rand()<(service?.42:.31);
   const lamp=lamps[Math.floor(rand()*lamps.length)];
   const pane=occupied?lamp:glass;
   add(x+inset-w*.025,paneY-h*.031,paneWidth+w*.05,paneHeight+h*.062,'#101d2a');
   add(x+inset,paneY,paneWidth,paneHeight,pane);
   add(x+inset,paneY,paneWidth,paneHeight*.12,occupied?'#7694a0':frame);
   add(x+inset,paneY+paneHeight*.75,paneWidth,paneHeight*.25,occupied?'#516d79':'#203745');
   if(style!==0||col%2===0){
    const mullion=x+inset+paneWidth*(style===1?.41:.62);
    add(mullion,paneY,w*.034,paneHeight,frame);
   }
   if(occupied)windows.push({x:x+inset,y:paneY,w:paneWidth,h:paneHeight,color:lamp});
   if(service){
    for(let slat=0;slat<3;slat++)add(x+inset,y+h*(.21+.53*slat/3),paneWidth,h*.042,frame);
   }
  }
  if(service)add(.014,y+h*.79,.972,h*.047,rail);
 }
 for(let col=0;col<columns;col+=style===2?2:columns){
  const x=col*w;
  add(x,0,w*.052,1,'#111f2a');
  add(x+w*.052,0,w*.038,1,frame);
  if(style===0||style===2)add(x+w*.09,0,w*.021,1,rail);
 }
 return {rects,windows};
}

export function paintFacade(ctx,pattern){
 const size=FACADE_TEXTURE_SIZE;
 for(const {x,y,w,h,color} of pattern.rects){
  ctx.fillStyle=color;
  ctx.fillRect(x*size,y*size,w*size,h*size);
 }
}
