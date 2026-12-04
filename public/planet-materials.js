// New material kinds are isolated from ship and interior shaders.
export const PLANET_KIND=Object.freeze({surface:27,clouds:28,atmosphere:29,rings:30});
export const PLANET_UNIFORMS='uPlanetMap uNightMap uCloudMap uPlanetMode uPlanetReady uNightReady uCloudReady uPlanetAngle uCloudAngle uAtmosphereTint uPlanetAxis uPlanetSun';
export const PLANET_GLSL=`
uniform sampler2D uPlanetMap,uNightMap,uCloudMap;
uniform float uPlanetMode,uPlanetReady,uNightReady,uCloudReady,uPlanetAngle,uCloudAngle;
uniform vec3 uAtmosphereTint,uPlanetAxis,uPlanetSun;
vec2 planetUV(vec3 q,float rotation){
 q=normalize(q);
 return vec2(atan(q.z,q.x)/6.2831853+.5+rotation,.5-asin(clamp(q.y,-1.,1.))/3.14159265);
}
// A wrapped longitude is continuous as a coordinate on a circle, but atan's
// branch cut creates a huge implicit texture derivative in a fragment quad.
// Sample two equivalent, half-turn-shifted longitude charts and select the
// chart whose branch cut is on the opposite hemisphere. Keep both lookups
// outside non-uniform branches so mipmap derivatives remain valid in WebGL 1.
vec4 samplePlanet(sampler2D map,vec3 q,float rotation,vec2 offset){
 q=normalize(q);
 vec2 a=planetUV(q,rotation)+offset;
 vec2 b=vec2(atan(-q.z,-q.x)/6.2831853+1.+rotation,a.y)+vec2(offset.x,0.);
 vec4 primary=texture2D(map,a);
 vec4 alternate=texture2D(map,b);
 float chooseAlternate=1.-smoothstep(-.25,.25,q.x/max(length(q.xz),.00001));
 return mix(primary,alternate,chooseAlternate);
}
vec3 planetLight(vec3 surface,float day){
 return surface*(.035+1.10*pow(max(day,0.),.64));
}
`;
export const PLANET_SURFACE_GLSL=`
if(uKind>=27.&&uKind<=30.){
 vec3 q=normalize(vLocal),solar=normalize(uPlanetSun),v=normalize(view);
 float day=dot(normal,solar),facing=dot(normal,v);
 if(uKind==29.){
  if(facing<=0.)discard;
  float edge=pow(1.-clamp(facing,0.,1.),3.0);
  float illumination=.07+.93*smoothstep(-.25,.45,day);
  gl_FragColor=vec4(uAtmosphereTint,edge*illumination*.76);return;
 }
 if(uKind==30.){
  float r=length(vLocal.xz);
  float stripe=texture2D(uPlanetMap,vec2(clamp((r-1.28)/.90,0.,1.),.5)).a;
  vec3 ring=texture2D(uPlanetMap,vec2(clamp((r-1.28)/.90,0.,1.),.5)).rgb;
  float bands=.62+.38*sin(r*192.+sin(r*71.)*2.);
  float gap=1.-.94*(1.-smoothstep(.012,.035,abs(r-1.88)));
  if(uPlanetReady<.5){stripe=.72*gap;ring=vec3(.69,.60,.45)*bands;}
  // Ray from a ring particle toward the Sun, tested against the unit globe.
  float projection=dot(vLocal,uPlanetAxis);
  float blocked=step(projection,0.)*(1.-smoothstep(.97,1.04,length(vLocal-uPlanetAxis*projection)));
  float l=(.23+.77*abs(dot(normal,solar)))*(1.-blocked*.91);
  gl_FragColor=vec4(ring*l,stripe*.89);return;
 }
 if(facing<=0.)discard;
 if(uKind==28.){
  float density=samplePlanet(uCloudMap,q,uPlanetAngle,vec2(0.)).r;
  density=smoothstep(.13,.88,density);
  vec3 cloud=vec3(.91,.95,1.)*(.04+1.08*pow(max(day,0.),.60));
  gl_FragColor=vec4(cloud,density*.88);return;
 }
 vec3 albedo=samplePlanet(uPlanetMap,q,uPlanetAngle,vec2(0.)).rgb;
 // Sun is self-luminous, other bodies share the same scene light direction.
 if(uPlanetMode==1.){
  vec3 heat=mix(vec3(1.,.71,.39),vec3(1.,.99,.91),dot(albedo,vec3(.299,.587,.114)));
  gl_FragColor=vec4(heat*(.86+.14*max(facing,0.)),1.);return;
 }
 vec3 color=planetLight(albedo,day);
 float rim=pow(1.-clamp(facing,0.,1.),3.5);
 if(uPlanetMode==2.){
  // Infer water mask from the actual albedo, not random geography.
  float water=smoothstep(.015,.13,albedo.b-max(albedo.r,albedo.g));
  float cloudShadow=uCloudReady>.5?samplePlanet(uCloudMap,q,uCloudAngle,vec2(.002,-.002)).r:0.;
  float spec=pow(max(dot(normal,normalize(solar+v)),0.),76.)*water*(1.-cloudShadow);
  color*=1.-cloudShadow*.23*smoothstep(0.,.3,day);
  color+=vec3(.53,.73,.96)*spec*.56;
  if(uNightReady>.5)color+=samplePlanet(uNightMap,q,uPlanetAngle,vec2(0.)).rgb*(1.-smoothstep(-.19,.07,day))*.70;
 }
 if(uPlanetMode==4.){
  // Saturn's ring plane intersects the sunlight ray on the visible disk.
  float travel=-q.y/(abs(uPlanetAxis.y)<.001?(uPlanetAxis.y<0.?-.001:.001):uPlanetAxis.y);
  float radius=length((q+uPlanetAxis*travel).xz);
  float coverage=smoothstep(1.28,1.31,radius)*(1.-smoothstep(2.15,2.18,radius))*step(0.,travel);
  float opacity=uCloudReady>.5?texture2D(uCloudMap,vec2(clamp((radius-1.28)/.90,0.,1.),.5)).a:.65;
  color*=1.-coverage*opacity*.83;
 }
 if(uPlanetMode==3.){
  // Subtle albedo relief on the rocky bodies, retaining the actual map.
  float rock=dot(albedo,vec3(.299,.587,.114));
  float sampleX=dot(samplePlanet(uPlanetMap,q,uPlanetAngle,vec2(.0015,0.)).rgb,vec3(.299,.587,.114));
  color*=clamp(1.+(rock-sampleX)*1.5,.75,1.25);
 }
 color+=uAtmosphereTint*rim*smoothstep(-.2,.5,day)*.18;
 gl_FragColor=vec4(clamp(color,0.,1.),1.);return;
}
`;
export const PLANET_VISUALS=Object.freeze({
 Earth:{mode:2,angle:.08,rate:.00065,air:[.16,.46,1],shell:1.021},
 Moon:{mode:3,angle:.21,rate:.00018,air:[0,0,0]},
 Mars:{mode:3,angle:.30,rate:.00055,air:[.69,.28,.13],shell:1.009},
 Jupiter:{mode:0,angle:.06,rate:.0011,air:[.37,.28,.19],shell:1.006},
 Saturn:{mode:4,angle:.11,rate:.0009,air:[.42,.34,.23],shell:1.006},
 Neptune:{mode:0,angle:.25,rate:.00072,air:[.13,.37,.73],shell:1.009},
 Sun:{mode:1,angle:0,rate:.00022,air:[0,0,0]}
});
export const planetAngle=(name,time)=>{const p=PLANET_VISUALS[name];return ((p.angle+time*p.rate)%1+1)%1;};
export function planetLOD(projectedRadius,quality=1){return quality<.8?0:projectedRadius>125?2:projectedRadius>40?1:0;}
