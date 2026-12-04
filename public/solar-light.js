// Shared solar art profile: no gameplay or camera-dependent spawning.
export const SOLAR_RADIUS=340;
export const SOLAR_HALO_RADIUS=1190;
export const SOLAR_LIGHT_GAIN=1.18;
export const SOLAR_HALO_KIND=34;
// The outer halo fades completely at the edge; radial shape is roll-invariant.
export const SOLAR_HALO_GLSL=`
if(uKind==34.){
 float r=length(vLocal.xy);
 float hot=exp(-r*r*22.);
 float corona=exp(-r*r*7.);
 float scatter=exp(-r*r*2.7);
 float edge=1.-smoothstep(.72,1.,r);
 vec3 emission=vec3(1.,.94,.76)*hot*.85+vec3(1.,.66,.25)*corona*.48+vec3(.94,.38,.09)*scatter*.16;
 gl_FragColor=vec4(emission,edge);return;
}
`;
export function drawSolarHalo(ctx,sun,radius){
 const outer=radius*SOLAR_HALO_RADIUS/SOLAR_RADIUS;
 if(!(outer>0&&Number.isFinite(outer)))return;
 ctx.save();ctx.globalCompositeOperation='lighter';
 const glow=ctx.createRadialGradient(sun.x,sun.y,0,sun.x,sun.y,outer);
 for(const [offset,color] of [[0,'rgba(255,244,218,1)'],[.285,'rgba(255,203,119,.78)'],[.46,'rgba(255,153,56,.39)'],[.72,'rgba(255,112,30,.12)'],[1,'rgba(255,90,20,0)']])glow.addColorStop(offset,color);
 ctx.fillStyle=glow;ctx.beginPath();ctx.arc(sun.x,sun.y,outer,0,Math.PI*2);ctx.fill();ctx.restore();
}
export function drawSolarDisk(ctx,sun,radius){
 const disk=ctx.createRadialGradient(sun.x,sun.y,0,sun.x,sun.y,radius);
 disk.addColorStop(0,'#fffff8');disk.addColorStop(.76,'#fff8df');disk.addColorStop(1,'#ffd891');
 ctx.fillStyle=disk;ctx.beginPath();ctx.arc(sun.x,sun.y,radius,0,Math.PI*2);ctx.fill();
}
