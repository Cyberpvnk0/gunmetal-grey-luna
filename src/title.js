import * as T from 'three'

// Film the street through a soft lens and keep the lead on a sharp plane.
export function lens(){
 const target=new T.WebGLRenderTarget(800,450,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{image:{value:target.texture},phase:{value:0}},
    vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform float phase;uniform sampler2D image;varying vec2 U;
      void main(){
       float k=mix(1.6,.18,smoothstep(.55,.98,1.-U.y));
       vec3 base=texture2D(image,U,k).rgb;
       vec3 soft=texture2D(image,U,4.7).rgb;
       vec3 c=smoothstep(vec3(.025,.035,.025),vec3(.99,.97,.94),base);
       c=c*vec3(.85,.77,.91)+.25*max(soft-.25,vec3(0.))+.27*soft*soft;
       c+=vec3(.0,.024,.048);
       c+=.032*(fract(52.982*fract(dot(gl_FragCoord.xy+phase,vec2(.06711,.005836))))-.5);
       gl_FragColor=vec4(c,1.);
      }`
 }))
 plane.frustumCulled=false
 const foreground=new T.Scene(),camera=new T.Camera()
 foreground.add(plane)
 return (renderer,scene,cam,t)=>{
    target.setSize(Math.round(468*cam.aspect),468)
    for(const o of scene.children)if(o.isSkinnedMesh)o.visible=false
    renderer.setRenderTarget(target);renderer.render(scene,cam)
    renderer.setRenderTarget(null);plane.material.uniforms.phase.value=t
    renderer.render(foreground,camera)
    const bg=scene.background;scene.background=null
    renderer.autoClear=false
    for(const o of scene.children)o.visible=!!o.isSkinnedMesh||!!o.isLight
    renderer.render(scene,cam);renderer.autoClear=true;scene.background=bg
    for(const o of scene.children)if(o.isGroup||o.isMesh||o.isLineSegments)o.visible=true
 }
}
