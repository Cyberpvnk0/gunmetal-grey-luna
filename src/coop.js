import {relay} from './relay.js'
import {frames} from './frame-clock.js'
import {setParty} from './party.js'
import {readPad,packRoom,collectEvents,mirror,easeMirror} from './coop-state.js'
import {defeat} from './defeat.js'
import {guestSocket,hostedRooms,roomURL} from './room-url.js'
import './story.css'
import './coop.css'

const colors=['#ff5969','#61fbed','#ffd06b','#d298ff']
const text=(parent,q,value)=>{const el=parent.querySelector(q);if(el.textContent!==value)el.textContent=value}
const button=(key,label,hot=false)=>`<button class="frequencyBtn ${hot?'primary':''}" data-act="crew-${key}">${label}<span>↗</span></button>`
const seats=()=>Array.from({length:4},(_,i)=>`<li style="--seat:${colors[i]}"><i>0${i+1}</i><b>Open seat</b><small></small></li>`).join('')

// Run saves and choices always stay in the host's browser. A guest
// reconstructs scenery and reads a transient copy of the current checkpoint.
export function cooperation(env){
 const {screen,sound,settings,release}=env
 const badge=document.createElement('aside')
 badge.id='roster';badge.hidden=true;document.body.append(badge)
 let ws=null,id=-1,code='',roster=[],epoch=0,inParty=false,live=false,remote=null,lastSent=0,card='',ticker=0

 let guestName='',problem='',modal=null
 const events=[]
 function ui(title){
   screen.className=title;document.body.className=title
   screen.replaceChildren()
 }
 function close(){
   if(ws){ws.onclose=ws.onmessage=ws.onopen=null;ws.close();ws=null}
   clearInterval(ticker)
   if(id===0&&env.game()?.party)setParty(env.game(),[])
   id=-1;inParty=live=false;roster=[];remote=null;badge.hidden=true;events.length=0;card=''
   modal?.remove();modal=null;release()
 }
 function leave(){
   close();env.leave()
 }
 function panel(error=''){
   ui('coop')
   const room=id>=0
   const invite=hostedRooms()
     ?'Open the same game link and join with the host’s code. The room code can refresh mid-session. Use the latest code on the host’s screen.'
     :'Launch Play-LAN.cmd on one computer. Everyone on your private network opens the same address and joins with the host’s code.'
   screen.innerHTML=`<section class="casepage crewRoom">
   <header><div class="frequencyTag"><i></i> Endless co-op &nbsp; / &nbsp; 01 – 04</div><button data-act="crew-leave" class="back"><kbd>Esc</kbd> ${room?'Leave':'Back'}</button></header>
   <h2>${room?'On the line':'Private line'}</h2>
   <div class="casegrid">
    <article class="caseLead">${room?`<small>Room code</small><h3 id="roomCode"></h3>
      <p>${id===0?'Share this code with your crew. You can start alone and invite friends during a run.':'Connected. Waiting for the host.'}</p>
      ${id===0?`${button('start','Play as host',true)}`:''}`:
      `<label>Call sign<input id="callSign" maxlength="16" placeholder="Operative" autocomplete="off"></label>
      ${button('host','Host a run',true)}
      <div class="dial"><label>Room code<input id="dial" placeholder="–––––" maxlength="5" autocomplete="off"></label>${button('join','Join')}</div>`}
      <p id="crewError" role="status"></p>
    </article>
    <article>${room?`<small>Connected crew</small><ol class="seats">${seats()}</ol>`:
     `<small>Gunmetal Grey</small><h3>One run, four seats</h3><p>${invite}</p>`}
     <p>Share the host’s operator, arsenal, supplies and Focus. The host picks upgrades and banks career rewards. Stand close to revive a fallen ally.</p>
    </article></div></section>`
   text(screen,'#crewError',error)
   if(!room){
     screen.querySelector('#callSign').value=guestName
     screen.querySelector('#dial').oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')
     return
   }

   text(screen,'#roomCode',code)
   for(const a of roster){
     const el=screen.querySelectorAll('.seats li')[a.id]
     text(el,'b',a.name);text(el,'small',(a.id===0?'Host ':'')+(a.id===id?'You':''))
     el.classList.add('online')
   }
 }
 function connect(host){
   if(ws)return
   const number=screen.querySelector('#dial').value.trim().toUpperCase()
   guestName=screen.querySelector('#callSign').value.trim()||'Operative'
   if(!host&&number.length!==5){text(screen,'#crewError','Enter the five-character room code.');return}
   text(screen,'#crewError','Calling…')
   problem=''
   const address=roomURL('coop')
   const open=()=>new WebSocket(address)
   ws=hostedRooms()?relay(address,host?open:()=>guestSocket(open)):open()
   ws.onopen=()=>ws.send(JSON.stringify({t:host?'host':'join',code:number,name:guestName}))
   ws.onclose=()=>{
     const playing=id===0&&inParty
     close()
     if(playing){
       const note=document.createElement('div')
       note.className='crewLoss'
       note.textContent='Room closed   /   Continuing solo'
       document.body.append(note);setTimeout(()=>note.remove(),5000)
       return
     }
     const lost=hostedRooms()?'Connection closed. Try the code again or ask the host to open a new room.':'Connection closed. Check that everyone opened the same Play-LAN server.'
     env.mode('coop');env.reset();panel(problem||lost)
   }
   ws.onmessage=event=>{
     try{
       const m=JSON.parse(event.data)
       if(m.t==='error'){problem=m.message;return}
       if(m.t==='party'){
         id=m.id;code=m.code;roster=m.players
         if(!inParty)panel()
         else if(id===0&&env.game().run)setParty(env.game(),roster)
         drawList()
       }else if(id===0&&m.t==='input'&&inParty&&env.mode()==='play'){
         const p=env.game()?.party?.find(a=>a.seat===m.id&&a.seat>0)
         if(p)readPad(m,p)
       }else if(id>0&&m.t==='state')receive(m)
     }catch(error){
       console.error(error);problem='The party is out of sync. Rejoin using the same build.';ws?.close()
     }
   }
 }
 function drawList(){
   badge.innerHTML=`<small></small><ul>${seats()}</ul>`
   text(badge,'small','ROOM  '+code+'   /   '+roster.length+' / 4')
   const slots=badge.querySelectorAll('li')
   for(let i=0;i<4;i++){
     const p=roster.find(a=>a.id===i)
     slots[i].hidden=!p
     if(p)text(slots[i],'b',p.name+(id===i?' · YOU':''))
   }
 }
 function info(g){
   if(!inParty||!g.run)return
   badge.hidden=!document.body.classList.contains('play')
   if(badge.hidden)return
   const rows=badge.querySelectorAll('li')
   for(const p of g.party||[g.hero]){
     const el=rows[p.seat||0]
     if(!el)continue
     const status=p.downed?(p.revive?'REVIVING '+Math.round(p.revive*100)+'%':'DOWN'):Math.ceil(p.hp)+' HP'
     el.classList.toggle('needs',!!p.downed);text(el,'small',status)
   }
   if(g.hero.downed)text(document,'#prompt','DOWN  /  An ally can revive you')
 }
 function line(g){
   const mode=env.mode()
   if(g.finish==='down'&&mode!=='fall')return {mode:'defeat'}
   if(mode==='play'||mode==='fall')return {mode:'play'}
   const get=q=>screen.querySelector(q)?.textContent||''
   const headline=get('h2')||'Paused'
   const detail=mode==='draft'?'Choosing an upgrade':mode==='shop'?'Buying supplies':''
   return {mode:'wait',headline,detail}
 }
 function broadcast(){
   if(ws?.readyState!==1||ws.bufferedAmount>64000||roster.length<2)return
   const g=env.game()
   if(!g.run)return
   ws.send(packRoom(g,epoch,line(g),events));events.length=0
 }
 function hostStage(g){
   if(id!==0||!inParty)return
   epoch++;events.length=0;setParty(g,roster)
 }
 function beforeStep(g){
   if(id!==0||!g.party)return
   for(const a of g.party)if(a.seat&&performance.now()-a.lastPad>290){a.input={x:0,z:0};a.lastPad=undefined}
 }
 function collect(g){
   if(id===0&&g.party)collectEvents(g,events)
   info(g)
 }
 function follow(view){
   const token=JSON.stringify(view)
   if(token===card)return
   release();card=token;live=view.mode==='play'
   remote.finish=view.mode==='defeat'?'down':''
   if(view.mode==='defeat'){
     ui('down')
     screen.innerHTML=defeat(remote,null,true)
     return
   }
   if(live){ui('play');return}
   ui('frequency')
   const quit='<button data-act="crew-leave"><kbd>Esc</kbd> Leave party</button>'
   {
     screen.innerHTML=`<section class="casepage narrow">
     <div class="frequencyTag"><i></i> Awaiting host &nbsp; / &nbsp; Endless co-op</div><h2></h2><p></p>${quit}</section>`
     text(screen,'h2',view.headline);text(screen,'p',view.detail)
   }
 }
 function receive(m){
   if(!inParty){inParty=true;env.mode('guest');release()}
   if(!m.run)throw Error('This room is not running Endless')
   const previous=remote
   remote=mirror(m,remote,roster,id,settings)
   if(previous!==remote){card='';env.stage(remote)}
   follow(m.view)
 }
 function frame(dt,u,now){
   if(!remote)return
   if(performance.now()-lastSent>31&&ws?.readyState===1&&ws.bufferedAmount<16384){
      lastSent=performance.now()
      if(live){
        ws.send(JSON.stringify(modal||document.hidden?{t:'input'}:{t:'input',x:u.x,z:u.z,ax:u.ax,az:u.az,
          stim:u.stim,fire:u.fire||u.tap,focus:u.focus,abilityTap:u.abilityTap,take:u.take,guard:u.guard,reload:u.reload,cycle:u.cycle,dash:u.dash,sprint:u.sprint,slot:u.slot}))
        env.empty()
      }
   }
   if(!frames.due(now))return
   easeMirror(remote,dt)
   env.draw(remote,dt,live)
   info(remote)
   remote.events.length=0
   return true
 }
 function quitPrompt(){
   release()
   if(modal){modal.remove();modal=null;return}
   modal=document.createElement('dialog');modal.className='crewPause'
   modal.innerHTML=`<small>Play continues while you’re away</small>${button('back','Return',true)}${button('leave','Leave party')}`
   document.body.append(modal)
   modal.onclick=e=>{const b=e.target.closest('button');if(b)action(b.dataset.act)}
   modal.oncancel=e=>{e.preventDefault();quitPrompt()}
   modal.showModal()
 }
 function key(k){
   if(env.mode()==='coop'){
     if(k==='Escape')leave()
     if(k==='Enter'&&!inParty&&id<0)connect(!screen.querySelector('#dial')?.value)
     return k==='Escape'||k==='Enter'
   }
   if(env.mode()!=='guest')return false
   if(k==='Escape'){quitPrompt();return true}
   return !live||modal!==null
 }
 function action(k){
   if(k==='crew-leave')leave()
   if(k==='crew-back')quitPrompt()
   if(k==='crew-host'||k==='crew-join')connect(k==='crew-host')
   if(k==='crew-start'&&id===0&&!inParty){
     inParty=true
     env.startRun()

     ticker=setInterval(broadcast,54)
   }
 }
 function cancelStart(){
   if(id!==0)return leave()
   clearInterval(ticker);inParty=false
   env.mode('coop');panel()
 }
 return {action,key,frame,beforeStep,hostStage,collect,close,cancelStart,open(){release();env.mode('coop');panel()},get live(){return id>0&&live&&!modal}}
}
