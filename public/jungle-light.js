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
void main(){
 vec3 ray=normalize(uForward+uRight*vCorner.x*uAspect/uFocal+uUp*vCorner.y/uFocal);
 float height=max(ray.y,0.);
 vec3 color=mix(vec3(.79,.88,.86),vec3(.13,.48,.79),pow(height,.57));
 color=mix(color,vec3(.075,.37,.72),smoothstep(.42,1.,height)*.63);
 float alignment=max(dot(ray,sun),0.);
 color+=vec3(.30,.21,.08)*pow(alignment,15.);
 if(height>.015){
  vec2 p=uEye.xz*.0005+ray.xz/(height+.12)*3.1+vec2(uTime*.009,-uTime*.004);
  float cover=uLow?cloudNoise(p):cloudNoise(p+vec2(noise(p*.71),noise(p*.67+12.)));
  float density=smoothstep(.48,.65,cover+.034*noise(p*10.));
  float top=cloudNoise(p+vec2(.13,-.1));
  vec3 cloud=mix(vec3(.67,.76,.80),vec3(1.,.98,.91),smoothstep(.39,.66,top+height*.09));
  color=mix(color,cloud,density*smoothstep(.015,.18,height));
 }
 color+=vec3(1.,.90,.62)*(.31*pow(alignment,140.)+1.6*smoothstep(.99955,.9998,alignment));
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
varying highp vec3 vPoint,vNormal,vColor;
varying mediump float vMaterial;
${noiseSource}
void main(){
 vec3 p=vPoint,n=normalize(vNormal),color=vColor;
 float material=vMaterial;
 float light=.48+.55*max(dot(sun,n),0.)+.12*max(n.y,0.);
 float mottling=noise(p.xz*.035+p.y*.023);
 float grove=smoothstep(.23,.67,uLow?mottling:noise(p.xz*.012+p.y*.022));
 if(material<.5){
  float river=310.+49.*sin((p.z-268.)*.0063)+32.*sin((p.z-268.)*.0031);
  float bank=abs(p.x-river)+6.*noise(p.xz*.034);
  float channel=51.+5.*sin(p.z*.013);
  float water=1.-smoothstep(channel-2.,channel+1.5,bank);
  float shore=1.-smoothstep(channel+1.,channel+17.,bank);
  float mud=noise(p.xz*.052);
  float litter=noise(p.xz*.72);
  vec3 soil=mix(vec3(.13,.21,.075),vec3(.35,.29,.15),mottling);
  soil=mix(soil,vec3(.43,.37,.20),smoothstep(.56,.85,mud)*.63);
  if(!uLow){
   float leaves=smoothstep(.68,.87,litter)*smoothstep(.40,.74,mud);
   soil=mix(soil,vec3(.43,.29,.12),leaves*.62);
  }
  soil=mix(soil,vec3(.49,.436,.257),shore*.85);
  float path=(1.-smoothstep(17.,31.,abs(p.x)+6.*mottling))*smoothstep(-425.,-308.,p.z)*(1.-smoothstep(475.,755.,p.z));
  soil=mix(soil,vec3(.53,.44,.27),path*.82);
  color=soil*(.55+.53*grove)+.043*litter;
  float damp=smoothstep(.63,.82,mud)*(1.-path*.35);
  float glint=pow(1.-abs(normalize(uEye-p).y),5.)*damp;
  color=mix(color,color*.68,damp*.52);
  color+=vec3(.16,.19,.15)*glint*.38;
  if(water>0.){
   float ripples=noise(vec2(p.x*.17+mottling,p.z*.07+uTime*.71));
   float flashes=smoothstep(.67,.89,ripples+.13*noise(p.xz*.23+uTime*.44));
   vec3 stream=mix(vec3(.055,.269,.25),vec3(.181,.53,.42),mottling*.8+shore*.13)+vec3(.22,.29,.19)*flashes;
   stream=mix(stream,vec3(.64,.77,.71),pow(1.-abs(normalize(uEye-p).y),5.)*.46);
   color=mix(color,stream,water);
  }
  light=1.;
 }else if(material<1.5){
  float side=abs(n.x),horizontal=step(.55,abs(n.y)),row=floor(p.y/8.5);
  float lane=mix(p.x,p.z,side);
  vec2 block=vec2((lane+mod(row,2.)*8.6)/17.2,p.y/8.5);
  block=mix(block,p.xz/17.2,horizontal);
  vec2 f=fract(block),jitter=vec2(noise(vec2(lane,p.y)*.45))*.012;
  float joint=smoothstep(.012,.065,min(min(f.x,1.-f.x),min(f.y,1.-f.y))+jitter.x);
  float tint=.83+.24*hash(floor(block)+2.1);
  float lichen=smoothstep(.49,.74,.66*mottling+.34*noise(p.xz*.165+p.y*.14)+.13*max(n.y,0.));
  color=mix(color*tint,vec3(.26,.35,.13),lichen*.76)*(.55+.45*joint);
  color*=.85+.22*noise(p.xz*.54+p.y*.46);
 }else if(material<2.5){
  float bark=noise(p.xz*.37+p.y*.02)+.34*noise(p.xz*.86+p.y*.08);
  color*=.58+bark*.47;
  color=mix(color,vec3(.22,.31,.11),mottling*max(n.y,0.)*.63);
 }else if(material<3.5){
  light=.60+.54*abs(dot(n,sun));
  float foliage=noise(p.xz*.15+p.y*.13);
  float backlight=pow(max(0.,dot(normalize(uEye-p),-sun)),3.)*.25;
  color*=.70+.43*foliage;
  color+=vec3(.14,.20,.045)*backlight;
  if(!uLow){
   float leafGrain=noise(p.xz*.69+p.y*.37);
   color*=.86+.25*leafGrain;
   float wet=pow(max(0.,dot(reflect(-sun,n),normalize(uEye-p))),18.);
   color+=vec3(.17,.21,.13)*wet*.24;
  }
 }else if(material<4.5){
  color*=.82+.24*mottling;
 }else{
  light=1.;
 }
 float inside=(1.-smoothstep(119.,165.,abs(p.x)))*(1.-smoothstep(113.,153.,abs(p.z+230.)))*(1.-smoothstep(-4.,20.,p.y));
 color*=light*mix(.81+.20*grove,.39,inside);
 if(inside>0.){
  float lamp=max(exp(-length(vec3(abs(p.x)-25.,p.y+27.,abs(p.z+230.)-56.))*.065),exp(-length(vec3(abs(p.x)-60.,p.y+24.,p.z+230.))*.05));
  float flicker=.90+.064*sin(uTime*9.3)+.036*sin(uTime*15.3+p.z*.22);
  color+=vec3(.57,.264,.063)*lamp*inside*flicker;
 }
 if(material>5.5)color=(vColor+vec3(.27,.12,0.))*(.84+.16*sin(p.y+uTime*14.));
 float distanceToEye=length(p-uEye);
 float lowHaze=1.-smoothstep(-52.,95.,p.y);
 float mist=smoothstep(165.,6600.,distanceToEye)*.76+smoothstep(180.,1550.,distanceToEye)*.16;
 mist=min(.95,mist+lowHaze*smoothstep(100.,1400.,distanceToEye)*.11);
 vec3 fog=haze+vec3(.02,.07,.085)*clamp((p.y+80.)*.002,0.,1.);
 gl_FragColor=vec4(mix(color,fog,mist),1.);
}
`;
