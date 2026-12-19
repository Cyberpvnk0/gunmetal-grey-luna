import * as T from 'three'

export const V=(x,y,z)=>new T.Vector3(x,y,z)
export const {PI,sin,cos,min,max,abs}=Math
export const ramp=(x,a=0,b=1)=>max(0,min(1,(x-a)/(b-a)))
export const ease=(x,a,b)=>{x=ramp(x,a,b);return x*x*(3-2*x)}
export const mix=(a,b,t)=>a+(b-a)*t
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}

// One geometry per shape and one instance buffer per set piece. Lit panes
// are separate so their glow survives the grade even against a dark skyline.
const axis=V(0,1,0),matrix=new T.Object3D(),ink=new T.Color()
export class SetPiece{
  constructor(parent,x,y,z){
    this.g=group(parent,x,y,z)
    this.parts=new Map()
  }
  put(shape,x,y,z,w,h,d,color,e=0,yaw=0,roll=0,pitch=0,dir=null){
    const k=shape+(e?'+':'')
    if(!this.parts.has(k))this.parts.set(k,[])
    matrix.position.set(x,y,z);matrix.scale.set(w,h,d)
    if(dir)matrix.quaternion.setFromUnitVectors(axis,dir)
    else matrix.rotation.set(pitch,yaw,roll,'YXZ')
    matrix.updateMatrix()
    this.parts.get(k).push({matrix:matrix.matrix.clone(),color:ink.set(color).multiplyScalar(e||1).clone()})
  }
  box(...args){this.put('box',...args)}
  orb(...args){this.put('orb',...args)}
  cyl(x,y,z,r,h,c,pitch=0,e=0,n=16){this.put(String(n),x,y,z,r,h,r,c,e,0,0,pitch)}
  wire(x,y,z,a,b,c,r,color,e=0){
    const dir=V(a-x,b-y,c-z),h=dir.length()
    if(h>.00001)this.put('6',(x+a)*.5,(y+b)*.5,(z+c)*.5,r,h,r,color,e,0,0,0,dir.normalize())
  }
  finish(){
    for(const [key,list] of this.parts){
      const shape=key.replace('+','')
      const geo=shape==='box'?new T.BoxGeometry():shape==='orb'?new T.SphereGeometry(1,14,10):new T.CylinderGeometry(1,1,1,Number(shape))
      const mat=key.endsWith('+')?new T.MeshBasicMaterial():new T.MeshPhongMaterial({specular:0x35394b,shininess:46})
      const o=new T.InstancedMesh(geo,mat,list.length)
      list.forEach(({matrix,color},i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,color)})
      this.g.add(o)
    }
    this.parts.clear()
    return this.g
  }
}
export function textPlate(parent,x,y,z,w,h,text,fg,bg=null,rotation=0,hot=1.2,font='900 96px "Barlow Condensed", Impact, sans-serif'){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=Math.round(min(512,max(96,1024*h/w)))
  const ctx=canvas.getContext('2d')
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height)}
  ctx.fillStyle=fg;ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle'
  const {width}=ctx.measureText(text)
  ctx.translate(512,canvas.height*.47)
  ctx.scale(930/width,canvas.height*.0104)
  ctx.fillText(text,0,0)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map:tex,color:new T.Color().setScalar(hot),transparent:!bg,depthWrite:!!bg,side:T.DoubleSide
  }))
  parent.add(m);m.position.set(x,y,z);m.rotation.y=rotation
  return m
}
export function ring(parent,x,y,z,r,thick,color,flat=false,bright=false){
  const mat=bright?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,specular:0x98948c,shininess:47})
  const o=new T.Mesh(new T.TorusGeometry(r,thick,8,48),mat)
  parent.add(o);o.position.set(x,y,z)
  if(flat)o.rotation.x=-PI/2
  return o
}
export function flare(parent,x,y,z,w,h,color,opacity=.7){
  const sprite=new T.Sprite(new T.SpriteMaterial({
    map:glow(),color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false
  }))
  parent.add(sprite);sprite.position.set(x,y,z);sprite.scale.set(w,h,1)
  return sprite
}
let spriteMap
function glow(){
  if(spriteMap)return spriteMap
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),rad=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [at,alpha] of [[0,1],[.08,.7],[.25,.29],[.57,.061],[1,0]])rad.addColorStop(at,'rgba(255,255,255,'+alpha+')')
  ctx.fillStyle=rad;ctx.fillRect(0,0,128,128)
  spriteMap=new T.CanvasTexture(canvas)
  return spriteMap
}
export function lamp(parent,x,y,z,color,intensity,distance){
  const o=new T.PointLight(color,intensity,distance,1.4)
  o.position.set(x,y,z);parent.add(o)
  return o
}
export function release(scene){
  const resources=new Set()
  scene.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o)
    if(o.skeleton)resources.add(o.skeleton)
    if(o.geometry&&!o.isSprite)resources.add(o.geometry)
    if(o.material){
      resources.add(o.material)
      if(o.material.map)resources.add(o.material.map)
    }
  })
  for(const item of resources)item.dispose()
  spriteMap=null
}
