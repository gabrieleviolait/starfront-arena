import {HORIZON_WATER_GLSL,HORIZON_CLOUD_GLSL,atmospherePreset} from './horizon-materials.js?v=1';
import {egyptOasisGLSL} from './egypt-oases.js?v=1';
import {skyVert,sceneVert} from './jungle-light.js?v=4';
export {skyVert,sceneVert};
const noiseSource=`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
const vec3 sun=vec3(-.48,.76,-.438);
const vec3 haze=vec3(.87,.81,.68);
`;
export const egyptSkyFrag=`
uniform vec3 uRight,uUp,uForward,uEye;
uniform float uAspect,uFocal,uTime;
uniform bool uLow;
varying highp vec2 vCorner;
${noiseSource}
${HORIZON_CLOUD_GLSL}
void main(){
 vec3 ray=normalize(uForward+uRight*vCorner.x*uAspect/uFocal+uUp*vCorner.y/uFocal);
 float h=max(ray.y,0.);
 vec3 c=mix(vec3(.91,.80,.62),vec3(.19,.46,.70),pow(h,.48));
 c=mix(c,vec3(.11,.33,.60),smoothstep(.42,1.,h)*.60);
 float a=max(dot(ray,sun),0.);
 c+=vec3(.30,.18,.06)*pow(a,9.)+vec3(1.,.79,.43)*(.52*pow(a,95.)+1.5*smoothstep(.99945,.99975,a));
 float dust=noise(ray.xz/(h+.16)*3.2+vec2(uTime*.011,0.));
 c=mix(c,vec3(.90,.77,.55),(1.-smoothstep(.02,.23,h))*.17*dust);
 c=horizonLayeredClouds(c,uEye,ray,uTime,vec3(.72,.72,.69),vec3(.99,.95,.83),${atmospherePreset('egypt').cloudStrength.toFixed(2)});
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}
`;
export const egyptSceneFrag=`
uniform vec3 uEye;
uniform float uTime;
uniform bool uLow;
varying highp vec3 vPoint,vNormal,vColor;
varying mediump float vMaterial;
${noiseSource}
${HORIZON_WATER_GLSL}
float river(float z){return 900.+78.*sin(z*.0028)+39.*sin(z*.0061);}
float riverWidth(float z){return 145.+19.*sin(z*.004);}
float oasisRadius(vec2 p,vec2 c,vec2 radii,float phase){
 vec2 q=(p-c)/radii;float a=atan(q.y,q.x);
 return length(q)/(1.+.105*sin(a*3.+phase)+.055*cos(a*5.-phase));
}
float rectShade(vec2 p,vec2 c,vec2 halfsize){vec2 q=abs(p-c)-halfsize;return 1.-smoothstep(-2.,30.,max(q.x,q.y));}
void main(){
 vec3 p=vPoint,n=normalize(vNormal),color=vColor;
 float material=vMaterial,d=length(p-uEye);
 float light=.48+.60*max(dot(n,sun),0.)+.08*max(n.y,0.);
 float broad=noise(p.xz*.014+p.y*.008),fine=noise(p.xz*.55+p.y*.31);
 float close=1.-smoothstep(220.,1200.,d);
 if(material<.5||(material>7.5&&material<8.5)){
  float macro=noise(p.xz*.0047),mid=noise(p.xz*.038),drift=noise(p.xz*.009);
  float dune=sin(dot(p.xz,vec2(.017,.009))+drift*5.);
  float phase=dot(p.xz,vec2(.32,.13))+drift*13.+mid*2.;
  float ripple=sin(phase)+.24*sin(phase*2.+mid*2.);
  float grains=uLow?fine:noise(p.xz*1.4);
  vec3 sand=mix(vec3(.91,.81,.63),vec3(.72,.60,.42),macro);
  sand=mix(sand,vec3(.66,.56,.40),mid*.35);
  sand+=vec3(.035,.031,.023)*dune+vec3(.037,.029,.016)*ripple*close;
  sand+=(.045*(fine-.5)+.025*(grains-.5))*close;
  // Small-scale wind ripple normal: bright crests and shaded lee sides.
  float relief=(cos(phase)+.25*cos(phase*2.+mid*2.))*.13*close;
  vec3 sandNormal=normalize(n+vec3(relief,0.,relief*.40));
  light=.40+.66*max(dot(sandNormal,sun),0.)+.09*max(n.y,0.);
  if(material>7.5)sand*=.90+.14*broad;
  float bank=abs(p.x-river(p.z)),width=riverWidth(p.z);
  float water=(1.-smoothstep(width-1.,width+1.,bank))*step(material,.5);
  float shore=(1.-smoothstep(width+4.,width+65.,bank))*step(material,.5);
  float vegetation=smoothstep(.29,.76,noise(p.xz*.032)*.65+noise(p.xz*.085)*.35);
  float wet=(1.-smoothstep(width,width+12.,bank))*step(material,.5);
  sand=mix(sand,mix(vec3(.59,.52,.36),vec3(.30,.42,.21),vegetation),shore*.80*(1.-water));
  sand=mix(sand,vec3(.48,.44,.32),wet*.67*(1.-water));
  float shadow=rectShade(p.xz,vec2(-490.,-316.),vec2(325.,317.));
  shadow=max(shadow,rectShade(p.xz,vec2(205.,507.),vec2(190.,170.))*.65);
  float footDrift=shadow*smoothstep(.35,.76,drift)*(.4+.6*mid);
  sand=mix(sand,vec3(.76,.64,.45),footDrift*.24*step(material,.5));
  sand*=1.-shadow*.26*step(material,.5);
  // Three traveling wave fields. Derivatives are analytic, so specular
  // highlights follow the moving water instead of the old mismatched noise.
  vec2 xz=p.xz;
  float w1=dot(xz,vec2(.037,.069))-uTime*.67;
  float w2=dot(xz,vec2(-.096,.037))-uTime*.49;
  float w3=dot(xz,vec2(.20,.15))-uTime*.83;
  float warp=noise(xz*.016+vec2(.0,-uTime*.035));
  vec2 slopes=vec2(.037,.069)*cos(w1+warp*4.)*.42+vec2(-.096,.037)*cos(w2+warp*3.)*.28;
  if(!uLow)slopes+=vec2(.20,.15)*cos(w3+warp*5.)*.07*close;
  float oasis=100.;
  ${egyptOasisGLSL}
  float oasisWater=(1.-smoothstep(.985,1.015,oasis))*step(material,.5);
  if(max(water,oasisWater)>0.&&close>0.)slopes+=horizonWaterSlope(xz,uTime,close*.60);
  vec3 wn=normalize(vec3(-slopes.x,1.,-slopes.y)),view=normalize(uEye-p);
  float shallow=smoothstep(width-35.,width-1.,bank);
  float fresnel=.025+.60*pow(1.-clamp(dot(wn,view),0.,1.),5.);
  vec3 deep=mix(vec3(.055,.17,.16),vec3(.12,.29,.25),warp);
  vec3 waterColor=mix(deep,vec3(.32,.43,.26),shallow*.77);
  // Approximate sky reflection, not a second reflected scene render.
  vec3 reflection=reflect(-view,wn);
  vec3 reflectedSky=mix(vec3(.89,.80,.65),vec3(.25,.49,.69),pow(max(reflection.y,0.),.43));
  float bankSediment=shallow*smoothstep(.38,.76,noise(vec2(xz.x*.045,xz.y*.021-uTime*.08)));
  waterColor=mix(waterColor,vec3(.31,.36,.225),bankSediment*.29);
  waterColor=mix(waterColor,reflectedSky,fresnel);
  float spec=max(dot(reflection,sun),0.);
  waterColor+=vec3(.88,.82,.67)*(.11*pow(spec,18.)+.13*pow(spec,54.));
  float bridgeShade=max(1.-smoothstep(16.,62.,abs(p.z+850.)),1.-smoothstep(16.,62.,abs(p.z-830.)));
  waterColor*=1.-bridgeShade*.36;
  float shoreline=(1.-smoothstep(.2,4.2,abs(bank-width+1.6)))*(.35+.65*noise(vec2(p.z*.045,uTime*.12)));
  waterColor+=vec3(.17,.18,.12)*shoreline*.28;
  // Irregular spring-fed pools are shaded on the actual terrain, with
  // no raised planes, depth conflicts or collision changes.
  float oasisBank=(1.-smoothstep(1.05,1.48,oasis))*step(material,.5);
  float oasisWet=(1.-smoothstep(1.01,1.16,oasis))*step(material,.5);
  sand=mix(sand,mix(vec3(.48,.43,.26),vec3(.27,.39,.19),vegetation),oasisBank*.84);
  sand=mix(sand,vec3(.32,.33,.23),oasisWet*.65);
  float oasisShallow=smoothstep(.72,1.02,oasis);
  vec3 oasisColor=mix(vec3(.035,.23,.22),vec3(.31,.43,.28),oasisShallow*.79);
  oasisColor=mix(oasisColor,reflectedSky,fresnel*.87);
  oasisColor+=vec3(.10,.12,.08)*pow(.5+.5*sin(w1*.8+w2*.3),5.)*.17;
  color=mix(mix(sand,waterColor,water),oasisColor,oasisWater);
  light=mix(light,1.,max(water,oasisWater));
 }else if(material>14.5){
  // Carved guardian sandstone, not the rectangular masonry shader.
  float grain=noise(p.xz*.19+p.y*.23);
  float weather=noise(p.xz*.033+p.y*.05);
  float strata=noise(vec2(p.x*.054+p.z*.035,p.y*.19));
  float erosion=smoothstep(.52,.9,weather);
  color*=.82+.22*weather+.11*grain;
  if(material<15.5){
   color=mix(color,vec3(.45,.37,.27),erosion*.23);
   color+=(strata-.5)*.045;
   float hairline=1.-smoothstep(.007,.027,abs(noise(vec2((p.x+p.z)*.07,p.y*.12))-.5));
   color*=1.-hairline*erosion*.16*close;
  }else if(material<16.5){color*=.73+.18*strata;}
  else{
   // Oxidised mineral inlay, restrained reflection rather than a glowing HUD.
   float glint=pow(max(dot(reflect(-sun,n),normalize(uEye-p)),0.),19.);
   color+=vec3(.09,.15,.13)*glint;
  }
 }else if(material>11.5){
  // Actual segmented arch blocks: light weathered sandstone, without a
  // painted rectangular brick pattern across the curved arch profiles.
  float grain=noise(vec2(p.x*.28+p.z*.09,p.y*.31));
  color*=.85+.22*broad+.13*grain;
  color=mix(color,vec3(.48,.43,.34),smoothstep(.59,.87,broad)*.14);
 }else if(material>10.5){
  // Dressed bridge limestone: smaller offset ashlar, restrained wet staining.
  float lane=abs(n.x)>abs(n.z)?p.z:p.x;
  float row=floor((p.y+76.)/5.6);
  vec2 q=abs(n.y)>.7?p.xz/12.:vec2((lane+mod(row,2.)*5.7)/11.4,(p.y+76.)/5.6);
  vec2 f=fract(q);float seam=smoothstep(.012,.065,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  color*=mix(.72,1.,seam)*(.88+.17*hash(floor(q))+.10*broad);
  float stain=(1.-smoothstep(1.,9.,p.y+76.))*smoothstep(.25,.78,broad);
  color=mix(color,vec3(.37,.39,.27),stain*.58);
  color+=(fine-.5)*.045*close;
 }else if(material>9.5){
  // Limestone slabs are the actual floor material, not a depth-biased overlay.
  vec2 uv=p.xz/12.;vec2 edge=abs(fract(uv)-.5);
  float joint=smoothstep(.465,.493,max(edge.x,edge.y));
  color*=.91+.14*hash(floor(uv))+.08*broad;
  color*=1.-joint*.23; color+=(fine-.5)*.032*close;
 }else if(material>8.5){
  // The actual courses and bevelled ashlar carry the joints. No fake
  // horizontal stripe pattern crossing the real block geometry.
  float mineral=noise(p.xz*.095+p.y*.23);
  float weather=noise(p.xz*.027+p.y*.033);
  float pores=noise(p.xz*.78+p.y*.63);
  float worn=smoothstep(.67,.92,weather);
  color*=.76+.28*weather+.13*mineral;
  color+=(fine-.5)*.045*close-(.025+.024*worn)*smoothstep(.75,.95,pores)*close;
  float strata=noise(vec2((p.x+p.z)*.035,p.y*.22));
  color=mix(color,vec3(.59,.50,.36),smoothstep(.69,.94,strata)*.22);
  float sandDust=(1.-smoothstep(-70.,-18.,p.y))*smoothstep(.26,.75,weather);
  color=mix(color,vec3(.77,.68,.49),sandDust*.34);
  if(!uLow){
   float crack=1.-smoothstep(.009,.034,abs(noise(vec2((p.x+p.z)*.084,p.y*.16))-.5));
   color*=1.-crack*smoothstep(.53,.82,weather)*.19*close;
  }
 }else if(material<3.5){
  float horizontal=step(.62,abs(n.y)),row=floor(p.y/8.5);
  float lane=abs(n.x)>abs(n.z)?p.z:p.x;
  vec2 q=mix(vec2((lane+mod(row,2.)*9.)/19.,p.y/8.5),p.xz/19.,horizontal);
  vec2 f=fract(q);
  float seam=smoothstep(.015,.065,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  float block=.87+.22*hash(floor(q));
  color*=block*(.69+.31*seam)*(.88+.21*broad);
  color+=(fine-.5)*.045*close;
  if(material>1.5&&material<2.5){
   float band=step(.72,fract((p.y+76.)/37.))*(1.-horizontal);
   vec2 g=fract(vec2(lane/13.,p.y/9.));
   // Stylized decorative relief motifs, not purported readable hieroglyphs.
   float glyph=0.;
   float symbol=mod(floor(lane/13.),3.);
   if(symbol<1.){
    vec2 k=(g-vec2(.5,.55))*vec2(1.,1.8);
    glyph=1.-smoothstep(.025,.055,abs(length(k)-.27));
    glyph=max(glyph,(1.-smoothstep(.035,.075,abs(g.x-.5)))*step(.12,g.y)*step(g.y,.38));
   }else if(symbol<2.){
    float wing=abs(g.y-(.34+.42*abs(g.x-.5)));
    glyph=(1.-smoothstep(.035,.07,wing))*step(.15,g.x)*step(g.x,.85);
    glyph=max(glyph,(1.-smoothstep(.025,.055,abs(g.x-.5)))*step(.26,g.y)*step(g.y,.76));
   }else{
    glyph=(1.-smoothstep(.025,.06,abs(g.x-.5)))*step(.12,g.y)*step(g.y,.83);
    glyph=max(glyph,(1.-smoothstep(.035,.065,abs(g.y-.62)))*step(.23,g.x)*step(g.x,.77));
    glyph=max(glyph,(1.-smoothstep(.025,.05,abs(length((g-vec2(.5,.76))*vec2(1.,1.6))-.13))));
   }
   float worn=.55+.45*smoothstep(.22,.75,broad);
   vec3 pigment=mix(vec3(.43,.29,.16),vec3(.30,.39,.39),step(1.5,symbol));
   color=mix(color,pigment,band*glyph*.57*close*worn);
  }
  if(material>2.5){
   float rings=sin(p.y*.59);
   color*=.92+.10*rings;
   color=mix(color,vec3(.51,.43,.28),smoothstep(.91,.995,rings)*.16);
  }
 }else if(material<4.5){
  float bark=noise(p.xz*.8+p.y*.06);
  color*=.67+.40*bark+.12*sin(p.y*1.1);
 }else if(material<5.5){
  light=.62+.46*abs(dot(n,sun));
  color*=.76+.32*broad+.10*fine;
 }else if(material<6.5){
  color*=.85+.22*broad;
 }else{
  light=1.;color*=.92+.08*sin(uTime*5.+p.z*.07);
 }
 // Warm bounce light within the real open galleries. Outside retains
 // harsh desert sunlight; the chamber roof and walls darken the interior.
 vec2 q=abs(p.xz-vec2(-570.,-390.));
 float hall=(1.-smoothstep(88.,107.,q.x))*(1.-smoothstep(88.,107.,q.y));
 float tunnel=max((1.-smoothstep(36.,43.,q.x))*(1.-smoothstep(205.,303.,q.y)),(1.-smoothstep(36.,43.,q.y))*(1.-smoothstep(205.,303.,q.x))*(1.-smoothstep(54.,60.,p.y)));
 float inside=max(hall,tunnel)*(1.-smoothstep(128.,145.,p.y));
 if(material<6.5||material>7.5){
  color*=light*mix(1.,.49,inside);
  float lamp=exp(-abs(fract((p.z+390.)/48.)-.5)*4.)*inside;
  color+=vec3(.19,.085,.025)*lamp;
 }else color*=light;
 float mist=smoothstep(430.,6300.,d)*.69+(1.-smoothstep(-50.,190.,p.y))*smoothstep(360.,3700.,d)*.24;
 mist*=1.-inside*.85;
 float forwardScatter=pow(max(0.,dot(normalize(p-uEye),sun)),8.);
 vec3 dustyHaze=mix(haze,vec3(.96,.80,.54),forwardScatter*.38);
 gl_FragColor=vec4(mix(clamp(color,0.,1.),dustyHaze,min(.94,mist)),1.);
}
`;
