import * as T from 'three'
import {Builder,random} from './build.js'
import {Game,clamp} from './game.js'
import {arsenal,impactScale} from './arsenal.js'
import {maps,barriers,outfits,radius,tune,pvpParts,katana,ladderKit,meleeTempo} from '../multiplayer/rules.mjs'
import {move,wallsFor} from '../multiplayer/match.mjs'
import {MotionBuffer,Prediction,downed} from './pvp-motion.js'

const {sin,cos,PI,abs,max,min}=Math
const tints=[0x3fffec,0xff4e66,0xffd775]
const palettes=[[0xff9741,0x4ce7fe],[0xfcc894,0xc7edff],[0xfe347c,0x7681ff]]
export function arena(index){
 const site=maps[index],b=new Builder(site.theme),r=random(508+index)
 b.bounds(30,30,0,0,0,13)
 const [rose,blue]=palettes[index]
 const steel=b.metal(0x303843),brass=b.metal(0xb88350)
 const edge=b.metal(0x707688),black=0x161528
 const pier=index===0,market=index===1,club=index===2
 const material=pier?0x404962:market?0xa69c92:0x382949
 b.floor(0,0,80,76,0x0b1530,.55,1,-.02)
 b.floor(0,0,30,30,material,market?.42:.58,pier?1:market?2:3)
 for(let i=0;i<16;i++){
   const z=-14.4+1.94*i,x=(r()-.5)*28
   if(pier)b.puddle(x,z,1+r()*1.45,.48+r(),.012,r()*PI)
   for(const s of [-1,1])b.box(s*13.5,.012,z,.045,.021,.82,market?brass:0xffd099)
 }
 // Dress each arena with its own visual landmarks. Keep all floor litter
 // below the player silhouette and within the collision footprint.
 if(club){
   for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
     const rad=Math.hypot(i,j),color=(i+j)%2?0x812957:0x463b94
     b.box(i*.69,.016,j*.69,.658,.016,.658,b.metal(0x1d1737))
     b.box(i*.69,.026,j*.69,.58,.009,.58,b.neon(color,.22+r()*.28))
     if(rad>3)for(let k=0;k<2;k++)b.box(i*.69,.033,j*.69+.237*k,.48,.005,.013,b.neon(k?rose:blue,.72))
   }
   for(let i=0;i<68;i++){
     const angle=r()*PI*2,rad=3.2+r()*9.4
     b.box(rad*Math.sin(angle),.023,rad*Math.cos(angle),.097,.014,.064,[0x7d6fb5,0xaead99,0xbf5792][i%3],r()*PI)
   }
 }else if(pier){
   for(let sign of [-1,1]){
     for(let i=0;i<10;i++)b.box(sign*(.24+i*.53),.014,sign*7.7,.21,.018,.86,0xa99662,-.7)
     b.sign('KEEP   CLEAR',sign*2.69,.037,sign*8.58,3.18,.38,0xaaa777,null,0,-PI/2)
     for(let i=0;i<13;i++){
       const x=sign*13.82,z=-12+i*2
       b.box(x,.03,z,.8,.045,1.2,steel)
       for(let k=0;k<8;k++)b.box(x,.062,z+k*.139-.5,.71,.025,.061,black)
     }
   }
   for(let i=0;i<54;i++){
     const x=(r()-.5)*28,z=(r()-.5)*27
     if(i%2)b.box(x,.036,z,.18,.012,.26,0x92867b,r()*PI)
     else b.cyl(x,.081,z,.067,.25,i%4?edge:0x804742,7,.067,r()*PI,1.54)
   }
 }else{
   for(let side of [-1,1]){
     b.box(0,.012,side*9,3.8,.018,11.1,0x70323a)
     for(let k of [-1,1])for(let j of [1.56,1.75])b.box(k*j,.025,side*9,.039,.011,11.1,brass)
     for(let i=0;i<12;i++){
       const z=side*(4.4+i*.84)
       for(let k of [-1,1])b.box(k*.29,.029,z,.78,.01,.028,0xac6d4b,k*.64)
     }
   }
   for(let i=0;i<32;i++){
     const x=(r()-.5)*26,z=(r()-.5)*26
     for(let j=0;j<3;j++){
       const xx=x+r()*.54,zz=z+r()*.54,a=r()*PI
       b.box(xx,.032+j*.004,zz,.29,.008,.43,i%3?0xb1aa94:0x878766,a)
       b.box(xx,.037+j*.004,zz,.19,.006,.04,0x605c50,a)
     }
   }
 }
 for(let j=0;j<3;j++)for(const s of [-1,1]){
   b.box(s*(3.4+j*.13),.018,0,.044,.018,5.8,j===2?0xfbf2e1:steel)
   b.box(0,.018,s*(3.4+j*.13),5.8,.018,.044,j===2?0xfbf2e1:steel)
 }
 b.sign(site.name.toUpperCase(),0,.05,.05,5,.8,0xb8b3a0,null,0,-PI/2)
 for(const side of [-1,1]){
   const tint=side>0?blue:rose
   b.box(0,.61,side*15.35,30.7,1.22,.7,black)
   b.box(0,1.24,side*15.35,30.7,.07,.36,b.neon(tint))
   b.box(side*15.35,.66,0,.7,1.32,30,black)
   b.box(side*15.35,1.32,0,.19,.09,30,b.neon(tint))
   b.sign(side>0?'01   /   C Y A N':'02   /   R O S E',0,.052,side*14.44,4.2,.68,tint,0x0c1324,0,-PI/2)
   for(let n=0;n<7;n++){
     const pos=(n-3)*4.65
     b.box(side*15.3,.755,pos,1,1.5,.32,steel)
     b.box(pos,.75,side*15.32,.32,1.5,.93,steel)
     b.light(side*14,2.7,pos,tint,5,1.15)
     b.light(pos,2.3,side*14,tint,5.3,1.26)
     b.glow(side*15,1.51,pos,tint,1.8,.44)
     b.glow(pos,1.51,side*15,tint,1.8,.36)
     if(pier){
       for(let k=0;k<6;k++)b.box(pos+.72*(k-2.5),.12,side*17,.68,.25,2.8,0x684438)
       b.cyl(pos,.57,side*18.3,.18,1.5,steel)
       b.cyl(pos,1.27,side*18.3,.2,.14,b.neon(tint))
       b.box(side*17,1.1,pos,2.47,2.2,4.5,n%2?0x324359:0x753734)
       for(let j=0;j<15;j++)b.box(side*17,2.22,pos+(j-7)*.288,2.4,.058,.065,steel)
     }else{
       const accent=market?brass:b.neon(tint)
       b.box(pos,1.45,side*16.5,4.4,2.9,.33,0x171b30)
       b.box(side*16.5,1.45,pos,.31,2.9,4.4,0x242039)
       for(let j=0;j<4;j++){
         const u=pos+(j-1.5)*1.04
         b.box(u,1.55,side*16.29,.085,2.83,.08,accent)
         b.box(side*16.28,1.55,u,.08,2.83,.085,accent)
       }
       if(market){
         b.cyl(pos,1.4,side*15.73,.29,2.8,0xae9e7e,10)
         b.cyl(pos,2.68,side*15.73,.38,.13,brass,10)
       }else{
         b.box(pos,1.66,side*15.81,2,.78,.2,black)
         for(let j=-1;j<=1;j++)b.cyl(pos+j*.6,1.67,side*15.65,.23,.22,steel,12,.25,0,PI/2)
       }
     }
   }
 }
 for(const [i,[x,z,w,d]] of barriers(index).entries()){
   const tint=i%2?rose:blue,width=max(w,d),depth=min(w,d),a=w>d?0:PI/2
   const at=(u,y,v)=>[x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a)]
   const box=(u,y,v,L,H,D,c)=>b.box(...at(u,y,v),L,H,D,c,a)
   b.block(x,z,w,d)
   b.shadow(x,z,w*.72,d*.72,.7)
   box(0,.45,0,width,.9,depth,black)
   if(pier&&i%4===3){
     box(0,.47,0,width,.89,depth,0x93653f)
     for(let u=-width*.5+.2;u<width*.5;u+=.32)box(u,.91,0,.28,.059,depth,0x816653)
     for(let k of [-1,1])box(k*width*.34,.955,0,.11,.051,depth,steel)
     for(let u=-width*.5+.46;u<width*.5-.23;u+=.93){
       for(let j=0;j<2+(u>0?1:0);j++){
         const y=1.04+j*.16
         b.cyl(...at(u,y,0),.421,.17,black,15)
         b.cyl(...at(u,y+.087,0),.273,.01,steel,15)
         b.cyl(...at(u,y+.096,0),.177,.011,0x090917,15)
       }
     }
   }else if(pier){
     const paint=[0x1c6073,0xaf4532,0x26395b,0x028977][i%4]
     box(0,.74,0,width,1.35,depth,paint)
     for(let u=.22;u<width;u+=.28)box(u-width*.5,1.431,0,.086,.05,depth-.11,steel)
     for(const side of [-1,1]){
       box(0,1.51,side*(depth*.5-.053),width,.11,.11,edge)
       box(side*(width*.5-.06),.79,0,.14,1.5,depth,steel)
       for(const j of [-1,1])box(side*(width*.5-.067),1.59,j*(depth*.5-.1),.165,.08,.17,0xf6ac4e)
     }
     b.sign('NYC   '+String(i+31),x,1.48,z,min(width*.65,1.8),.49,0xf2ece1,paint,a,-PI/2)
   }else if(market){
     box(0,.56,0,width-.1,.96,depth-.13,0x542d2a)
     box(0,1.09,0,width,.125,depth,0xd8c5a7)
     for(const side of [-1,1])box(0,.9,side*(depth*.5-.05),width,.06,.09,brass)
     if(i%3===1){
       for(let u=-width*.5+.4;u<width*.5-.16;u+=.68){
         box(u,1.31,0,.51,.26,.61,0x4b6957)
         box(u,1.445,0,.081,.028,.62,0xe3c882)
         box(u,1.468,0,.52,.018,.089,0xb29b7c)
         box(u,1.489,0,.26,.01,.12,0xe4e1bb)
       }
     }else for(let u=-width*.5+.86;u<width-.18-width*.5;u+=1.75){
       box(u,1.23,0,.23,.16,.24,steel)
       box(u,1.54,0,.88,.54,.091,black)
       box(u,1.54,.051,.77,.46,.018,b.neon(tint,.64))
       for(let j=0;j<6;j++)box(u-.31+j*.116,1.51,.071,.055,.14+r()*.19,.023,black)
       box(u,1.15,.42,.72,.063,.24,steel)
     }
   }else if(i%4===0){
     box(0,1.02,0,width,.24,depth,0x391d40)
     box(0,1.16,0,width-.18,.058,depth-.18,steel)
     for(const side of [1,-1]){
       const u=side*width*.276
       const rad=min(.74,depth*.35,width*.18)
       b.cyl(...at(u,1.207,0),rad,.071,b.metal(0x1c1921),28)
       b.cyl(...at(u,1.251,0),rad*.88,.023,0x382f3e,28)
       b.cyl(...at(u,1.269,0),rad*.32,.019,b.neon(tint),16)
       b.cyl(...at(u,1.293,0),.04,.035,edge,7)
       for(let j=0;j<5;j++)box(side*(.23+j*.156),1.205,depth*.39,.119,.04,.088,b.neon(j%2?blue:rose))
     }
     for(let j=0;j<6;j++){
       box(0,1.217,-.56+j*.18,.49,.063,.039,black)
       box((r()-.5)*.41,1.266,-.56+j*.18,.041,.072,.095,edge)
     }
   }else if(i%4===2){
     box(0,.71,0,width,.47,depth,0x8a284c)
     box(0,1.18,-depth*.42,width,.69,.28,0x471631)
     for(const k of [1,-1])box(k*(width*.5-.125),1,0,.25,.42,depth,0x4f2037)
     for(let x=-width*.5+.64;x<width*.5-.13;x+=.8)box(x,1,.08,.76,.16,depth*.68,0xaa3154)
   }else{
     box(0,.71,0,width,.46,depth,0x741851)
     box(0,1,0,width,.09,depth,b.metal(0x5f3760))
     for(let j=0;j<3;j++)box(0,.16+.12*j,0,width+.01,.044,depth+.01,b.neon(tint))
     for(let u=-width*.5+.44;u<width*.5-.17;u+=.67){
       const x=u+r()*.12,z=(r()-.5)*.61
       if(r()>.26){
         b.cyl(...at(x,1.24,z),.11,.4,r()<.5?0x21706a:0x915332,9)
         b.cyl(...at(x,1.32,z),.112,.094,0xd3b776,9)
         b.cyl(...at(x,1.53,z),.06,.18,0xa7b454,9)
       }
       b.cyl(...at(x+.18,1.19,.35+r()*.19),.09,.28,0x8b60af,8)
       if(r()<.38)b.cyl(...at(x-.145,1.06,-.49),.19,.018,b.neon(tint),8)
     }
   }
   box(0,.13,0,width+.04,.075,depth+.04,b.neon(tint))
   b.light(x,2.9,z,tint,5.2,1.1)
   b.glow(x,1.1,z,tint,3,.19)
 }
 b.light(0,4,0,0xdceeff,9,1.4)
 return b
}

