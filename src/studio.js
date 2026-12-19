import * as T from 'three'
import {displayModel} from './display-model.js'

// One transparent drawing surface for the entire collection. Copy the finished
// frames to ordinary canvases so a full locker doesn't need 35 WebGL contexts.
let studio,unmount
const initialYaw=-.46,initialPitch=.245
const thumbs=new Map()
function createStudio(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,8)
 camera.position.z=3
 scene.add(new T.HemisphereLight(0xdceaff,0xa8a4e0,1.9))
 function light(color,intensity,x,y,z){
   const key=new T.DirectionalLight(color,intensity)
   key.position.set(x,y,z)
   scene.add(key)
 }
 light(0xfff4e8,3.1,-3,5,4)
 light(0x7aeaff,4.8,1,3,-3)
 light(0xfe796f,2.4,-4,-1,-2)
 light(0xb6d8ff,1.3,4,-1,3)
 renderer.setScissorTest(true)
 function render(target,model,yaw,pitch,roll){
   const {width:w,height:h}=target,ratio=w/h
   const surface=renderer.domElement
   if(surface.width<w||surface.height<h)renderer.setSize(Math.max(surface.width,w),Math.max(surface.height,h),false)
   renderer.setViewport(0,0,w,h)
   renderer.setScissor(0,0,w,h)
   if(!model.userData.size){
     // Frame the default pose. A kit change made while looking end-on
     // should never zoom the next model out of the viewport.
     model.rotation.set(initialPitch,initialYaw,roll,'YXZ')
     model.userData.size=new T.Box3().setFromObject(model).getSize(new T.Vector3())
   }
   model.rotation.set(pitch,yaw,roll,'YXZ')
   const size=model.userData.size
   const y=.57*Math.max(size.y,size.x/ratio)
   Object.assign(camera,{left:-y*ratio,right:y*ratio,top:y,bottom:-y})
   camera.updateProjectionMatrix()
   scene.add(model)
   renderer.render(scene,camera)
   scene.remove(model)
   const ctx=target.getContext('2d')
   ctx.clearRect(0,0,w,h)
   ctx.drawImage(surface,0,surface.height-h,w,h,0,0,w,h)
 }
 return render
}

function release(model){
 model.traverse(mesh=>{
   if(mesh.isMesh){mesh.geometry.dispose();mesh.material.dispose()}
 })
}
// Keep the fitted thumbnail distinct from the shop's stock copy of the
// same item. Only keep a couple of collections worth of canvases around.
const thumbKey=el=>el.width+':'+el.dataset.model+':'+(el.dataset.parts||'')
const parts=el=>el.dataset.parts?.split(',')||[]
function thumbnail(target){
 const key=thumbKey(target)
 if(!thumbs.has(key)){
   const model=displayModel(Number(target.dataset.model),undefined,parts(target))
   const copy=document.createElement('canvas')
   copy.width=target.width
   copy.height=target.height
   studio(copy,model,-.2,.18,.05)
   if(thumbs.size>=128)thumbs.delete(thumbs.keys().next().value)
   thumbs.set(key,copy)
   release(model)
 }
 target.getContext('2d').drawImage(thumbs.get(key),0,0)
}

let visibility,batchFrame
export function clearThumbnails(){
 visibility?.disconnect()
 cancelAnimationFrame(batchFrame)
}
export function mountThumbnails(screen){
 clearThumbnails()
 const queue=[]
 function draw(){
   batchFrame=0
   for(let i=0;queue.length&&i<2;i++){
     const canvas=queue.shift()
     if(canvas.isConnected){studio??=createStudio();thumbnail(canvas)}
   }
   if(queue.length)batchFrame=requestAnimationFrame(draw)
 }
 batchFrame=0
 visibility=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting&&e.target.isConnected){
     visibility.unobserve(e.target)
     if(thumbs.has(thumbKey(e.target)))thumbnail(e.target)
     else queue.push(e.target)
   }
   if(queue.length&&!batchFrame)batchFrame=requestAnimationFrame(draw)
 },{rootMargin:'110px'})
 screen.querySelectorAll('.gunThumb').forEach(c=>visibility.observe(c))
}

export function mountStudio(screen){
 const prior=unmount?.()
 const canvas=screen.querySelector('.lockerDisplay')
 if(!canvas)return
 studio??=createStudio()
 const tone=getComputedStyle(canvas).getPropertyValue('--tone').trim()
 const model=displayModel(Number(canvas.dataset.preview),tone||undefined,parts(canvas))
 const pending=[]
 for(const image of screen.querySelectorAll('.lockerGun')){
   if(thumbs.has(thumbKey(image)))thumbnail(image)
   else pending.push(image)
 }
 // Keep the inspection angle when toggling parts on the same item.
 const same=prior&&prior.id===canvas.dataset.preview
 let yaw=same?prior.yaw:initialYaw,pitch=same?prior.pitch:initialPitch,drag,frame,rotation
 const draw=()=>studio(canvas,model,yaw,pitch,.105)
 const reset=()=>{yaw=initialYaw;pitch=initialPitch;drag=null;draw()}
 function resize(){
   const scale=Math.min(2,1120/Math.max(1,canvas.clientWidth),720/Math.max(1,canvas.clientHeight))
   canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale))
   canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale))
   draw()
 }
 function turn(dx,dy){
   yaw+=dx
   pitch=T.MathUtils.clamp(pitch+dy,-1.28,1.28)
   if(!rotation)rotation=requestAnimationFrame(()=>{rotation=0;draw()})
 }
 canvas.onpointerdown=e=>{
   if(e.button||!e.isPrimary)return
   canvas.setPointerCapture(e.pointerId)
   drag=[e.clientX,e.clientY]
 }
 canvas.onpointermove=e=>{
   if(!drag||!canvas.hasPointerCapture(e.pointerId))return
   turn((e.clientX-drag[0])*.013,(e.clientY-drag[1])*.012)
   drag=[e.clientX,e.clientY]
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.ondblclick=reset
 canvas.onkeydown=e=>{
   const move={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]}[e.key]
   if(move)turn(...move)
   else if(e.key==='Home')reset()
   else return
   e.stopPropagation();e.preventDefault()
 }
 // Thumbnails stay cached. Only the live laser preview needs idle frames.
 const shimmer=model.userData.luminous?setInterval(()=>{
   if(canvas.isConnected&&!document.hidden&&!drag)draw()
 },50):null
 // ResizeObserver also signals removal, so the last model doesn't linger
 // during a mission.
 const observer=new ResizeObserver(()=>canvas.isConnected?resize():unmount?.())
 observer.observe(canvas)
 function batch(){
   if(!canvas.isConnected)return
   for(let i=0;i<2&&pending.length;i++)thumbnail(pending.shift())
   if(pending.length)frame=requestAnimationFrame(batch)
 }
 unmount=()=>{
   if(shimmer!=null)clearInterval(shimmer)
   observer.disconnect()
   cancelAnimationFrame(frame)
   cancelAnimationFrame(rotation)
   release(model)
   unmount=null
   return {id:canvas.dataset.preview,yaw,pitch}
 }
 resize()
 batch()
}
