// The same repeating panels supply the WebGL textures and the Canvas windows.
export const CITY_FACADES=[
 {span:90,rise:96,columns:6,floors:8,cladding:'#101116',frame:'#20232a',glass:'#090d12',rail:'#ffffff'},
 {span:96,rise:112,columns:4,floors:8,cladding:'#141318',frame:'#24242a',glass:'#0c0e14',rail:'#ffffff'},
 {span:108,rise:90,columns:6,floors:6,cladding:'#0e1518',frame:'#20272a',glass:'#080f13',rail:'#ffffff'},
];

export const FACADE_TEXTURE_SIZE=512;

export function createFacadePattern(style){
 const {columns,floors,cladding,frame,glass,rail}=CITY_FACADES[style];
 const windows=[],rects=[];
 const add=(x,y,w,h,color)=>rects.push({x,y,w,h,color});
 const w=1/columns,h=1/floors;
 const lamps=['#ffffff','#ffffff','#777777','#777777','#777777'];
 let seed=1903+style*137;
 const rand=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };

 add(0,0,1,1,cladding);
 for(let floor=0;floor<floors;floor++){
  const y=floor*h;
  const service=floor===floors-2;
  add(0,y,1,h*.095,'#080b10');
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
   add(x+inset-w*.025,paneY-h*.031,paneWidth+w*.05,paneHeight+h*.062,'#080b10');
   add(x+inset,paneY,paneWidth,paneHeight,pane);
   add(x+inset,paneY,paneWidth,paneHeight*.12,occupied?lamp:frame);
   add(x+inset,paneY+paneHeight*.75,paneWidth,paneHeight*.25,occupied?lamp:glass);
   if(style!==0||col%2===0){
    const mullion=x+inset+paneWidth*(style===1?.41:.62);
    add(mullion,paneY,w*.034,paneHeight,frame);
   }
   if(occupied)windows.push({x:x+inset,y:paneY,w:paneWidth,h:paneHeight,color:lamp==='#ffffff'?'#ffffff':'#777777',animated:lamp==='#777777'});
   if(service){
    for(let slat=0;slat<3;slat++)add(x+inset,y+h*(.21+.53*slat/3),paneWidth,h*.042,frame);
   }
  }
  if(service)add(.014,y+h*.79,.972,h*.047,rail);
 }
 for(let col=0;col<columns;col+=style===2?2:columns){
  const x=col*w;
  add(x,0,w*.052,1,'#080b10');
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
