import {Match,tick} from '../multiplayer/match.mjs'
import {frames} from './frame-clock.js'
import {showStamina} from './stamina-hud.js'
import {modes,maps,tune,profile,prestige,reward,unlocked,challenges,standing,attachments,attachmentFor,weapons,katana,ladderKit} from '../multiplayer/rules.mjs'
import {arsenal} from './arsenal.js'
import {ArenaWorld} from './pvp-world.js'
import {guestSocket,hostedRooms,roomURL} from './room-url.js'
import {menu,mountArmory,board,hud,number,display,teamNames,stageDisplay} from './pvp-ui.js'
import './pvp.css'
import {elimination} from './elimination.js'

const storage='nightdebt.multiplayer.v1'
const skillKey='nightdebt.practice.skill'
const skillValue=value=>['rookie','regular','veteran'].includes(value)?value:'rookie'
const read=()=>{
  try{
    const p=JSON.parse(localStorage.getItem(storage))
    if(p)return profile(p)
  }catch{}
  return profile({name:'Courier '+Math.floor(1000+Math.random()*9000)})
}
const el=id=>document.getElementById('nd-'+id)
const text=(id,msg)=>{const node=el(id);if(node&&node.textContent!==String(msg))node.textContent=msg}
const tint=['#64fff5','#ff768a','#ffe590']
const min=Math.min,max=Math.max
function stamp(n){return Math.floor(n/60)+':'+number(n%60)}
function earnings(user,m,me,done,win){
  const next=reward(user,m,me,done,win)
  const rank=standing(next.xp).level,advance=rank>standing(user.xp).level
  const unlock=challenges.filter((_,i)=>!unlocked(user,i)&&unlocked(next,i)).map(c=>c[4])
  if(advance){
    for(const a of [...weapons,...attachments.map((_,i)=>attachmentFor(user.gun,i))])if(a.rank>standing(user.xp).level&&a.rank<=rank)unlock.push(a.name||arsenal[a.id].name)
  }
  return {xp:next.xp-user.xp,level:advance?rank:0,unlock,next}
}
function pointer(s,env){
 const p=env.v.pointer(s.mx,s.my),me=s.world.g.hero
 return Math.atan2(p.x-me.x,p.z-me.z)
}
function interfaceUpdate(s,sound){
 const frame=s.frame,info=s.info,me=frame.players.find(p=>p.id===s.id)
 const who=info.players.find(p=>p.id===s.id),m=modes[info.mode],team=who.team
 const climb=info.mode==='ladder',blade=me.gun===katana
 const remaining=max(0,Math.ceil((info.seconds??180)-max(0,frame.time)))
 const leader=max(0,...frame.players.filter(p=>p.id!==s.id).map(p=>climb?p.stage:p.k))
 const left=m.team?frame.teams[0]:climb?me.stage:me.k,right=m.team?frame.teams[1]:leader
 const code=left+'-'+right+'-'+remaining
 if(s.clock!==code){
    s.clock=code
    el('score').innerHTML=`<b style="color:${tint[0]}">${number(left)}</b><strong>${stamp(remaining)}</strong><b style="color:${tint[1]}">${number(right)}</b>`
 }
 if(info.mode==='zone'){
    const point=frame.holder===2?'Contested':frame.holder<0?'Unclaimed':teamNames[frame.holder]+' in control'
    text('point',point+' · '+Math.ceil(30-max(0,frame.time)%30)+'s to move')
 }else if(climb){
   text('point',blade?'Final stage · Katana':'Stage '+(me.stage+1)+' of '+m.target)
   const stage=el('stage')
   if(stage.dataset.level!==String(me.stage)){
     stage.dataset.level=me.stage
     stage.innerHTML=stageDisplay(me.stage)
   }
 }else text('point',m.team?'First to '+m.target:'You / best rival · First to '+m.target)
 text('kit',blade?'Final weapon':arsenal[me.gun].name)
 text('hp',me.hp+' HP')
 text('mag',blade?'Katana':me.mag+' / '+(climb?ladderKit(me.gun):tune(me.gun,s.user.mods)).cap)
 text('reload',blade?'LMB   Slash':me.reload?'Reloading  '+Math.round(100*me.reload)+'%':'R   Reload')
 text('slide',me.wait?'Slide  '+me.wait.toFixed(1):'Space   Slide')
 showStamina(el('stamina'),me)
 text('side',(m.team?teamNames[team]+' · ':'')+me.k+' K   '+me.d+' D')
 el('side').parentNode.style.borderColor=tint[m.team?team:0]
 const now=performance.now()
 const name=id=>info.players.find(p=>p.id===id)?.profile.name||'Player'
 for(const e of frame.events)for(const h of e.hits){
   if(e.id===s.id)s.hit=now+118
   if(h.id===s.id)s.hurt=now+250
   if(!h.fatal)continue
   if(h.id===s.id){s.killer=name(e.id);s.rapid=0}
   if(e.id===s.id)elimination(s,name(h.id),e.gun,now,sound)
   s.log.unshift({t:now+3450,line:`<div>${name(e.id)} &nbsp; <span style="color:${tint[2]}">${arsenal[e.gun]?.name??'Katana'}</span> &nbsp; ${name(h.id)}</div>`})
 }
 s.log=s.log.filter(l=>l.t>now).slice(0,4)
 const log=s.log.map(l=>l.line).join('')
 if(log!==s.feed){el('food').innerHTML=log;s.feed=log}
 const message=frame.time<0?`<b>${m.label} &nbsp; / &nbsp; ${Math.ceil(-frame.time)}</b><small>WASD move · Shift sprint · Space slide · Click fire · R reload · Tab scores · Esc menu</small>`:
   me.dead?`<b>Downed by ${s.killer||'rival'}</b><small>Back in ${me.dead.toFixed(1)} seconds</small>`:
   me.shield?'Spawn shield · Firing cancels it':''
 if(message!==s.call){el('call').innerHTML=message;s.call=message}
 if(s.board&&!s.paused)el('sheet').innerHTML=board(s,false)
}
function drawUI(s,v){
 const now=performance.now(),g=s.world.g,info=s.info,me=info.players.find(p=>p.id===s.id)
 const overlay=el('world'),w=innerWidth,h=innerHeight
 if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}
 const c=overlay.getContext('2d')
 c.clearRect(0,0,w,h)
 if(s.world.fade){
   c.fillStyle='rgba(6,8,17,'+s.world.fade+')'
   c.fillRect(0,0,w,h)
 }
 if(s.hurt>now){c.strokeStyle='rgba(255,20,57,'+((s.hurt-now)/300)+')';c.lineWidth=13;c.strokeRect(0,0,w,h)}
 if(g.hero.dead)return
 const map=maps[info.map],u=s.frame
 const arrow=(x,y,color)=>{
   const a=Math.atan2(y-h/2,x-w/2),D=min((w/2-44)/Math.abs(Math.cos(a)),(h/2-50)/Math.abs(Math.sin(a)))
   c.save();c.translate(w*.5+D*Math.cos(a),h*.5+D*Math.sin(a));c.rotate(a)
   c.fillStyle=color;c.beginPath();c.moveTo(10,0);c.lineTo(-6,7);c.lineTo(-3,0);c.lineTo(-6,-7);c.fill();c.restore()
 }
 if(info.mode==='zone'){
   const [x,z]=map.zones[u.zone],p=v.project({x,z})
   if(p.x<22||p.x>w-22||p.y<22||p.y>h-22)arrow(p.x,p.y,tint[2])
 }
 let best=Infinity,target=null
 for(const p of g.foes){
   if(p.dead)continue
   const ally=modes[info.mode].team&&info.players.find(e=>e.id===p.id)?.team===me.team
   if(ally){
     const q=v.project(p,2)
     c.fillStyle=tint[me.team];c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x-5,q.y-6);c.lineTo(q.x+5,q.y-6);c.fill()
   }else{
     const d=(p.x-g.hero.x)**2+(p.z-g.hero.z)**2
     if(d<best){best=d;target=p}
   }
 }
 if(target&&info.mode!=='zone'){
   const q=v.project(target,1.1)
   if(q.x<0||q.x>w||q.y<0||q.y>h)arrow(q.x,q.y,tint[1])
 }
 c.save()
 c.translate((s.mx+1)*w/2,(1-s.my)*h/2)
 c.fillStyle=s.hit>now?'#ff4971':'#fff'
 if(s.hit>now)c.rotate(.7854)
 c.shadowBlur=4;c.shadowColor='#000'
 c.fillRect(-1.5,-1.5,3,3)
 for(let i=0;i<4;i++){c.rotate(1.57);c.fillRect(5,-1,6,2)}
 c.restore()
}
export function openMultiplayer(env){
 const {v,settings,sound,exit}=env
 const root=document.createElement('div')
 document.body.className='arena'
 root.id='nd-pvp';document.body.append(root)
 const s={user:read(),tab:'play',map:0,mode:'teams',bots:true,practice:false,skill:'rookie',
   mx:0,my:.45,keys:new Set(),board:false,paused:false,open:true}
 try{s.skill=skillValue(localStorage.getItem(skillKey))}catch{}
 const ctrl=new AbortController(),on=(target,type,fn)=>target.addEventListener(type,fn,{signal:ctrl.signal})
 let world,last=0,raf=0,timeout,connection,noticeTimer,sim,local,elapsed=0
 let lastSend=-1e5,drawElapsed=0,lastInput,seq=0,simFrames=0
 const audio=(on)=>sound.update({hero:{title:on}},0,false,settings.volume,settings.music,settings.sfx)
 const clear=()=>{s.keys.clear();s.fire=s.tap=s.dash=s.reload=s.board=false}
 function notice(msg){
   clearTimeout(noticeTimer);text('notice',msg)
   noticeTimer=setTimeout(()=>text('notice',''),3900)
 }
 function save(){
   try{localStorage.setItem(storage,JSON.stringify(s.user))}catch{notice('Progress could not be saved in this browser.')}
 }
 function panel(tab=s.tab,keep=false){
   const scroll=()=>root.querySelector('.nd-bench')||root.querySelector('.nd-panel')
   const top=keep?scroll()?.scrollTop||0:0
   const focus=keep&&tab==='gear'?document.activeElement?.dataset.p:null
   if(tab!==s.tab)s.confirm=false
   s.tab=tab
   root.className=''
   root.innerHTML=menu(s)
   if(tab==='gear')mountArmory(root,s.user)
   scroll().scrollTop=top
   if(focus)root.querySelector('[data-p="'+focus+'"]')?.focus({preventScroll:true})
   if(!world||world.info.map!==s.map||world.id){
     world?.close()
     world=new ArenaWorld(env,{map:s.map})
   }
   if(!keep)audio(true)
 }
 function send(msg){
   if(connection?.readyState===1)connection.send(JSON.stringify(msg))
 }
 function settle(complete){
   const me=s.frame?.players.find(p=>p.id===s.id)
   if(!me||s.receipt)return
   const side=modes[s.info.mode].team?s.info.players.find(p=>p.id===s.id).team:s.id
   const won=complete&&s.frame.win===side
   s.receipt=earnings(s.user,s.info.mode,me,complete,won)
   s.user=s.receipt.next
   s.receipt.text=!complete?'Match ended':won?'Victory':s.frame.win===-1?'Draw':'Defeat'
   save()
 }
 function disconnect(){
   clearTimeout(timeout);connection?.close()
   sim=local=connection=null
 }
 function leave(message){
   if(s.tab==='live')settle(false)
   disconnect();clear()
   s.practice=s.paused=s.finishing=false;s.inspect=0;s.id=null;s.info=s.frame=null
   panel('play')
   if(message)notice(message)
 }
 function results(){
   s.finishing=false
   panel('final')
   send({type:'profile',profile:s.user})
   sound.selectBuff(s.receipt.text==='Victory'?'epic':'rare',1)
 }
 function incoming(msg){
   if(msg.type==='error'){
     if(s.tab==='connecting')leave(msg.message)
     else notice(msg.message)
     return
   }
   if(msg.type==='welcome'){
     s.id=msg.id;s.code=msg.code;clearTimeout(timeout)
   }
   if(msg.type==='info'){
     s.info=msg;s.map=msg.map;s.mode=msg.mode
     if(msg.phase==='live'){
       if(s.tab==='live')world.info=msg
       else{
         world?.close()
         world=s.world=new ArenaWorld({...env,id:s.id,practice:s.practice},msg)
         Object.assign(s,{tab:'live',log:[],receipt:null,frame:null,feed:'',clock:'',call:'',lastElim:-Infinity,rapid:0,killer:'',paused:false})
         root.className='live';root.innerHTML=hud(s)
         clear();last=elapsed=drawElapsed=simFrames=0;lastInput=null
       }
     }else if(s.tab!=='live')panel(msg.phase)
   }
   if(msg.type==='frame'&&s.tab==='live'){
     if(s.finishing)return
     if(msg.phase==='final'){
       s.frame=msg
       settle(msg.win!==-2)
       clear()
       const lastHit=msg.events.some(e=>(e.gun===katana||e.id===s.id)&&e.hits.some(h=>h.fatal))
       if(lastHit&&world.accept(msg)){
         s.finishing=true;s.paused=false
         s.finishLeft=world.cut?1.12:1
         el('sheet').innerHTML=''
         interfaceUpdate(s,sound)
         root.classList.add('finishing')
       }else results()
       return
     }
     if(!world.accept(msg))return
     s.frame=msg
     // Movement samples at simulation speed. Refresh the panel at 20 Hz
     // unless an action needs immediate feedback.
     if(!sim||simFrames%3===0||msg.events.length)interfaceUpdate(s,sound)
   }
 }
 function connect(type){
   const code=el('code')?.value.trim().toUpperCase()
   if(type==='join'&&!/^[A-Z0-9]{5}$/.test(code)){notice('Enter the five-character code from your host.');return}
   disconnect()
   s.frame=null;s.practice=type==='practice'
   if(s.practice){
     sim=new Match(s.mode,s.map,true,s.skill)
     // Local practice isn't constrained by the hosted room's lifetime.
     if(s.mode==='ladder')sim.seconds=600
     local=sim.add(s.user);s.id=local.id;s.code='Solo'
     sim.start();incoming(sim.info());incoming(sim.snapshot())
     return
   }
   panel('connecting')
   const fail=()=>leave(hostedRooms()?'Room connection lost. Rejoin with the code or open another room.':'Room connection unavailable. Use the packaged game server or play Solo vs bots.')
   try{
     const open=()=>new WebSocket(roomURL('arena'))
     const ws=connection=type==='join'&&hostedRooms()?guestSocket(open):open()
     timeout=setTimeout(()=>{if(connection===ws)fail()},5600)
     ws.onopen=()=>{if(ws===connection)send({type,mode:s.mode,map:s.map,profile:s.user,bots:s.bots,code})}
     ws.onmessage=e=>{if(connection===ws)incoming(JSON.parse(e.data))}
     ws.onclose=()=>{if(ws===connection)fail()}
   }catch{fail()}
 }
 function quit(){
   if(!s.open)return
   s.open=false
   clearTimeout(noticeTimer)
   cancelAnimationFrame(raf)
   disconnect();ctrl.abort()
   world?.close()
   root.remove()
   v.zoom=1
   exit()
 }
 function pause(value){
   if(!s.frame||s.finishing)return
   clear();s.paused=value
   if(sim){
     if(value){local.input={};audio(false)}
     last=0
   }
   el('sheet').innerHTML=value?board(s,true):''
 }
 function action(key){
   const [a,val]=key.split('-'),i=Number(val)
   sound.click()
   if(a==='exit')return quit()
   if(a==='inspect'){
     const index=s.inspect===i?0:i
     s.inspect=index
     if(s.tab==='live')el('sheet').innerHTML=board(s,s.paused)
     else panel(s.tab,true)
     return
   }
   if(a==='tab')return panel(val)
   if(a==='mode'){s.mode=val;return panel()}
   if(a==='practice'||a==='join'||a==='host')return connect(a==='host'?'create':a)
   if(a==='leave')return leave()
   if(a==='resume')return pause(false)
   if(a==='start'){
     if(sim)return connect('practice')
     send({type:'start'});return
   }
   let p=s.user
   if(a==='gun')p.gun=i
   if(a==='mod'){
     if(p.mods.includes(i))p.mods=p.mods.filter(m=>m!==i)
     else if(p.mods.length>=2)return notice('Remove one attachment before equipping another.')
     else p.mods.push(i)
   }
   if(a==='suit')p.outfit=i
   if(a==='card')p.card=i
   if(a==='save'){p.name=el('name').value;p.tag=el('tag').value}
   if(a==='prestige'){
     if(!s.confirm){s.confirm=true;return panel(s.tab,true)}
     p=prestige(p);s.confirm=false
   }
   s.user=profile(p)
   panel(s.tab,true)
   if(a==='save')notice('Identity saved')
   save()
 }
 on(root,'click',e=>{
   const b=e.target.closest('button')
   if(b&&!b.disabled&&b.getAttribute('aria-disabled')!=='true')action(b.dataset.p)
 })
 on(root,'change',e=>{
   if(e.target.id==='nd-map'){s.map=Number(e.target.value);panel()}
   if(e.target.id==='nd-bots')s.bots=e.target.checked
   if(e.target.id==='nd-skill'){
     s.skill=skillValue(e.target.value)
     try{localStorage.setItem(skillKey,s.skill)}catch{}
   }
 })
 on(window,'keydown',e=>{
   const k=e.code
   if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
   if(k==='Escape'){
     e.preventDefault()
     if(s.tab==='live')pause(!s.paused)
     else if(s.tab==='play')quit()
     else if(['connecting','waiting','final'].includes(s.tab))leave()
     else panel('play')
     return
   }
   if(s.tab!=='live'){
     if(k==='Enter'&&e.target.id==='nd-code')action('join')
     if(k==='Enter'&&['nd-name','nd-tag'].includes(e.target.id))action('save')
     return
   }
   if(s.paused||s.finishing)return
   e.preventDefault();s.keys.add(k)
   if(k==='KeyR')s.reload=true
   if(k==='Space')s.dash=true
   if(k==='Tab'&&s.frame){s.board=true;el('sheet').innerHTML=board(s,false)}
 })
 on(window,'keyup',e=>{
   s.keys.delete(e.code)
   if(s.board&&e.code==='Tab'){s.board=false;el('sheet').innerHTML=''}
 })
 function moveMouse(e){
   s.mx=e.clientX/innerWidth*2-1;s.my=1-e.clientY/innerHeight*2
 }
 on(window,'pointermove',moveMouse)
 on(window,'mousedown',e=>{
   if(s.tab==='live'&&!s.paused&&!s.board&&e.button===0){
     moveMouse(e);s.fire=s.tap=true
   }
 })
 on(window,'mouseup',e=>{if(e.button===0)s.fire=false})
 function unfocus(){
   clear()
   if(s.tab!=='live')return
   if(sim){if(!s.paused)pause(true)}
   else{
     // Release held movement and fire even when the browser stops RAF.
     send({type:'input',seq:++seq,x:0,z:0})
     lastInput=null
     if(!s.paused)el('sheet').innerHTML=''
   }
 }
 on(window,'blur',unfocus)
 on(document,'visibilitychange',()=>{
   if(document.hidden){unfocus();audio(false)}
   else if(s.tab!=='live')audio(true)
   last=0
 })
 function animate(now){
   if(!s.open)return
   raf=requestAnimationFrame(animate)
   const dt=last?min(.08,(now-last)/1000):0
   last=now
   if(document.hidden)return
   if(s.tab!=='live'){
     if(frames.due(now,20))world.portrait(s.user,now/1000)
     return
   }
   if(!s.frame||sim&&s.paused)return
   // Input and match simulation continue at their own cadence.
   drawElapsed=dt?min(.08,drawElapsed+dt):0
   if(s.finishing){
     if(!frames.due(now))return
     world.draw(drawElapsed)
     s.finishLeft-=drawElapsed
     drawElapsed=0
     if(s.finishLeft<=0)results()
     return
   }
   const key=k=>Number(s.keys.has('Key'+k))
   const u={type:'input',mx:s.mx,my:s.my,yaw:pointer(s,env),x:key('D')-key('A'),z:key('S')-key('W'),
     sprint:s.keys.has('ShiftLeft')||s.keys.has('ShiftRight'),shoot:s.fire,tap:s.tap,dash:s.dash,reload:s.reload}
   if(sim){
     sim.input(local,u)
     s.tap=s.reload=s.dash=false
     elapsed+=dt
     while(elapsed>=tick){
       elapsed-=tick;sim.step()
       simFrames++
       incoming(sim.snapshot())
       if(s.tab!=='live'||s.finishing)return
     }
   }else{
     // Send transitions immediately and number every command so a host
     // snapshot can acknowledge exactly which input it has consumed.
     const changed=!lastInput||u.x!==lastInput.x||u.z!==lastInput.z||u.shoot!==lastInput.shoot||u.sprint!==lastInput.sprint
     if(changed||now-lastSend>=29||s.tap||s.reload||s.dash){
       u.seq=++seq;send(u)
       lastInput=u;lastSend=now
       s.tap=s.reload=s.dash=false
     }else u.seq=seq
   }
   if(!frames.due(now))return
   world.draw(drawElapsed,u,sim?{player:local,elapsed}:null);drawUI(s,v)
   drawElapsed=0
 }
 save();panel();raf=requestAnimationFrame(animate)
 return {quit}
}