export class ArenaWorld{
 constructor(env,info){
   Object.assign(this,env)
   const g=this.g=new Game(arena(info.map))
   this.info=info
   this.walls=wallsFor(info.map)
   this.motion=new MotionBuffer(this.practice)
   this.actors=new Map()
   this.figures.draw([],0,0)
   this.v.zoom=1.06;this.v.opening=0
   this.v.load(g);this.fx.reset()
   this.ring=new T.Mesh(new T.RingGeometry(radius-.095,radius,72),new T.MeshBasicMaterial({color:0xffe569}))
   this.ring.rotation.x=-PI/2
   this.ring.visible=false
   this.v.scene.add(this.ring)
 }
 close(){
   this.ring.removeFromParent()
   this.ring.geometry.dispose();this.ring.material.dispose()
   this.figures.draw([],0,0)
   this.fx.reset()
 }
 avatar(member){
   const {profile,id}=member,[,kind,variant]=outfits[profile.outfit]
   return {id,kind,variant,x:0,z:0,yaw:0,vx:0,vz:0,gun:profile.gun,seed:(id*.622)%1,alert:true,recoil:0,reload:0,dash:0,
     hurt:0,style:id%10,hp:100,maxHp:100,dead:false,fall:0,speed:4.8,knockback:1.6,age:0}
 }
 // Render a full 3D wardrobe fitting on the same lit floor used in matches.
 portrait(profile,time){
   const g=this.g
   const p=this.model??=this.avatar({profile,id:1})
   const [,kind,variant]=outfits[profile.outfit]
   Object.assign(p,{kind,variant,title:true,yaw:.48+sin(time*.51)*.13,gun:profile.gun,visualParts:pvpParts(profile.gun,profile.mods)})
   g.hero=p;g.actors=[p];g.time=time;g.real=time
   const offset=-1.19*this.v.cam.aspect*.63
   this.v.cam.position.set(offset,1.72,4.12)
   this.v.cam.lookAt(offset,.97,0);this.v.cam.updateMatrixWorld()
   this.v.focus.set(0,0,0)
   this.figures.draw([p],.033,time,this.settings.blood,g.map)
   this.fx.draw(g,.033,this.settings,true)
   this.v.render(g,.033)
 }
 accept(frame){
   const g=this.g
   if(!this.motion.push(frame,performance.now()/1000))return false
   this.state=frame
   const active=[]
   for(const s of frame.players){
     const member=this.info.players.find(m=>m.id===s.id)
     if(!member)continue
     let p=this.actors.get(s.id)
     const dead=downed(s),spawn=!p||!dead&&(p.dead||s.d!==p.net.d)
     if(spawn){
       this.fx.landings.delete(s.id)
       const returning=!!p
       p=this.avatar(member);p.x=s.x;p.z=s.z;p.yaw=s.yaw
       p.visualParts=this.info.mode==='ladder'?'':pvpParts(s.gun,member.profile.mods)
       this.actors.set(s.id,p)
       if(s.id===this.id){
         this.resetCamera=true
         this.fade=returning?1:0
         this.prediction=new Prediction(this.walls,this.info.mode==='ladder'?1:tune(s.gun,member.profile.mods).speed)
       }
     }
     // Start the fall from the displayed pose. Jumping ahead to the
     // server position here would undo interpolation on the final frame.
     if(!p.dead&&dead)p.age=0
     Object.assign(p,{dead,hp:s.hp,vx:s.vx,vz:s.vz,dash:s.dash?1-s.dash/.24:0,slide:s.slide,
       sprinting:s.sprinting,reload:s.reload,gun:s.gun,net:s})
     // The body clears before the next life starts across the map.
     if(!dead||s.dead>.3||p.age<.75)active.push(p)
     if(p.id===this.id){
       g.hero=p
       if(this.info.mode==='ladder')this.prediction.speed=ladderKit(s.gun).speed
       if(!this.practice)this.prediction.accept(s,spawn||frame.time<=0)
     }
   }
   if(this.actors.size>frame.players.length)for(const id of this.actors.keys()){
     if(!frame.players.some(s=>s.id===id))this.actors.delete(id)
   }
   g.actors=active;g.foes=active.filter(p=>p!==g.hero)
   for(const e of frame.events){
     const hero=e.id===this.id
     const shooter=this.actors.get(e.id)
     if(shooter)shooter.recoil=1
     if(e.gun===katana){
       const hit=e.hits[0],victim=hit&&this.actors.get(hit.id)
       g.events.push({type:'katana',hero,x:e.x,z:e.z,yaw:e.yaw,hit:!!hit})
       if(!shooter)continue
       shooter.swingIndex=((shooter.swingIndex??-1)+1)%6
       shooter.slashSide=e.slashSide;shooter.slashHit=!!hit
       if(hero&&this.settings.shake)this.v.shake=.058
       if(victim){
         // The host has already decided the match. Hold the last pose
         // until the blade crosses the target, then release the fall.
         Object.assign(shooter,{x:e.x,z:e.z,yaw:e.yaw,vx:0,vz:0,dash:0,sprinting:false})
         Object.assign(victim,{x:hit.x,z:hit.z,dead:false,age:0,vx:0,vz:0,dash:0,sprinting:false})
         const distance=Math.hypot(hit.x-e.x,hit.z-e.z)
         this.cut={shooter,victim,reach:clamp(distance-1.25,0,.85),time:0,hit:false}
       }
       continue
     }
     g.events.push({type:'fire',hero,x:e.x,z:e.z,yaw:e.yaw,gun:e.gun,
       extension:shooter?.visualParts?.includes('barrel')||shooter?.visualParts?.includes('choke')})
     for(const [a,x,z,solid] of e.beams)g.events.push({type:'trace',hero,x:e.x,z:e.z,tx:x,tz:z,yaw:a,solid})
     for(const hit of e.hits){
       const p=this.actors.get(hit.id)
       if(!p)continue
       p.hurt=1
       if(hit.fatal){
         p.fall=e.yaw;p.style=(p.id+frame.round)%10
         if(p!==g.hero){
           g.blood=this.settings.blood
           g.fallResponse(p,e.gun,e.yaw)
         }
       }
       g.events.push({type:hit.fatal?'death':'hit',x:p.x,z:p.z,yaw:e.yaw,hero:hit.id===this.id,
         style:p.style,scale:impactScale(arsenal[e.gun]),cuts:p.cuts})
     }
   }
   if(this.info.mode==='zone'){
     const [x,z]=maps[this.info.map].zones[frame.zone]
     this.ring.position.set(x,.081,z)
     this.ring.visible=true
     this.ring.material.color.set(tints[frame.holder]??0xfff6e5)
   }
   return true
 }
 finishStrike(dt){
   const cut=this.cut,{victim,shooter}=cut
   const a=shooter.yaw,side=shooter.slashSide
   const before=cut.time
   cut.time+=dt
   // A short hit stop, then a slower follow-through for the winning hit.
   const rate=before<.09?1:before<.155?.08:before<.52?.48:1
   const step=clamp((cut.time-.02)/.12,0,1)-clamp((before-.02)/.12,0,1)
   move(this.walls,shooter,step*cut.reach*sin(a),step*cut.reach*cos(a))
   if(!cut.hit&&cut.time>=.09){
     cut.hit=true
     const {x,z}=victim,yaw=a+.76*side
     Object.assign(victim,{dead:true,hurt:1,fall:yaw,knockback:2.7})
     this.g.events.push({type:'death',hero:victim===this.g.hero,x,z,yaw,style:victim.style})
     this.fx.blast(x,z,yaw,11,false,1.36)
     this.v.flash.set(x,.51,z);this.v.flash.tint=0x91faff
     if(this.settings.shake)this.v.shake=.29
   }
   return dt*rate
 }
 draw(dt,u,local){
   const g=this.g,v=this.v
   if(this.cut)dt=this.finishStrike(dt)
   this.motion.sample(performance.now()/1000,local?.elapsed)
   g.real+=dt;g.time+=dt
   for(const p of g.actors){
     p.hurt=max(0,p.hurt-5*dt);p.recoil=max(0,p.recoil-dt*(p.gun===katana?meleeTempo/.35:9))
     if(p.dead){p.age+=dt;continue}
     if(!u)continue
     if(p===g.hero){
       p.yaw=u.yaw
       if(this.state.time>0)this.prediction.place(p,u,dt,local)
     }else this.motion.place(p,dt)
   }
   this.fade=g.hero.dead?clamp(1-g.hero.net.dead/.2,0,1):max(0,this.fade-dt*5)
   v.pace(dt*1000)
   if(this.cut){
     const {shooter,victim,time}=this.cut
     const f=1-Math.exp(-time*6)
     v.zoom=1.06-.54*f
     const x=(shooter.x+victim.x)*.5,z=(shooter.z+victim.z)*.5
     // Center the final strike for spectators too, including when both
     // combatants were outside their normal field of view.
     v.frame(g,dt,(x-g.hero.x*.83)/2.75,(g.hero.z-z-.97)/2.35,false,true)
   }else if(u)v.frame(g,dt,u.mx*.43,u.my*.43,false,this.resetCamera)
   this.resetCamera=false
   this.figures.draw(g.actors,dt,g.time,this.settings.blood,g.map)
   this.fx.draw(g,dt,this.settings,false)
   v.render(g,dt)
   this.sound.update(g,dt,true,this.settings.volume,this.settings.music,this.settings.sfx)
   g.events.length=0
 }
}
