import * as T from 'three'
import {roadSpeed,rideTime} from './ride.js'
import {garage} from './ride-actors.js'
import {highway} from './ride-road.js'
import {engine} from './ride-sound.js'
import {clamp} from './game.js'

const {sin,cos,abs,max,min,PI}=Math
const stages=new WeakMap()
function blast(p,light,dark,low){
 const t=p.age,k=p.rideCar?1.59:.99,x=p.x,z=p.z+3*t+7*t*t
 const flare=max(0,1-t*3.9)
 light(x,.14,z,4.7*k,4*k,0,0xff6526,flare*1.57,2)
 light(x,1.35,z,1.71*k*flare,.74*k,0,0xffffa6,flare*2,6,1)
 for(let i=0;i<(low?5:11);i++){
   const a=i*2.4284+p.id
   const q=min(1,t*(1.73+.66*sin(i))),r=k*(.2+.54*sin(i*3.3))*Math.sqrt(q)
   const h=k*(.34+(.65+.6*sin(a*6))*q)+t
   const u=x+cos(a)*r,v=z+sin(a)*r
   const size=k*(.54+q)*(.97-.39*q)
   dark(u,h+t,v,size*1.26,size*1.47,a,0x140e19,min(1,t*5.1)*max(0,1-t*1.11),0,1)
   if(q===1)continue
   light(u,h,v,size,size*1.32,a,0xff3910,1.57*(1-q),0,1)
   light(u,h,v,size*.61,size*.58,a,0xffae29,2.05*(1-q),2,1)
 }
 for(let i=0;i<(low?10:26);i++){
   const a=i*7.533+p.id,u=t*(1.21+.47*sin(i*2))
   if(u>=1)continue
   const r=k*(.07+u*(1.77+1.33*cos(i*2.951))),h=.42+4*u*(1-u)*(1+.89*sin(i*6.1))
   const xx=x+r*sin(a),zz=z+cos(a)*r
   light(xx,h,zz,.027,.17*(1-u),a,0xffa626,2.23*(1-u),3,1)
   if(i%4===0)dark(xx+.06,h,zz,.114,.192,a+t*7,0x190f14,1-u,7,1)
 }
}

function stage(v,g){
 const group=new T.Group()
 const road=highway(group),fleet=garage(group)
 v.scene.add(group)
 let audio,roadClock
 return {
   game:g,
   render(dt,fx,sound,settings){
     if(sound.ctx&&sound.dry){audio??=engine(sound);audio.play(g,dt)}
     const h=g.hero,t=g.time
     const glow=fx.glow.add,dark=fx.dark.add
     // A guest gets discrete room snapshots. Interpolate highway motion
     // between packets while the host keeps authoritative barrier checks.
     if(g.arrival!=null){
       const elapsed=clamp((performance.now()-g.arrival)*.001,0,.075)
       const target=t+elapsed*(g.slow?.32:1)
       if(roadClock==null||abs(roadClock-target)>.25)roadClock=t
       else if(dt>0){
         roadClock+=dt
         roadClock+=(target-roadClock)*min(.55,dt*10)
       }
     }
     road.draw(roadClock??t,glow,dark)
     for(const e of g.events)if(e.type==='overrun'){
       const p=g.foes[e.id-1]
       if(p?.dead)p.overrun=e.age
       if(settings.shake)v.shake=max(v.shake,.122)
     }
     fleet.draw(g,glow,dark)
     for(const p of g.foes)if(p.dead&&p.age<1.04)blast(p,glow,dark,v.quality<2||v.limited)
     // The stage, all debris and marks scroll in the same reference frame.
     for(const q of fx.marks)q.z+=dt*roadSpeed
     if(fx.marks.length)fx.marks=fx.marks.filter(q=>q.z<13)
     fx.draw(g,dt,settings,false)
     for(const e of g.events){
       if(e.type==='wreck'){
         v.flash.set(e.x,e.car?1.3:.9,e.z);v.flash.tint=0xff5b22
         if(settings.shake)v.shake=max(v.shake,e.car?.34:.208)
       }else if((e.type==='swerve'||e.type==='ram')&&settings.shake)v.shake=max(.19,v.shake)
     }
     // Preserve pointer unprojection by using the same camera for the
     // dynamic highway and the standard city pass, including co-op peers.
     const zoom=max(1,1.52/v.cam.aspect)*(1-.036*sin(t*.53))
     const speed=clamp(h.vz,-7,7),kick=settings.shake?v.shake:0
     v.focus.set(h.x*.063,.18,-.21+h.z*.14)
     v.cam.position.set(v.focus.x+kick*sin(t*290),19.76*zoom+speed*.073,9.53*zoom+kick*cos(t*320))
     v.cam.lookAt(v.focus);v.cam.updateMatrixWorld()
     // All moving lights and surface highlights are already composited.
     // Turn off the redundant city reflection pass for this stage.
     const reflection=v.reflections
     v.reflections=0
     try{v.render(g,dt)}finally{v.reflections=reflection}
   },
   dispose(){
     v.scene.remove(group);audio?.stop();road.dispose();fleet.dispose()
   }
 }
}

export function rideDraw(g,v,dt,figures,fx,sound,settings){
 let current=stages.get(v)
 if(current&&current.game!==g){
   current.dispose();stages.delete(v);current=null
 }
 if(!g.story?.ride)return false
 if(!current){
   figures.draw([],0,g.time,false)
   current=stage(v,g)
   stages.set(v,current)
 }
 current.render(dt,fx,sound,settings)
 return true
}

export function rideHud(g,v,c){
 const h=g.hero,t=g.time,remaining=max(0,rideTime-t)
 const location=document.getElementById('left')
 const speed=Math.round((roadSpeed-clamp(h.vz,-6.8,6.8))*2.23694)
 const distance=(roadSpeed*remaining/1609).toFixed(1)
 const next=remaining>0?distance+' MI TO EXIT':'EXIT 2'
 location.textContent=speed+' MPH   /   '+next
 document.getElementById('stamina').style.display='none'
 document.getElementById('slide').textContent='SPACE  SMASH'
 const hint=document.getElementById('prompt')
 if(t<8&&!h.dead)hint.textContent=t<4?'WASD   STEER     ·     LMB   FIRE':'A / D  +  SPACE   SIDE SMASH'
 const width=clamp(v.w*.204,115,304),x=(v.w-width)*.5,y=Math.round(v.h*.069)
 c.save()
 c.fillStyle='#041125da';c.fillRect(x-7,y-7,width+14,18)
 c.fillStyle='#425275';c.fillRect(x,y,width,4)
 c.fillStyle='#81f4ed';c.fillRect(x,y,width*min(1,t/rideTime),4)
 for(const at of [32,54,73,88]){
   c.fillStyle=t>at?'#83fff4':'#e8d9be'
   c.fillRect(x+width*at/rideTime-1,y-2,2,8)
 }
 c.restore()
 if(!remaining)return 'Clear the last pursuit vehicles'
 return t<32?'Keep the Vultures off the van':t<54?'Get through the underpass':t<73?'Stay with Jonathan to the exit':'Break the pursuit before The Perch'
}
