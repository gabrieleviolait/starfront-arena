import {CAMOUFLAGE_PALETTES,SPECIAL_LIVERY_GLSL,SPECIAL_PAINT,specialColorAt,specialLiveryCode,hungerMask,frenzyMask,chaozPaint} from './ship-liveries.js?v=7';

// Each ship shares one lightweight shader, with class-specific alloy and finish.
// hull RGB; finish = roughness, metallic, reflectivity. No texture fetches.
export const SHIP_MATERIALS=Object.freeze({
 interceptor:{hull:[.40,.47,.54],finish:[.25,.84,.91],accent:[.19,.67,.91]},
 assault:{hull:[.49,.53,.58],finish:[.31,.79,.87],accent:[.86,.42,.13],detail:1},
 turtle:{hull:[.29,.37,.39],finish:[.48,.82,.78],accent:[.27,.73,.66],detail:1},
 heavy:{hull:[.35,.40,.45],finish:[.45,.78,.79],accent:[.62,.65,.38],detail:1},
 raptor:{hull:[.34,.345,.36],finish:[.235,.89,.95],accent:[.95,.055,.085],detail:1},
 sentinel:{hull:[.45,.52,.59],finish:[.32,.85,.91],accent:[.17,.54,.88],detail:1},
 renegade:{hull:[.27,.30,.35],finish:[.36,.86,.90],accent:[.80,.13,.20],detail:1},
 falcon:{hull:[.63,.67,.70],finish:[.24,.86,.92],accent:[.76,.61,.27],detail:1}
});
// Negative red is reserved for fixed finishes and emissive details in the vertex colors.
export const cannonSteel = shade => [-2,shade,0];
export const rackPaint = ([r,,b]) => [-8,r,r-b];
export const SHIP_LIGHT_COLORS = [[1,.13,.09],[.23,1,.48],[.96,.98,1]];

const glslPalette = name => CAMOUFLAGE_PALETTES.get(name).map(rgb => 'vec3(' + rgb.join(',') + ')');
const woodlandColors = glslPalette('woodland');
const urbanColors = glslPalette('urban');
const navalColors = glslPalette('naval');
const desertColors = glslPalette('desert');

