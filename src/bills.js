import * as T from 'three'

// One textured instanced mesh for all cash, no DOM nodes or per-note draws.
export function billEmitter(scene){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=128
 const c=canvas.getContext('2d')
 c.fillStyle='#fff';c.fillRect(0,0,256,128)
 c.fillStyle='#152537';c.fillRect(6,6,244,116)
 c.strokeStyle='#eafde8';c.lineWidth=4;c.strokeRect(13,14,230,100)
 for(let j=0;j<8;j++){
   c.beginPath();c.ellipse(128,64,95-4*j,18+j*2,j*.06,0,Math.PI*2);c.stroke()
 }
 c.fillStyle='#fff';c.beginPath();c.arc(128,64,47,0,Math.PI*2);c.fill()
 c.fillStyle='#172732';c.font='900 94px Arial';c.textAlign='center';c.fillText('$',128,95)
 for(const x of [28,228]){c.fillStyle='#fff';c.fillRect(x-7,21,14,86)}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const geo=new T.PlaneGeometry(.23,.115,6,1)
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(27*pos.getX(i))*.012)
 const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false,depthWrite:false})
 const mesh=new T.InstancedMesh(geo,mat,240)
 mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=5
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const obj=new T.Object3D(),color=new T.Color()
 return (bills,glow)=>{
   let i=0
   for(const b of bills||[]){
     if(i===240)break
     obj.position.set(b.px,b.py,b.pz)
     obj.rotation.set(-1.05+.62*Math.sin(b.roll*3),.45*Math.cos(b.roll),b.roll)
     obj.scale.setScalar(b.scale);obj.updateMatrix()
     mesh.setMatrixAt(i,obj.matrix)
     const tint=b.gold?0xe3bf7a:0x91ceb0
     mesh.setColorAt(i++,color.set(tint))
     if(b.first)glow(b.px,b.py,b.pz,.21,.21,0,tint,.085*b.scale,2,1)
   }
   mesh.count=i;mesh.visible=i>0
   if(i){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
}
