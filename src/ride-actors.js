import * as T from 'three'
import {J,prop,suit} from './wardrobe.js'
import {clamp} from './game.js'
import {bike,interceptor} from './ride-geometry.js'
import {fallArc} from './ride.js'

const {PI,abs,sin,cos,atan2,min,max}=Math
const V=T.Vector3,down=new V(0,-1,0),span=new V(),dir=new V()
const a=new V(),b=new V(),c=new V(),turn=new T.Quaternion()
const up=new V(0,1,0)
function limb(bone,from,to){
 bone.position.copy(from)
 bone.quaternion.setFromUnitVectors(down,span.subVectors(to,from).normalize())
}
// Two-link interpolation keeps each elbow connected while changing aim.
function arm(bones,k,side,from,to){
 const len=min(.606,dir.subVectors(to,from).length())
 dir.normalize()
 to.copy(from).addScaledVector(dir,len)
 span.set(side*.7,-1,0)
 span.addScaledVector(dir,-span.dot(dir)).normalize()
 const h=.5*len+.009/min(.6,max(.1,len))
 const elbow=b.copy(from).addScaledVector(dir,h).addScaledVector(span,Math.sqrt(max(.001,.32*.32-h*h)))
 limb(bones[J.arm+k],from,elbow)
 limb(bones[J.wrist+k],elbow,to)
 bones[J.hand+k].position.copy(to)
}
function makeRider(geo){
 const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x282d4b})
 const mesh=new T.SkinnedMesh(geo,material),bones=Array.from({length:J.length},()=>new T.Bone())
 mesh.add(bones[J.hips])
 for(let i=1;i<bones.length;i++)bones[i===J.head||i===J.scarf?J.body:J.hips].add(bones[i])
 mesh.bind(new T.Skeleton(bones),new T.Matrix4())
 mesh.frustumCulled=false
 const item=new T.Mesh(geo,material)
 bones[J.hand].add(item)
 return {mesh,bones,item,material}
}
function pose(r,p,steer,roll,t){
 const {bones,mesh,item,material}=r,hero=p.kind==='hero',u=p.dead&&!p.downed?p.age:0
 const aim=atan2(sin(p.yaw-steer),cos(p.yaw-steer))
 const shoot=p.downed?0:clamp(hero?1:max(p.recoil,p.tell*2),0,1)
 // Avoid turning a full circle when aim passes through the rear wheel.
 const side=aim>0?1:-1,twist=clamp(aim*.6,-1.21,1.21)*shoot
 const hum=sin(t*38+p.id)*.009,kick=p.recoil
 const root=bones[J.hips],body=bones[J.body]
 mesh.position.set(p.x,0,p.z)
 mesh.rotation.set(0,steer,roll,'YXZ')
 root.position.set(0,.862+hum,.0)
 root.rotation.set(0,0,0)
 if(p.dead&&!p.downed){
   // The rider separates from the wreck, falls onto a shoulder, then
   // tumbles with decreasing bounce height as the road catches up.
   const {x,z,hand,launch,air}=fallArc(p)
   const k=max(0,u-air),leap=min(1,u/air)
   const rebound=clamp((u-(p.overrun??u))*3.5,0,1)
   const bounce=abs(sin(k*12.8))*.81*Math.exp(-3.6*k)+sin(rebound*PI)*.47
   mesh.position.set(x+hand*rebound*1.21,0,z+rebound*.92)
   mesh.rotation.set(0,steer+hand*min(1,u*1.64),0)
   root.position.y=.86-.49*leap+leap*(1-leap)*(1.24+4*launch)+bounce
   root.rotation.set(1.48*leap+2*PI*(1-Math.exp(-3.55*k)),.47*hand*leap,.65*hand*leap+.32*sin(18*k)+PI*rebound*hand)
 }
 const loose=min(1,u*6)
 body.rotation.set(.412-.264*shoot-.122*kick+.19*loose,twist,-roll*.4,'YXZ')
 if(p.downed)body.rotation.x=.93
 bones[J.head].position.set(0,.596,.007)
 bones[J.head].rotation.set(-.23+.102*shoot,clamp(aim-twist,-.69,.69)*shoot,.057*sin(t*4))
 bones[J.scarf].position.set(.055,.585,-.1)
 bones[J.scarf].rotation.set(.75+.16*sin(t*19),-twist+.26*sin(t*8),.16*sin(t*14))
 turn.setFromAxisAngle(up,aim)
 for(const d of [-1,1]){
   const k=d<0?0:J.other
   bones[J.tail+k].rotation.set(.63+.108*cos(t*18+d),.2*d,.21*d)
   a.set(.096*d,-.015,0)
   b.set(d*(.259+.057*loose),-.253-.12*loose,.338-.28*loose)
   c.set(d*(.27+.15*loose),-.506-.241*loose,-.018+.18*loose*sin(t*13+d))
   limb(bones[J.thigh+k],a,b);limb(bones[J.shin+k],b,c)
   bones[J.shoe+k].position.copy(c)
   bones[J.shoe+k].rotation.set(.33,.24*d,0)
   a.set(.19*d,.49,.02).applyQuaternion(body.quaternion)
   c.set(.291*d,.154,.416)
   if(d<0&&shoot){
     const reach=.58-.18*kick-.23*sin(PI*p.reload)
     const dx=sin(aim)*reach,dz=cos(aim)*reach
     c.lerp(dir.set(a.x+dx,a.y+.03+.126*kick-.21*sin(PI*p.reload),a.z+dz),shoot)
   }
   if(u)c.lerp(dir.set(d*.65,.58+.3*sin(t*15+d),.14*cos(18*t)),loose)
   arm(bones,k,d,a,c)
   const hand=bones[J.hand+k]
   hand.rotation.set(.14,.24*d,1.48*d)
   if(d<0&&shoot)hand.quaternion.slerp(turn,shoot)
 }
 item.visible=!p.dead&&shoot>.1
 material.emissive.setRGB(.011+.37*p.hurt,.005+.045*p.hurt,.013)
}

