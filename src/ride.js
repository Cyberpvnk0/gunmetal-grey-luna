import {Builder} from './build.js'
import {Game,clamp,distance,angle} from './game.js'
import {missions} from './frequency.js'
import {setStoryLevel} from './story-difficulty.js'
import {kitFor} from './mastery.js'

// The camera rides with the courier. Local x/z are positions relative to
// Jonathan’s van, so host and guests can use ordinary world-space aim and hits.
// Only the road moves at highway speed. Distance is derived from game time.
export const roadSpeed=32
export const rideTime=88
export const roadEdge=7.28
const {abs,sin,min,max,exp,PI}=Math
// Entry time, lane, car, enter from ahead. Fixed IDs allow drop-in co-op
// without spawning new actors or sending a growing list of vehicle states.
const convoy=[
 [1.5,-1],[4,1],[9,2,0,1],[11,-2],
 [15,1,1],[17.2,-1],[21,-2,0,1],[24,2],
 [29,-2,1],[30,1],[33.5,2,0,1],[37,-1,0,1],
 [42,-1],[43,2,1],[46,-2],[48,1],
 [54,2],[55.2,-2,1],[58,1,0,1],[60,-1,0,1],
 [65,1,1],[66,-2],[69,2],[71,-1],
 [75,-2,1],[76,2,1],[78,-1],[79.5,1],
 [7,-2,0,1],[19,2],[32,-1],[39,2,0,1],[51,-2],[62,2],[72,1,0,1],[81,-2]
]
export const obstructions=[
 [12.5,-5],[19,5],[26,-1],[34,5],[39,-5],[44,0],
 [49,-5],[52,5],[59,0],[64,-5],[69,5],[74,0],[81,-5],[83,5]
]
// Accelerating a physical median barricade at the road's speed only gives
// 300ms to react. A line of amber lane lights previews each closure.
export const barrierZ=(at,t)=>(t-at)*roadSpeed
// The same arc drives the rider rig and the short road-contact window.
// A second impact adds a physical bounce without a second reward.
export function fallArc(p){
 const age=p.age,launch=p.style%3===0?.34:.9
 const hand=sin(p.fall)<-.001?-1:1
 const air=.42+.21*launch
 const x=p.x+hand*(.78+launch*1.27)*min(1,age*2.9)
 const z=p.z+age*(3.1+age*9.62)
 return {launch,hand,air,x,z}
}
const dispatch=[
 [0,'ox|Alex, you still back there? I can’t see a damn thing in these mirrors.'],
 [6,'ro|Right behind you. Your left brake light’s out, by the way.'],
 [13.5,'june|See those amber lights? Get out of that lane. They’re doing roadwork.'],
 [25,'ox|Jesus, he hit me again. Alex, he’s coming back around.'],
 [35,'ro|Stay on the FDR. I’ll tell you when to get off.'],
 [48,'june|I took a photo of that last page. Alex, can you hear me?'],
 [57,'tape|Rivera, James. Office keys, one watch. Received by M. Rodriguez.'],
 [63,'ro|Read me the date on that. Naomi? I need the date.'],
 [73,'ox|There’s our exit. Lose them before we reach Hale.'],
 [84,'june|It’s dated yesterday. I’m sorry, Alex. Pull in here.']
]

// Cars and bikes close from fixed positions along the moving road.
const approachZ=(remaining,front)=>front?-12.7-remaining*8:11.4+remaining*8
export function rideGame(s,settings={}){
 const map=new Builder(0)
 map.venueName='FDR Drive'
 // Only the local drivable strip needs a collision grid. Leave pending
 // traffic outside the longest firing ray until its scheduled entrance.
 map.bounds(20,48,0,1.7)
 map.floor(0,0,42,72,0x101623,.75)
 convoy.forEach(([,lane,car])=>map.enemy(lane*3,23,car?'heavy':'guard'))
 const g=new Ride(map,{guns:kitFor(s),owned:s.guns,equipped:s.gun,score:s.score,blood:settings.blood})
 const m={...missions[5],time:'02:28',brief:'Keep the Vultures off the van. Steer with WASD. Hold A or D and press Space to smash sideways.'}
 g.story={hub:false,ride:true,save:s,m,tasks:[],index:0,elapsed:0,radio:'',messageTime:0,
   link:0,prompt:''}
 g.hero.yaw=PI
 if(s.favors.includes(1))g.hero.maxHp=g.hero.hp=120
 g.foes.forEach((p,i)=>{
   const [entry,lane,car,front]=convoy[i]
   Object.assign(p,{entry,lane,rideCar:!!car,rideActive:false,front:!!front,
     x:lane*3.14,z:approachZ(entry,front),alert:true,yaw:PI,gun:car?3:0,cd:.66+i%3*.12,hp:car?194:63,maxHp:car?194:63})
 })
 setStoryLevel(g,s.difficulty??'normal')
 return g
}

