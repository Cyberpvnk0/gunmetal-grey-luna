import {beats} from './operations.js'
import {chamber,privateRooms} from './private.js'
import {Game,Field,distance,sees,angle,clear} from './game.js'
import {gear as arsenal} from './melee.js'
import {populateVenue} from './floors.js'
import {missions,favors,crew,finales} from './frequency.js'
import {station} from './station.js'
import {armEnemies} from './run.js'
import {isStoryLevel,setStoryLevel} from './story-difficulty.js'
import {kitFor,validLocker} from './mastery.js'
import {MAX_GUNS} from './economy.js'
import {stageFor,stageName,routeFor} from './routes.js'
import {prologueGame,prologueStep,prologueObjective} from './prologue.js'
import {rideGame} from './ride.js'
import {evidence} from './evidence.js'
import {payout,restoreWallet,validWallet} from './story-cash.js'

export const newCampaign=(difficulty='normal')=>({version:1,book:1,difficulty,next:0,scene:'intro',side:-1,gun:0,guns:[0],newGuns:[],answers:{},tapes:[],favors:[],score:0,cash:0,bounties:{},spoken:{},ending:-1})
export const current=s=>s.side>=0?favors[s.side]:missions[s.next]
export function validStory(s){
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 const ids=(list,count)=>Array.isArray(list)&&list.length<=count&&
   new Set(list).size===list.length&&[...list].every(n=>Number.isInteger(n)&&n>=0&&n<count)
 if(!record(s)||s.version!==1||!Number.isInteger(s.next)||s.next<0||s.next>missions.length||
    !['intro','prologue','base','job','private','report','finale','credits'].includes(s.scene)||
    !Number.isSafeInteger(s.score)||s.score<0||!Number.isInteger(s.side)||s.side< -1||
    !ids(s.guns,arsenal.length)||!s.guns.includes(s.gun)||!s.guns.every(id=>arsenal[id])||
    !validLocker(s)||!validWallet(s)||
    s.difficulty!==undefined&&!isStoryLevel(s.difficulty)||
    s.newGuns!==undefined&&(!ids(s.newGuns,arsenal.length)||!s.newGuns.every(id=>id!==0&&s.guns.includes(id)))||
    !ids(s.tapes,missions.length)||!ids(s.favors,favors.length)||
    !record(s.answers)||!record(s.spoken))return false
 const finished=s.next===missions.length
 if(finished!==(s.scene==='finale'||s.scene==='credits')||['intro','prologue'].includes(s.scene)&&s.next!==0)return false
 if(s.prep!==undefined&&(!Number.isInteger(s.prep)||s.prep<0||s.prep>2))return false
 if(s.leg!==undefined&&(s.scene!=='job'||!Number.isInteger(s.leg)||s.leg<0||s.leg>=routeFor(s).length))return false
 if(s.side>=0&&(!['job','report'].includes(s.scene)||!favors[s.side]||
    s.next<favors[s.side].at||s.favors.includes(s.side)))return false
 // Case files are banked immediately, including one from the unfinished mission.
 if(s.tapes.some(i=>i>s.next)||s.favors.some(i=>favors[i].at>s.next))return false
 // All dialogue in the UI comes from the script. A save supplies only
 // canonical mission indices and numeric choices for completed questions.
 for(const [key,choice] of Object.entries(s.answers)){
   const i=Number(key)
   if(String(i)!==key||i>=s.next||!missions[i]?.question||(choice!==0&&choice!==1))return false
 }
 if(Object.entries(s.spoken).some(([key,v])=>!/^(june|inez|kit|ox|harry|lucas)[0-2]$/.test(key)||typeof v!=='boolean'))return false
 return s.scene==='credits'?Number.isInteger(s.ending)&&s.ending>=0&&s.ending<finales(s).length:s.ending===-1
}
export const residentNames=s=>['june','ox','kit','harry',...s.next<7?['lucas']:s.next>=9?['inez']:[]]
export function restoreCampaign(s,settings){
 if(!validStory(s))return null
 restoreWallet(s)
 // Pre-selector saves only had a single assistance toggle. Already owned
 // items have no unread history, so only future rewards get a marker.
 s.difficulty??=settings.easy?'easy':'normal'
 s.newGuns??=[]
 if(!s.kit&&s.guns.length>MAX_GUNS)s.kit=kitFor(s)
 return s
}
export function complete(s,choice){
 delete s.leg
 const side=s.side>=0,m=current(s)
 restoreWallet(s)
 s.cash+=payout(s.next,s.side)
 if(m.question)s.answers[s.next]=choice
 if(side)s.favors.push(s.side)
 else{
   s.next++;s.prep=0
   if(!s.guns.includes(m.gun)){
     s.guns.push(m.gun)
     if(s.kit&&s.kit.length<MAX_GUNS)s.kit.push(m.gun)
     s.newGuns??=[]
     s.newGuns.push(m.gun)
   }
 }
 s.side=-1;s.scene=s.next===missions.length?'finale':'base'
}

