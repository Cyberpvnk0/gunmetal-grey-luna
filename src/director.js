import {crew,missions,favors,opening,asides,finales} from './frequency.js'
import {campaignAt,changeSlot,saveMenu,slotName,slots} from './story-saves.js'
import {current,campaignGame,newCampaign,complete,radio,residentNames} from './campaign.js'
import {arsenal} from './arsenal.js'
import {renderLocker,editLocker} from './locker.js'
import {dispatch} from './dispatch.js'
import {defeat} from './defeat.js'
import {playIntro} from './intro.js'
import {playEnding} from './ending.js'
import {advanceRoute,consequences,routeFor} from './routes.js'
import {dialogueBeat,stageLine} from './dialogue.js'
import {storyLevels,isStoryLevel,setStoryLevel} from './story-difficulty.js'
import './story.css'

const num=n=>String(n).padStart(2,'0')
const button=(text,key,hot=false)=>`<button class="frequencyBtn ${hot?'primary':''}" data-act="fm-${key}">${text}<span>↗</span></button>`
const key=(label,info)=>`<div class="frequencyTag"><i></i> ${label} &nbsp; / &nbsp; ${info}</div>`
// Dawn's Revelation. Marr has never met Alexander.
const revelation=[
 'inez|Alex, do you know a woman named Evelyn Marr?',
 'ro|No. Should I?',
 'inez|She runs Northlight. See the little square next to your signature? That’s her trust.',
 'ro|I’ve been signing those statements since I was twenty-six.',
 'harry|Good God. She bought the pension claims for eight cents on the dollar. The week your father died.',
 'inez|Keep going. That money paid for your scholarship. Then she put ten million into your fund and ten into Gabriel’s.',
 'ro|Every time I bought a company out from under him, she took a fee.',
 'harry|From both of you.',
 'ro|I sent her a check the morning we buried Jamie.',
 'aaron|El, I need a copy before eight. They’re taking my badge.',
 'inez|Dad, check your email. I sent you one when they called.',
 'ro|Elena. Will you come in tomorrow? I’d like you to run this with me.',
 'inez|If we disagree, what happens?',
 'ro|We’ll sit here until one of us changes our mind.',
 'inez|Better get a second chair, then. Turn that picture over. Gabriel wrote something.',
 'ro|Evelyn Marr. The Architect.'
]
const jobNumber=s=>s.side>=0?'Crew job '+num(s.side+1):'Mission '+num(s.next+1)
function difficultyScreen(current,starting,slot){
 const rows=Object.entries(storyLevels).map(([id,level],i)=>{
   const active=current===id
   const bars=[0,1,2,3].map(j=>`<i class="${j<=i?'on':''}" style="height:${34+j*22}%"></i>`).join('')
   return `<button class="levelRow ${active?'current':''}" data-act="fm-difficulty-${id}">
     <span class="levelName"><span class="levelBars" aria-hidden="true">${bars}</span>
     ${level.label}${active?'<small>'+(starting?'Default':'Current')+'</small>':''}</span>
     <span>${id==='insane'?'<span class="lethal">2 light hits<br>1 heavy hit</span>':Math.round(level.damage*100)+'%'}</span><span>${Math.round(level.health*100)}%</span>
     <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
   </button>`
 }).join('')
 return `<section class="casepage levelSelect">
   <header>${key('Story',slot)}<button class="back" data-act="fm-level-back"><kbd>Esc</kbd> Back</button></header>
   <h2>Difficulty</h2>
   <div class="levelColumns"><span>${starting?'Start story':'Change difficulty'}</span><span>Enemy damage</span><span>Enemy health</span></div>
   ${rows}
   <p>${starting?'Change difficulty anytime from the pause menu.':'Changes apply immediately. Mission progress is preserved.'}</p>
 </section>`
}
const answers=s=>Object.entries(s.answers).map(([index,pick])=>`<li>${missions[index].question[pick+1]}</li>`).join('')
const hint=s=>`<div class="caseFoot"><span>${num(s.next)} / 12 &nbsp; HEISTS</span><span>${s.tapes.length} / 12 &nbsp; INTEL</span><span>${s.favors.length} / 3 &nbsp; JOBS</span></div>`
export function director(env){
 const {settings,save,sound,screen,store,show,install,leave}=env
 let reel=[],pos=0,after=null,branch=null,section='',shot=null,source=''
 let difficultyFrom='',deliveries=[],startInShop=false
 let targetSlot=save.activeSlot,pending=null
 const state=()=>save.campaign
 // Use a short reveal on location changes, never between individual lines.
 function revealRoom(){
   const shade=document.createElement('div')
   shade.style.cssText='position:fixed;inset:0;z-index:31;background:#020309;pointer-events:none'
   document.body.append(shade)
   const fade=shade.animate([{opacity:1},{opacity:0}],{duration:460,easing:'ease-out'})
   fade.onfinish=fade.oncancel=()=>shade.remove()
 }
 function load(){
   const s=state()
   install(campaignGame(s,settings))
   revealRoom()
 }
 function menu(name){
   section=name
   show('frequency')
 }
 function talk(lines,callback,options=null){
   reel=lines;pos=0;after=callback;branch=options
   menu('talk')
 }
 function film(done,ending=false){
   show('cinema')
   const holder=document.createElement('div')
   holder.id='cinemaRoot';document.body.append(holder)
   const play=ending?playEnding:playIntro
   play({renderer:env.view().r,container:holder,sound,quality:settings.quality,save:state(),onDone(){
     holder.remove()
     done()
     if(ending||env.mode()==='title')revealRoom()
   }})
 }
 function proceed(){
   const s=state()
   // Older saves can still point to the retired waterfront encounter.
   if(s.scene==='prologue'){s.scene='base';s.arrived=false;store()}
   if(s.scene==='intro'){
     film(()=>{
       s.scene='base';s.arrived=false;store()
       load();welcome()
     })
     return
   }
   load()
   if(s.scene==='private')confront()
   else if(s.scene==='report')report()
   else if(s.scene==='finale')menu('finale')
   else if(s.scene==='credits')menu('credits')
   else if(!s.arrived&&s.scene==='base')welcome()
 }
 function welcome(){
    talk(opening,()=>{state().arrived=true;store();show('play')})
 }
 function start(i=save.activeSlot){
   if(!slots.includes(i))return false
   targetSlot=i
   const campaign=campaignAt(save,i)
   if(!campaign){chooseLevel(env.mode());return true}
   if(!changeSlot(save,settings,store,i,campaign))return false
   proceed()
   return true
 }
 function savesAction(k){
   if(k==='saves-back'){
     const old=pending
     pending=null
     show(old?'saves':'title')
     const key=old?(old.erase?'delete-':'restart-')+old.i:'saves'
     screen.querySelector('[data-act="fm-'+key+'"]')?.focus()
     return
   }
   if(pending){
     if(k!=='saves-confirm')return
     const {i,erase}=pending
     pending=null
     if(erase){
       changeSlot(save,settings,store,i,null)
       show('saves')
     }else{
       targetSlot=i
       chooseLevel('saves')
     }
     return
   }
   const match=/^(open|restart|delete)-([0-2])$/.exec(k)
   if(!match)return
   const i=Number(match[2])
   if(match[1]==='open'){start(i);return}
   if(!campaignAt(save,i))return
   pending={i,erase:match[1]==='delete'}
   show('saves')
   screen.querySelector('.saveConfirm .frequencyBtn').focus()
 }
 function chooseLevel(from){
   difficultyFrom=from
   show('difficulty')
 }
 function backFromLevel(){
   if(difficultyFrom==='coop')env.lobby()
   else show(difficultyFrom)
 }
 function pickLevel(id){
   if(!isStoryLevel(id))return
   if(difficultyFrom==='pause'||difficultyFrom==='down'){
     settings.storyDifficulty=id
     setStoryLevel(env.game(),id)
     store();backFromLevel()
   }else{
     if(changeSlot(save,settings,store,targetSlot,newCampaign(id)))proceed()
   }
 }
 function briefing(side){
   const s=state()
   const m=side>=0?favors[side]:missions[s.next]
   if(!m||side>=0&&(s.next<m.at||s.favors.includes(side)))return
   const step=side<0?s.prep||0:0
   const route=routeFor(s,side),leg=route[step]
   const lines=step===0?m.scenes.slice():step===2?m.briefing.slice():m.bridge.slice()
   if(s.next===6&&side===-1&&step===0&&s.answers[5]===1)lines.unshift('aaron|I signed the watch out this morning. I think I know who delivered it.')
   if(s.next===10&&side===-1&&step===0&&s.answers[9]===1)lines.push('harry|Caldwell’s found us a ferry. I gather the captain read my affidavit.')
   const launch=()=>{s.scene='job';s.side=side;s.leg=step;store();load()}
   if(step===2){
     launch()
     env.game().story.messageTime=0
     talk(lines,()=>show('play'))
   }else talk(lines,launch)
 }
 function won(g){
   const s=state()
   s.score=g.score;s.gun=g.hero.gun
   if(g.story.prologue){
     s.scene='base';store();load();welcome();return
   }
   if(s.side<0&&g.story.m.approach){
     const asset=g.story.m.asset
     s.prep=s.leg+1
     delete s.leg
     s.scene='base';store();load()
     radio(env.game(),'air|'+asset+' secured. '+(s.prep===2?'Heist ready.':'Second setup available.')+' Open Dispatch [J].')
     return
   }
   if(g.story.chief){
     delete s.leg
     s.scene='private';store();load();confront()
     return
   }
   depart()
 }
 function confront(){
   const room=env.game().story.room
   talk(room.lines,()=>{
     if(room.spare)depart()
     else closeScene(room.id,depart)
   })
 }
 function closeScene(id,done){
   const g=env.game()
   after=done
   g.story.beat={...dialogueBeat(['ro|',id+'|'],0,g.time),coda:true}
   const beat=g.story.beat
   screen.innerHTML='<div class="lastCut"></div>'
   if(id!=='sinclair')return
   const cut=screen.firstElementChild
   cut.innerHTML='<div class="triggerCue" hidden><strong>PULL THE TRIGGER</strong><span><i></i>Left click</span></div>'
   cut.addEventListener('pointerdown',e=>{
     if(e.button!==0||!e.isPrimary||env.mode()!=='frequency'||env.game()!==g||
        shot?.beat!==beat||!shot.waiting||beat.release!=null)return
     e.preventDefault()
     beat.release=g.time-beat.start
     cut.classList.remove('armed')
     cut.firstElementChild.hidden=true
   })
 }
 function depart(){
   const s=state()
   if(advanceRoute(s)){
     s.scene='job';store();load();return
   }
   delete s.leg
   s.scene='report'
   store()
   load()
   report()
 }
 function report(){
   const s=state(),m=current(s)
   const finish=choice=>{
     complete(s,choice);store()
     sound.selectBuff('rare',1)
     if(s.scene==='finale'){load();menu('finale')}
     else{
       load()
       radio(env.game(),m.gun?'air|The Perch   /   '+arsenal[m.gun].name+' is ready in your locker.':m.giver+'|'+m.thanks)
     }
   }
   talk(m.report,finish,m.question)
 }
 function finale(which){
   const s=state(),end=finales(s)[which]
   if(!end)return
   const reveal=()=>talk(revelation,()=>{
     s.ending=which;s.scene='credits';store()
     film(()=>menu('credits'),true)
   })
   talk([end[2]],()=>which===0?closeScene('gabriel',reveal):reveal())
 }
 function chat(person){
   const s=state()
   if(!residentNames(s).includes(person))return
   const n=Math.min(2,Math.floor(s.next/4))
   const id=person+n
   let aside=asides[person][n]
   if(person==='june'&&s.next>=6&&s.next<8)aside='I keep buying a second coffee. Jamie liked his so sweet the spoon stood up in it.'
   if(person==='kit'&&s.answers[5]===1)aside='Caldwell asked for a picture of Jamie. I only had one where he’s laughing. He said that was perfect.'
   if(person==='ox'&&s.answers[0]===1)aside='The clerk sent a card. Didn’t put a return address on it. Smart.'
   const side=favors.findIndex((m,i)=>m.giver===person&&s.next>=m.at&&!s.favors.includes(i))
   const lines=[person+'|'+aside]
   if(side>=0)lines.push(person+'|'+favors[side].request)
   talk(lines,()=>{s.spoken[id]=true;store();show('play')})
 }
 function request(k){
   startInShop=k==='store'&&env.game().story.hub
   if(startInShop)k='locker'
   if(k==='locker'||k==='record'||k==='board'){
     source=['pause','down'].includes(env.mode())?env.mode():'play'
     if(k==='locker'){
       const s=state()
       deliveries=env.game().story.hub?s.newGuns??[]:[]
       if(deliveries.length&&!startInShop){s.newGuns=[];store()}
     }
     menu(k)
   }
   else chat(k)
 }
 function action(k){
   const s=state()
   if(env.mode()==='saves'){savesAction(k);return}
   if(k==='saves'&&env.mode()==='title'){pending=null;show('saves');return}
   if(env.mode()==='difficulty'){
     if(k==='level-back')backFromLevel()
     else if(k.startsWith('difficulty-'))pickLevel(k.slice(11))
     return
   }
   if(k==='level'){chooseLevel(env.mode());return}
   if(k==='replay'&&env.mode()==='title'){film(()=>show('title'));return}
   if(k==='go'){show('play');return}
   if(k==='next'&&env.game()?.story?.beat?.coda)return
   if(k==='next'&&section==='talk'){
     if(pos+1<reel.length){pos++;menu('talk')}
     else if(!branch){const done=after;after=null;done?.()}
   }else if(k.startsWith('choice')&&branch){
     const pick=Number(k.at(-1))
     const answer=branch[3+pick],done=after
     talk([answer],()=>done(pick))
   }else if(k==='main')briefing(-1)
   else if(k.startsWith('side'))briefing(+k.slice(4))
   else if(k==='return')show(source)
   else if(k==='record'||k==='locker'||k==='board')request(k)
   else if(section==='locker'&&env.mode()==='frequency'){
     editLocker(screen,k,env.game(),store,deliveries,sound)
     // Visiting the shop alone doesn't acknowledge free deliveries.
     if(s.newGuns?.length&&screen.querySelector('.lockerNew')){s.newGuns=[];store()}
   }else if(k==='retry'){load()}
   else if(k==='abandon'){
     if(s.scene==='prologue')return
     delete s.leg
     s.scene='base';s.side=-1;store();load()
   }else if(k.startsWith('final-'))finale(Number(k.slice(6)))
   else if(k==='ending'&&s.scene==='credits')film(()=>menu('credits'),true)
   else if(k==='new'){leave();pending=null;show('saves')}
   else if(k==='leave')leave()
 }
 function keypress(k){
   const g=env.game()
   if(env.mode()==='saves'){
     if(k==='Escape'){savesAction('saves-back');return true}
     return false
   }
   if(env.mode()==='difficulty'){
     if(k==='Tab')return false
     const rows=[...screen.querySelectorAll('.levelRow')]
     const active=screen.contains(document.activeElement)?document.activeElement:screen.querySelector('.current')
     if(k==='Escape')backFromLevel()
     else if(k==='Enter'||k==='Space')active?.click()
     else if(/^Digit[1-4]$/.test(k))rows[Number(k.at(-1))-1].click()
     else if(k==='ArrowUp'||k==='ArrowDown'){
       rows[(rows.indexOf(active)+(k==='ArrowUp'?3:1))%4].focus()
     }
     return true
   }
   if(env.mode()==='play'&&g.story.hub&&['KeyJ','KeyI','KeyB','Tab'].includes(k)){
     sound.click();request({KeyJ:'board',KeyI:'locker',KeyB:'store',Tab:'record'}[k])
     return true
   }
   if(env.mode()!=='frequency')return false
   if(g.story?.beat?.coda)return true
   if(k==='Escape'&&['board','record','locker'].includes(section))action('return')
   else if(section==='talk'){
     if(branch&&pos===reel.length-1){
       if(k==='Digit1'||k==='Digit2')action('choice'+(Number(k.at(-1))-1))
     }else if(['KeyE','Enter','Space'].includes(k)){sound.click();action('next')}
   }else if(section==='locker'){
     if(k==='KeyI')action(screen.querySelector('.shopping')?'collection':'return')
     else if(k==='KeyB'&&g.story.hub)action(screen.querySelector('.shopping')?'return':'shop-open')
     else if(/^Digit[1-3]$/.test(k))screen.querySelectorAll('.lockerSlot')[Number(k.at(-1))-1]?.click()
     else if(k==='Tab'||k==='Space'||k==='Enter')return false
   }else if(k==='Enter')screen.querySelector('.primary')?.click()
   else if(section==='board'&&k==='KeyJ')action('return')
   else if(section==='record'&&k==='Tab')action('return')
   return true
 }
 function paint(mode,g){
   if(mode==='saves'){
     document.body.className=screen.className=mode
     screen.innerHTML=saveMenu(save,pending)
     return true
   }
   if(mode==='difficulty'){
     document.body.className=screen.className=mode
     const starting=difficultyFrom!=='pause'&&difficultyFrom!=='down'
     const i=starting?targetSlot:save.activeSlot
     screen.innerHTML=difficultyScreen(campaignAt(save,i)?.difficulty??settings.storyDifficulty,starting,slotName(i))
     return true
   }
   if(!g.story)return false
   if(mode!=='frequency'&&mode!=='pause'&&mode!=='down')return false
   const s=state(),m=current(s),q=g.story
   document.body.className=mode
   screen.className=mode
   const page=(heading,main,sub='The Perch')=>`<section class="casepage"><header>${key('HALE INTL',sub)}<button data-act="fm-return" class="back"><kbd>Esc</kbd> Back</button></header><h2>${heading}</h2>${main}${hint(s)}</section>`
   if(mode==='down'){
     screen.innerHTML=defeat(g,save)
     return true
   }
   if(mode==='pause'){
     screen.innerHTML=`<section class="casepage narrow">${key('Black Tie',q.hub?'Home base':q.prologue?'Prologue':jobNumber(s))}
       <h2>Paused</h2>
       <p>${q.hub?'The Perch · Open Dispatch to plan the next operation.':q.ride?'Stay with Jonathan. Steer with WASD, fire with LMB and ram with Space.':q.m.brief}</p>
       <nav>${button('Resume','go',true)+button('Locker','locker')}
       ${button('Difficulty &nbsp; · &nbsp; '+storyLevels[s.difficulty].label,'level')}
       ${q.prologue?'':!q.hub?button('Return to The Perch','abandon'):button('Dispatch','board')}
       ${button('Evidence','record')}<button class="frequencyBtn" data-act="settings">Settings <span>↗</span></button>${button('Main menu','leave')}</nav>${hint(s)}</section>`
     return true
   }
   screen.classList.add(section)
   if(section==='talk'){
     const [id,line]=reel[pos].split('|'),[name,role,color]=crew[id]
     const deciding=branch&&pos===reel.length-1
     q.beat=dialogueBeat(reel,pos,g.time,!!deciding)
     screen.classList.toggle('deciding',!!deciding)
     const time=s.scene==='finale'?'06:00':s.scene==='report'&&s.side<0?({0:'22:18',5:'22:43'})[s.next]??m?.time:m?.time
     screen.innerHTML=`<div class="filmTag">${key(q.hub&&!q.private?'The Perch':g.map.venueName,time||'HALE INTL')}</div>
       <section class="talkbar" style="--voice:${color}">
       <div class="voiceline"><b>${name}</b><small>${role}</small></div>
       <div class="words">${line}</div>
       <footer><div class="beat">${num(pos+1)} / ${num(reel.length)} <i style="--fill:${100*(pos+1)/reel.length}%"></i></div>
       </footer></section>`
     const footer=screen.querySelector('footer')
     if(deciding)footer.insertAdjacentHTML('beforebegin','<p>'+branch[0]+'</p><div class="either">'+[0,1].map(i=>button((i+1)+'  ·  '+branch[i+1]+'<small>'+consequences[s.next][i]+'</small>','choice'+i)).join('')+'</div>')
     else footer.insertAdjacentHTML('beforeend','<button data-act="fm-next"><kbd>E</kbd> '+(pos===reel.length-1?'Continue':'Next')+' &nbsp; →</button>')
   }else if(section==='board'){
     screen.innerHTML=dispatch(s)
   }else if(section==='locker'){
     renderLocker(screen,g,deliveries,startInShop?'open':null)
   }else if(section==='record'){
     screen.innerHTML=page('Evidence',`<div class="casegrid"><div class="files">
       ${s.next?'':'<p>My father represented the pensioners. Someone changed his bank records to make him look like the thief. Sinclair signed the change.</p>'}
       ${missions.slice(0,s.next).map((job,i)=>'<article><small>'+num(i+1)+' / '+job.name+'</small><p>'+job.clue+'</p>'+(s.tapes.includes(i)?'<em>Intel &nbsp; '+job.archive.split('|')[1]+'</em>':'')+'</article>').reverse().join('')}</div>
       <article><small>Decisions</small><ul>${answers(s)||'<li>No decisions yet.</li>'}</ul>
       <small>Crew jobs</small><ul>${s.favors.map(i=>'<li>'+favors[i].clue+'</li>').join('')||'<li>Check dispatch for crew jobs.</li>'}</ul><p>Recover eight case files and complete all three crew jobs to unlock a fourth ending.</p></article></div>`)
   }else if(section==='finale'){
     screen.innerHTML=`<section class="casepage narrow">${key('05:59','Virelli Global')}<h2>The final decision</h2><p>Elena has the confession. Gabriel is waiting. What happens to the man and the fund?</p>${finales(s).map(([title],i)=>button(title,'final-'+i)).join('')}${hint(s)}</section>`
   }else if(section==='credits'){
     const end=finales(s)[s.ending]
     const [speaker,words]=end[4].split('|')
     screen.innerHTML=`<section class="casepage narrow">${key('Epilogue','Black Tie')}<h2>${end[1]}</h2><p>${end[3].split('|')[1]}</p><p>“${words}” &nbsp; — ${crew[speaker][0]}</p>${hint(s)}${button('Replay ending','ending',true)}${button('Main menu','leave')}${button('Story saves','new')}</section>`
   }
   return true
 }
 function camera(g,v,dt){
   const beat=g.story?.beat
   if(!beat)shot=null
   if(!beat&&(!g.story?.hub||g.map.perch))return
   const c=v.cam,h=g.hero
   if(beat){
     if(shot?.beat!==beat)shot=stageLine(g,beat)
     shot.steady=!settings.shake
     v.shot=shot
     const actors=shot.frame(g.time,v,dt)
     if(beat.coda){
       const cut=screen.querySelector('.lastCut')
       const {kind,beats,cut:fade}=shot.insert
       if(shot.waiting&&cut?.firstElementChild?.hidden){
         cut.firstElementChild.hidden=false
         cut.classList.add('armed')
       }
       shot.played??=0
       while(shot.played<beats.length&&shot.elapsed>=beats[shot.played]){
         sound.dramaticCut(kind,shot.insert.hold!=null)
         shot.played++
       }
       if(shot.elapsed>=fade&&!shot.fired){
         shot.fired=true
         if(cut)cut.classList.add('fired')
       }
       if(shot.elapsed>=fade+.63&&env.mode()==='frequency'&&after){
         const done=after;after=null
         queueMicrotask(done)
       }
     }
     return actors
   }
   c.position.set(h.x*.68,14.25,7.55+h.z*.66)
   c.lookAt(h.x*.68,.39,h.z*.66-1.23)
   c.updateMatrixWorld()
 }
 return {start,won,request,action,paint,keypress,camera,get speaking(){return section==='talk'}}
}
