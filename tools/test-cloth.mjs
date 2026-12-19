import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,MeshPhongMaterial,Object3D} from 'three'
import {J} from '../src/wardrobe.js'
import {clothing} from '../src/cloth.js'

function rig(kind='hero'){
 const bones=Array.from({length:J.length},()=>new Bone())
 const mat=new MeshPhongMaterial(),mesh=new Object3D()
 const cloth=clothing(kind,mat)
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>'}
 mat.onBeforeCompile(shader)
 const fabric=shader.uniforms.fabric.value
 function move(t,dt,x=0,y=0,z=0,yaw=0){
   mesh.position.set(x,0,z)
   mesh.rotation.y=yaw
   bones[J.hips].position.y=.94+y
   bones[J.scarf].rotation.set(.2,.1,.15)
   bones[J.tail].rotation.set(.15,0,-.12)
   bones[J.tail+J.other].rotation.set(.15,0,.12)
   cloth.pose(mesh,bones,t,dt)
   return fabric.toArray()
 }
 move(0,0)
 return {bones,move,cloth}
}
test('Turning and stopping carry both scarf and split coat past the stopping point',()=>{
 const {bones,move}=rig()
 for(let i=1;i<=15;i++)move(i/60,1/60,0,0,0,i*.09)
 const end=move(16/60,1/60,0,0,0,1.35)
 assert.ok(end[0]>.046)
 assert.ok(bones[J.scarf].rotation.z>.28)
 assert.ok(bones[J.tail].rotation.x-bones[J.tail+J.other].rotation.x>.04)
 assert.deepEqual(move(16/60,0,0,0,0,1.35),end)
 for(let i=17;i<=120;i++)move(i/60,1/60,0,0,0,1.35)
 // Compare with the idle flutter at this time, rather than a rigid pose.
 const still=rig()
 for(let i=1;i<=120;i++)still.move(i/60,1/60)
 assert.ok(Math.abs(bones[J.scarf].rotation.z-still.bones[J.scarf].rotation.z)<.0001)
 assert.ok(Math.abs(bones[J.tail].rotation.x-.15)<.004)
})
test('Vertical inertia reverses after landing and gives a similar response at 30 and 120 fps',()=>{
 function hop(fps){
   const {move}=rig()
   const sample=[]
   for(let n=1;n<=fps;n++){
     const t=n/fps
     const [,lift]=move(t,1/fps,0,t<=.4?.26*Math.sin(Math.PI*t/.4):0)
     if(!(n%(fps/10)))sample.push(lift)
   }
   assert.ok(sample[0]<-.01&&sample[3]>.02&&sample[5]<0&&Math.abs(sample.at(-1))<.001)
   return sample
 }
 const a=hop(30),b=hop(120)
 for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<.011)
})
test('Reused rigs, large jumps and cuts clear momentum. A civilian’s face stays independent.',()=>{
 for(const kind of ['guard','hero','boss']){
   const {bones,move,cloth}=rig(kind)
   for(let i=1;i<=12;i++){
     const a=move(i/30,1/30,i*.16,.12*Math.sin(i),i*.12,i*.31)
     assert.ok(a.every(k=>Number.isFinite(k)&&Math.abs(k)<.18))
   }
   if(kind==='guard')assert.equal(bones[J.scarf].rotation.z,.15)
   assert.deepEqual(move(.44,1/30,20),[0,0,0,0])
   cloth.reset()
   assert.deepEqual(move(4,.03),[0,0,0,0])
 }
})
