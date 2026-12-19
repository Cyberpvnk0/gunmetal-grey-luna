import * as T from 'three'

// Ultra and Insane share a screen-space finish. All post buffers are allocated
// lazily and reused across districts. The regular HUD is drawn afterwards.
const vs=`varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`

// Preserve the hue of small bright windows and neon while downsampling.
// A separate highlight pyramid keeps ordinary walls out of the glow.
const isolate=`
varying vec2 vUv;
uniform sampler2D colorBuffer;
uniform vec2 stepUV;
vec3 pickLight(vec2 p){
  vec3 c=texture2D(colorBuffer,p).rgb;
  float peak=max(c.r,max(c.g,c.b));
  float gate=smoothstep(.61,.99,peak);
  return c*c*gate;
}
void main(){
  vec2 d=stepUV*.93;
  vec3 sum=pickLight(vUv+d)+pickLight(vUv-d)
      +pickLight(vUv+vec2(d.x,-d.y))+pickLight(vUv-vec2(d.x,-d.y));
  gl_FragColor=vec4(sum*.25,1.);
}`

// Recover view-space normals from the closer of each pair of neighbours
// so a wall edge does not cast a false shadow across the whole sidewalk.
const contact=`
varying vec2 vUv;
uniform sampler2D zMap;
uniform vec2 stepUV,invFocal,clip;
uniform float radius;
uniform int steps;
vec3 viewPos(vec2 p){
  float d=texture2D(zMap,p).r;
  float t=clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
  return vec3((2.*p-1.)*invFocal*t,-t);
}
void main(){
  vec3 p=viewPos(vUv);
  if(-p.z>44.||-p.z<.5){gl_FragColor=vec4(1.);return;}
  vec2 x=vec2(stepUV.x,0.);
  vec2 y=vec2(0.,stepUV.y);
  vec3 r=viewPos(vUv+x)-p,l=p-viewPos(vUv-x);
  vec3 u=viewPos(vUv+y)-p,d=p-viewPos(vUv-y);
  vec3 a=abs(r.z)<abs(l.z)?r:l,b=abs(u.z)<abs(d.z)?u:d;
  vec3 n=normalize(cross(a,b));
  float f=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005836))));
  vec2 spiral=vec2(cos(f*6.283),sin(f*6.283));
  vec2 rad=radius*.5/(-p.z*invFocal);
  float loss=0.;
  for(int j=0;j<16;j++){
    if(j>=steps)break;
    float h=(float(j)+.62)/float(steps);
    vec3 q=viewPos(vUv+spiral*rad*h)-p;
    float m=dot(q,q)+.0001;
    float horizon=max(0.,dot(n,q)*inversesqrt(m)-.097);
    loss+=horizon*(1.-smoothstep(.02,radius*radius,m));
    spiral=mat2(-.73737,.67549,-.67549,-.73737)*spiral;
  }
  float ao=max(.4,1.-loss*(2.13/float(steps)));
  gl_FragColor=vec4(ao,ao,ao,1.);
}`