export function garage(group){
 const library=new Map(),riders=new Map(),fleet=new Map()
 const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x58688e,shininess:54})
 const get=(key,create)=>{if(!library.has(key))library.set(key,create());return library.get(key)}
 const bikes=[
   [0xb51f3e,0xffeee2],[0x046973,0x52edff],[0x9f5a19,0xffcd68],[0x5e3ba4,0xd18fff],
   [0x313341,0xff1833],[0xa0a2ad,0xe61b2c],[0x202539,0xff9524]
 ]
 function draw(e,g,glow,dark){
   const hero=e.kind==='hero',car=e.rideCar
   const age=e.dead&&!e.downed?e.age:0,visible=hero||e.rideActive
   const key=hero?e.seat||0:4+e.id%3
   const hot=e.dead&&!e.downed
   let vehicle=fleet.get(e.id)
   if(!visible||age>1.59){
     if(vehicle)vehicle.visible=false
     const rider=riders.get(e.id)
     if(rider)rider.mesh.visible=false
     return
   }
   if(!vehicle){
     const geo=car?get('car',interceptor):get(key,()=>bike(...bikes[key]))
     vehicle=new T.Mesh(geo,material)
     group.add(vehicle);fleet.set(e.id,vehicle)
   }
   const t=g.time,spin=sin(e.fall||0)<-.001?-1:1
   const shift=clamp(e.vx*.035,-.45,.45),yaw=PI-shift
   const tilt=car?shift*.067:-shift*.94
   const trail=age*(4.2+age*8.25)
   vehicle.visible=age<1.34
   vehicle.position.set(e.x-spin*min(1,age*2),hot?max(0,sin(age*6))*(car?.56:.84):.005,e.z+trail)
   vehicle.rotation.set(hot?-.56*min(1,age*3):0,yaw+spin*age*2.63,hot?spin*min(car?.36:1.426,age*4):tilt,'YXZ')
   const {x,z}=vehicle.position
   dark(x,.081,z,car?1.62:.69,car?2.97:1.58,vehicle.rotation.y,0x01020c,.92,0)
   if(!car){
     let r=riders.get(e.id)
     if(!r){
       const kind=hero?'hero':e.id%2?'runner':'guard'
       r=makeRider(get('suit'+kind+key,()=>suit(kind,e.variant)))
       group.add(r.mesh);riders.set(e.id,r)
     }
     r.mesh.visible=true
     r.item.geometry=get('prop'+e.gun+':'+(e.visualParts||''),()=>prop(e.gun,e.visualParts))
     pose(r,e,yaw,tilt,t)
     if(hot&&e.bleedTime&&e.age<e.bleedTime){
       e.rideWound??=new T.Vector3()
       r.bones[J.body].localToWorld(e.rideWound.set(e.exitBias??0,.34,.115))
     }
   }
   if(hot)return
   const tint=hero?[0xff3358,0x2fffff,0xffac49,0xb17aff][key]:0xff1327
   for(const side of car?[-1,1]:[0]){
     const nose=car?2.2:1,tail=car?2.23:.93
     const cx=x+(car?side*.72:0)
     glow(cx+shift*nose,.91,z-nose,.43,.34,0,0x9deaff,1.38,2,1)
     glow(cx+shift*2.6,.047,z-nose-1.65,.82,2.94,-shift,0x81cafa,.49,0)
     glow(cx-shift*tail,.794,z+tail,.54,.38,0,tint,1.35,2,1)
     glow(cx-shift*tail,.06,z+tail+.88,.28,1.46,0,tint,.74,0)
     if(car&&sin(t*18+side*2)>0)glow(cx,1.71,z+.64,.62,.55,0,side>0?0xff1b35:0x6567ff,1.34,2,1)
   }
   if(e.dash||abs(shift)>.23){
     for(let i=0;i<6;i++){
       const r=(t*6+i*.169)%1
       glow(x+sin(i*6.71)*r-shift,.18+r*.235,z+1+r*1.88,.026,.164,shift*.6,0xff9a26,1.5*(1-r),3)
     }
   }
 }
 return {
   draw(g,glow,dark){
     for(const e of g.actors)draw(e,g,glow,dark)
     for(const [id,m] of fleet)if(id>200&&!g.party?.some(h=>h.id===id)){
       m.visible=false;riders.get(id).mesh.visible=false
     }
   },
   dispose(){
     for(const r of riders.values()){r.mesh.skeleton.dispose();r.material.dispose()}
     for(const geo of library.values())geo.dispose()
     material.dispose()
   }
 }
}
