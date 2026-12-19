import {Vector4} from 'three'
import {J} from './wardrobe.js'

const {sin,cos,atan2,abs,min,max,ceil}=Math
const limit=(x,low=-1,high=1)=>max(low,min(x,high))

// The existing skeleton carries the cloth. Add curvature below each seam in
// joint space, before skinning. Facing, piping and panels share the same bend.
function garment(material,long,fabric=new Vector4(0,0,0,0)){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+(long?'/coat':'/jacket')
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer)
    shader.uniforms.fabric={value:fabric}
    shader.vertexShader='uniform vec4 fabric;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_SKINNING
      ${long?`
        if (skinIndex.x==${J.tail}. || skinIndex.x==${J.tail+J.other}.) {
          float side=skinIndex.x==${J.tail}. ? -1. : 1.;
          float s=clamp((.04-position.y)*1.43,0.,1.);
          float pleat=side*(.5+abs(position.x));
          transformed+=s*s*vec3(fabric.x+pleat*abs(fabric.w)*.35,
            fabric.y+pleat*fabric.w, fabric.z+pleat*fabric.w*.83);
        } else if (skinIndex.x==${J.scarf}.) {
          float s=clamp(-position.y*1.86,0.,1.);
          transformed+=s*s*vec3(1.45*fabric.x+fabric.w,s*fabric.y,
            1.36*fabric.z+fabric.w*(3.*s-2.));
        }`:`
        if (skinIndex.x==${J.hips}. && position.y>0.) {
          float s=1.-smoothstep(.012,.087,position.y);
          transformed+=s*vec3(fabric.x,fabric.y+position.x*fabric.w,fabric.z);
        }`}
      #endif`)
  }
  return fabric
}

function legClearance(bones,k){
  const knee=bones[J.shin+k].position,heel=bones[J.shoe+k].position
  return min(1.25,max(0,atan2(-knee.z,max(.1,-knee.y)),atan2(-heel.z,max(.1,-heel.y))-.18))
}

function spring(){return {x:0,v:0}}
function follow(a,target,rate,drag,dt){
  // Substeps keep the underdamped motion stable through slow frames.
  const count=ceil(dt*120),step=dt/count
  for(let i=0;i<count;i++){
    a.v+=((target-a.x)*rate*rate-drag*a.v)*step
    a.x+=a.v*step
  }
  return a.x
}

export function clothing(kind,material){
  const long=kind==='hero'||kind==='boss',scarf=kind==='hero'
  const fabric=garment(material,long)
  const side=spring(),trail=spring(),lift=spring(),turn=spring()
  const pitch=spring(),swing=spring(),left=spring(),right=spring()
  let last,x,y,z,yaw
  function reset(){
    last=undefined
    fabric.set(0,0,0,0)
    for(const a of [side,trail,lift,turn,pitch,swing,left,right])a.x=a.v=0
  }
  function pose(mesh,bones,t,dt,seed=0){
    const p=mesh.position,a=mesh.rotation.y,height=p.y+bones[J.hips].position.y
    const dx=p.x-x,dz=p.z-z,dy=height-y,da=a-yaw
    const tie=bones[J.scarf].rotation,l=bones[J.tail].rotation,r=bones[J.tail+J.other].rotation
    if(last===undefined||t<last||t-last>.24||dt>.2||dx*dx+dz*dz>2.56||abs(dy)>.68){
      if(last!==undefined)reset()
      pitch.x=tie.x;swing.x=tie.z;left.x=l.x;right.x=r.x
    }else if(dt>0){
      const h=max(.004,dt),sn=sin(a),cs=cos(a)
      const cross=limit((dz*sn-dx*cs)/(h*5))
      const forward=limit((dx*sn+dz*cs)/(h*6))
      const spin=limit(atan2(sin(da),cos(da))/(h*6))
      const rise=limit(-dy/(h*1.95))
      const sway=follow(side,cross,16,16,dt)
      const drag=follow(trail,forward,17,19,dt)
      const bounce=follow(lift,rise,23,16,dt)
      const twist=follow(turn,spin,15,15,dt)
      const speed=min(1,abs(sway)+abs(drag))
      const ripple=sin(t*(long?8.9:10.1)+seed*12)*(.065+speed*.65)
      if(long){
        const flare=.102*bounce+.077*abs(twist)
        follow(left,limit(l.x+flare+.063*twist,-.024,1.17),22,23,dt)
        follow(right,limit(r.x+flare-.063*twist,-.024,1.17),20,22,dt)
        if(scarf){
          follow(pitch,limit(tie.x+flare*1.3+.052*ripple,.064,1.32),16,15,dt)
          follow(swing,limit(tie.z+.365*twist+.093*ripple,-1.06,1.12),14,15,dt)
        }
        fabric.set(.052*sway+.076*twist+.015*ripple,.048*bounce+.011*speed,
          -.036*drag-.026*bounce-.012*ripple,.043*twist+.021*ripple)
      }else{
        fabric.set(.008*sway+.006*twist,.009*bounce+.002*ripple,-.008*drag,.02*twist)
      }
    }
    if(long){
      // Keep each panel behind its trailing knee and heel, even when
      // the spring lags behind a sudden change in stride.
      l.x=max(left.x,legClearance(bones,0))
      r.x=max(right.x,legClearance(bones,J.other))
      l.z+=.105*turn.x;r.z+=.105*turn.x
      if(scarf){tie.x=pitch.x;tie.z=swing.x}
    }
    last=t;x=p.x;y=height;z=p.z;yaw=a
  }
  return {pose,reset,dress:mat=>{garment(mat,long,fabric);return mat}}
}
