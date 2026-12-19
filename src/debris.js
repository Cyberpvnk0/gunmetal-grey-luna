import * as T from 'three'
import {deathAge} from './death-fx.js'

// All shatter, splinter, scrap and wound meshes share a bounded instance
// pool. Use the simulation clock for both the suspension and the rebounds.
const {sin,cos,min,max,PI}=Math
const frame=new T.Object3D(),tint=new T.Color()
const local=new T.Vector3(),angles=new T.Euler(0,0,0,'YXZ')
const glass=[0xb1eaff,0x6ea5b5,0x568b9b,0xeffaff]
const chips=[0x9f001d,0x62061b,0xd7494e,0x8b0519,0xc51631]
const palettes={
  window:glass,glass,screen:[...glass,0x172029,0x242032],china:[0xffeeca,0xffd288,0xa5b2b1],
  wood:[0x793e24,0x512729,0xb77542,0x462522],counter:[0x4a3941,0x927459,0x85868d,0xbeb5a4],
  car:[0x23252c,0x272d35,0x5b6575,0x12131c],metal:[0x4d5665,0x8e96a2,0x334556],
  plant:[0x34874a,0x285234,0x773f36,0xb0744b],bag:[0x121a29,0xada796,0x616552,0x2f2739],blood:chips
}
function batch(scene,geometry,limit,shine){
 const material=new T.MeshPhongMaterial({specular:shine?0x99becd:0x443239,shininess:19,side:T.DoubleSide})
 const mesh=new T.InstancedMesh(geometry,material,limit)
 mesh.count=0;mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 return {
   start(){mesh.count=0},
   put(x,y,z,w,h,d,ax,ay,az,c){
     if(mesh.count>=limit)return
     frame.position.set(x,y,z);frame.rotation.set(ax,ay,az,'YXZ')
     frame.scale.set(w,h,d);frame.updateMatrix()
     mesh.setMatrixAt(mesh.count,frame.matrix)
     mesh.setColorAt(mesh.count++,tint.set(c))
   },
   flush(){
     if(mesh.count){
       for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
         a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true
       }
     }
   }
 }
}
export class Debris{
 constructor(scene){
   this.batches=[
    batch(scene,new T.BoxGeometry(),320,false),
    batch(scene,new T.ConeGeometry(.55,1,3).rotateZ(Math.PI*.5),360,true),
    batch(scene,new T.IcosahedronGeometry(.56,0),260,false),
    batch(scene,new T.TorusGeometry(.235,.084,6,12).rotateX(PI/2),14,false)
   ]
   this.reset()
 }
 reset(){this.parts=[]}
 waistEdge(p,q){
   angles.setFromQuaternion(q,'YXZ')
   this.batches[2].put(p.x,p.y,p.z,.413,.147,.279,angles.x,angles.y,angles.z,0x7e0821)
   for(const side of [-1,1]){
     local.set(side*.095,.002,side*.027).applyQuaternion(q).add(p)
     this.batches[2].put(local.x,local.y,local.z,.15,.182,.152,angles.x,angles.y,angles.z,side<0?0xa50921:0xb22d39)
   }
 }
 burst(x,y,z,yaw,kind,n,r,object){
   const fragile=kind==='glass'||kind==='china'||kind==='window',blood=kind==='blood',car=kind==='car'
   const palette=palettes[kind]
   for(let j=0;j<n;j++){
     const panel=car&&j<8,wheel=car&&j<2
     const size=wheel?1:panel?.55+r()*.45:blood?.043+r()*.102:fragile?.046+r()*.17:.094+r()*.255
     const variant=wheel?3:blood?2:fragile||car&&j%4===0||kind==='screen'&&j%2?1:0
     const color=wheel?0x11131c:panel&&j%2?object.paint:variant===1?glass[j%4]:palette[(r()*palette.length)|0]
     const a=yaw+(r()-.5)*(blood?3.8:6.28)
     const v=(.51+r()*3.6)*(car?1.59:1)
     this.parts.push({
       x:x+(r()-.5)*(object?.w||.23)*.86,z:z+(r()-.5)*(object?.d||.23)*.86,y:y*(.55+r()*.53),
       vx:sin(a)*v,vz:cos(a)*v,vy:r()*(car?6.5:blood?4.85:3.8)+.54,
       ax:r()*6,ay:r()*6,az:r()*6,spin:(r()-.5)*34,
       w:size,h:wheel?1:variant===1?size*.078:blood?size*.83:size*.25,
       d:wheel?1:size*(blood?.77:panel?.52:.19+r()*.49),
       variant,color,blood,bounces:0,age:0,life:car?18:6+r()*7
     })
   }
   if(this.parts.length>460)this.parts.splice(0,this.parts.length-460)
 }
 // Cut wounds burst blood on the frame they open.
 sprayCuts(cuts,yaw,r,fx){
   for(const c of cuts){
     const heavy=c.part==='waist'||c.part==='head'&&!c.whole
     this.burst(c.x,c.y,c.z,yaw,'blood',heavy?23:9,r)
     fx.blast(c.x,c.z,yaw,heavy?38:19,true,c.y)
     fx.blast(c.x,c.z,yaw+PI,heavy?13:7,true,c.y)
   }
 }
 draw(g,dt,gore,fx){
   const r=fx.random,d=fx.dark.add
   for(const b of this.batches)b.start()
   for(const e of g.events){
     if(e.type==='breakage'){
       const p=e.object
       if(!e.broken){
         if(p.kind==='car'&&e.first)this.burst(e.px,1.18,e.pz,e.yaw,'window',22,r)
         continue
       }
       const car=p.kind==='car',big=p.solid,window=p.kind==='window'
       const n=car?54:window?33:big?min(47,22+Math.round(4*p.w*p.d)):9
       this.burst(p.x,p.y,p.z,e.yaw,p.kind,n,r,p)
       if(p.kind==='counter'||p.kind==='wood')this.burst(p.x,p.y,p.z,e.yaw,'glass',12,r,p)
     }
     // Held elemental deaths spray their cuts when the hold ends.
     if(gore&&e.type==='death'&&e.cuts&&!e.held)this.sprayCuts(e.cuts,e.yaw,r,fx)
   }
   if(gore)for(const p of g.foes){
     if(!p.dead||!p.cuts)continue
     const held=p.deathFx
     if(held?.hold&&!held.sprayed&&deathAge(p)>=0){
       held.sprayed=true
       this.sprayCuts(p.cuts,p.fall,r,fx)
     }
     for(const c of p.cuts){
       const s=c.socket,q=c.end
       if(!s)continue
       const waist=c.part==='waist',head=c.part==='head'
       const size=head?.205:.181
       if(waist)this.waistEdge(s,c.upperQ)
       else this.batches[2].put(s.x,s.y,s.z,size,.163,size,0,c.yaw,0,0x9e0320)
       if(!q)continue
       if(waist)this.waistEdge(q,c.lowerQ)
       else this.batches[2].put(q.x,q.y,q.z,head?.115:.204,head?.087:.161,head?.116:.189,0,c.yaw,0,0xc02027)
       d(q.x,.076,q.z,waist?.4:.24,waist?.55:.32,c.yaw,0x030613,.48,0)
       if(!c.landed&&deathAge(p)>=c.duration){
         c.landed=true;fx.blast(q.x,q.z,c.yaw,8,true,.14)
         fx.mark(q.x,q.z,waist?.46:.3,waist?.68:.43,c.yaw,0x64081c,.84,.33)
       }else if(!c.landed&&deathAge(p)>(c.last||0)+.047){
         c.last=deathAge(p)
         fx.blast(q.x,q.z,c.yaw,2,true,q.y)
         if(waist)fx.blast(s.x,s.z,c.yaw,3,true,s.y)
       }
     }
   }
   for(let i=this.parts.length-1;i>=0;i--){
     const o=this.parts[i];o.age+=dt
     if(o.age>=o.life||o.blood&&!gore){this.parts[i]=this.parts.at(-1);this.parts.pop();continue}
     if(o.bounces<3){
       o.x+=dt*o.vx;o.z+=dt*o.vz;o.vy-=dt*15;o.y+=dt*o.vy
       o.ax+=dt*o.spin;o.ay+=dt*o.spin*.41;o.az+=dt*o.spin*.69
       const base=.079+(o.variant===3?.093:o.h*.48)
       if(o.y<base){
         o.bounces++;o.vy*=-.31;o.vx*=.48;o.vz*=.48;o.y=base;o.spin*=.52
         if(o.blood&&o.bounces===1)fx.mark(o.x,o.z,.12,.17,o.ay,0x82051b,.85)
         if(o.bounces===3){o.ax=0;o.az=0}
       }
     }
     const k=min(1,(o.life-o.age)*1.8)
     this.batches[o.variant].put(o.x,o.y,o.z,o.w*k,o.h*k,o.d*k,o.ax,o.ay,o.az,o.color)
     if(o.w>.25)d(o.x,.072,o.z,o.w*.66,o.d*.94,o.ay,0x030513,.6*k,0)
   }
   for(const b of this.batches)b.flush()
 }
}