const finish=`
varying vec2 vUv;
uniform sampler2D colorBuffer,lights,occlusion;
uniform vec2 stepUV;
uniform float intensity,phase;
float luma(vec3 c){return dot(c,vec3(.231,.666,.103));}
vec3 edges(vec3 c){
  // Filter along high-contrast edges, preserving fine clothing details
  // and the crisp interiors of authored decals and lettering.
  vec2 x=vec2(stepUV.x,0.),y=vec2(0.,stepUV.y);
  vec3 r=texture2D(colorBuffer,vUv+x).rgb,l=texture2D(colorBuffer,vUv-x).rgb;
  vec3 u=texture2D(colorBuffer,vUv+y).rgb,d=texture2D(colorBuffer,vUv-y).rgb;
  float R=luma(r),L=luma(l),U=luma(u),D=luma(d),M=luma(c);
  float low=min(M,min(min(R,L),min(U,D)));
  float high=max(M,max(max(R,L),max(U,D)));
  if(high-low<max(.038,.115*high))return c+.099*(c-.25*(r+l+u+d));
  vec2 normal=vec2(R-L,U-D);
  vec2 offset=stepUV*normal.yx*vec2(-1.,1.)*.69/max(.06,length(normal));
  vec3 along=(texture2D(colorBuffer,vUv+offset).rgb+texture2D(colorBuffer,vUv-offset).rgb)*.5;
  return mix(c,along,.53);
}
void main(){
  vec2 p=vUv-.5;
  vec3 src=texture2D(colorBuffer,vUv).rgb;
  vec3 c=edges(src);
  float ao=texture2D(occlusion,vUv).r;
  vec2 h=stepUV*1.6;
  ao=ao*.42+.145*(texture2D(occlusion,vUv+h).r+texture2D(occlusion,vUv-h).r
      +texture2D(occlusion,vUv+vec2(h.x,-h.y)).r+texture2D(occlusion,vUv-vec2(h.x,-h.y)).r);
  c*=mix(ao,1.,smoothstep(.26,.9,luma(c))*.82);
  vec3 closeLight=texture2D(lights,vUv,1.25).rgb;
  vec3 largeLight=texture2D(lights,vUv,3.57).rgb;
  vec3 halo=texture2D(lights,vUv,5.).rgb;
  vec2 streak=vec2(stepUV.x*12.,0.);
  vec3 flare=texture2D(lights,vUv-streak,2.).rgb+texture2D(lights,vUv+streak,2.).rgb;
  vec3 bloom=closeLight*.31+largeLight*.46+halo*.41+flare*vec3(.054,.065,.085);
  // Split-toned shadows, a gentle shoulder, then lens scatter in display space.
  vec3 shadows=vec3(.001,.011,.021)*(1.-smoothstep(.03,.37,luma(c)));
  c+=shadows;
  c=(c-.29)*1.058+.29;
  c=mix(vec3(luma(c)),c,1.036);
  c+=bloom*(1.-clamp(c,0.,1.)*.79)*intensity;
  c-=.071*max(vec3(0.),c-.77);
  c*=1.028-.132*dot(p,p);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy+phase,vec2(.06711,.005836))))-.5;
  gl_FragColor=vec4(c+grain*.006,1.);
}`

export function finishing(renderer){
  const size=new T.Vector2()
  const nearImage=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1),
    colorSpace:T.SRGBColorSpace,internalFormat:'RGBA8'
  })
  // In r180 the display-target branch preserves the canvas conversion for
  // MeshPhong characters alongside the city's display-referred custom shaders.
  // RGBA8 keeps the encoded values unchanged on subsequent texture reads.
  nearImage.isXRRenderTarget=true
  const glow=new T.WebGLRenderTarget(1,1,{
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false
  })
  const ao=new T.WebGLRenderTarget(1,1,{depthBuffer:false,format:T.RedFormat})
  const post=new T.Scene(),flat=new T.Camera()
  const uniforms={
    colorBuffer:{value:nearImage.texture},lights:{value:glow.texture},
    occlusion:{value:ao.texture},zMap:{value:nearImage.depthTexture},
    stepUV:{value:new T.Vector2()},invFocal:{value:new T.Vector2()},
    clip:{value:new T.Vector2()},radius:{value:.69},steps:{value:9},
    intensity:{value:1},phase:{value:0}
  }
  const stages=[isolate,contact,finish].map(fragmentShader=>new T.ShaderMaterial({
    uniforms,vertexShader:vs,fragmentShader,depthWrite:false,depthTest:false
  }))
  const tri=new T.BufferGeometry()
  tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
  const mesh=new T.Mesh(tri,stages[0])
  mesh.frustumCulled=false;post.add(mesh)
  function pass(target,material){
    renderer.setRenderTarget(target)
    mesh.material=material
    renderer.render(post,flat)
  }
  return {
    draw(scene,camera,time,quality){
      renderer.getDrawingBufferSize(size)
      if(size.x<2||size.y<2)return
      const previous=renderer.getRenderTarget(),high=quality>=4
      const w=size.x,h=size.y,scale=high?.5:.4
      nearImage.setSize(w,h)
      glow.setSize(Math.ceil(w*.25),Math.ceil(h*.25))
      ao.setSize(Math.ceil(w*scale),Math.ceil(h*scale))
      const projection=camera.projectionMatrix.elements
      uniforms.invFocal.value.set(1/projection[0],1/projection[5])
      uniforms.clip.value.set(camera.near,camera.far)
      uniforms.stepUV.value.set(1/w,1/h)
      uniforms.phase.value=Math.floor(time*23)
      uniforms.intensity.value=high?1.06:.89
      uniforms.steps.value=high?16:9
      renderer.setRenderTarget(nearImage)
      renderer.render(scene,camera)
      pass(glow,stages[0])
      pass(ao,stages[1])
      pass(previous,stages[2])
    },
    dispose(){
      for(const resource of [nearImage,glow,ao,tri,...stages])resource.dispose()
    }
  }
}
