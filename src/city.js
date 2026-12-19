import * as T from 'three'
import {officeDisplays} from './office-displays.js'
import {random} from './build.js'
import {damageVisuals} from './damage.js'
import {clamp} from './game.js'

const pi=Math.PI, V=T.Vector3
const geomCache=new Map()
function partGeo(p){
  const k=p.type==='ball'?'ball':p.type==='box'?'box':p.n+':'+p.ratio
  if(!geomCache.has(k)){
    const geo=p.type==='box'?new T.BoxGeometry():p.type==='ball'?new T.SphereGeometry(1,9,6):
      new T.CylinderGeometry(p.ratio,1,1,p.n)
    geomCache.set(k,geo)
  }
  return geomCache.get(k)
}
function buffer(geo,name,data,count=3){geo.setAttribute(name,new T.Float32BufferAttribute(data,count))}
function tint(color){
  const c=new T.Color(color?.color??color).convertLinearToSRGB()
  return [c.r,c.g,c.b]
}
const night=[[.48,.59,.84],[.83,.59,.54],[.41,.67,.79],[.86,.70,.57],[.42,.54,.87],[.58,.39,.72],[.39,.61,.85]]
// Merge stationary meshes by city block so the camera can reject whole streets.
// Normal-aware neon illumination is baked for each vertex. Only the moving
// highlights, Fresnel term, window shimmer and fog are evaluated per pixel.
function solids(parts,lamps,level,track){
  const geo=new T.BufferGeometry()
  let count=0,ni=0
  for(const p of parts){const t=partGeo(p);count+=t.attributes.position.count;ni+=t.index.count}
  const vs=new Float32Array(count*3),ns=new Float32Array(count*3),cs=new Float32Array(count*3)
  const indices=count>65535?new Uint32Array(ni):new Uint16Array(ni),info=new Float32Array(count*2)
  const rot=new T.Quaternion(),euler=new T.Euler(),m=new T.Matrix4(),nrm=new T.Matrix3(),axis=new V(0,1,0),v=new V(),n=new V(),scale=new V()
  const [ar,ag,ab]=night[level]
  let j=0,l=0
  for(const p of parts){
    const src=partGeo(p),{position,normal}=src.attributes,c=tint(p.color)
    if(p.v)rot.setFromUnitVectors(axis,v.fromArray(p.v))
    else rot.setFromEuler(euler.set(p.rx,p.ry,p.rz,'YXZ'))
    m.compose(v.set(p.x,p.y,p.z),rot,scale.set(p.w,p.h,p.d))
    nrm.getNormalMatrix(m)
    const lights=lamps.filter(a=>Math.abs(a.x-p.x)<a.radius+p.w+p.d&&Math.abs(a.z-p.z)<a.radius+p.w+p.d)
    const e=p.color?.energy||0,metal=p.color?.metal||0
    track(p,geo,l,src.index.count,j,position.count)
    for(const ix of src.index.array)indices[l++]=j+ix
    for(let i=0;i<position.count;i++,j++){
      v.fromBufferAttribute(position,i).applyMatrix4(m).toArray(vs,j*3)
      n.fromBufferAttribute(normal,i).applyMatrix3(nrm).normalize().toArray(ns,j*3)
      const key=.42+.15*n.y+.22*Math.max(0,-.65*n.x+.55*n.y-.5*n.z)
      let r=key*ar,g=key*ag,b=key*ab
      for(const a of lights){
        const dx=a.x-v.x,dy=a.y-v.y,dz=a.z-v.z,d2=dx*dx+dy*dy+dz*dz
        if(d2>a.radius*a.radius)continue
        const d=Math.sqrt(d2)+.001
        const f=(1-d/a.radius)*a.strength*(.18+.92*Math.max(0,(dx*n.x+dy*n.y+dz*n.z)/d))
        r+=a.rgb[0]*f;g+=a.rgb[1]*f;b+=a.rgb[2]*f
      }
      const weight=clamp(.65+v.y*.95,.57,1)
      cs[j*3]=c[0]*(e||r*weight)+r*.055
      cs[j*3+1]=c[1]*(e||g*weight)+g*.055
      cs[j*3+2]=c[2]*(e||b*weight)+b*.055
      info[j*2]=metal;info[j*2+1]=e
    }
  }
  geo.setAttribute('position',new T.BufferAttribute(vs,3));geo.setAttribute('normal',new T.BufferAttribute(ns,3))
  geo.setAttribute('baked',new T.BufferAttribute(cs,3));geo.setAttribute('surface',new T.BufferAttribute(info,2))
  geo.setIndex(new T.BufferAttribute(indices,1));geo.computeBoundingSphere()
  return geo
}
const propsVs=`
attribute vec3 baked;
attribute vec2 surface;
varying vec3 P,N,C;
varying vec2 S;
void main(){
 P=position; N=normal; C=baked; S=surface;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const haze=`