class Ride extends Game{
 // The chase uses a separate fall pose. The base game's ground-space
 // dismemberment and corpse impulses have no attachment to a moving bike.
 finishEffect(){}
 hitFalling(){}
 hit(p,dmg,yaw,source=this.hero,weaponKill=true,offset=0){
   if(p.dead||p.rideActive===false)return
   const ally=p.kind==='hero'
   if(p.rideCar&&this.events.at(-1)?.type==='exit')this.events.pop()
   super.hit(p,dmg,yaw,source,weaponKill,offset)
   if(ally&&p.downed){p.speed=0;p.bash=0}
   if(!ally&&p.dead){
     this.emit('wreck',p,{id:p.id,car:p.rideCar,shove:p.struck??0,yaw})
   }else if(p.rideCar)this.emit('spark',p)
 }
 emit(type,p,props){
   if(p.rideCar&&(type==='hit'||type==='death')){
     super.emit('damage-prop',p,{kind:'car',stage:p.dead?3:2})
     return
   }
   super.emit(type,p,props)
 }
 player(dt,u,h=this.hero){
   const state=h===this.hero?this:h
   const steer=clamp(u.x||0,-1,1),throttle=clamp(u.z||0,-1,1)
   if(u.dash&&state.dashCd<=0){
     // If no direction is held, favor the nearest bike on either side.
     let side=steer?Math.sign(steer):0
     if(!side){
       let best=5.2
       for(const e of this.foes)if(e.rideActive&&!e.dead){
         const d=abs(e.x-h.x)+1.4*abs(e.z-h.z)
         if(d<best){best=d;side=e.x<h.x?-1:1}
       }
     }
     h.slide=side||(h.x>0?-1:1)
     h.bash=.204;h.dash=.001;state.dashCd=.87;state.inv=max(.28,state.inv)
     this.emit('swerve',h,{side:h.slide})
   }
   const bash=h.bash>0
   let vx=h.vx+(steer*8.35-h.vx)*(1-exp(-dt*14))
   let vz=h.vz+(throttle*6.8-h.vz)*(1-exp(-dt*12))
   if(bash)vx=h.slide*(12+16*h.bash/.204)
   h.x=clamp(h.x+vx*dt,-roadEdge,roadEdge)
   h.z=clamp(h.z+vz*dt,-4.05,4.3)
   // Keep all reload, trigger, kit, mastery and coating behavior shared.
   // Movement is already integrated. Suppress the normal on-foot sprint.
   h.vx=h.vz=h.dash=0
   super.player(dt,{...u,x:0,z:0,dash:false,sprint:false},h)
   if(bash){
     h.bash=max(0,h.bash-dt)
     h.dash=h.bash?1-h.bash/.204:0
     if(!h.bash)vx*=.15
   }
   h.vx=vx;h.vz=vz
   if(h.dead)return
   for(const p of this.foes){
     if(p.dead){
       if(!p.rideCar&&p.age>.48&&p.age<1.18&&p.overrun==null){
         const pos=fallArc(p)
         if(p.age>=pos.air&&abs(pos.x-h.x)<.57&&abs(pos.z-h.z)<1.09){
           p.overrun=p.age
           this.emit('overrun',pos,{id:p.id,age:p.age})
           this.emit('spark',pos)
         }
       }
       continue
     }
     if(!p.rideActive||abs(h.z-p.z)>(p.rideCar?2.51:1.67))continue
     const dx=p.x-h.x
     if(abs(dx)>(p.rideCar?1.43:.83))continue
     const side=dx<0?-1:1
     if(bash){
       if(p.rammedUntil>this.time)continue
       p.rammedUntil=this.time+.29
       p.struck=h.slide
       this.hit(p,p.rideCar?95:p.maxHp+1,h.slide*PI/2,h,false)
       if(!p.dead){p.skid=h.slide*12;p.stun=.54;p.tell=0;p.struck=0}
       this.emit('ram',h,{side:h.slide})
     }else{
       h.vx-=side*20*dt
       h.x=clamp(h.x-side*dt*4.9,-roadEdge,roadEdge)
       if(!p.rideCar)p.skid=side*6
       if(state.inv<=0&&!(p.contactUntil>this.time)){
         this.hit(h,p.rideCar?13:7,side*PI/2)
         p.contactUntil=this.time+1.28
         this.emit('spark',h)
       }
     }
   }
   for(const [at,x] of obstructions){
     if(h.lastBarrier===at||abs(h.z-barrierZ(at,this.time))>1.16||abs(h.x-x)>2.19)continue
     h.lastBarrier=at
     if(!bash){
       this.hit(h,12,0)
       h.vz=8
       this.emit('ram',h)
     }
   }
 }
 enemy(p,dt){
   const t=this.time
   if(t<p.entry){p.z=approachZ(p.entry-t,p.front);return}
   const h=this.nearest(p),car=p.rideCar
   p.rideActive=true
   const life=t-p.entry,side=Math.sign(p.lane)
   const rhythm=(life+p.seed*1.6)%(car?5.5:4.5)
   const charging=life>1.35&&rhythm<1.07
   const slide=p.stun>0
   const tired=p.chilledUntil>t?.55:1
   const speed=(car?6.4:8.2)*tired
   let x=charging?h.x:h.x+side*(car?4.7:3.38)+1.8*sin(1.1*t+p.id)
   const z=charging?h.z:clamp(h.z+(p.front?-3.4:2.53)+sin(t*.8+p.id*3)*1.4,-5.5,4.58)
   if(life<1.28)x=p.lane*3
   if(abs(x)>roadEdge)x=clamp(h.x-side*3.75,-roadEdge,roadEdge)
   let vx=clamp((x-p.x)*1.8,-speed*.76,speed*.76),vz=clamp((z-p.z)*2.1,-speed,speed)
   // Give each vehicle a clear lane even during a four-rider encounter.
   for(const e of this.foes){
     if(e.dead||e===p||!e.rideActive)continue
     const dx=p.x-e.x,dz=p.z-e.z
     const width=(car?1.17:.59)+(e.rideCar?1.17:.59)
     const length=(car?2.38:1.14)+(e.rideCar?2.38:1.14)
     if(abs(dx)>=width||abs(dz)>=length)continue
     if(abs(dx)/width>abs(dz)/length)vx+=Math.sign(dx||1)*(width-abs(dx))*5
     else vz+=Math.sign(dz||1)*(length-abs(dz))*4
   }
   for(const [at,lane] of obstructions){
     const gap=p.z-barrierZ(at,t)
     if(gap<0||gap>19||abs(p.x-lane)>3)continue
     vx=p.x>lane?6:-6
   }
   const k=1-exp(-dt*5.5)
   p.vx+=((slide?0:vx)-p.vx)*k
   p.vz+=((slide?0:vz)-p.vz)*k
   if(p.skid){p.vx=p.skid;p.skid*=exp(-dt*6);if(abs(p.skid)<.1)p.skid=0}
   p.x=clamp(p.x+p.vx*dt,-roadEdge,roadEdge)
   p.z=clamp(p.z+p.vz*dt,-12.7,11.4)
   p.stun-=dt;p.cd-=dt
   if(slide)return
   const d=distance(h,p)
   if(p.tell>0){
     p.tell=max(0,p.tell-dt)
     if(!p.tell){
       p.recoil=1
       this.volley(p,car?1:0,car?10:9,(car?10:8)*(this.difficulty?.damage??1))
       p.cd=(car?1.95:1.68)+this.rand()*.66
     }
   }else{
     p.yaw=angle(p,h)
     if(d<7.9&&p.cd<=0&&life>1.2)p.tell=car?.63:.54
   }
 }
 step(dt,u){
   super.step(dt,u)
   const q=this.story
   q.elapsed=this.time
   if(this.finish)return
   for(const [at,words] of dispatch)if(at<=this.time&&at>(q.lastLine??-1)){
     q.lastLine=at;q.radio=words;q.messageTime=this.real+Math.max(3.8,words.length*.064)
   }
   if(this.time>=rideTime&&this.kills===this.foes.length)this.finish='won'
 }
}
