import {HORIZON_WATER_GLSL,HORIZON_CLOUD_GLSL,atmospherePreset} from './horizon-materials.js?v=1';
import {JUNGLE_STONE,TEMPLE_Z} from './jungle-map.js';
import {templeTorches,torchLightGLSL} from './jungle-detail.js?v=3';
const torchCode= torchLightGLSL(templeTorches(JUNGLE_STONE,TEMPLE_Z));
const noiseSource=`
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloudNoise(vec2 p){return noise(p)*.57+noise(p*2.08)*.28+noise(p*4.22)*.15;}
const vec3 sun=vec3(-.49,.76,-.42);
const vec3 haze=vec3(.69,.80,.71);
`;

export const skyVert=`
attribute vec2 aCorner;
varying highp vec2 vCorner;
void main(){vCorner=aCorner;gl_Position=vec4(aCorner,1.,1.);}
`;
export const skyFrag=`
uniform vec3 uRight,uUp,uForward,uEye;
uniform float uAspect,uFocal,uTime;
uniform bool uLow;
varying highp vec2 vCorner;
${noiseSource}
${HORIZON_CLOUD_GLSL}
void main(){
 vec3 ray=normalize(uForward+uRight*vCorner.x*uAspect/uFocal+uUp*vCorner.y/uFocal);
 float height=max(ray.y,0.);
 vec3 color=mix(vec3(.79,.88,.86),vec3(.13,.48,.79),pow(height,.57));
 color=mix(color,vec3(.075,.37,.72),smoothstep(.42,1.,height)*.63);
 float alignment=max(dot(ray,normalize(sun)),0.);
 color+=vec3(.30,.21,.08)*pow(alignment,15.);
 if(height>.015){
  vec2 p=uEye.xz*.0005+ray.xz/(height+.12)*3.1+vec2(uTime*.009,-uTime*.004);
  float cover=uLow?cloudNoise(p):cloudNoise(p+vec2(noise(p*.71),noise(p*.67+12.)));
  float density=smoothstep(.48,.65,cover+.034*noise(p*10.));
  float top=cloudNoise(p+vec2(.13,-.1));
  vec3 cloud=mix(vec3(.67,.76,.80),vec3(1.,.98,.91),smoothstep(.39,.66,top+height*.09));
  color=mix(color,cloud,density*smoothstep(.015,.18,height));
 }
 color=horizonLayeredClouds(color,uEye,ray,uTime,vec3(.62,.72,.74),vec3(.99,.97,.91),${atmospherePreset('jungle').cloudStrength.toFixed(2)});
 // Normalize the sun direction: its previous length was below one, so the disk threshold was unreachable.
 float disk=smoothstep(.99930,.99978,alignment);
 color+=vec3(1.,.88,.56)*(.22*pow(alignment,48.)+.36*pow(alignment,210.));
 color=mix(color,vec3(1.,.98,.85),disk);
 gl_FragColor=vec4(color,1.);
}
`;
export const sceneVert=`
attribute vec3 aPoint,aNormal,aColor;
attribute float aMaterial;
uniform vec3 uEye,uRight,uUp,uForward;
uniform float uAspect,uFocal;
uniform vec2 uDepth;
varying highp vec3 vPoint,vNormal,vColor;
varying mediump float vMaterial;
void main(){
 vPoint=aPoint;vNormal=aNormal;vColor=aColor;vMaterial=aMaterial;
 vec3 relative=aPoint-uEye;
 float z=dot(relative,uForward);
 gl_Position=vec4(dot(relative,uRight)*uFocal/uAspect,dot(relative,uUp)*uFocal,z*uDepth.x+uDepth.y,z);
}
`;
export const sceneFrag=`
uniform vec3 uEye;
uniform float uTime;
uniform bool uLow;
uniform sampler2D uCanopyShadow;
varying highp vec3 vPoint,vNormal,vColor;
varying mediump float vMaterial;
${noiseSource}
${HORIZON_WATER_GLSL}
float waterfallRiver(float z){
 return 310.+49.*sin((z-268.)*.0063)+32.*sin((z-268.)*.0031);
}
float waterfallCenter(float z){
 return mix(315.,waterfallRiver(z),smoothstep(-3030.,-2680.,z));
}
float waterfallWidth(float z){
 return (30.+18.*smoothstep(-3510.,-3290.,z)+13.*smoothstep(-2890.,-2680.,z))*(.32+.68*smoothstep(-3595.,-3460.,z));
}
float waterfallCoverage(vec3 p){
 float edgeNoise=(noise(vec2(p.y*.026,p.z*.023))-.5)*8.;
 float edge=abs(p.x-waterfallCenter(p.z))+edgeNoise;
 return (1.-smoothstep(waterfallWidth(p.z)-5.,waterfallWidth(p.z)+5.,edge))*smoothstep(-3595.,-3505.,p.z)*(1.-smoothstep(-2710.,-2655.,p.z));
}
float caveProfile(vec3 p){
 float dx=(p.x-302.)/91.;
 float dy=max(0.,(p.y+76.-50.)/128.);
 return dx*dx+dy*dy;
}
vec3 fallingWater(vec3 p,vec3 n,vec3 view){
 // Flow runs downhill continuously, not in independent horizontal bands.
 float steep=1.-smoothstep(.20,.82,abs(n.y));
 float flow=(p.y*.038-p.z*.011)+uTime*2.35; // coherent downstream motion across slope changes
 float lane=(p.x-waterfallCenter(p.z))*.105;
 float warp=noise(vec2(lane*.65,flow*.21));
 float ribbons=noise(vec2(lane*2.4+warp*.45,flow*.38));
 float fine=noise(vec2(lane*7.5+warp*.40,flow*.65));
 float turbulent=smoothstep(.35,.76,noise(vec2(lane*1.6,flow*.95)));
 float sheet=noise(vec2(lane*.72+warp*.18,flow*.16));
 float foam=smoothstep(.26,.85,ribbons*.52+fine*.19+turbulent*.15+sheet*.14);
 vec3 water=mix(vec3(.27,.49,.51),vec3(.96,.985,.99),.30+foam*.61);
 float channels=smoothstep(.48,.82,noise(vec2(lane*1.9,flow*.12)));
 water=mix(water,vec3(.40,.63,.66),channels*.24);
 float fresnel=pow(1.-abs(dot(n,view)),3.);
 water=mix(water,vec3(.88,.96,.98),fresnel*.23);
 water=mix(water,vec3(.96,.98,.99),turbulent*(.24+.16*steep));
 float impact=(1.-smoothstep(8.,75.,p.y+76.))*smoothstep(-2950.,-2720.,p.z);
 water=mix(water,vec3(.94,.97,.98),impact*(.32+.36*fine));
 return water;
}
float canopyShadow(vec3 p){
 vec2 projected=p.xz-sun.xz/sun.y*(p.y+76.);
 vec2 uv=projected/3072.+.5;
 float edge=smoothstep(0.,.04,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 return texture2D(uCanopyShadow,clamp(uv,0.,1.)).r*edge*(1.-smoothstep(110.,355.,p.y));
}
float torchGlow(vec3 p,vec3 flame,float direction){
 vec3 delta=p-flame;
 float dist=length(delta);
 // Do not illuminate the far side of the supporting wall or other rooms.
 return (1.-smoothstep(3.,29.,dist))*smoothstep(-2.05,-1.50,delta.x*direction)/(1.+dist*.046);
}
void main(){
 vec3 p=vPoint,n=normalize(vNormal),color=vColor;
 vec3 view=normalize(uEye-p);
 float shadow=canopyShadow(p);
 float material=vMaterial;
 if(material>7.5&&material<8.5){
  // Dedicated water geometry, independent of the terrain/foliage material.
  // Correct the small geometric depth offset when evaluating flow coordinates.
  vec3 surface=p-vec3(0.,2.4,3.2);
  vec3 water=fallingWater(surface,n,view);
  float distanceToEye=length(p-uEye);
  float mist=smoothstep(300.,7600.,distanceToEye)*.37;
  gl_FragColor=vec4(mix(water,haze,mist),1.);return;
 }
 if(material>8.5&&material<9.5){
  float wet=noise(p.xz*.08+p.y*.045);
  gl_FragColor=vec4(vColor*(.70+.30*wet)+vec3(.025,.034,.029),1.);return;
 }
 float light=.48+.55*max(dot(sun,n),0.)+.12*max(n.y,0.);
 float mottling=noise(p.xz*.035+p.y*.023);
 float grove=smoothstep(.23,.67,uLow?mottling:noise(p.xz*.012+p.y*.022));
 if(material<.5){
  float river=waterfallRiver(p.z);
  float bank=abs(p.x-river)+6.*noise(p.xz*.034);
  float pool=(1.-smoothstep(65.,230.,abs(p.z+2660.)));
  float channel=51.+5.*sin(p.z*.013)+pool*35.;
  float water=(1.-smoothstep(channel-2.5,channel+2.5,bank))*smoothstep(-2820.,-2720.,p.z)*(1.-smoothstep(3360.,3450.,p.z));
  float shore=1.-smoothstep(channel+1.,channel+17.,bank);
  float mud=noise(p.xz*.052);
  float litter=noise(p.xz*.72);
  vec3 soil=mix(vec3(.105,.155,.066),vec3(.32,.255,.135),mottling);
  soil=mix(soil,vec3(.43,.37,.20),smoothstep(.56,.85,mud)*.63);
  if(!uLow){
   float leaves=smoothstep(.68,.87,litter)*smoothstep(.40,.74,mud);
   soil=mix(soil,vec3(.43,.29,.12),leaves*.62);
  }
  float wetBank=shore*(.56+.44*noise(p.xz*.19));
  soil=mix(soil,vec3(.23,.23,.15),wetBank*.82);
  soil*=1.-shadow*.12;
  float path=(1.-smoothstep(17.,31.,abs(p.x)+6.*mottling))*smoothstep(-425.,-308.,p.z)*(1.-smoothstep(475.,755.,p.z));
  soil=mix(soil,vec3(.53,.44,.27),path*.82);
  color=soil*(.55+.53*grove)+.043*litter;
  float damp=smoothstep(.63,.82,mud)*(1.-path*.35);
  float glint=pow(1.-abs(normalize(uEye-p).y),5.)*damp;
  color=mix(color,color*.68,damp*.52);
  color+=vec3(.16,.19,.15)*glint*.38;
  if(water>0.){
   // Multi-scale crossing ripples with non-periodic flow distortion; fine
   // waves attenuate at distance to avoid the old striped, tiled appearance.
   float dist=length(p-uEye),detail=1.-smoothstep(450.,2400.,dist);
   float lane=p.x-river;
   vec2 adv=vec2(lane,p.z-uTime*9.);
   float warp=noise(adv*.021)*5.;
   float w1=lane*.062+p.z*.048-uTime*1.18+warp;
   float w2=-lane*.093+p.z*.076-uTime*1.65+warp*.63;
   float w3=lane*.24-p.z*.19+uTime*2.1+warp;
   vec3 wn=normalize(vec3(.034*cos(w1)-.027*cos(w2)+.017*cos(w3)*detail,1.,.041*cos(w1)+.029*cos(w2)-.023*cos(w3)*detail));
   if(detail>0.){vec2 slope=horizonWaterSlope(vec2(lane,p.z-uTime*3.),uTime,detail*.45);wn=normalize(wn+vec3(slope.x,0.,slope.y));}
   float fresnel=.025+.78*pow(1.-max(0.,dot(wn,view)),5.);
   vec3 reflected=reflect(-view,wn);
   vec3 sky=mix(vec3(.53,.69,.66),vec3(.22,.48,.68),clamp(reflected.y,0.,1.));
   float cloudReflection=smoothstep(.49,.70,cloudNoise(reflected.xz*4.5+adv*.001));
   sky=mix(sky,vec3(.80,.88,.87),cloudReflection*.34);
   sky=mix(sky,vec3(.10,.24,.13),shadow*.64);
   float alignment=max(0.,dot(reflect(-sun,wn),view));
   float glint=pow(alignment,uLow?48.:112.)+.13*pow(alignment,18.);
   float shallows=1.-smoothstep(0.,16.,channel-bank);
   vec3 stream=mix(vec3(.018,.105,.112),vec3(.25,.36,.25),shallows*.76+mottling*.10);
   float sediment=smoothstep(.35,.76,noise(vec2(p.x*.095,p.z*.034-uTime*.08)));
   stream=mix(stream,vec3(.26,.26,.13),sediment*shallows*.25);
   stream=mix(stream,sky,fresnel)+vec3(1.,.86,.55)*glint*(1.-shadow)*.62;
   float foam=smoothstep(.63,.86,noise(vec2(lane*.17,p.z*.11-uTime*.83))+.07*sin(w2));
   foam*=smoothstep(channel-13.,channel-3.,bank)*(1.-smoothstep(channel-1.,channel+2.,bank));
   float aeration=(1.-smoothstep(28.,channel*.93,abs(lane)))*pool;
   float churn=noise(vec2(lane*.088,p.z*.063-uTime*.95))*.66+noise(vec2(lane*.21,p.z*.15-uTime*1.8))*.34;
   float ring=pow(.5+.5*sin(length(vec2(lane*.90,(p.z+2660.)*.65))*.19-uTime*2.5),4.);
   float impactFoam=aeration*clamp(smoothstep(.24,.76,churn)*.84+ring*.26,0.,1.);
   float downstream=(1.-smoothstep(-2600.,-2290.,p.z))*smoothstep(-2730.,-2640.,p.z);
   float foamTrails=downstream*smoothstep(.59,.83,noise(vec2(lane*.095,p.z*.022-uTime*.38)))*.32;
   stream=mix(stream,vec3(.88,.94,.92),max(max(foam*.38,impactFoam),foamTrails));
   stream=mix(stream,vec3(.016,.043,.039),smoothstep(2950.,3360.,p.z)*.85);
   color=mix(color,stream,water);
  }
  light=1.;
 }else if(material<1.5){
  float side=abs(n.x),horizontal=step(.55,abs(n.y)),row=floor(p.y/8.5);
  float lane=mix(p.x,p.z,side);
  vec2 block=vec2((lane+mod(row,2.)*8.6)/17.2,p.y/8.5);
  block=mix(block,p.xz/17.2,horizontal);
  // Irregular mortar joints and worn stone bevels, rather than a uniform black grid.
  vec2 warp=vec2(noise(block*2.1),noise(block*2.4+7.))-.5;
  vec2 cell=block+warp*.072;
  vec2 f=fract(cell);
  float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
  float joint=smoothstep(.009,.042,edge);
  float bevel=smoothstep(.025,.10,edge);
  float tint=.87+.23*hash(floor(cell)+2.1);
  float lichen=smoothstep(.49,.74,.66*mottling+.34*noise(p.xz*.165+p.y*.14)+.13*max(n.y,0.));
  vec3 limestone=mix(color*tint,vec3(.51,.48,.39),.28);
  color=mix(limestone,vec3(.22,.29,.12),lichen*.60);
  color=mix(color*.57,color,joint);
  color*=.83+.17*bevel;
  float edgeLight=(1.-bevel)*smoothstep(.15,.80,f.y)*joint;
  color+=vec3(.095,.081,.052)*edgeLight;
  color*=.86+.25*noise(p.xz*.54+p.y*.46);
  if(!uLow){
   vec2 surface=mix(vec2(lane,p.y),p.xz,horizontal);
   float erosion=noise(surface*.24),fissure=abs(noise(surface*.085+vec2(erosion*1.3,0.))-.5);
   float crack=(1.-smoothstep(.012,.036,fissure))*smoothstep(.44,.77,erosion);
   float pit=smoothstep(.71,.91,noise(surface*1.65));
   float moss=smoothstep(.48,.79,noise(surface*.11)*.68+.26*mottling+shadow*.24+.05*max(n.y,0.));
   color=mix(color,vec3(.17,.25,.085)*(.76+.42*erosion),moss*.62);
   float damp=noise(vec2(lane*.095,p.y*.015));
   float stain=smoothstep(.52,.81,damp)*(.5+.5*noise(surface*.31));
   float grain=noise(surface*2.6),grainX=noise((surface+vec2(.13,0.))*2.6),grainY=noise((surface+vec2(0.,.13))*2.6);
   float relief=(grain-grainX)*.12+(grain-grainY)*.15;
   float runoff=smoothstep(.57,.84,noise(vec2(lane*.19,p.y*.012)));
   color*=1.-crack*.33-pit*.16-stain*.22-runoff*.12*(1.-horizontal);
   color*=1.+relief;
  }
 }else if(material<2.5){
  float bark=noise(p.xz*.37+p.y*.02)+.34*noise(p.xz*.86+p.y*.08);
  float lane=mix(p.x,p.z,abs(n.x));
  vec2 barkUV=vec2(lane*.39,p.y*.053);
  float warp=noise(barkUV*.7)*3.9+noise(barkUV*1.9)*.8;
  float grain=abs(sin(barkUV.x*2.7+warp));
  float groove=1.-smoothstep(.04,.35,grain);
  float fissure=(1.-smoothstep(.014,.075,abs(noise(barkUV*vec2(1.8,.58))-.5)));
  float flakes=noise(vec2(lane*1.35,p.y*.23));
  color*= (.65+bark*.42)*(1.-groove*(uLow?.12:.35)-fissure*.18);
  color=mix(color,vec3(.31,.28,.20),smoothstep(.60,.91,flakes)*.28);
  float rootMoss=(1.-smoothstep(-65.,15.,p.y))*smoothstep(.35,.68,mottling)*.75;
  color=mix(color,vec3(.19,.27,.095),max(rootMoss,mottling*max(n.y,0.)*.50));
 }else if(material<3.5||material>6.5){
  light=.60+.54*abs(dot(n,sun));
  if(material>6.5){
   // Keep the original close-up cutouts fixed in world space at every distance.
   float cluster=noise(p.xz*.33+p.y*vec2(.21,.17));
   float fine=noise(p.xz*1.06+p.y*vec2(.74,-.62));
   if(!uLow&&cluster*.69+fine*.31<.26)discard;
   color*=.67+.40*cluster+.15*fine;
  }
  float foliage=noise(p.xz*.15+p.y*.13);
  float backlight=pow(max(0.,dot(normalize(uEye-p),-sun)),3.)*.25;
  // Subtle ochre and cool green variation gives the forest greater depth.
  float age=noise(p.xz*.017+vec2(p.y*.025,-p.y*.011));
  color=mix(color,color*vec3(.91,.97,.85)+vec3(.035,.018,.006),age*.46);
  color*=.68+.46*foliage;
  float transmission=pow(max(0.,dot(-n,sun)),2.);
  color+=vec3(.20,.29,.065)*(backlight+.16*transmission)*(1.-shadow*.55);
  if(!uLow){
   float leafGrain=noise(p.xz*.69+p.y*.37);
   color*=.86+.25*leafGrain;
   float wet=pow(max(0.,dot(reflect(-sun,n),normalize(uEye-p))),18.);
   color+=vec3(.17,.21,.13)*wet*.24;
  }
 }else if(material<4.5){
  // Multi-scale forest and limestone: project the fine mineral grain onto
  // steep faces rather than stretching an overhead texture down the slopes.
  float broad=noise(p.xz*.007+p.y*.004);
  float canopy=noise(p.xz*.048+vec2(p.y*.025,-p.y*.016));
  float detail=noise(p.xz*.14+p.y*.075);
  vec2 slopeUV=vec2(dot(p.xz,normalize(vec2(-n.z,n.x)+vec2(.0001))),p.y);
  // Large irregular landscape patches stay visible at long range, while
  // smaller ledges and forest clusters fade naturally through haze.
  float erosion=noise(slopeUV*vec2(.009,.013)+vec2(broad*3.,canopy*2.));
  float vegetation=noise(p.xz*.018+vec2(p.y*.008,-p.y*.011));
  float strata=noise(slopeUV*vec2(.024,.017));
  float strataFine=noise(slopeUV*vec2(.085,.12));
  float slope=1.-smoothstep(.20,.80,n.y);
  float exposed=smoothstep(.34,.75,strata*.46+erosion*.36+detail*.18)*(.19+.81*slope);
  vec3 forest=mix(vec3(.095,.19,.065),vec3(.32,.43,.18),broad*.65+canopy*.35);
  forest*=.68+.46*canopy+.21*detail;
  forest=mix(forest*.78,forest*vec3(1.13,1.10,.91),smoothstep(.24,.76,vegetation));
  float ledge=smoothstep(.45,.71,erosion)*smoothstep(.25,.65,strataFine);
  vec3 rock=mix(vec3(.18,.22,.19),vec3(.54,.54,.42),detail*.30+strataFine*.40+ledge*.30);
  color=mix(forest,rock,exposed*.86);
  light=.55+.49*max(dot(sun,n),0.)+.09*max(n.y,0.);
  if(p.z>2780.&&p.z<3270.&&p.y>=-76.5&&abs(p.x-302.)<150.){
   float cave=caveProfile(p);
   if(cave<1.)discard;
   float wetRim=1.-smoothstep(1.02,1.65,cave);
   color=mix(color,vec3(.18,.22,.17)*(.64+.46*detail),wetRim*.88);
  }
  // Same depth and same surface as the ridge: no overlay and no z-fighting.
  if(p.z>-3595.&&p.z<-2655.&&abs(p.x-315.)<125.){
   float wet=(1.-smoothstep(waterfallWidth(p.z),waterfallWidth(p.z)+24.,abs(p.x-waterfallCenter(p.z))))*smoothstep(-3595.,-3505.,p.z)*(1.-smoothstep(-2710.,-2655.,p.z));
   color=mix(color,vec3(.14,.20,.18)*(.72+.48*detail),wet*.88);
   float fall=waterfallCoverage(p)*smoothstep(-78.,-72.,p.y);
   color=mix(color,fallingWater(p,n,view),fall);
   light=mix(light,1.12,fall);
  }
 }else if(material<5.5){
  float patina=noise(p.xz*.51+p.y*.43);
  float spec=pow(max(0.,dot(reflect(-sun,n),view)),32.);
  color*=.77+.30*patina;
  color+=vec3(.28,.20,.095)*spec*.20;
 }else{
  light=1.;
 }
 float inside=(1.-smoothstep(119.,165.,abs(p.x)))*(1.-smoothstep(113.,153.,abs(p.z+230.)))*(1.-smoothstep(-4.,20.,p.y));
 color*=light*mix(.84+.16*grove,.39,inside);
 if(material<3.5||material>6.5)color*=1.-shadow*(material<.5?.38:.31)*(1.-inside);
 if(inside>0.){
  float lamp=0.;
  ${torchCode}
  float flicker=.88+.075*sin(uTime*9.3)+.035*sin(uTime*15.3+p.z*.22)+.025*sin(uTime*23.1+p.y*.19);
  color+=vec3(.65,.32,.10)*lamp*inside*flicker;
 }
 if(material>5.5&&material<6.5)color=(vColor+vec3(.18,.09,0.))*(.91+.09*sin(p.y+uTime*14.));
 float distanceToEye=length(p-uEye);
 float lowHaze=1.-smoothstep(-52.,95.,p.y);
 float mist=smoothstep(165.,6600.,distanceToEye)*.76+smoothstep(180.,1550.,distanceToEye)*.16;
 mist=min(.95,mist+lowHaze*smoothstep(100.,1400.,distanceToEye)*.11);
 if(material>3.5&&material<4.5)mist*=mix(.76,1.08,smoothstep(2900.,5600.,distanceToEye));
 if(material>1.5&&material<3.5)mist*=1.-.24*smoothstep(1150.,1450.,max(abs(p.x),abs(p.z)));
 vec3 fog=haze+vec3(.02,.07,.085)*clamp((p.y+80.)*.002,0.,1.);
 vec3 litFog=fog;
 if(!uLow&&inside<.1){
  // Approximate single scattering through gaps in the projected canopy.
  vec3 ray=normalize(p-uEye);
  float open=1.-.5*(canopyShadow(mix(uEye,p,.32))+canopyShadow(mix(uEye,p,.65)));
  float beam=pow(max(dot(ray,sun),0.),7.)*open*open;
  float humidity=(1.-smoothstep(40.,320.,(p.y+uEye.y)*.5))*smoothstep(45.,580.,distanceToEye);
  litFog+=vec3(.36,.29,.13)*beam*humidity*.76;
 }
 gl_FragColor=vec4(mix(color,litFog,mist),1.);
}
`;
