// Each ship shares one lightweight shader, with class-specific alloy and finish.
// hull RGB; finish = roughness, metallic, reflectivity. No texture fetches.
export const SHIP_MATERIALS=Object.freeze({
 interceptor:{hull:[.40,.47,.54],finish:[.25,.84,.91],accent:[.19,.67,.91]},
 assault:{hull:[.47,.51,.55],finish:[.34,.77,.82],accent:[.86,.42,.13]},
 heavy:{hull:[.37,.42,.46],finish:[.49,.72,.72],accent:[.62,.65,.38]},
 raptor:{hull:[.32,.37,.43],finish:[.29,.83,.88],accent:[.80,.13,.20]},
 sentinel:{hull:[.49,.56,.63],finish:[.38,.79,.84],accent:[.17,.54,.88]},
 falcon:{hull:[.63,.67,.70],finish:[.24,.86,.92],accent:[.76,.61,.27]}
});
export const SHIP_SURFACE_GLSL=`
uniform vec3 uHull,uFinish,uAccent,uGlassTint;
vec3 cockpitGlass(vec3 N,vec3 V){
 float nv=clamp(dot(N,V),0.,1.);
 vec3 R=reflect(-V,N);
 float fresnel=.05+.95*pow(1.-nv,5.);
 float sky=smoothstep(-.45,.85,R.y);
 float soft=pow(max(dot(R,normalize(vec3(-.32,.82,.46))),0.),14.);
 float sharp=pow(max(dot(R,normalize(vec3(.58,.68,-.44))),0.),68.);
 float horizon=exp(-abs(R.y-.12)*8.);
 vec3 tint=uGlassTint*(.34+.42*sky);
 vec3 reflection=mix(vec3(.08,.14,.21),vec3(.39,.60,.77),sky);
 vec3 c=tint+reflection*(.15+.65*fresnel)+vec3(.59,.79,.92)*soft*.48+vec3(.88,.95,1.)*sharp*.62+vec3(.16,.24,.34)*horizon*.12;
 return clamp(c/(1.+c*.25),0.,1.);
}
vec3 shipSurface(vec3 paint,vec3 N,vec3 V){
 if(paint.r<.06&&paint.g<.12&&paint.b>.24&&paint.b<.34)return cockpitGlass(N,V);
 float lum=dot(paint,vec3(.2126,.7152,.0722));
 float sat=max(max(paint.r,paint.g),paint.b)-min(min(paint.r,paint.g),paint.b);
 // Preserve dark recesses and glass; compress baked lighting on neutral hull surfaces.
 float glass=smoothstep(.04,.18,paint.b-paint.r)*smoothstep(.01,.08,paint.b-paint.g)*(1.-smoothstep(.28,.50,lum));
 float markings=smoothstep(.12,.28,sat)*smoothstep(.12,.31,lum)*(1.-glass);
 float alloy=smoothstep(.12,.64,lum);
 vec3 base=mix(uHull*.36,uHull*1.30,alloy);
 base=mix(base,paint*.45+uAccent*.55,markings*.86);
 base=mix(base,vec3(.045,.15,.23)+paint*.32,glass*.9);
 float rough=mix(uFinish.x,.14,glass);
 float metallic=mix(uFinish.y,.18,max(glass,markings*.60));
 vec3 key=normalize(vec3(-.48,.76,-.44));
 vec3 fill=normalize(vec3(.63,.37,.66));
 vec3 R=reflect(-V,N);
 float nv=max(dot(N,V),0.);
 float nl=max(dot(N,key),0.),nf=max(dot(N,fill),0.);
 // Smooth analytic environment lobes mimic broad studio reflections, not real ray tracing.
 float sky=smoothstep(-.65,.85,R.y);
 float softbox=pow(max(dot(R,normalize(vec3(-.35,.86,.37))),0.),mix(38.,7.,rough));
 float sidebox=pow(max(dot(R,normalize(vec3(.84,.24,-.48))),0.),mix(26.,5.,rough));
 vec3 env=mix(vec3(.055,.075,.105),vec3(.32,.43,.57),sky)
          +vec3(.60,.66,.72)*softbox*.55+vec3(.32,.44,.63)*sidebox*.42;
 vec3 f0=mix(vec3(.04),base,metallic);
 vec3 fresnel=f0+(1.-f0)*pow(1.-nv,5.);
 float power=mix(180.,18.,rough);
 float highlight=pow(max(dot(N,normalize(key+V)),0.),power)*nl;
 float highlight2=pow(max(dot(N,normalize(fill+V)),0.),power*.55)*nf;
 vec3 diffuse=base*(.29+.48*nl+.20*nf)*(1.-metallic*.39);
 vec3 reflected=env*fresnel*uFinish.z;
 vec3 spec=(vec3(.70,.80,.91)*highlight+vec3(.39,.54,.76)*highlight2)*(.32+.45*metallic);
 vec3 rim=vec3(.13,.21,.30)*pow(1.-nv,3.)*(.25+.75*sky);
 vec3 result=diffuse+reflected+spec+rim;
 // Soft shoulder avoids clipped highlights.
 return clamp(result/(1.+result*.28),0.,1.);
}
`;
export function canvasMetalColor(hex,normal,material,accent=false){
 if(accent||!/^#[0-9a-f]{6}$/i.test(hex))return hex;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const sat=Math.max(...rgb)-Math.min(...rgb);
 if(sat>.12)return hex;
 const lum=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 const light=Math.max(0,normal[0]*-.48+normal[1]*.76+normal[2]*-.44);
 const value=(.55+lum*.68)*(.64+.55*light);
 return 'rgb('+material.hull.map((v,i)=>Math.round(Math.min(1,v*value+.07+light*.10)*255)).join(',')+')';
}

// Opaque tinted canopy shading, not a transparent interior or a new camera mode.
export const COCKPIT_TINTS=Object.freeze({interceptor:[.10,.21,.33],assault:[.12,.24,.31],heavy:[.095,.19,.23],raptor:[.075,.13,.22],sentinel:[.12,.27,.39],falcon:[.18,.22,.25]});