export const SHIP_SURFACE_GLSL=`
uniform vec3 uHull,uFinish,uAccent,uGlassTint;
uniform bool uWoodland,uUrban,uNaval,uDesert,uTotalBlack;
uniform float uShipLed,uShipDetail;
uniform int uSpecialLivery;
${SPECIAL_LIVERY_GLSL}
float n(vec3 p);

vec3 camouflagePaint(vec3 local){
 vec3 p=local*vec3(.69,.94,.58)+vec3(11.9,5.6,17.2);
 float patches=n(p)*.78+n(p*2.15)*.22;
 float mottling=n(p*.82+vec3(4.,2.,8.));
 vec3 oliveOrGray=uNaval?${navalColors[0]}:uDesert?${desertColors[0]}:uUrban?${urbanColors[0]}:${woodlandColors[0]};
 vec3 forestOrCharcoal=uNaval?${navalColors[1]}:uDesert?${desertColors[1]}:uUrban?${urbanColors[1]}:${woodlandColors[1]};
 vec3 earthOrLightGray=uNaval?${navalColors[2]}:uDesert?${desertColors[2]}:uUrban?${urbanColors[2]}:${woodlandColors[2]};
 vec3 dark=uNaval?${navalColors[3]}:uDesert?${desertColors[3]}:uUrban?${urbanColors[3]}:${woodlandColors[3]};
 vec3 color=mix(oliveOrGray,forestOrCharcoal,smoothstep(.46,.51,patches));
 color=mix(color,earthOrLightGray,smoothstep(.64,.69,patches));
 return mix(color,dark,smoothstep(.69,.74,mottling));
}
vec3 cockpitGlass(vec3 N,vec3 V){
 vec3 R=reflect(-V,N);
 float nv=clamp(dot(N,V),0.,1.);
 float fresnel=.045+.955*pow(1.-nv,5.);
 float sky=smoothstep(-.40,.75,R.y);
 float horizon=1.-smoothstep(.012,.13,abs(R.y-.12));
 float reflection=pow(max(dot(R,normalize(vec3(-.40,.76,.52))),0.),12.);
 float glint=pow(max(dot(R,normalize(vec3(.58,.68,-.44))),0.),76.);
 vec3 tint=uGlassTint*(.21+.53*sky);
 vec3 environment=mix(vec3(.075,.105,.15),vec3(.39,.55,.69),sky);
 vec3 color=tint+environment*(.08+.91*fresnel);
 color+=vec3(.57,.74,.87)*reflection*.38;
 color+=vec3(.94,.97,1.)*glint*.59+vec3(.24,.35,.45)*horizon*.14;
 return color/(1.+.21*color);
}

// Exhaust sleeves, ceramic liners and chamber recesses keep their own colors.
vec3 engineSurface(vec3 metal,vec3 N,vec3 V){
 vec3 L=normalize(vec3(-.48,.76,-.44));
 float nl=max(dot(N,L),0.);
 float nv=clamp(dot(N,V),0.,1.);
 vec3 R=reflect(-V,N);
 float sky=smoothstep(-.6,.8,R.y);
 float rim=pow(1.-nv,3.);
 float exposure=smoothstep(.08,.51,dot(metal,vec3(.2126,.7152,.0722)));
 float glint=pow(max(dot(R,L),0.),mix(14.,42.,exposure));
 vec3 reflection=mix(vec3(.09,.10,.12),vec3(.36,.44,.55),sky);
 vec3 color=metal*(.38+.64*nl)+reflection*exposure*(.13+.38*rim);
 color+=vec3(1.,.92,.81)*glint*exposure*.24;
 return color/(1.+.22*color);
}
vec3 cannonSurface(float shade,vec3 N,vec3 V){
 vec3 key=normalize(vec3(-.48,.76,-.44));
 float light=max(dot(N,key),0.);
 float spec=pow(max(dot(N,normalize(key+V)),0.),22.);
 float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
 return vec3(shade*(.48+.42*light+.16*edge)+.24*spec*light);
}
// Brushed gunmetal with tight highlights on machined rings, a cooler edge
// reflection, and a genuinely dark recessed aperture. Only the new -2 tag
// with blue channel 1 uses this finish; legacy vents and trim are unchanged.
vec3 machinedCannonSurface(float shade,vec3 N,vec3 V){
 vec3 key=normalize(vec3(-.48,.76,-.44));
 float nl=max(dot(N,key),0.),nv=clamp(dot(N,V),0.,1.);
 vec3 R=reflect(-V,N);
 float sky=smoothstep(-.55,.8,R.y);
 float spec=pow(max(dot(N,normalize(key+V)),0.),36.);
 float rim=pow(1.-nv,3.);
 float exposure=smoothstep(.12,.45,shade);
 vec3 steel=vec3(.86,.91,.98)*shade*(.31+.60*nl+.13*sky);
 steel+=exposure*(vec3(.72,.80,.91)*spec*.34+vec3(.20,.27,.36)*rim*.30);
 return clamp(steel,0.,1.);
}
vec3 shipSurface(vec3 paint,vec3 N,vec3 V,vec3 local){
 if(paint.r<-7.5)return engineSurface(vec3(paint.g,paint.g-paint.b*.45,paint.g-paint.b),N,V);
 if(paint.r<-6.5)return paint.g<.5?vec3(.94,.07,.22):vec3(.10,.75,.98);
 if(paint.r<-5.5)return vec3(1.,.055,.075);
 if(paint.r<-4.5)return vec3(.80,.83,.86)*(.70+.30*max(N.y,0.));
 if(paint.r<-3.5){if(uSpecialLivery==0)return min(vec3(1.),uAccent*.95+vec3(.13));paint=vec3(.55);}
 if(paint.r<-2.5){
  if(paint.g<.5)return vec3(${SHIP_LIGHT_COLORS[0].join(',')});
  if(paint.g<1.5)return vec3(${SHIP_LIGHT_COLORS[1].join(',')});
  return vec3(${SHIP_LIGHT_COLORS[2].join(',')})*uShipLed;
 }
 if(paint.r<-1.5)return paint.b>.5?machinedCannonSurface(paint.g,N,V):cannonSurface(paint.g,N,V);
 if(paint.r<.06&&paint.g<.12&&paint.b>.24&&paint.b<.34)return cockpitGlass(N,V);
 // Negative red marks the fixed black cannon trim in the mesh.
 bool blackTrim=paint.r<0.;
 if(blackTrim)paint=vec3(.13);
 float lum=dot(paint,vec3(.2126,.7152,.0722));
 float sat=max(max(paint.r,paint.g),paint.b)-min(min(paint.r,paint.g),paint.b);
 // Preserve dark recesses and glass; compress baked lighting on neutral hull surfaces.
 float glass=smoothstep(.04,.18,paint.b-paint.r)*smoothstep(.01,.08,paint.b-paint.g)*(1.-smoothstep(.28,.50,lum));
 float markings=smoothstep(.12,.28,sat)*smoothstep(.12,.31,lum)*(1.-glass);
 float alloy=smoothstep(.12,.64,lum);
 vec3 base=mix(uHull*.25,uHull*1.44,alloy);
 base=mix(base,paint*.45+uAccent*.55,markings*.86);
 bool camouflage=uWoodland||uUrban||uNaval||uDesert;
 if(camouflage){
  vec3 camo=camouflagePaint(local)*(.73+.45*alloy);
  base=mix(base,camo,smoothstep(.07,.22,lum)*(1.-glass));
 }
 base=mix(base,vec3(.045,.15,.23)+paint*.32,glass*.9);
 // Total Black is a paint layer, like the other liveries, not a global
 // grayscale override. Leave glazing, recesses and fixed trim independent.
 float blackCoverage=(uTotalBlack||uSpecialLivery==2||uSpecialLivery==4)?smoothstep(.07,.22,lum)*(1.-glass):0.;
 base=mix(base,vec3(mix(.025,.105,alloy)),blackCoverage);
 float specialCoverage=(uSpecialLivery!=0)?smoothstep(.07,.22,lum)*(1.-glass):0.;
 float decal=0.;
 vec4 chaoz=vec4(0.);
 if(uSpecialLivery==1)base=mix(base,vec3(1.),specialCoverage);
 if(uSpecialLivery==2){decal=hungerMask(local);base=mix(base,vec3(.88,.018,.045),decal*specialCoverage);}
 if(uSpecialLivery==4){decal=frenzyMask(local);base=mix(base,vec3(.88,.018,.045),decal*specialCoverage);}
 if(uSpecialLivery==5){chaoz=chaozPaint(local,uTime);base=mix(base,chaoz.rgb,specialCoverage);}
 if(uSpecialLivery==3){decal=beastMask(local);base=mix(base,mix(vec3(.065,.205,.105),vec3(.98),decal),specialCoverage);}
 markings*=1.-specialCoverage;
 bool blackPaint=blackTrim;
 if(blackTrim){base=vec3(.045);glass=0.;markings=0.;}
 float rough=mix(mix(blackPaint?.53:camouflage?.77:uFinish.x,.49,blackCoverage),.14,glass);
 // Low-frequency finish variation and subtle shading on aft panels.
 float skin=(1.-glass)*(1.-smoothstep(.05,.46,specialCoverage))*smoothstep(.12,.27,lum);
 if(!blackTrim&&skin>.02){
  float patina=n(local*vec3(3.2,4.0,2.1)+vec3(2.3,8.1,4.7));
  float grime=smoothstep(.45,.81,patina)*smoothstep(.2,3.6,-local.z);
  base*=1.+skin*((patina-.5)*.15-grime*.18);
  rough=clamp(rough+skin*((patina-.5)*.15+grime*.19),.12,.87);
 }
 // Fine brushed alloy and short, irregular micro-scratches; no geometry or texture fetch.
 float grainDistance=1.-smoothstep(20.,95.,length(uEye-vWorld));
 float grainMask=grainDistance*skin*(1.-markings*.75)*(1.-blackCoverage*.75);
 if(grainMask>.015&&!blackTrim){
  float brush=n(local*vec3(19.,23.,2.8));
  float wear=n(local*vec3(3.1,4.7,1.9)+vec3(12.,7.,3.));
  float scratch=smoothstep(.77,.94,brush)*smoothstep(.48,.79,wear);
  base*=1.+grainMask*((brush-.5)*.045+scratch*.10);
  rough=clamp(rough+grainMask*((brush-.5)*.065-scratch*.08),.12,.87);
 }
 float metallic=mix(mix(blackPaint?.48:camouflage?.13:uFinish.y,.43,blackCoverage),.18,max(glass,markings*.60));
 if(uSpecialLivery==1||uSpecialLivery==3||uSpecialLivery==5)metallic=mix(metallic,.12,specialCoverage);
 if(uSpecialLivery==2||uSpecialLivery==4)metallic=mix(metallic,.17,decal*specialCoverage);
 vec3 key=normalize(vec3(-.49,.78,-.39));
 vec3 fill=normalize(vec3(.69,.31,.65));
 vec3 R=reflect(-V,N);
 float nv=max(dot(N,V),0.);
 float nl=max(dot(N,key),0.),nf=max(dot(N,fill),0.);
 float sky=smoothstep(-.65,.85,R.y);
 float softbox=pow(max(dot(R,normalize(vec3(-.33,.84,.42))),0.),mix(42.,7.,rough));
 float sidebox=pow(max(dot(R,normalize(vec3(.84,.24,-.48))),0.),mix(30.,6.,rough));
 float horizon=1.-smoothstep(.04,mix(.16,.42,rough),abs(R.y-.08));
 vec3 env=mix(vec3(.085,.096,.11),vec3(.42,.48,.56),sky)
          +vec3(.86,.87,.82)*softbox*.64+vec3(.33,.51,.73)*sidebox*.46
          +vec3(.22,.25,.30)*horizon*.28;
 vec3 f0=mix(vec3(.04),base,metallic);
 vec3 fresnel=f0+(1.-f0)*pow(1.-nv,5.);
 float power=mix(180.,18.,rough);
 float highlight=pow(max(dot(N,normalize(key+V)),0.),power)*nl;
 float highlight2=pow(max(dot(N,normalize(fill+V)),0.),power*.55)*nf;
 float ambient=camouflage?.41:.29;
 if(uSpecialLivery==1)ambient=mix(ambient,.69,specialCoverage);
 if(uSpecialLivery==3||uSpecialLivery==5)ambient=mix(ambient,.54,specialCoverage);
 if(uSpecialLivery==2||uSpecialLivery==4)ambient=mix(ambient,.55,decal*specialCoverage);
 vec3 diffuse=base*(ambient+.56*nl+.28*nf)*(1.-metallic*.44);
 vec3 reflected=env*fresnel*uFinish.z*(.67+.33*alloy);
 vec3 spec=(vec3(.96,.91,.82)*highlight+vec3(.49,.62,.80)*highlight2)*(.30+.43*metallic);
 vec3 rim=vec3(.13,.21,.30)*pow(1.-nv,3.)*(.25+.75*sky)*(.45+.55*alloy);
 vec3 result=blackPaint?vec3(dot(diffuse+reflected*.52+spec*.65+rim*.40,vec3(.2126,.7152,.0722))):diffuse+reflected+spec+rim;
 if(uUrban)result=mix(vec3(dot(result,vec3(.2126,.7152,.0722))),result,glass);
 // Broad fill keeps the additional armor geometry readable in shadow.
 if(uShipDetail>.5&&!blackPaint){
  float edgeLight=pow(1.-nv,2.4);
  result+=base*.16*(.45+.55*nf)+vec3(.15,.17,.19)*edgeLight*.30;
 }
 if(uSpecialLivery==1)result=mix(result,vec3(dot(result,vec3(.2126,.7152,.0722))),specialCoverage);
 if(uSpecialLivery==5)result+=chaoz.rgb*chaoz.a*.70*specialCoverage;
 // Soft shoulder avoids clipped highlights.
 return clamp(result/(1.+result*.28),0.,1.);
}
`;
const luminance = ([r,g,b]) => .2126*r+.7152*g+.0722*b;
const surfaceLight = ([x,y,z]) => Math.max(0,x*-.48+y*.76+z*-.44);

