import {barriers,ladder,ladderKit,maps,modes,profile,radius,size,tune,shotSpread} from './rules.mjs'
import {sprintStep} from './stamina.mjs'
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const rnd=n=>Math.round(n*1000)/1000
const names=['Nightjar','Chalk','Silk','Porter','Bee','Coda','Trouble','Friday']
const between=(a,b)=>a+Math.random()*(b-a)
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Difficulty changes observation, movement and recovery, never weapon stats.
const skills={
 rookie:{delay:.64,turn:3.65,error:.99,bursts:.34,rest:.62,pace:.76,range:9,slide:0},
 regular:{delay:.42,turn:4.9,error:.7,bursts:.46,rest:.46,pace:.86,range:9.8,slide:.055},
 veteran:{delay:.27,turn:6.4,error:.48,bursts:.61,rest:.3,pace:.97,range:10.5,slide:.12}
}
export const limit=8, tick=1/60
const points=[[0,13],[4,12],[-5,12],[-11,12],[12,9],[-13,-3],[12,-6],[8,4],[-2,2]]
export function wallsFor(map){
 return barriers(map).map(([x,z,w,d])=>({l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2}))
}
function clear(walls,x,z,r=.36){
 return Math.max(Math.abs(x),Math.abs(z))<size-r&&!walls.some(w=>x>w.l-r&&x<w.r+r&&z>w.t-r&&z<w.b+r)
}
function ray(walls,x,z,dx,dz,n,pad=0){
 const u=1/(dx||1e-9),v=1/(dz||1e-9)
 for(const w of walls){
   const l=(w.l-pad-x)*u,r=(w.r+pad-x)*u,t=(w.t-pad-z)*v,b=(w.b+pad-z)*v
   const near=Math.max(0,Math.min(l,r),Math.min(t,b))
   if(near<n&&near<=Math.min(Math.max(l,r),Math.max(t,b)))n=near
 }
 return n
}
function sees(walls,p,e,pad=0){
 const dx=e.x-p.x,dz=e.z-p.z,n=Math.hypot(dx,dz)
 return n<.001||ray(walls,p.x,p.z,dx/n,dz/n,n,pad)>=n-.002
}
// A small shared walk graph keeps the bots out of cul-de-sacs.
class Streets{
 constructor(walls){
   this.walls=walls;this.nodes=[];this.links=[]
   for(let z=-14;z<=14;z++)for(let x=-14;x<=14;x++)if(clear(walls,x,z,.43))this.nodes.push({x,z})
   for(const p of this.nodes)p.links=this.nodes.filter(e=>p!==e&&Math.abs(p.x-e.x)<=1&&Math.abs(p.z-e.z)<=1&&sees(walls,p,e,.37))
 }
 closest(p){
   let best=Infinity,v
   for(const n of this.nodes){
     const d=(p.x-n.x)**2+(p.z-n.z)**2
     if(d<best){best=d;v=n}
   }
   return v
 }
 walk(p,e){
   if(sees(this.walls,p,e,.36))return e
   const a=this.closest(p),b=this.closest(e)
   if(this.goal!==b){
     this.goal=b
     const queue=[b]
     for(const n of this.nodes)n.next=null
     b.next=b
     for(let i=0;i<queue.length;i++)for(const n of queue[i].links)if(!n.next){
       n.next=queue[i];queue.push(n)
     }
   }
   let n=a
   for(let i=0;i<6&&n.next&&sees(this.walls,p,n.next,.34);i++)n=n.next
   return n
 }
}
export function move(walls,p,dx,dz){
 // A wire coordinate can round a few ulps inside an edge (e.g. -3.95).
 // Without tolerance a zero step can push the predicted avatar across it.
 const r=.35,edge=r-1e-8
 p.x=clamp(p.x+dx,-size+r,size-r)
 for(const w of walls)if(p.z>w.t-edge&&p.z<w.b+edge&&p.x>w.l-edge&&p.x<w.r+edge)p.x=dx>0?w.l-r:w.r+r
 p.z=clamp(p.z+dz,-size+r,size-r)
 for(const w of walls)if(p.x>w.l-edge&&p.x<w.r+edge&&p.z>w.t-edge&&p.z<w.b+edge)p.z=dz>0?w.t-r:w.b+r
}
// One tick shared by the room, offline practice and client-side prediction.
// Keep input flags intact so unacknowledged movement can be replayed.
export function stepMotion(walls,p,u,speedFactor,dt=tick){
 p.wait=Math.max(0,p.wait-dt)
 if(u.dash&&!p.wait){
   p.wait=1.34;p.dash=.24;p.slide=u.x||u.z?Math.atan2(u.x,u.z):p.yaw
 }
 const length=Math.hypot(u.x||0,u.z||0)
 const sprint=sprintStep(p,u,dt,length>0,p.dash)
 const speed=6.28*speedFactor*sprint/Math.max(1,length)
 if(p.dash){
   p.vx=15*Math.sin(p.slide);p.vz=15*Math.cos(p.slide)
   p.dash=Math.max(0,p.dash-dt)
 }else{
   p.vx+=(speed*(u.x||0)-p.vx)*.36;p.vz+=(speed*(u.z||0)-p.vz)*.36
 }
 let dx=p.vx*dt,dz=p.vz*dt
 if(p.lunge>0){
   // A short committed step that falls off over eight ticks. Resolve it
   // through the same wall collision and client replay as normal movement.
   const boost=dt*78*p.lunge
   dx+=Math.sin(p.lungeYaw)*boost;dz+=Math.cos(p.lungeYaw)*boost
   p.lunge=Math.max(0,p.lunge-dt)
 }
 move(walls,p,dx,dz)
}
const deaths=()=>({k:0,d:0,hold:0,streak:0,best:0,stage:0})
export class Match{
 constructor(mode='teams',map=0,bots=true,skill='rookie'){
   this.mode=Object.hasOwn(modes,mode)?mode:'teams'
   this.rules=modes[this.mode]
   this.seconds=this.rules.seconds??180
   this.map=Number.isInteger(map)&&maps[map]?map:0
   this.bots=!!bots
   this.skill=Object.hasOwn(skills,skill)?skill:'rookie'
   this.players=[];this.next=1;this.phase='waiting';this.events=[]
   this.walls=wallsFor(this.map)
   this.spawns=points.flatMap(([x,z])=>[{x,z},{x:-x,z:-z}]).filter(p=>clear(this.walls,p.x,p.z,.62))
   this.round=0;this.host=0;this.reset()
 }
 get humans(){return this.players.filter(p=>!p.bot)}
 reset(){
   this.time=-3;this.totals=[0,0];this.holder=-1
   this.zone=0;this.win=-1;this.events=[]
 }
 get zoneCenter(){
   const [x,z]=maps[this.map].zones[this.zone]
   return {x,z}
 }
 add(data,bot=false){
   if(this.humans.length>=limit||this.phase==='final')return null
   const pop=[0,0]
   for(const p of this.humans)pop[p.team]++
   let team=pop[0]<=pop[1]?0:1
   const npcs=this.players.filter(p=>p.bot)
   if(this.phase==='live'&&!bot&&npcs.length){
     const replace=npcs.find(p=>p.team===team)||npcs[0]
     team=replace.team;this.players.splice(this.players.indexOf(replace),1)
   }else if(this.players.length>=limit)return null
   if(bot)team=this.players.reduce((n,p)=>n+(p.team===0?1:-1),0)>0?1:0
   const p={id:this.next++,profile:profile(data),team,bot,input:{},...deaths()}
   if(!this.host&&!bot)this.host=p.id
   this.players.push(p)
   this.spawn(p)
   return p
 }
 bot(){
   const i=names.findIndex(n=>!this.players.some(p=>p.bot&&p.profile.name===n))
   return this.add({name:names[i],gun:[0,9,8,12,11,10,9,0][i],xp:1800,
     kills:i+1,outfit:i%3,card:i%2},true)
 }
 remove(p){
   if(!this.players.includes(p))return
   this.players.splice(this.players.indexOf(p),1)
   if(this.host===p.id)this.host=this.humans[0]?.id||0
   if(!this.humans.length||this.phase!=='live')return
   if(this.bots)this.bot()
   else if(this.players.length<2||this.rules.team&&this.players.every(e=>e.team===this.players[0].team))this.finish(true)
 }
 start(){
   if(this.phase==='live'||!this.humans.length||!this.bots&&this.humans.length<2)return false
   this.players=this.humans
   this.phase='live';this.round++;this.reset()
   this.streets??=new Streets(this.walls)
   for(const [i,p] of this.players.entries())Object.assign(p,deaths(),{team:i%2,hp:0})
   for(const p of this.players)this.spawn(p)
   if(this.bots)while(this.players.length<limit)this.bot()
   return true
 }
 arm(p){
   p.gear=this.mode==='ladder'?ladderKit(ladder[p.stage]):tune(p.profile.gun,p.profile.mods)
   p.mag=p.gear.cap;p.reload=0;p.cd=.16;p.settle=0
 }
 spawn(p){
   let best=-Infinity,v
   for(const pos of this.spawns){
     let score=0,near=30
     for(const e of this.players)if(e.hp>0&&e!==p){
       const d=dist(pos,e)
       if(d<2)score-=35
       if(!this.rules.team||p.team!==e.team)near=Math.min(near,d)
     }
     if(this.rules.team)score+=pos.z*(p.team===0?.66:-.66)
     score+=Math.min(14,near)+Math.random()*3
     if(score>best){best=score;v=pos}
   }
   Object.assign(p,v,{hp:100,yaw:Math.atan2(-v.x,-v.z),vx:0,vz:0,dash:0,slide:0,wait:0,
     stamina:1,sprinting:false,sprintLocked:false,sprintDelay:0,lunge:0,lungeYaw:0,slashSide:-1,
     dead:0,shield:1.3,heal:0,think:0,input:{},last:this.time,lock:0})
   if(p.bot)p.brain={roamUntil:0,goal:null,burstEnd:0,restEnd:0,stepAfter:0,
     dodgeAfter:this.time+4,comfort:between(4,5.7),bias:0,strafe:0}
   this.arm(p)
 }
 input(p,u){
   if(this.phase!=='live'||!p.hp||p.bot||!u||typeof u!=='object')return
   if(Number.isSafeInteger(u.seq)&&u.seq>0)p.seq=u.seq
   const val=n=>Number.isFinite(n)?clamp(n,-1,1):0
   p.input={x:val(u.x),z:val(u.z),yaw:Number.isFinite(u.yaw)?clamp(u.yaw,-3.142,3.142):p.yaw,
     sprint:u.sprint===true,shoot:!!u.shoot,tap:!!(p.input.tap||u.tap),reload:!!(p.input.reload||u.reload),dash:!!(p.input.dash||u.dash)}
   p.last=this.time
 }
 think(p){
   const b=p.brain,s=skills[this.skill],now=this.time
   let seen,best=Infinity,d=Infinity,avoidX=0,avoidZ=0
   const forwardX=Math.sin(p.yaw),forwardZ=Math.cos(p.yaw)
   for(const e of this.players){
     if(!e.hp||e===p)continue
     const n=dist(p,e)
     const dx=e.x-p.x,dz=e.z-p.z
     if(n<1.38&&n>.001){
       const push=(1.38-n)/n
       avoidX-=dx*push;avoidZ-=dz*push
     }
     if(e.shield||n>s.range||this.rules.team&&p.team===e.team)continue
     // Keep nearby opponents in peripheral vision. A distant player behind
     // the bot only attracts attention by firing within earshot.
     if(n>3.5&&e.cd<=0&&dx*forwardX+dz*forwardZ<-.14*n)continue
     const weight=n*(p.lock===e.id?.64:1)
     if(weight<best&&sees(this.walls,p,e)){seen=e;best=weight;d=n}
   }
   if(seen){
     b.goal={x:seen.x,z:seen.z};b.roamUntil=now+1.75
     if(p.lock!==seen.id){
       b.restEnd=now+s.delay*between(.95,1.48)
       b.burstEnd=0
       b.bias=between(-1,1)
     }
     // Keep the same aiming error through a short burst, then reassess.
     // Imperfect tracking makes sideways movement useful, even up close.
     if(now>=b.restEnd&&!p.reload&&p.mag){
       b.burstEnd=now+s.bursts*between(.72,1.3)
       b.restEnd=b.burstEnd+s.rest*between(.67,1.34)
       b.bias=between(-1,1)
     }
     if(now>=b.stepAfter){
       b.strafe=(b.strafe>0?-1:b.strafe<0?1:Math.random()<.5?-1:1)*between(.24,.55)
       b.stepAfter=now+between(.79,1.96)
     }
   }
   p.lock=seen?.id||0
   const zone=this.mode==='zone'&&!(seen&&d<5.9&&p.id%4<2)
   let point=seen,travel=clamp((d-b.comfort)*.48,-.58,.85)
   if(zone){
     point=this.zoneCenter
     point.x+=1.45*Math.sin(p.id*2.4);point.z+=1.45*Math.cos(p.id*2.4)
     if(!clear(this.walls,point.x,point.z))point=this.zoneCenter
     travel=clamp(dist(p,point)-.42,0,1)
   }else if(!seen){
     // Check the last visible spot, then patrol. Do not home in on an
     // unseen player through walls or chase them back to their spawn.
     if(!b.goal||now>b.roamUntil||dist(p,b.goal)<.92){
       const nodes=this.streets.nodes
       const {x,z}=nodes[Math.floor(Math.random()*nodes.length)]
       b.goal={x,z}
       b.roamUntil=now+between(3.5,6)
     }
     point=b.goal;travel=1
   }
   const target=this.streets.walk(p,point)
   const path=Math.atan2(target.x-p.x,target.z-p.z)
   const aim=seen?Math.atan2(seen.x-p.x,seen.z-p.z):path
   const blade=p.gear.melee&&seen
   if(blade)travel=clamp((d-1.18)*1.3,0,1)
   const strafe=seen&&!blade?b.strafe:0
   const x=travel*Math.sin(path)+strafe*Math.cos(aim)+avoidX
   const z=travel*Math.cos(path)-strafe*Math.sin(aim)+avoidZ
   const scale=s.pace/Math.max(1,Math.hypot(x,z))
   const steady=seen&&Math.hypot(seen.vx,seen.vz)<.35
   const error=s.error*(steady?(this.skill==='rookie'?.79:.64):.89)
   const yaw=seen?aim+Math.atan2((b.bias+between(-.13,.13))*error*(1+.085*d),Math.max(1,d)):aim
   p.input={x:x*scale,z:z*scale,yaw,shoot:!!seen&&now<b.burstEnd&&(!blade||d<=p.gear.reach),
     sprint:!!blade&&d>2.7,reload:!seen&&p.mag<p.gear.cap*.4}
   if(s.slide&&seen&&d<4&&now>b.dodgeAfter&&now>b.burstEnd&&Math.random()<s.slide){
     const a=Math.atan2(x,z),end={x:p.x+4*Math.sin(a),z:p.z+4*Math.cos(a)}
     if(clear(this.walls,end.x,end.z)&&sees(this.walls,p,end,.36)){
       p.input.dash=true;b.dodgeAfter=now+between(5,9)
     }
   }
 }
 slash(p,event,targets){
   const w=p.gear,dx=Math.sin(p.yaw),dz=Math.cos(p.yaw)
   event.slashSide=p.slashSide=-p.slashSide
   let near=w.reach,victim
   for(const e of this.players){
     if(e===p||!e.hp||e.shield>0||e.dash>.135)continue
     const d=dist(p,e)
     if(d>near||(e.x-p.x)*dx+(e.z-p.z)*dz<.46*d||!sees(this.walls,p,e))continue
     near=d;victim=e
   }
   if(victim)targets.set(victim,w.power)
   if(!p.dash){p.lunge=.13;p.lungeYaw=p.yaw}
 }
 shoot(p){
   const w=p.gear
   p.cd+=1/w.rate;p.shield=0
   const event={id:p.id,x:p.x,z:p.z,yaw:p.yaw,gun:w.id,beams:[],hits:[]},targets=new Map()
   if(w.melee)this.slash(p,event,targets)
   else p.mag--
   const spread=shotSpread(w,p.settle)
   p.settle=w.handling??0
   for(let i=0;i<(w.count??0);i++){
     const a=p.yaw+spread*(w.count>1?i*2/(w.count-1)-1:(Math.random()-.5)*2)
     const dx=Math.sin(a),dz=Math.cos(a)
     let reach=ray(this.walls,p.x,p.z,dx,dz,15.5),hit
     for(const e of this.players){
       if(e===p||!e.hp||e.shield>0||e.dash>.135||this.rules.team&&e.team===p.team)continue
       const x=e.x-p.x,z=e.z-p.z,t=x*dx+z*dz
       if(t>=0&&t<reach&&Math.abs(x*dz-z*dx)<.49){hit=e;reach=t}
     }
     event.beams.push([rnd(a),rnd(p.x+reach*dx),rnd(p.z+reach*dz),!hit&&reach<15.5])
     if(hit)targets.set(hit,(targets.get(hit)||0)+w.power)
   }
   this.events.push(event)
   for(const [e,damage] of targets){
     if(this.phase!=='live')break
     e.hp=Math.max(0,e.hp-damage);e.heal=4
     event.hits.push({id:e.id,x:e.x,z:e.z,fatal:!e.hp})
     if(e.hp>0)continue
     e.d++;e.dead=2.45;e.streak=0;e.vx=e.vz=0;e.sprinting=false
     p.k++;p.streak++;p.best=Math.max(p.best,p.streak)
     if(this.mode==='ladder'){
       // Several pellets can eliminate separate players. Award all their
       // XP but advance only the weapon that was actually fired.
       if(p.gear!==w)continue
       p.stage++
       if(p.stage===this.rules.target)this.finish()
       else this.arm(p)
       continue
     }
     if(this.mode==='teams')this.totals[p.team]++
     if(this.mode!=='zone'&&(this.rules.team?this.totals[p.team]:p.k)>=this.rules.target)this.finish()
   }
 }
 step(dt=tick){
   if(this.phase!=='live')return
   this.time+=dt
   if(this.time<0)return
   if(this.time>=this.seconds){this.finish();return}
   for(const p of this.players){
     if(this.phase!=='live')break
     // 147 ticks leave a positive sub-picosecond remainder. Do not publish
     // a live body at the old position one frame before the actual spawn.
     if(!p.hp){if((p.dead-=dt)<=1e-9)this.spawn(p);continue}
     if(p.bot){if((p.think-=dt)<=0){p.think=.115+Math.random()*.09;this.think(p)}}
     else if(this.time-p.last>.45)p.input={}
     const u=p.input,w=p.gear
     let shooting=u.shoot||u.tap
     if(p.bot){
       const max=skills[this.skill].turn*dt
       const change=turn(u.yaw-p.yaw)
       p.yaw=turn(p.yaw+clamp(change*(1-Math.exp(-13*dt)),-max,max))
       if(Math.abs(change)>(w.melee?.75:.1)||p.dash||this.time>=p.brain.burstEnd)shooting=false
     }else if(Number.isFinite(u.yaw))p.yaw=u.yaw
     p.shield=Math.max(0,p.shield-dt)
     p.heal=Math.max(0,p.heal-dt)
     if(!p.heal)p.hp=Math.min(100,p.hp+dt*15)
     p.cd=Math.max(-dt,p.cd-dt)
     p.settle=Math.max(0,p.settle-dt)
     stepMotion(this.walls,p,u,w.speed,dt)
     if(p.reload){
       p.reload=Math.max(0,p.reload-dt)
       if(!p.reload)p.mag=w.cap
     }else if((u.reload||!p.mag)&&p.mag<w.cap)p.reload=w.load
     else if(p.cd<=0&&shooting)this.shoot(p)
     u.reload=u.dash=false
     if(p.cd<=0||p.cd>.05)u.tap=false
   }
   if(this.mode==='zone'&&this.phase==='live'){
     this.zone=Math.floor(this.time/30)%3
     const center=this.zoneCenter
     const inside=this.players.filter(p=>p.hp&&dist(p,center)<radius)
     this.holder=inside.length?(inside.some(p=>p.team!==inside[0].team)?2:inside[0].team):-1
     if(this.holder===0||this.holder===1){
       for(const p of inside)p.hold+=dt
       this.totals[this.holder]+=dt
       if(this.totals[this.holder]>=this.rules.target)this.finish()
     }
   }
 }
 finish(cancelled=false){
   this.phase='final'
   if(cancelled){this.win=-2;return}
   if(this.rules.team)this.win=this.totals[0]===this.totals[1]?-1:this.totals[0]>this.totals[1]?0:1
   else{
     const score=this.mode==='ladder'?'stage':'k'
     const [a,b]=this.players.slice().sort((p,e)=>e[score]-p[score])
     this.win=a&&a[score]!==b?.[score]?a.id:-1
   }
 }
 info(){
   return {type:'info',mode:this.mode,map:this.map,bots:this.bots,host:this.host,phase:this.phase,seconds:this.seconds,
     players:this.players.map(p=>({id:p.id,profile:p.profile,team:p.team,bot:p.bot}))}
 }
 snapshot(){
   return {type:'frame',time:rnd(this.time),round:this.round,phase:this.phase,win:this.win,zone:this.zone,
     teams:this.totals.map(Math.floor),holder:this.holder,events:this.events.splice(0),
     players:this.players.map(p=>({id:p.id,x:rnd(p.x),z:rnd(p.z),yaw:rnd(p.yaw),vx:rnd(p.vx),vz:rnd(p.vz),
     dash:rnd(p.dash),slide:rnd(p.slide),wait:rnd(p.wait),shield:rnd(p.shield),
     stage:this.mode==='ladder'?p.stage:undefined,lunge:p.lunge||undefined,lungeYaw:p.lunge?p.lungeYaw:undefined,
     // Keep full precision so replay hits exhaustion and recovery on the same tick.
     stamina:p.stamina,sprinting:p.sprinting,sprintLocked:p.sprintLocked,sprintDelay:p.sprintDelay,
     dead:p.hp?0:Math.max(.001,rnd(p.dead)),seq:p.seq||0,
     gun:p.gear.id,hp:Math.ceil(p.hp),mag:p.mag,reload:p.reload?rnd(1-p.reload/p.gear.load):0,
     k:p.k,d:p.d,hold:Math.floor(p.hold),best:p.best,streak:p.streak}))}
 }
}