function visitor(g,key,x,z,yaw){
 const actor={...g.hero,id:100+g.actors.length,kind:key==='ox'?'heavy':'guard',variant:key,civil:true,x,z,yaw,seed:.382*g.actors.length%1,gun:0,alert:false}
 g.actors.push(actor)
 return actor
}
function base(s,settings){
 const map=station(s)
 const g=new Game(map,{guns:kitFor(s),owned:s.guns,equipped:s.gun,score:s.score,blood:settings.blood})
 g.hero.civil=true
 const spots=[[0,-3.46,0],[-4.96,1.6,1.43],[4.6,1.83,-1.35],[-3.26,-2,.55],[3.26,-2,-.55]]
 const terminals=[{x:0,z:3.11,key:'board',label:'Dispatch'},{x:-5.6,z:-3.89,key:'locker',label:'Locker'},{x:5.6,z:-4.05,key:'record',label:'Evidence'}]
 for(const [i,key] of residentNames(s).entries()){
   const actor=visitor(g,key,...spots[i])
   terminals.push({key,x:actor.x,z:actor.z,actor,label:crew[key][0].split(' ')[0]})
 }
 g.story={hub:true,save:s,terminals}
 return g
}

// Use geodesic distance from both ends to anchor scripted beats on the
// route. A file can take the player to a side aisle without blocking the exit.
function locations(m,n){
 const f=new Field(m)
 f.target(m.start)
 const from=f.dist.slice(),span=from[f.closest(m.exit)]
 f.target(m.exit)
 const result=[]
 const spots=f.nodes.map((p,i)=>({...p,i})).filter(p=>from[p.i]<30000&&f.dist[p.i]<30000&&clear(m,p.x,p.z,.47))
 for(let k=0;k<=n;k++){
   const bonus=k===n
   let best,score=Infinity
   const fraction=bonus?.49:.18+.61*k/(n-1)
   for(const p of spots){
     const i=p.i
     const detour=from[i]+f.dist[i]-span
     let cost=Math.abs(from[i]-fraction*span)*1.6+(bonus?Math.abs(detour-11):detour*.88)
     if(cost>score||result.some(t=>distance(t,p)<2.8))continue
     if(!bonus&&k%2===1)cost+=Math.abs(p.x-(k%4===1?2:-2))*.34
     if(cost<score){score=cost;best=p}
   }
   if(!best)throw Error('No reachable objective in '+m.venueName)
   result.push({x:best.x,z:best.z})
 }
 return result
}