export function canvasCannonColor(shade,normal,machined=false){
 if(machined){const light=surfaceLight(normal),v=shade*(.36+.65*light);return 'rgb('+[.86,.91,.98].map(c=>Math.round(Math.min(1,c*v)*255)).join(',')+')';}
 const value=Math.round(shade*(.48+.48*surfaceLight(normal))*255);
 return 'rgb('+[value,value,value].join(',')+')';
}

export function canvasBlackColor(rgb,normal){
 const value=Math.round((.034+luminance(rgb)*.07+surfaceLight(normal)*.075)*255);
 return 'rgb('+[value,value,value].join(',')+')';
}

export function canvasCamouflageColor(rgb,normal,color){
 const shade=(.73+.45*luminance(rgb))*(.70+.40*surfaceLight(normal));
 return 'rgb('+color.map(v=>Math.round((v*shade+.035)*255)).join(',')+')';
}

// Returns null for protected mechanical/glass surfaces, letting the ordinary
// renderer retain their original appearance. Class paint accents (-4) are paint.
export function canvasSpecialRGB(color){
 if(Array.isArray(color)){
  if(color[0]===-4)return [.55,.55,.55];
  if(color[0]<0)return null;
  return color;
 }
 if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))return null;
 return [1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
}
export function canvasSpecialPaintable(color){
 const rgb=canvasSpecialRGB(color);
 if(!rgb)return false;
 const [r,g,b]=rgb,lum=luminance(rgb);
 const glass=(r<.06&&g<.12&&b>.24&&b<.34)||(b-r>.12&&b-g>.035&&lum<.40);
 return !glass&&lum>=.075;
}
export function canvasSpecialColor(color,normal,points,livery,time=0){
 if(!specialLiveryCode(livery)||!canvasSpecialPaintable(color))return null;
 const rgb=canvasSpecialRGB(color),shade=surfaceLight(normal);
 if(livery==='chaoz'){
  const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
  const {color:paint,energy}=chaozPaint(center,time);
  return 'rgb('+paint.map(v=>Math.round(255*Math.min(1,v*(.76+.24*shade+.30*energy)))).join(',')+')';
 }
 const paint=specialColorAt(points,livery);
 if(livery==='hunger'||livery==='frenzy'){
  const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
  const mask=livery==='frenzy'?frenzyMask(center):hungerMask(center),black=(.034+luminance(rgb)*.07+shade*.075);
  return 'rgb('+SPECIAL_PAINT.hunger.map(v=>Math.round(255*Math.min(1,black*(1-mask)+v*(.68+.32*shade)*mask))).join(',')+')';
 }
 const light=livery==='white'?.77+.23*shade:.70+.30*shade;
 return 'rgb('+paint.map(v=>Math.round(255*Math.min(1,v*light))).join(',')+')';
}

