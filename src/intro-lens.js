import * as T from 'three'
import {random} from './build.js'
import {V,max,min} from './intro-art.js'

// The active camera looks at one focus plane per take. A small, variable
// circle of confusion keeps nearby props sharp against distant city lights.
export function lens(renderer,quality,portrait=false){
  const high=quality>=3,rich=quality>=2&&renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(16,16,{
    samples:high?Math.min(renderer.capabilities.maxSamples,4):0,
    generateMipmaps:true,
    depthTexture:new T.DepthTexture(16,16),
    type:rich?T.HalfFloatType:T.UnsignedByteType,
    minFilter:T.LinearMipmapLinearFilter
  })
  const u={
    picture:{value:target.texture},depth:{value:target.depthTexture},
    focus:{value:1},aperture:{value:1},phase:{value:0},rich:{value:rich?1:0},
    fade:{value:1},aspect:{value:1},clip:{value:new T.Vector2()},open:{value:1}
  }
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms:u,
    vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 U;
      uniform float phase,focus,aperture,fade,aspect,rich,open;
      uniform vec2 clip;
      uniform sampler2D picture,depth;
      void main(){
        vec2 p=U-.5;
        vec2 uv=.5+p*(.982+.032*dot(p,p));
        float z=texture2D(depth,uv).r;
        float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
        float blur=clamp(abs(d-focus)/max(d,.11)*aperture-.09,0.,3.9);
        vec3 base=texture2D(picture,uv,blur).rgb;
        vec3 light=texture2D(picture,uv,4.6).rgb;
        vec3 wide=texture2D(picture,uv,6.15).rgb;
        float g=${portrait?'mix(.25,.14,rich)':'mix(.83,.25,rich)'};
        g*=mix(.58,1.,smoothstep(1.4,3.1,focus));
        vec3 c=base+max(light-.119,vec3(0.))*g+wide*g*.35;
        ${portrait?'c=c*vec3(.74,.79,.84)+vec3(.003,.009,.017);':'c+=vec3(.004,.008,.016);'}
        c=(c*(2.44*c+.155))/(c*(2.19*c+.79)+.129);
        c*=vec3(1.,.97,1.02);
        c*=1.035-dot(p,p)*.77;
        c+=.014*(fract(52.982*fract(dot(gl_FragCoord.xy+phase,vec2(.06711,.005836))))-.5);
        c*=fade*(1.-smoothstep(.497,.5,abs(p.y)/open));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  const post=new T.Scene(),flat=new T.Camera(),size=new T.Vector2()
  post.add(plane);plane.frustumCulled=false
  return {
    draw(scene,cam,t,focus,aperture,fade,open=min(.934,cam.aspect/2.19)){
      renderer.getDrawingBufferSize(size)
      const cap=quality===0?854:quality===1?1152:high?2130:1600
      const scale=min(1,cap/max(1,size.x))
      target.setSize(max(2,Math.round(size.x*scale)),max(2,Math.round(size.y*scale)))
      u.clip.value.set(cam.near,cam.far)
      u.focus.value=focus;u.aperture.value=aperture;u.phase.value=t*50
      u.fade.value=fade;u.aspect.value=cam.aspect
      u.open.value=open
      renderer.setRenderTarget(target)
      renderer.render(scene,cam)
      renderer.setRenderTarget(null)
      renderer.render(post,flat)
    },
    dispose(){plane.geometry.dispose();plane.material.dispose();target.dispose()}
  }
}

function floor(scene,quality){
  const camera=new T.PerspectiveCamera(),vp=new T.Matrix4()
  const width=[288,384,512,768,1024][quality]||512
  const target=new T.WebGLRenderTarget(width,Math.round(width*.56))
  const rng=random(19377),bytes=new Uint8Array(256*256)
  for(let i=0;i<bytes.length;i++)bytes[i]=rng()*256
  const noise=new T.DataTexture(bytes,256,256,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.minFilter=noise.magFilter=T.LinearFilter
  noise.needsUpdate=true
  const mat=new T.ShaderMaterial({
    uniforms:{mirror:{value:target.texture},vp:{value:vp},clock:{value:0},noiseMap:{value:noise}},
    vertexShader:`
      uniform mat4 vp;
      varying vec4 R;
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        R=vp*vec4(world,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D mirror,noiseMap;
      uniform float clock;
      varying vec4 R;
      varying vec3 world;
      float groove(vec2 p){
        vec2 a=abs(fract(p)-.5)/max(fwidth(p),vec2(.0001));
        return 1.-smoothstep(.37,1.31,min(a.x,a.y));
      }
      void main(){
        vec2 p=world.xz;
        float farZ=length(cameraPosition-world);
        bool harbor=p.y<.22;
        float n=texture2D(noiseMap,p*.719).r;
        float w=texture2D(noiseMap,p*.059).r-.5;
        float cell=texture2D(noiseMap,p*.0098).r;
        vec2 uv=R.xy/R.w*.5+.5;
        vec3 c;
        if(harbor){
          float wave=texture2D(noiseMap,vec2(p.x*.004,p.y*.042)+clock*.002).r-.5;
          uv+=vec2(.018*wave+w*.007,.131*wave+w*.057);
          c=texture2D(mirror,uv).rgb*vec3(.46,.58,.74)*(.69+.33*n);
          c+=vec3(.002,.018,.033)*(.56+wave);
        }else{
          float wet=smoothstep(.44,.62,cell-.27*w-.069*n);
          float walk=step(p.y,4.18)+step(12.7,p.y);
          float v=groove(p*vec2(.77,.69));
          vec2 ringP=p*1.37;
          float age=fract(clock*1.73+texture2D(noiseMap,floor(ringP)/256.).r*47.);
          vec2 u=fract(ringP)-.5;
          float ring=1.-smoothstep(.0,.031,abs(length(u)-age*.433));
          float ripple=ring*wet*max(0.,1.-age*1.08);
          float grain=(n-.5)*.7+w;
          uv+=vec2(grain*.012,grain*.059)*(1.17-wet*.93)+ripple*u*.15;
          vec3 ref=texture2D(mirror,uv).rgb;
          c=(vec3(.021,.026,.041)+walk*vec3(.023,.032,.049))*(.84+grain*.51);
          c+=ref*(.22+.6*wet+walk*.09);
          c+=ripple*.111;
          c*=1.-walk*v*.66;
          c+=vec3(.072,.018,.011)*exp(-.19*distance(p,vec2(60.,-1.2)));
        }
        c=mix(c,vec3(.032,.071,.142),smoothstep(42.,243.,farZ)*.58);
        gl_FragColor=vec4(c,1.);
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(380,308),mat)
  mesh.rotation.x=-Math.PI/2
  mesh.position.set(12,-.006,-20)
  scene.add(mesh)
  const dir=V(),center=V()
  return {
    draw(renderer,cam,t){
      mat.uniforms.clock.value=t
      camera.position.copy(cam.position)
      camera.position.y*=-1
      cam.getWorldDirection(dir);dir.y*=-1
      camera.up.set(0,1,0).applyQuaternion(cam.quaternion)
      camera.up.y*=-1
      camera.lookAt(center.copy(camera.position).add(dir))
      camera.projectionMatrix.copy(cam.projectionMatrix)
      camera.updateMatrixWorld()
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      mesh.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      mesh.visible=true
    },
    dispose(){target.dispose();noise.dispose()}
  }
}

function rain(scene,quality){
  const count=[580,1070,1520,1940,2700][quality]||1440,rng=random(18571)
  const attr=new Float32Array(count*6),u={now:{value:0},eye:{value:V()},wind:{value:0}}
  for(let i=0;i<count;i++){
    const x=rng(),y=rng(),z=rng()
    attr.set([x,y,z,x,y+2,z],6*i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(attr,3))
  const mesh=new T.LineSegments(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:u,
    vertexShader:`
      uniform float now,wind;
      uniform vec3 eye;
      varying float alpha;
      void main(){
        float i=step(1.5,position.y);
        float k=fract(position.y);
        float y=fract(k-now*(.97+position.z*.49)+i*.043);
        vec3 p=vec3(position.x*24.+now*.95-i*.066,y*7.,position.z*24.);
        p.xz=mod(p.xz-eye.xz+12.,24.)-12.+eye.xz;
        float d=distance(eye,p);
        alpha=(.05+.14*position.x)*smoothstep(.64,2.14,d)*(1.-smoothstep(7.,12.,d));
        float a=fract(k-now*(.97+position.z*.49));
        if(a>.957)alpha=0.;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.48,.71,1.,alpha);}`
  }))
  mesh.frustumCulled=false
  scene.add(mesh)
  return (cam,t)=>{u.eye.value.copy(cam.position);u.now.value=t}
}

export function filmPipeline(renderer,scene,quality){
  const film=lens(renderer,quality),wet=floor(scene,quality),drops=rain(scene,quality)
  return {
    render(active,cam,t,focus,aperture,fade){
      if(active===scene){
        drops(cam,t)
        wet.draw(renderer,cam,t)
      }
      film.draw(active,cam,t,focus,aperture,fade)
    },
    dispose(){film.dispose();wet.dispose()}
  }
}