uniform float shadowQuality,reflectionQuality;
uniform sampler2D shadowMapND;
uniform mat4 sunVP;
uniform mat4 districtVP;
uniform sampler2D districtMap;
uniform vec3 flash,flashTint;
float shade(vec3 p){
 vec4 q=districtVP*vec4(p,1.);
 vec3 uv=q.xyz*.5+.5;
 if(any(greaterThan(abs(uv.xy-.5),vec2(.495))))return 1.;
 if(shadowQuality<1.5)return .51+.49*step(uv.z-.001,texture2D(districtMap,uv.xy).r);
 vec2 o=vec2(.00036,.00029)*(shadowQuality>3.5?.66:1.);
 float light=step(uv.z-.00071,texture2D(districtMap,uv.xy+o).r)
   + step(uv.z-.00071,texture2D(districtMap,uv.xy-o).r)
   + step(uv.z-.00071,texture2D(districtMap,uv.xy+vec2(o.x,-o.y)).r)
   + step(uv.z-.00071,texture2D(districtMap,uv.xy+vec2(-o.x,o.y)).r);
 return .51+light*.1225;
}
float movingShade(vec3 p){
 if(shadowQuality<.5)return 1.;
 vec3 q=(sunVP*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.495))))return 1.;
 float lit=step(q.z-.0012,texture2D(shadowMapND,q.xy).r);
 if(shadowQuality>2.5){
   vec2 o=vec2(.00052,.00061);
   lit=(lit*2.+step(q.z-.0012,texture2D(shadowMapND,q.xy+o).r)
            +step(q.z-.0012,texture2D(shadowMapND,q.xy-o).r)
            +step(q.z-.0012,texture2D(shadowMapND,q.xy+vec2(o.x,-o.y)).r)
            +step(q.z-.0012,texture2D(shadowMapND,q.xy+vec2(-o.x,o.y)).r))/6.;
 }
 return .59+.41*lit;
}
uniform float clock;
vec3 graded(vec3 c,vec3 p){
  float zd=length(cameraPosition-p);
  float fog=smoothstep(22.,60.,zd);
  c+=max(c-1.,vec3(0.)).gbr*.2;
  c=mix(c,vec3(.065,.115,.19),fog*.92);
  c+=flashTint*flash.y*max(0.,1.-distance(p.xz,flash.xz)*.25);
  return c;
}`
const propsFs=`
varying vec3 P,N,C;varying vec2 S;`+haze+`
void main(){
 if(cameraPosition.y<0.&&P.y<.115)discard;
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 float edge=pow(1.-max(0.,dot(n,v)),3.);
 float spec=pow(max(0.,dot(n,normalize(vec3(-.35,.69,-.64)+v))),22.);
 vec3 c=C+vec3(.45,.75,1.)*((.065+.28*S.x)*edge+(.085+.36*S.x)*spec);
 c+=S.x*(.07+.13*smoothstep(.3,.93,reflect(-v,n).y));
 c+=vec3(.064,.013,.043)*max(0.,n.x);
 if(S.y>0.)c+=C*.09+max(0.,S.y-1.3)*.14;
 else if(cameraPosition.y>0.0)c*=mix(.55,1.,shade(P+n*.036));
 gl_FragColor=vec4(graded(c,P),1.);
}`
function tileNoise(){
 const r=random(123),n=256,data=new Uint8Array(n*n*4)
 const layer=()=>Float32Array.from({length:n*n},r)
 const a=layer()
 function read(x,y){return a[(x&255)+(y&255)*256]}
 function value(x,y){
   const u=x|0,v=y|0,s=x-u,t=y-v
   return (read(u,v)*(1-s)+read(u+1,v)*s)*(1-t)+(read(u,v+1)*(1-s)+read(u+1,v+1)*s)*t
 }
 for(let i=0;i<a.length;i++){
   const x=i%n,y=i>>8
   let v=0,z=0
   for(let j=1;j<=32;j*=2){v+=value(x/j,y/j)*Math.sqrt(j);z+=Math.sqrt(j)}
   data[i*4]=255*v/z;data[i*4+1]=255*a[i];data[i*4+2]=r()*255;data[i*4+3]=255
 }
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
const noise=tileNoise()
// A baked light and occlusion map plus the static reflection plane. The
// mirrored view is recaptured as the camera moves. Nearby objects retain
// their silhouettes while dirty asphalt scatters distant signage.
function photometry(b,lamps){
  const w=384,h=768,data=new Uint8Array(w*h*4),ambient=night[b.level]
  const layer=new Float32Array(w*h*4)
  for(let i=0;i<layer.length;i+=4){layer[i]=ambient[0]*.64;layer[i+1]=ambient[1]*.64;layer[i+2]=ambient[2]*.64;layer[i+3]=1}
  function visit(x,z,w0,h0,fn){
    for(let v=Math.max(0,Math.floor((z-h0)*9+h/2));v<Math.min(h,(z+h0)*9+h/2);v++)
    for(let u=Math.max(0,Math.floor((x-w0)*9+w/2));u<Math.min(w,(x+w0)*9+w/2);u++)
      fn((u+v*w)*4,(u+.5-w/2)/9-x,(v+.5-h/2)/9-z)
  }
  for(const l of lamps){
    const r=l.radius
    visit(l.x,l.z,r,r,(i,x,z)=>{
      const t=Math.max(0,1-Math.sqrt(x*x+z*z)/r)
      const k=t*t*1.65*l.strength
      layer[i]+=k*l.rgb[0];layer[i+1]+=k*l.rgb[1];layer[i+2]+=k*l.rgb[2]
    })
  }
  for(const p of b.walls){
    if(p.prop!=null)continue
    visit(p.x,p.z,p.w*.5+1,p.d*.5+1,(i,x,z)=>{
      const d=Math.hypot(Math.max(0,Math.abs(x)-p.w*.5),Math.max(0,Math.abs(z)-p.d*.5))
      layer[i+3]*=1-.73*Math.max(0,1-d/.8)**2
    })
  }
  for(const p of b.shadows){
    if(p.prop!=null)continue
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    visit(p.x,p.z,p.rx+p.rz,p.rx+p.rz,(i,x,z)=>{
      layer[i+3]*=1-p.opacity*Math.max(0,1-((x*c-z*s)/p.rx)**2-((x*s+z*c)/p.rz)**2)
    })
  }
  for(let j=0;j<layer.length;j++)data[j]=clamp(layer[j]*(j%4===3?255:83),0,255)
  const tex=new T.DataTexture(data,w,h);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
}
function ground(b){
 const geo=new T.BufferGeometry(),pos=[],uv=[],base=[],props=[],index=[]
 function rect(x,z,w,d,y,yaw,color,wet,pattern,pool){
   const offset=pos.length/3,c=Math.cos(yaw),s=Math.sin(yaw)
   for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
     pos.push(x+c*w*u+s*d*v,y,z-s*w*u+c*d*v)
     uv.push(u,v);base.push(...tint(color));props.push(wet,pattern,pool)
   }
   index.push(offset,offset+1,offset+2,offset+2,offset+3,offset)
 }
 for(const f of b.floors)rect(f.x,f.z,f.w/2,f.d/2,f.y,0,f.color,f.wet,f.pattern,0)
 for(const p of b.pools)rect(p.x,p.z,p.rx,p.rz,p.y,p.yaw,0x141e30,1,1,1)
 buffer(geo,'position',pos);buffer(geo,'uv',uv,2);buffer(geo,'base',base);buffer(geo,'props',props);geo.setIndex(index)
 return geo
}
const groundVs=`
 attribute vec3 base,props;
 varying vec3 P,C,D;varying vec2 U;varying vec4 R;
 uniform mat4 mirrorVP;
 void main(){P=position;C=base;D=props;U=uv;R=mirrorVP*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const groundFs=`
 varying vec3 P,C,D;varying vec2 U;varying vec4 R;
 uniform sampler2D lightmap,speck,mirror;`+haze+`
 float grout(vec2 p){
  vec2 a=abs(fract(p-.5)-.5)/max(vec2(.001),fwidth(p));
  return (1.-smoothstep(.12,.95,min(a.x,a.y)));
 }
 void main(){
  vec2 p=P.xz;
  vec4 L=texture2D(lightmap,p*vec2(9./384.,9./768.)+.5);
  vec3 n=texture2D(speck,p*.24).rgb-.5;
  vec3 w=texture2D(speck,p*.095).rgb-.5;
  float grain=n.g+n.b*.52;
  if(D.z>.5 && length(U)> .88+w.r*.71+n.r*.42+n.b*.07)discard;
  float mat=D.y,wet=D.x;
  vec3 c=C;
  if(mat>.5&&mat<1.5){
    c+=vec3(n.r*.16+grain*.135+w.r*.16);
    wet*=clamp(.65+1.8*w.r+n.r+.2*grain,.25,1.);
  }else if(mat>=1.5&&mat<2.5){
    float vein=sin(5.*(p.x+p.y*.49)+w.r*27.+n.r*5.);
    c+=.035*w.r+.035*n.r+.056*pow(abs(vein),17.);
    c*=1.-grout(p*.79)*.2;
  }else if(mat>=2.5&&mat<3.5){
    c+=.125*w.r+.082*n.r+.079*n.g;
    c*=1.-grout(p*.62)*.49;
  }else if(mat>=3.5){
    float u=p.x*3.7;
    c*=1.-.42*grout(vec2(u,p.y*.49+fract(floor(u)*.39)));
    c+=.1*texture2D(speck,p*vec2(2.,.07)).r-.048;
  }
  c=max(c,vec3(.01))*L.rgb*3.+L.rgb*.21;
  if(wet>.015||D.z>.5){
    vec2 coord=R.xy/R.w*.5+.5;
    vec2 jitter=vec2(n.r*.018+grain*.011,w.r*.029+grain*.017);
    float pool=D.z;
    float jitterScale=mix(mat==1.?1.1:.45,.24,pool);
    coord+=jitter*jitterScale;
    vec3 ref=reflectionQuality<.5?L.rgb*.68:texture2D(mirror,coord).rgb;
    if(reflectionQuality>2.5){
      vec2 blur=vec2(.00072,.0013)*(1.15-wet*.55);
      ref=ref*.58+.21*(texture2D(mirror,coord+blur).rgb+texture2D(mirror,coord-blur).rgb);
    }
    float f=pool>.5?.58:wet*.53;
    c=mix(c,ref*1.31,f)+wet*L.rgb*(.13+n.r*.22);
    if(pool>.5){
      c+=vec3(.036,.072,.124)+L.rgb*.19;
      vec2 k=p*2.; float phase=fract(clock*1.2+texture2D(speck,floor(k)/256.).b*41.);
      float d=length(fract(k)-.5);
      c+=.091*(1.-phase)*smoothstep(.0,.04,.04-abs(d-phase*.38));
    }
  }
  gl_FragColor=vec4(graded(c*L.a*min(.19+.81*shade(P+vec3(0.,.036,0.)),movingShade(P)),P),1.);
 }`
function signs(b){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=128*Math.ceil(b.labels.length/4)
 const ctx=canvas.getContext('2d'),pos=[],uv=[],idx=[]
 for(const [i,s] of b.labels.entries()){
   const u=(i%4)*512,v=(i>>2)*128
   if(s.bg!=null){ctx.fillStyle='#'+new T.Color(s.bg).getHexString();ctx.fillRect(u,v,512,128)}
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#'+new T.Color(s.ink).getHexString()
   ctx.font='900 106px "Barlow Condensed",Arial,sans-serif'
   ctx.save();ctx.translate(u+256,v+62);ctx.scale(Math.min(4,482/ctx.measureText(s.text).width),1);ctx.fillText(s.text,0,0);ctx.restore()
   for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const p=new V(x*s.w*.5,y*s.h*.5,0).applyEuler(new T.Euler(s.pitch,s.yaw,0,'YXZ'))
     pos.push(p.x+s.x,p.y+s.y,p.z+s.z);uv.push((u+256+x*253)/2048,1-(v+64-y*62)/canvas.height)
   }
   const k=i*4;idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 const geo=new T.BufferGeometry()
 buffer(geo,'position',pos);buffer(geo,'uv',uv,2);geo.setIndex(idx)
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=4
 return new T.Mesh(geo,new T.ShaderMaterial({uniforms:{atlas:{value:tex}},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 U;uniform sampler2D atlas;void main(){gl_FragColor=texture2D(atlas,U);}`}))
}
function flares(b){
 const geo=new T.BufferGeometry(),pos=[],uv=[],colors=[],idx=[]
 for(const [i,s] of b.flares.entries()){
   for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     pos.push(s.x,s.y,s.z);uv.push(x,y);colors.push(...tint(s.color).map(c=>c*s.opacity),s.size)
   }
   const k=i*4;idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 buffer(geo,'position',pos);buffer(geo,'uv',uv,2);buffer(geo,'tint',colors,4);geo.setIndex(idx)
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`attribute vec4 tint;varying vec3 C;varying vec2 U;
 void main(){C=tint.rgb;U=uv;vec4 p=viewMatrix*vec4(position,1.);p.xy+=uv*tint.a*.64;p.z+=.12;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 C;varying vec2 U;void main(){float r=length(U);gl_FragColor=vec4(C*(exp(-r*5.4)+.28*exp(-abs(U.y)*60.)*exp(-abs(U.x)*3.)),1.);}`}))
 mesh.frustumCulled=false;mesh.renderOrder=4
 return mesh
}
export function city(scene,b){
  const group=new T.Group();scene.add(group)
  const rt=new T.WebGLRenderTarget(576,324)
  const sun=new T.PerspectiveCamera(),vp=new T.Matrix4()
  const lamps=b.lamps.map(l=>({...l,rgb:tint(l.color).map(x=>x**1.6)})),lightmap=photometry(b,lamps)
  const shadowCamera=new T.OrthographicCamera(-16,16,14,-14,.1,65)
  const shadow=new T.WebGLRenderTarget(1024,896,{depthTexture:new T.DepthTexture(1024,896)})
  // Bake the architecture once. Only animated silhouettes need another
  // depth pass as the camera follows the player.
  const district=new T.OrthographicCamera(-24,24,32,-32,.1,120)
  district.layers.set(3)
  const districtDepth=new T.WebGLRenderTarget(1536,2048,{depthTexture:new T.DepthTexture(1536,2048)})
  const districtVP=new T.Matrix4()
  let cold=true
  const caster=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
  const sunVP=new T.Matrix4()
  const common={shadowQuality:{value:-1},reflectionQuality:{value:-1},districtVP:{value:districtVP},districtMap:{value:districtDepth.depthTexture},sunVP:{value:sunVP},shadowMapND:{value:shadow.depthTexture},clock:{value:0},flash:{value:new V()}}
  common.flashTint={value:new T.Color()}
  const mat=new T.ShaderMaterial({uniforms:common,vertexShader:propsVs,fragmentShader:propsFs})
  // Remember contiguous triangle ranges for each authored breakable.
  // Collapse indices in place so the main, shadow and mirror passes agree.
  const ranges=b.props.map(()=>[])
  function track(p,geo,start,n,first,count){
    if(p.prop==null)return
    const list=ranges[p.prop],prev=list.at(-1)
    if(prev?.geo===geo&&prev.start+prev.n===start)prev.n+=n
    else list.push({geo,start,n})
    if(count)(list.at(-1).spans??=[]).push({p,first,count})
  }
  const chunks=new Map()
  for(const p of b.parts){
    const id=Math.floor(p.z/9)*128+Math.floor(p.x/10)
    if(!chunks.has(id))chunks.set(id,[])
    chunks.get(id).push(p)
  }
  for(const parts of chunks.values())group.add(new T.Mesh(solids(parts,lamps,b.level,track),mat))
  const groundMat=new T.ShaderMaterial({uniforms:{...common,lightmap:{value:lightmap},speck:{value:noise},mirror:{value:rt.texture},mirrorVP:{value:vp}},vertexShader:groundVs,fragmentShader:groundFs})
  const plane=new T.Mesh(ground(b),groundMat);plane.renderOrder=1;group.add(plane)
  const displays=b.perch&&officeDisplays(group,b.perch)
  const sign=b.labels.length?signs(b):null
  if(sign)group.add(sign)
  const halos=flares(b)
  group.add(halos)
  b.labels.forEach((p,i)=>track(p,sign.geometry,6*i,6))
  b.flares.forEach((p,i)=>track(p,halos.geometry,6*i,6))
  for(const o of group.children)if(o.material===mat)o.layers.enable(3)
  for(const o of group.children)if(o!==plane)o.layers.enable(1)
  sun.layers.set(1)
  shadowCamera.layers.set(2)
  const damage=damageVisuals(b,group,mat,ranges)
  const pivot=new T.Vector3(),offset=new T.Vector3(-8,21,-9)
  let steps=0
  const last=new V(999,99,999),dir=new V()
  let oldAspect=0,changes=[],cursor=0,oldStages,oldLength=0
  function toggle(id,hide,dressingOnly=false){
    for(const range of ranges[id]){
      if(dressingOnly&&range.spans)continue
      const {geo,start,n}=range,ix=geo.index
      if(hide){
        range.saved??=ix.array.slice(start,start+n)
        ix.array.fill(0,start,start+n)
      }else if(range.saved)ix.array.set(range.saved,start)
      ix.addUpdateRange(start,n);ix.needsUpdate=true
    }
    cold||=!dressingOnly&&b.props[id].solid
    oldAspect=0
  }
  return {
    setVisible(visible){group.visible=visible},
    sync(ids,stages=[],props=[]){
      if(ids!==changes){
        for(let i=0;i<cursor;i++)toggle(changes[i],false)
        changes=ids;cursor=0
      }
      while(cursor<ids.length)toggle(ids[cursor++],true)
      if(stages!==oldStages||stages.length!==oldLength){
        if(stages!==oldStages){
          for(const e of oldStages||[])if(e.stage===2)toggle(e.id,false,true)
          oldLength=0
        }
        for(let i=oldLength;i<stages.length;i++){
          const e=stages[i]
          if(e.stage===2){
            toggle(e.id,true,true)
            cold||=b.props[e.id].solid
          }
        }
        damage.sync(stages,props)
        oldStages=stages;oldLength=stages.length
        oldAspect=0
      }
    },
    draw(renderer,camera,time,flash,shadows=2,reflections=2){
      common.clock.value=time
      if(common.shadowQuality.value!==shadows){
        common.shadowQuality.value=shadows
        const w=[16,640,1024,1536,2048][shadows]
        shadow.setSize(w,w*7/8)
        // Low skips this pass. Keep its disposed depth texture out of
        // the sampler bindings until the shadow target is allocated again.
        common.shadowMapND.value=shadows?shadow.depthTexture:districtDepth.depthTexture
        const d=[192,256,512,768,1024][shadows]
        districtDepth.setSize(d*3,d*4)
        cold=true;steps=0
      }
      if(common.reflectionQuality.value!==reflections){
        common.reflectionQuality.value=reflections
        const width=[16,320,576,1024,1536][reflections]
        rt.setSize(width,width*9/16)
        oldAspect=0
      }
      if(cold){
        cold=false
        district.position.copy(offset).multiplyScalar(2.5)
        district.lookAt(0,0,0);district.updateMatrixWorld()
        districtVP.multiplyMatrices(district.projectionMatrix,district.matrixWorldInverse)
        renderer.setRenderTarget(districtDepth);scene.overrideMaterial=caster;renderer.render(scene,district)
        scene.overrideMaterial=null;renderer.setRenderTarget(null)
      }
      if(shadows>0&&(shadows>=2||steps++%2===0)){
        for(const o of scene.children)if(o.isSkinnedMesh)o.layers.enable(2)
        pivot.set(Math.round(camera.position.x*32)/32,0,Math.round((camera.position.z-(camera.position.y>8?11:3))*32)/32)
        shadowCamera.position.copy(pivot).add(offset)
        shadowCamera.lookAt(pivot);shadowCamera.updateMatrixWorld()
        sunVP.multiplyMatrices(shadowCamera.projectionMatrix,shadowCamera.matrixWorldInverse)
        renderer.setRenderTarget(shadow);scene.overrideMaterial=caster;renderer.render(scene,shadowCamera)
        scene.overrideMaterial=null;renderer.setRenderTarget(null)
      }
      common.flash.value.copy(flash)
      common.flashTint.value.setHex(flash.tint??0xff8f42,T.LinearSRGBColorSpace)
      if(reflections>0&&(reflections===4||camera.position.distanceToSquared(last)>[0,.71,.36,.09,0][reflections]**2||oldAspect!==camera.aspect)){
        for(const o of scene.children)if(o.isSkinnedMesh){
          if(reflections>=3)o.layers.enable(1)
          else o.layers.disable(1)
        }
        last.copy(camera.position);oldAspect=camera.aspect
        sun.position.copy(last);sun.position.y*=-1
        camera.getWorldDirection(dir);dir.y*=-1
        sun.lookAt(dir.add(sun.position))
        sun.projectionMatrix.copy(camera.projectionMatrix);sun.updateMatrixWorld()
        vp.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
        renderer.setRenderTarget(rt);renderer.render(scene,sun);renderer.setRenderTarget(null)
      }
    },
    dispose(){
      displays?.()
      damage.dispose()
      group.removeFromParent()
      for(const o of group.children){o.geometry.dispose();o.material.dispose()}
      sign?.material.uniforms.atlas.value.dispose();lightmap.dispose();rt.dispose();districtDepth.dispose();shadow.dispose();caster.dispose()
    }
  }
}
