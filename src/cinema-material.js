import {DoubleSide,MeshPhongMaterial} from 'three'

// All the art direction stays in one skinned draw. The byte describes a
// surface, independent of its pigment (a dark suit and dark hair can match).
export const surface={plain:0,skin:1,wool:2,satin:3,cotton:4,hair:5,metal:6,eye:7,iris:8,glint:9,lip:10,ink:11}

// Keep each plane readable in raking light without splitting the shared
// vertices used by the rig, speech ribbons and fabric simulation.
export const planes=amount=>`
  #include <normal_fragment_begin>
  vec3 facet=cross(dFdx(vViewPosition),dFdy(vViewPosition));
  facet*=inversesqrt(max(dot(facet,facet),1e-22));
  normal=normalize(mix(normal,facet,${amount}));
`

export function cinemaMaterial(){
  const mat=new MeshPhongMaterial({vertexColors:true,side:DoubleSide})
  mat.customProgramCacheKey=()=>'black-tie/portrait-v1'
  mat.wound={value:0}
  mat.onBeforeCompile=shader=>{
    shader.uniforms.wound=mat.wound
    shader.vertexShader='attribute float finish; varying vec4 vCut;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vCut=vec4(position,finish);
      `)
    shader.fragmentShader='uniform float wound; varying vec4 vCut;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',planes('vCut.w>6.5 ? 0.12 : (abs(vCut.w-1.)<.4 ? .52 : .83)'))
      .replace('#include <lights_phong_pars_fragment>',direct)
      .replace('#include <lights_phong_fragment>',response)
      .replace('#include <opaque_fragment>',grade)
  }
  return mat
}

// Keep Three's scene lights, visibility, shadow and distance falloff. Broaden
// the terminator on skin with a warm half-tone, preserving a cooler far side.
const direct=`
  #include <lights_phong_pars_fragment>
  #undef RE_Direct
  #define RE_Direct portraitLight
  void portraitLight(const in IncidentLight lamp,const in vec3 pos,const in vec3 n,
    const in vec3 eye,const in vec3 clearcoat,const in BlinnPhongMaterial m,
    inout ReflectedLight light){
    float nl=dot(n,lamp.direction);
    vec3 diffuseLight=vec3(max(0.,nl));
    if(abs(vCut.w-${surface.skin}.)<.5){
      float wrap=smoothstep(-.38,.88,nl);
      float halfTone=smoothstep(-.51,.05,nl)*(1.-smoothstep(.05,.54,nl));
      diffuseLight=mix(diffuseLight,vec3(wrap),.24)+vec3(.096,.029,.018)*halfTone;
    }
    light.directDiffuse+=diffuseLight*lamp.color*BRDF_Lambert(m.diffuseColor);
    light.directSpecular+=max(0.,nl)*lamp.color*BRDF_BlinnPhong(lamp.direction,eye,n,m.specularColor,m.specularShininess)*m.specularStrength;
  }
`

const response=`
  #include <lights_phong_fragment>
  int finishId=int(vCut.w+.5);
  vec3 localP=vCut.xyz;
  float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float rim=pow(1.-facing,3.);
  bool textile=finishId>=${surface.wool} && finishId<=${surface.cotton};
  bool satin=finishId==${surface.satin};
  bool skinFace=finishId==${surface.skin};
  bool hair=finishId==${surface.hair};
  bool ink=finishId==${surface.ink};
  bool pearl=finishId==${surface.metal};
  material.specularStrength=.34;
  material.specularShininess=32.;
  // Filter both thread directions independently as the cloth turns away.
  vec2 loom=vec2(localP.x+.61*localP.z,localP.y+.3*localP.z);
  vec2 phase=vec2(loom.x+loom.y*.58,loom.y-loom.x*.58)*(satin?2260.:1640.);
  vec2 weave=sin(phase)*(1.-smoothstep(vec2(.8),vec2(3.),fwidth(phase)));
  if(textile){
    float twill=dot(weave,vec2(.055,.041))+.036*weave.x*weave.y;
    material.diffuseColor*=1.+twill;
    if(finishId==${surface.cotton})material.diffuseColor*=.76;
    material.specularStrength=satin?.78:.103;
    material.specularShininess=satin?55.:12.;
    material.specularColor=satin?vec3(.049,.057,.071):vec3(.038);
    if(satin)material.specularStrength*=.81+.25*sin(loom.y*64.+abs(loom.x)*21.)+twill;
  }else if(skinFace){
    float x=abs(localP.x),y=localP.y;
    // Baked-in local occlusion under the brow, hair and chin.
    float face=smoothstep(.038,.09,localP.z);
    float brow=1.-smoothstep(.001,.02,abs(y-.116));
    float shade=smoothstep(.135,.188,y)*(1.-smoothstep(.19,.29,y));
    float socket=brow*smoothstep(.007,.022,x)*(1.-smoothstep(.048,.079,x));
    float neck=smoothstep(.51,.61,y);
    float cheek=1.-smoothstep(.006,.037,length(vec2(x-.051,y-.088)));
    float underEye=1.-smoothstep(0.,.006,abs(y-.098-2.5*(x-.034)*(x-.034)));
    float tear=underEye*smoothstep(.016,.031,x)*(1.-smoothstep(.039,.066,x));
    float lipShade=(1.-smoothstep(.0,.008,abs(y-.039)))*(1.-smoothstep(.006,.026,x));
    float sidePlane=smoothstep(.048,.085,x)*(1.-smoothstep(.08,.104,y));
    float nose=(1.-smoothstep(.001,.008,abs(y-.074)))*(1.-smoothstep(.012,.022,x));
    float hollow=.41*shade+.37*socket+.14*tear+.13*lipShade+.17*sidePlane+.34*nose;
    material.diffuseColor*=1.-face*hollow-.54*neck;
    material.diffuseColor*=mix(vec3(1.),vec3(1.01,.93,.93),cheek*face);
    material.specularShininess=27.;
    material.specularStrength=.39+.18*cheek;
    material.specularColor=vec3(.028,.021,.018);
  }else if(hair){
    material.specularStrength=.32;
    material.specularShininess=22.;
  }else if(pearl){
    material.specularStrength=1.;
    material.specularColor=.18+.42*diffuseColor.rgb;
    material.specularShininess=86.;
  }else if(ink||finishId>=${surface.eye}){
    material.specularStrength=0.;
  }
`

const grade=`
  if(skinFace){
    outgoingLight+=rim*vec3(.089,.04,.024)+vec3(.005,.004,.008);
  }else if(textile){
    vec3 nap=mix(vec3(.033,.047,.072),diffuseColor.rgb,.22);
    outgoingLight+=nap*(.06+rim*(satin?1.24:.71));
    if(satin)outgoingLight+=vec3(.025,.031,.045)*pow(1.-abs(facing-.66),5.);
  }else if(hair){
    float band=1.-smoothstep(.04,.34,abs(normal.y-.44+normal.x*.2));
    outgoingLight+=vec3(.055,.09,.14)*(rim+.18*band*band);
  }else if(finishId==${surface.glint}){
    outgoingLight=vec3(.88,1.05,1.32);
  }else if(finishId==${surface.eye}||finishId==${surface.iris}){
    float lidShade=smoothstep(.104,.116,localP.y);
    outgoingLight=mix(outgoingLight,diffuseColor.rgb,finishId==${surface.iris}?.36:.15);
    outgoingLight*=1.-lidShade*.62;
  }else if(finishId==${surface.lip}){
    outgoingLight+=vec3(.022,.009,.007);
  }else if(!ink){
    outgoingLight+=vec3(.048,.078,.13)*rim;
  }
  if(wound>0. && textile && localP.z>.045){
    vec2 d=localP.xy-vec2(.032,.346);
    float edge=.009*sin(d.x*191.)+.006*sin(d.y*152.+d.x*214.);
    float wetEdge=length(d*vec2(1.23,.89))+edge;
    float wet=1.-smoothstep(.086*wound,.114*wound,wetEdge);
    outgoingLight=mix(outgoingLight,vec3(.104,.002,.006)+outgoingLight*.17,wet);
  }
  #include <opaque_fragment>
`