export function canvasEngineColor(metal,normal,facing){
 const light=surfaceLight(normal),rim=(1-Math.max(0,Math.min(1,facing)))**3;
 const exposure=Math.max(0,Math.min(1,(luminance(metal)-.08)/.43));
 const reflection=[.15,.20,.27];
 return metal.map((value,i)=>value*(.38+.64*light)+reflection[i]*exposure*(.13+.38*rim));
}

export function canvasMetalColor(hex,normal,material,accent=false,camouflageColor=null,totalBlack=false){
 if(!/^#[0-9a-f]{6}$/i.test(hex))return hex;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 if(accent)return hex;
 if(totalBlack){
  // Match the shader's protected blue glazing and dark recesses.
  const glass=rgb[2]-rgb[0]>.12&&rgb[2]-rgb[1]>.035&&luminance(rgb)<.40;
  if(glass||luminance(rgb)<.075)return hex;
  return canvasBlackColor(rgb,normal);
 }
 const sat=Math.max(...rgb)-Math.min(...rgb);
 if(sat>.12&&(!camouflageColor||rgb[2]-rgb[0]>.24))return hex;
 if(camouflageColor)return canvasCamouflageColor(rgb,normal,camouflageColor);
 const lum=luminance(rgb);
 const light=surfaceLight(normal);
 const value=(.36+lum*.96)*(.62+.71*light);
 const fill=.04+.09*Math.max(0,normal[1]);
 return 'rgb('+material.hull.map(v=>Math.round(Math.min(1,v*value+fill)*255)).join(',')+')';
}

// Opaque tinted canopy shading, not a transparent interior or a new camera mode.
export const COCKPIT_TINTS=Object.freeze({interceptor:[.10,.21,.33],assault:[.12,.24,.31],heavy:[.095,.19,.23],raptor:[.075,.13,.22],sentinel:[.12,.27,.39],falcon:[.18,.22,.25],renegade:[.075,.13,.22],turtle:[.10,.28,.32]});