function stationProp(m,t,index){
 const {x,z,action}=t,N=m.neon(action==='tape'?0xffb944:0x60f8ed,1.4),ink=0x16182b
 if(action==='hunt')return
 if(action==='stand'){
   m.floor(x,z,5.8,5.8,0x253043,.37,2,.054)
   for(const side of [-1,1])for(const a of [-1,1]){
     m.box(x+side*2.84,.068,z+a*2.43,.056,.018,.86,N)
     m.box(x+side*2.43,.068,z+a*2.84,.86,.018,.056,N)
   }
 }
 if(action==='lead'||action==='escort')return
 if(action==='bid'){
   m.cyl(x,.54,z,.39,1.08,ink,16,.29)
   m.cyl(x,1.13,z,.41,.09,m.metal(0xd5aa63),16)
   m.sign('LOT   17',x,1.52,z,.91,.41,0xffdfa7,ink)
   return
 }
 if(action==='tape'){
   m.box(x,.28,z,.69,.49,.52,0x68242b,.1)
   m.box(x,.55,z,.65,.036,.49,N,.1)
   m.box(x,.58,z,.53,.022,.37,0xffefce,.1)
   m.box(x-.14,.596,z-.08,.16,.01,.044,0xb73331,.1)
   for(let i=0;i<3;i++)m.box(x,.596,z+.008+.045*i,.41,.009,.012,ink,.1)
 }else{
   m.box(x,.48,z,.67,.93,.56,ink)
   m.box(x,.97,z,.79,.14,.64,m.metal(0x7d8596))
   m.box(x,1.06,z,.54,.033,.39,N)
   m.box(x,1.28,z-.24,.68,.47,.084,ink,0,-.26)
   for(let i=0;i<4;i++)m.box(x-.11+i*.058,1.28,z-.17,.024,.088+.16*Math.sin(i),.045,N)
   m.sign('0'+(index+1),x,.75,z+.29,.46,.28,0xfff3dd,ink)
 }
 m.light(x,1.8,z,N.color,2.48,.45);m.glow(x,1.1,z,N.color,.72,.36)
}
export function campaignGame(s,settings){
 if(s.scene==='private'||s.scene==='finale'){
   const id=s.scene==='finale'?11:current(s).boss
   const g=new Game(chamber(id),{guns:kitFor(s),owned:s.guns,equipped:s.gun,score:s.score,blood:settings.blood})
   g.story={hub:true,private:true,save:s,terminals:[],room:privateRooms[id]}
   return g
 }
 if(s.scene==='prologue')return prologueGame(s,settings)
 if(s.scene!=='job')return base(s,settings)
 const m=stageFor(s)
 if(m.ride)return rideGame(s,settings)
 const seed=3851+m.venue*7919
 const difficulty=s.side>=0?4:Math.min(12,2+s.next)
 const breakout=m.publicJob&&[16,46].includes(m.venue)
 const list=beats(m).flatMap(t=>t[0]==='search'?[t,t,t]:[t])
 // The roster is fixed before a single actor is built. Guests and retries
 // use the same posts, even when the optional evidence has been collected.
 const guard=m.boss!=null
 const count=m.publicJob?(breakout?9:0):guard?22+2*s.next:s.side>=0?22:16+Math.ceil(1.45*s.next)
 let spots
 const map=populateVenue(m.venue,seed,difficulty,s.side<0,layout=>{
   spots=locations(layout,list.length)
   return {count,guard,avoid:spots}
 })
 map.items=map.items.filter(p=>p.kind==='ammo').filter((p,i)=>i===1||i===4).map(p=>({...p,kind:'med'}))
 const tasks=list.map(([action,label,line],i)=>({...spots[i],action,label,line}))
 const tape={...spots.at(-1),action:'tape',label:'Collect case file'}
 tasks.forEach((t,i)=>{if(!evidence(map,t,m.venue,i))stationProp(map,t,i)})
 if(m.archive&&!s.tapes.includes(s.next))stationProp(map,tape)
 if(m.boss!=null){
   const door=map.labels.find(l=>l.text==='EXIT')
   if(door){door.text='PRIVATE';door.w=3.25}
   map.bossId=m.boss
   map.foes.at(-1).variant='kingpin'
 }
 const g=new Game(map,{guns:kitFor(s),owned:s.guns,equipped:s.gun,score:s.score,blood:settings.blood})
 for(const [i,p] of g.foes.entries()){
   p.variant=map.foes[i].variant
   p.yaw=Math.atan2(-p.x,7)+.38*Math.sin(i*2.4)
 }
 const tier=1+Math.floor((difficulty-1)/3)
 armEnemies({floor:difficulty,seed},g.foes,{hp:.83+.044*difficulty,tier})
 for(const p of g.foes)if(p.duel){
   p.maxHp=p.hp=690+difficulty*78
   p.plating=0
 }
 if(s.favors.includes(1))g.hero.maxHp=g.hero.hp=120
 g.story={hub:false,save:s,m,tasks,tape:m.archive&&!s.tapes.includes(s.next)?tape:null,
   target:tasks[0],index:0,elapsed:0,link:0,radio:'',messageTime:0,pulses:0}
 // A public invitation buys the crew safe passage up to the handoff.
 // The toast, last bid or curtain call is the cue to change into the mask.
 if(breakout||[0,3,5,8].includes(m.boss)){
   g.story.breakout=breakout
   g.story.reception=true
   g.hero.civil=true
 }
 if(m.publicJob){
   g.hero.civil=true
   // Guests and staff are outside the opponent list and cannot be targeted.
   for(let i=0;i<tasks.length;i++){
     const t=tasks[i]
     if(t.action==='hunt')continue
     const key=({16:'kit',41:'inez',46:'rosa',14:'harry',22:'june',13:'rosa',23:'kit',32:'aaron'})[m.venue]||'broker'
     for(const side of [-1,1])if(clear(map,t.x+side*1.24,t.z,.42)){
       visitor(g,i?'broker':key,t.x+side*1.24,t.z,-side*1.54)
       break
     }
   }
 }
 const itinerary=routeFor(s),stage=s.leg??itinerary.findIndex(t=>!t.approach)
 g.story.stage=stage
 g.story.stages=itinerary.length
 if(itinerary[stage+1])g.story.destination=stageName(itinerary[stage+1])
 if(m.intro)radio(g,m.intro)
 else if(stage>0)radio(g,m.briefing?.at(-1)??(m.giver+'|'+m.arrival))
 setStoryLevel(g,s.difficulty??'normal')
 const chief=g.foes.find(p=>p.duel)
 if(chief){
   // The bodyguard holds the private entrance and can be confronted there.
   const room=privateRooms[m.boss]
   chief.duel.name=room.guard
   g.story.room=room
   chief.posted=true
   g.story.chief=chief
 }
 // Assign distinct squads at load so all peers track the same actors.
 const candidates=g.foes.filter(p=>!p.duel)
 for(const t of tasks)if(t.action==='stand'||t.action==='hunt'){
   candidates.sort((a,b)=>distance(a,t)-distance(b,t))
   t.squad=candidates.splice(0,breakout?4:Math.min(5,3+Math.floor(difficulty/5)))
 }
 const escort=tasks.find(p=>p.action==='escort')
 if(escort){
   const rescue=visitor(g,s.next===3&&!m.approach?'june':'broker',escort.x,escort.z,0)
   g.story.rescue=rescue
 }
 return g
}
export function radio(g,line){
 const q=g.story
 q.radio=line;q.messageTime=g.real+Math.max(4.2,line.length*.057)
}
function follow(g,dt){
 const q=g.story,p=q.rescue
 let h=g.hero
 if(g.party){
   // Follow the rescuer until another teammate reaches the rendezvous,
   // or take the nearest live partner when that seat drops.
   h=g.party.find(a=>!a.dead&&a.seat===q.guide)??g.nearest(p)
   if(q.target?.action==='lead')h=g.party.find(a=>!a.dead&&distance(a,q.target)<1.76&&sees(g.map,a,q.target))??h
   q.guide=h.seat
 }
 const d=distance(p,h)
 p.vx=p.vz=0
 if(d<1.35)return
 // A visible player can still be behind a corner too narrow for a body.
 // Follow the grid through the bend, with clearance for both shoulders.
 const field=g.fieldFor(h)
 field.target(h)
 let goal=h
 const lane=to=>{
   const steps=Math.ceil(distance(p,to)/.2)
   for(let i=1;i<=steps;i++)if(!clear(g.map,p.x+(to.x-p.x)*i/steps,p.z+(to.z-p.z)*i/steps,.35))return false
   return true
 }
 if(d>4||!lane(h)){
   let i=field.closest(p)
   goal=field.nodes[i]
   for(let step=0;step<5;step++){
     const j=field.links[i].find(k=>field.dist[k]<field.dist[i])
     if(j==null||!lane(field.nodes[j]))break
     goal=field.nodes[j];i=j
   }
 }
 const a=angle(p,goal)
 const speed=d>4?7.31:4.72
 p.vx=Math.sin(a)*speed;p.vz=Math.cos(a)*speed;p.yaw=a
 const travel=Math.min(dt,distance(p,goal)/speed)
 g.walk(p,p.vx*travel,p.vz*travel)
}
export const targets=privateRooms.map(r=>crew[r.id][0])
export function objective(q,g){
 if(q.hub)return 'Dispatch  ·  Open the light table'
 if(q.prologue)return prologueObjective(g)
 if(q.index<q.tasks.length){
   const task=q.tasks[q.index]
   if(task.action==='hunt')return task.label+'  ·  '+task.squad.filter(e=>!e.dead).length+' left'
   if(task.action==='stand')return q.link<1?task.label+'  ·  '+Math.ceil((1-q.link)*9)+'s':'Clear the remaining detail'
   if(task.action==='rush')return task.label+'  ·  '+Math.max(0,q.limit-q.elapsed).toFixed(1)+'s'
   if(task.action==='pulse')return task.label+'  ·  '+q.pulses+' / 3'
   if(task.action==='search')return task.label+'  ·  '+q.tasks.slice(0,q.index).filter(t=>t.action==='search').length+' / 3'
   return task.label
 }
 if(q.m.approach)return q.save.side<0?'Return to The Perch  ·  '+q.m.asset:'Continue to '+q.destination
 const chief=q.chief&&!q.chief.posted&&!q.chief.dead&&q.chief
 if(chief)return 'Face '+chief.duel.name
 if(q.room&&g.kills===g.foes.length)return 'Enter '+q.room.place
 return g.kills===g.foes.length?(q.destination?'Continue to '+q.destination:'Reach the exit'):'Clear remaining hostiles'
}
export const pulseValue=q=>.5+.5*Math.sin(q.elapsed*(2.75+q.pulses*.37)+q.pulses*2.8)
export function storyStep(g,dt,u){
 const q=g.story,s=q.save
 let h=g.hero
 if(g.finish)return
 if(q.prologue)return prologueStep(g,dt,u)
 if(q.ride)return
 if(q.hub){
    q.near=null
    for(const t of q.terminals){
      const d=distance(h,t)
      if(t.actor&&d<3.4)t.actor.yaw=angle(t.actor,h)
      if(d<2.1&&(!q.near||d<distance(q.near,h)))q.near=t
    }
    q.prompt=q.near?'[ E ]  '+q.near.label:'[ J ]  Dispatch     [ I ]  Locker     [ Tab ]  Evidence'
    if(u.take&&q.near)q.request=q.near.key
    return
 }
 q.elapsed+=dt
 if(q.helping)follow(g,dt)
 const t=q.target=q.tasks[q.index]
 q.prompt=''
 if(t?.action==='rush'&&q.elapsed>q.limit){
   q.target=q.tasks[--q.index]
   q.limit=0
   radio(g,'june|Damn, it cut out. Hit that first switch again for me.')
   return
 }
 const pressed=a=>!!(a===g.hero?u.take:a.interact)
 const nearActor=(target,r)=>{
   if(!target)return null
   const close=a=>!a.dead&&distance(a,target)<r&&sees(g.map,a,target)
   if(!g.party)return close(g.hero)?g.hero:null
   return g.party.find(a=>pressed(a)&&close(a))??g.party.find(close)
 }
 const tape=nearActor(q.tape,1.54)
 q.tapeSeat=tape?.seat
 if(tape){
   q.prompt='[ E ]   Collect case file'
   if(pressed(tape)){
     radio(g,q.m.archive);s.tapes.push(s.next);q.tape=null;q.banked=true;g.emit('acquire',tape,{gun:tape.gun,archive:true})
     if(g.party)tape.interact=false
   }
   if(!g.party)return
 }
 if(!t){
   const chief=q.chief
   if(chief?.posted&&!chief.dead&&g.kills===g.foes.length-1){
     q.coverUntil=0
     chief.posted=false;chief.alert=true
     radio(g,'air|One bodyguard left. '+chief.duel.name+' • '+chief.duel.hint+'.')
   }
   if((q.m.approach||g.kills===g.foes.length)&&(g.party?g.party.some(a=>!a.dead&&distance(a,g.map.exit)<1.36):distance(h,g.map.exit)<1.36))g.finish='won'
   return
 }
 h=nearActor(t,t.action==='stand'?3.3:1.76)
 q.nearSeat=h?.seat
 const near=!!h
 const action=t.action
 q.tune=null
 if(action==='hunt'){
   for(const e of t.squad)if(!e.dead)e.alert=true
   if(t.squad.some(e=>!e.dead))return
   h=g.party?.find(a=>!a.dead)||g.hero
 }else if(action==='stand'&&q.link>=1){
   h=g.party?.find(a=>!a.dead)||g.hero
 }else if(!near){
   if(action==='hold'||action==='secure')q.link=Math.max(0,q.link-dt*.1)
   return
 }
 let done=false
 if(action==='hunt')done=true
 else if(action==='stand'){
   q.link=Math.min(1,q.link+dt/9)
   // Call the detail from their posts. A cleared position stays clear.
   for(const e of t.squad)if(!e.dead)e.alert=true
   const left=t.squad.filter(e=>!e.dead).length
   q.prompt=q.link<1?'Stay in the zone  ·  '+Math.ceil((1-q.link)*9)+'s':'Clear the detail  ·  '+left+' left'
   done=q.link>=1&&!left
 }else if(action==='hold'||action==='listen'){
   const lock=action==='hold'
   q.link=Math.min(1,q.link+dt/(lock?4.2:2.5))
   q.prompt=(lock?'Stay in range':'Recording')+'  ·  '+Math.round(q.link*100)+'%'
   done=q.link>=1
 }else if(action==='secure'){
   const blocked=g.foes.some(e=>!e.dead&&distance(e,t)<5&&sees(g.map,e,t))
   if(!blocked)q.link=Math.min(1,q.link+dt/3)
   q.prompt=blocked?'Contested  ·  Clear nearby hostiles':'Securing  ·  '+Math.round(q.link*100)+'%'
   done=q.link>=1
 }else if(action==='lead'){
   done=distance(q.rescue,t)<3.4
   q.prompt='Wait for your passenger'
 }else if(action==='bid'){
   // The gavel falls faster after each bid. Each beat accepts one paddle.
   const phase=q.elapsed*(.55+q.pulses*.1)
   q.tune=phase%1
   q.prompt='[ E ]  Raise paddle in gold  ·  '+q.pulses+' / 3'
   if(pressed(h)&&q.elapsed>=(q.nextBid||0)){
     if(Math.abs(q.tune-.5)<(g.easy?.26:.17)){
       q.nextBid=q.elapsed+.48
       done=++q.pulses===3
       g.emit('heal',h,{task:true})
     }else q.miss=g.real+.18
   }
 }else if(action==='sync'||action==='pulse'){
   const position=q.tune=pulseValue(q)
   q.prompt='[ E ]  Tune inside the cyan band'
   if(pressed(h)){
     done=Math.abs(position-.5)<(g.easy?.26:.17)
     if(done&&action==='pulse'&&++q.pulses<3){
       g.emit('heal',h,{task:true})
       return
     }
     if(!done){g.emit('spark',h);q.miss=g.real+.24}
   }
 }else{
   q.prompt='[ E ]  '+t.label
   done=pressed(h)
   if(done&&action==='escort'){q.helping=true;q.guide=h.seat}
 }
 if(!done)return
 if(q.reception&&(!q.breakout||q.tasks[q.index+1]?.action==='hunt')){
   q.reception=false
   for(const a of g.party||[g.hero])a.civil=false
   q.coverUntil=q.elapsed+2.5
   q.support='Mask on · Crew diversion'
 }
 // Cue each assist from a specific story beat, once for the whole party.
 const beat=q.index,job=q.m.boss
 if((job===0&&action==='sync')||(job===2&&action==='hold')||(job===5&&beat===0)||(job===6&&action==='sync')){
   q.coverUntil=q.elapsed+(job===5?6:4)
   q.support=job===5?'Shade · Lights out':job===0?'Specter · Lift secured':'Grin · Diversion'
   for(const e of g.foes)if(!e.dead){
     e.brawl=e.sequence=null;e.tell=e.lunge=0;e.cd=Math.max(e.cd,.35)
   }
 }else if((job===1||job===8||job===4||job===11)&&action==='lead'){
   for(const a of g.party||[g.hero])if(!a.dead)a.hp=Math.min(a.maxHp,a.hp+20)
   q.support='Evacuation team · First aid'
   q.supportUntil=q.elapsed+3
 }else if((job===7||job===10||job===9)&&beat===1){
   g.focus=1
   q.support=job===7?'Tower · Focus restored':job===10?'Elena · Focus restored':'Chessman · Focus restored'
   q.supportUntil=q.elapsed+3
 }
 if(action==='start')q.limit=q.elapsed+Math.max(14,distance(t,q.tasks[q.index+1])*.32)
 if(action==='lead')q.helping=false
 q.prompt='';q.link=0;q.tune=null;q.pulses=0
 q.target=q.tasks[++q.index]
 g.emit('heal',h,{task:true})
 if(q.breakout&&q.target?.action==='hunt')radio(g,'kit|We’ve got company. Get me out of here.')
 else if(t.action!=='search'||q.target?.action!=='search')radio(g,t.line)
}
