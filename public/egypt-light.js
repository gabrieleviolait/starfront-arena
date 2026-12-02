import {skyVert,sceneVert} from './jungle-light.js';
export {skyVert,sceneVert};
const noiseSource=`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
const vec3 sun=vec3(-.48,.76,-.438);
const vec3 haze=vec3(.86,.77,.59);
`;
export const egyptSkyFrag=`
uniform vec3 uRight,uUp,uForward,uEye;
uniform float uAspect,uFocal,uTime;
uniform bool uLow;
varying highp vec2 vCorner;
${noiseSource}
void main(){
 vec3 ray=normalize(uForward+uRight*vCorner.x*uAspect/uFocal+uUp*vCorner.y/uFocal);
 float h=max(ray.y,0.);
 vec3 c=mix(vec3(.91,.80,.62),vec3(.19,.46,.70),pow(h,.48));
 c=mix(c,vec3(.11,.33,.60),smoothstep(.42,1.,h)*.60);
 float a=max(dot(ray,sun),0.);
 c+=vec3(.30,.18,.06)*pow(a,9.)+vec3(1.,.79,.43)*(.52*pow(a,95.)+1.5*smoothstep(.99945,.99975,a));
 float dust=noise(ray.xz/(h+.16)*3.2+vec2(uTime*.011,0.));
 c=mix(c,vec3(.90,.77,.55),(1.-smoothstep(.02,.23,h))*.17*dust);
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
float river(float z){return 900.+78.*sin(z*.0028)+39.*sin(z*.0061);}
float riverWidth(float z){return 145.+19.*sin(z*.004);}
float rectShade(vec2 p,vec2 c,vec2 halfsize){vec2 q=abs(p-c)-halfsize;return 1.-smoothstep(-2.,30.,max(q.x,q.y));}
void main(){
 vec3 p=vPoint,n=normalize(vNormal),color=vColor;
 float material=vMaterial,d=length(p-uEye);
 float light=.48+.60*max(dot(n,sun),0.)+.08*max(n.y,0.);
 float broad=noise(p.xz*.014+p.y*.008),fine=noise(p.xz*.55+p.y*.31);
 float close=1.-smoothstep(220.,1200.,d);
 if(material<.5||(material>7.5&&material<8.5)){
  float drift=noise(p.xz*.0033);
  float ripple=sin(p.x*.31+p.z*.12+drift*13.+noise(p.xz*.034)*3.);
  vec3 sand=mix(vec3(.59,.43,.25),vec3(.91,.77,.53),broad*.65+.27);
  float grains=noise(p.xz*1.4);
  sand+=vec3(.049,.037,.021)*ripple*close+(.035*(fine-.5)+.028*(grains-.5))*close;
  if(material>7.5)sand*=.87+.18*broad;
  float bank=abs(p.x-river(p.z)),width=riverWidth(p.z);
  float water=(1.-smoothstep(width-1.,width+1.,bank))*step(material,.5);
  float shore=(1.-smoothstep(width+3.,width+40.,bank))*step(material,.5);
  float vegetation=smoothstep(.35,.68,noise(p.xz*.052));
  sand=mix(sand,mix(vec3(.46,.40,.25),vec3(.34,.45,.22),vegetation),shore*.78*(1.-water));
  float shadow=rectShade(p.xz,vec2(-490.,-316.),vec2(325.,317.));
  shadow=max(shadow,rectShade(p.xz,vec2(205.,507.),vec2(190.,170.))*.65);
  sand*=1.-shadow*.22*step(material,.5);
  vec2 flow=p.xz*vec2(.11,.044)+vec2(uTime*.20,-uTime*.56);
  float waves=noise(flow)+.20*noise(flow*2.7);
  float streak=smoothstep(.65,.94,waves),fresnel=pow(1.-abs(normalize(uEye-p).y),4.);
  vec3 waterColor=mix(vec3(.055,.20,.205),vec3(.17,.37,.34),broad)+vec3(.13,.21,.19)*streak;
  vec3 waveNormal=normalize(vec3((noise(flow+vec2(.13,0.))-waves)*.19,1.,(noise(flow+vec2(0.,.13))-waves)*.19));
  float glint=pow(max(dot(reflect(-sun,waveNormal),normalize(uEye-p)),0.),54.);
  waterColor+=vec3(.93,.79,.53)*glint*.65;
  waterColor=mix(waterColor,vec3(.66,.77,.78),fresnel*.53);
  waterColor=mix(waterColor,vec3(.30,.42,.26),smoothstep(width-22.,width,bank)*.51);
  color=mix(sand,waterColor,water);
  light=mix(light,1.,water);
 }else if(material>8.5){
  // The actual courses and bevelled ashlar carry the joints. No fake
  // horizontal stripe pattern crossing the real block geometry.
  float mineral=noise(p.xz*.095+p.y*.23);
  float weather=noise(p.xz*.027+p.y*.033);
  color*=.85+.22*weather+.10*mineral;
  color+=(fine-.5)*.045*close;
  color=mix(color,vec3(.56,.48,.34),smoothstep(.72,.93,broad)*.21);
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
   float glyph=max((1.-smoothstep(.055,.10,abs(g.x-.5)))*step(.18,g.y)*step(g.y,.82),(1.-smoothstep(.055,.10,abs(g.y-.5)))*step(.20,g.x)*step(g.x,.80));
   color=mix(color,vec3(.37,.23,.12),band*glyph*.48*close);
  }
  if(material>2.5)color*=.93+.09*sin(p.y*.59);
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
 float mist=smoothstep(330.,5900.,d)*.79+(1.-smoothstep(-50.,160.,p.y))*smoothstep(500.,3200.,d)*.12;
 mist*=1.-inside*.85;
 gl_FragColor=vec4(mix(clamp(color,0.,1.),haze,min(.94,mist)),1.);
}
`;
