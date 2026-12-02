// Explicit glass marker shared by procedural and imported cockpits.
// Mark complete triangles so glazing does not bleed into neighboring armour.
export const GLASS_COLOR=Object.freeze([.025,.075,.29]);
export const isGlassColor=(r,g,b)=>r<.06&&g<.12&&b>.24&&b<.34;
export function markImportedCockpit(vertices,type){
 const out=new Float32Array(vertices);let triangles=0;
 for(let i=0;i<out.length;i+=27){
  let x=0,y=0,z=0,r=0,g=0,b=0,ny=0;
  for(let k=0;k<27;k+=9){x+=out[i+k]/3;y+=out[i+k+1]/3;z+=out[i+k+2]/3;ny+=out[i+k+4]/3;r+=out[i+k+6]/3;g+=out[i+k+7]/3;b+=out[i+k+8]/3}
  // Raptor and Sentinel use the original dedicated canopy material from their CC0 assets.
  const glass=type==='raptor'?r>.55&&g>.20&&g<.31&&b<.18:
    type==='sentinel'?Math.max(r,g,b)<.045:
    type==='interceptor'&&Math.abs(x)<.65&&y>.31&&z>.23&&z<.76&&ny>-.10&&b-r>.095&&b-g>.035&&r<.48;
  if(glass){for(let k=0;k<27;k+=9)out.set(GLASS_COLOR,i+k+6);triangles++}
 }
 return {vertices:out,triangles};
}
