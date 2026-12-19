import {market} from './ascent-market.js'
import {ascent} from './ascent.js'
import {cooperation} from './coop.js'
import {frames} from './frame-clock.js'
import {storyParts} from './mastery.js'
import {purchase} from './economy.js'
import {layout} from './layout.js'
import {floorMap} from './floors.js'
import {buffs,newRun,migrateRun,beginLevelDraft,takeLevelBuff,rerollDraft,scrapDeckCard,finishFloor,advance} from './run.js'
import {pickDisposition} from './deck.js'
import {Game,route,arsenal,clamp} from './game.js'
import {View} from './view.js'
import {Effects} from './fx.js'
import {cast} from './actors.js'
import {Sound} from './sound.js'
import {Soundtrack} from './soundtrack.js'
import {HUD,page,syncResolution} from './ui.js'
import {openMultiplayer} from './pvp.js'
import {createInputState} from './input-state.js'
import {operators} from './ascent-data.js'
import {createCheatMenu} from './cheat-menu.js'
const key='nightdebt.nyc.v1'
const canvas=document.getElementById('city'),screen=document.getElementById('screen')
const playSurface=document.getElementById('gameInput')
function fallback(){
 screen.innerHTML='<section><h2>Scene unavailable</h2><p>Gunmetal Grey needs WebGL 2. Check hardware acceleration and reload to return to the menu.</p><button class="entry hot" data-act="reload">Reload</button></section>'
 screen.className='error'
}
const settings={volume:1,sfx:1,music:1,blood:true,shake:true,quality:2,resolution:-1,shadows:-1,reflections:-1,easy:false,fpsCap:244,displayRevision:1,audioRevision:1,showFps:false,reduceMotion:false}
const save={run:null,bestFloor:0,bestScore:0,guns:[0],active:false,unlocked:0,at:0,equipped:0,score:0,longest:0}
try{
 const record=JSON.parse(localStorage.getItem(key))
 if(record&&record.save?.guns?.includes(0)&&route.includes(record.save.at)){
   Object.assign(save,record.save);Object.assign(settings,record.settings)
   if(!record.settings?.displayRevision&&[0,60].includes(settings.fpsCap))settings.fpsCap=244
   if(!record.settings?.audioRevision&&settings.music===.75)settings.music=1
   settings.audioRevision=1
   if(settings.cheap&&record.settings.quality==null)settings.quality=1
   delete settings.cheap
   save.guns=save.guns.filter(k=>Number.isInteger(k)&&k<6&&arsenal[k])
   save.run=migrateRun(save.run)
   if(!save.guns.includes(save.equipped))save.equipped=0
 }
}catch{}
let stale=false
window.addEventListener('storage',e=>{
 if(e.storageArea===localStorage&&(e.key===key||e.key===null))stale=true
})
function store(){
 try{
   if(!stale){
     localStorage.setItem(key,JSON.stringify({save,settings}))
     return true
   }
 }catch{}
 if(!document.getElementById('saveWarning')){
   const note=document.createElement('div')
   note.id='saveWarning';note.className='crewLoss';note.setAttribute('role','alert')
   note.textContent=stale?'Another tab changed your save. Reload before playing.':'Could not save. Check browser storage.'
   document.body.append(note)
   setTimeout(()=>note.remove(),5500)
 }
 return false
}
const counter=document.getElementById('fpsCounter')
frames.configure(settings.fpsCap)
settings.fpsCap=frames.cap
counter.hidden=settings.showFps!==true
frames.onSample=fps=>{
 const label=fps+' FPS'
 if(counter.textContent!==label)counter.textContent=label
}
function syncFullscreen(message=''){
 const active=!!document.fullscreenElement
 const toggle=document.getElementById('fullscreen')
 const shortcut=screen.querySelector('[data-act="full"]')
 const available=!!document.documentElement.requestFullscreen&&document.fullscreenEnabled!==false
 if(shortcut){
   shortcut.disabled=!available
   shortcut.setAttribute('aria-pressed',String(active))
 }
 if(!toggle)return
 toggle.checked=active
 toggle.disabled=!available
 const note=document.getElementById('fullNote')
 note.textContent=available?message:'Fullscreen is unavailable in this browser.'
 note.hidden=!note.textContent
}
async function toggleFullscreen(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
   syncFullscreen()
 }catch{syncFullscreen('Fullscreen was blocked. Open the game in its own tab and try again.')}
}
document.addEventListener('fullscreenchange',()=>syncFullscreen())
const u={mx:0,my:0,x:0,z:0,ax:0,az:0,fire:false,focus:false}
const input=createInputState()
let intro=0,choosing=false
// Draft cards ignore picks for one second after they are shown, so a click mid-fight can't land on an unseen card.
let draftReadyAt=0
let g,v,fx,figures,hud,mode='boot',back='title',deckReturn='play',last=0,finish=0,dirty=true,locked=false,devHold=false
const sound=new Sound()
const exclusive=()=>mode==='multiplayer'
const leave=()=>{co.close();back='title';create(0,true)}
const co=cooperation({
 screen,sound,settings,release,empty,leave,game:()=>g,view:()=>v,startRun:()=>climb.start(),save,
 mode:name=>{if(name){mode=name;last=0}return mode},
 reset:()=>{sound.update(g,0,false,settings.volume,settings.music,settings.sfx)},
 stage:game=>{
   g=game;intro=0;v.zoom=1;v.opening=0
   fx.reset();v.load(g);hud.start(g);last=0
 },
 draw:(game,dt,live)=>{
   const elapsed=live?dt*(game.slow?.32:1):0
   v.frame(game,dt,u.mx,u.my,false)
   render(elapsed)
   if(live)hud.draw(game,v,u)
   sound.update(game,dt,live,settings.volume,settings.music,settings.sfx)
 }
})
const climb=ascent({screen,game:()=>g,mode:()=>mode,save,show,enterRun,co})
const cheatMenu=createCheatMenu({
 getGame:()=>g,
 getMode:()=>mode,
 enterRun:run=>{
   enterRun(run)
   intro=0
   document.body.classList.remove('arrival')
   if(g&&v&&hud){v.frame(g,0,0,0,false,true);render(0);hud.draw(g,v,u)}
   dirty=true
 },
 show,
 store,
 syncHud:()=>{
   if(g&&hud){hud.start(g);if(v)hud.draw(g,v,u)}
   dirty=true
 },
 startTestRun:role=>{
   const op=operators.find(o=>o.role===role&&o.level<=1)||operators.find(o=>o.role===role)||operators[0]
   climb.start({operator:op.id,route:0,mode:'casual',direct:true}).then(()=>{
     intro=0
     document.body.classList.remove('arrival')
     cheatMenu.open()
   })
 },
 onOpenChange:isOpen=>{
   release()
   if(isOpen){
     sound.update(g,0,false,settings.volume,settings.music,settings.sfx)
   }else{
     last=0
     if(mode==='play')playSurface.focus({preventScroll:true})
   }
   dirty=true
 }
})
function wake(){
 sound.enable()
 if(!sound.ctx)return
 sound.soundtrack??=new Soundtrack(sound.ctx,sound.music,sound.storyMusic)
 sound.soundtrack.unlock()
}
function unlockMenu(){
 if(!g?.hero.title||exclusive())return
 wake()
 sound.update(g,0,false,settings.volume,settings.music,settings.sfx)
}
window.addEventListener('pointerdown',unlockMenu)
window.addEventListener('keydown',unlockMenu)
function empty(){u.dash=u.reload=u.take=u.stim=u.tap=u.abilityTap=false;u.cycle=0;u.slot=null}
// Never wipe physically held movement keys across modal/draft transitions.
function release(){empty();u.fire=false;u.focus=false;u.x=0;u.z=0;u.sprint=u.guard=false}
function render(dt){
 if(g.run)for(const h of g.party||[g.hero])h.visualParts=storyParts(h.gun,g.run.fittings?.[h.gun])
 const title=!!g.hero.title
 const actors=(title?[g.hero]:g.actors.filter(p=>Math.abs(p.z-g.hero.z)<17||p.kind==='hero'))
 const localFocus=!!(g.party&&g.run&&g.hero.boost)
 const ambient=localFocus?dt*.32:dt
 figures.draw(actors,dt,g.time,settings.blood,g.map,null,localFocus)
 fx.draw(g,ambient,settings,title);v.render(g,ambient)
}
function show(name){
 release()
 mode=name
 if(mode==='ascent')climb.draw()
 else page(mode,g,save,settings,back==='pause')
 if(mode==='draft')draftReadyAt=performance.now()+1000
 if(mode==='draft'&&g.levelDraft){
   sound.levelUp()
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
     screen.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'})
 }
 if(mode==='settings')syncResolution(v,settings)
 if(mode==='settings'||mode==='title')syncFullscreen()
 if(mode==='settings')counter.textContent='— FPS'
 screen.scrollTop=0;last=0;dirty=true
 if(mode==='play')playSurface.focus({preventScroll:true})
 if(mode!=='play'&&mode!=='fall')sound.update(g,0,false,settings.volume,settings.music,settings.sfx)
}
function create(level,title=false,throughDoor=false,run=null){
 const map=run?floorMap(run):!g?.run&&g?.level===level?g.map:v.queued?.map.level===level?v.queued.map:layout(level)
 g=new Game(map,{...save,run,easy:settings.easy,blood:settings.blood})
 if(run?.mode==='crew')co.hostStage(g)
 intro=title||throughDoor?0:1.36
 v.opening=0;v.zoom=1
 if(title){g.hero.title=true;g.hero.yaw=2.18}
 fx.reset();v.load(g);hud.start(g)
 finish=0
 if(!throughDoor)u.mx=u.my=0
 v.frame(g,0,u.mx,u.my,title,true)
 if(throughDoor){
   // Keep held movement, aim, mouse buttons and the music clock alive.
   last=0
   render(0)
   hud.draw(g,v,u)
   sound.update(g,0,true,settings.volume,settings.music,settings.sfx)
 }else if(run?.offers){
   // A saved choice cannot be rerolled or harvested by reloading the page.
   Object.assign(g,run.clear)
   for(const p of g.foes){p.dead=true;p.age=2}
   intro=0
   show(run.shop?'shop':'draft')
 }else show(title?'title':'play')
}
function record(){
 const target=g.run||save
 target.equipped=g.hero.gun
 target.guns=g.guns.slice()
 store()
}
function best(){
 save.bestFloor=Math.max(save.bestFloor,g.run.floor)
 save.bestScore=Math.max(save.bestScore,g.score)
}
function enterRun(run){
 save.run=run
 create(run.level,false,false,run)
 best()
 store()
}
function chooseUpgrade(slot,replaceId=null){
 if(mode!=='draft'||!g.run||choosing)return
 const id=g.run.offers?.[slot]
 if(!id||!buffs[id])return
 const disp=pickDisposition(g.run,id,buffs)
 if(disp.needsSwap&&!replaceId){
   g.pendingSwapSlot=slot
   sound.click()
   show('draft')
   return
 }
 g.pendingSwapSlot=null
 const level=!!g.levelDraft,run=level?g.run:advance(g.run,slot,replaceId)
 if(!run)return
 choosing=true
 sound.selectBuff(buffs[id].rarity,slot)
 const card=screen.querySelector('[data-act="buff-'+slot+'"]')
 card?.classList.add('chosen')
 const stop=!level&&g.run.floor%5===0
 if(!level){
   save.run=stop?Object.assign(g.run,{shop:true,selected:slot,selectedReplace:replaceId||null}):run
   store()
 }
 setTimeout(()=>{
   choosing=false
   if(level){
     takeLevelBuff(g,slot,replaceId)
     if(buffs[id].modifier)hud.start(g)
     if(beginLevelDraft(g))return show('draft')
     if(g.finish==='won')return next()
     show('play')
     if(document.hidden||!document.hasFocus())pause()
     return
   }
   if(stop){show('shop');return}
   enterRun(run)
   if(document.hidden||!document.hasFocus())pause()
 },matchMedia('(prefers-reduced-motion: reduce)').matches?0:210)
}
function next(){
 if(!g.run)return
 best()
 climb.report(g,true)
 save.run=finishFloor(g)
 store()
 show('draft')
}
function action(a){
 if(a==='reload'){location.reload();return}
 if(!g||locked||exclusive()||!a)return
 wake()
 if(a.startsWith('asc-')&&mode==='ascent'){sound.click();climb.action(a.slice(4));return}
 if(a.startsWith('crew-')){sound.click();co.action(a);return}
 if(mode==='coop'||mode==='guest')return
 if(a==='multiplayer'){
   release();mode='multiplayer'
   openMultiplayer({v,fx,figures,sound,settings,exit:leave})
   return
 }
 if((a.startsWith('buff-')||a.startsWith('swap-pick-'))&&performance.now()<draftReadyAt)return
 if(a.startsWith('buff-')){chooseUpgrade(Number(a.slice(5)));return}
 if(a==='draft-reroll'&&mode==='draft'&&!choosing){
   g.pendingSwapSlot=null
   if(rerollDraft(g)){
     sound.click()
     if(!g.levelDraft){save.run=g.run;store()}
     show('draft')
   }
   return
 }
 if(a==='draft-skip'&&mode==='draft'&&!choosing){
   g.pendingSwapSlot=null
   sound.click()
   if(g.levelDraft){
     g.run={...g.run,offers:null,draftRerolls:0}
     g.rewardLevel=g.levelDraft
     g.levelDraft=0
     if(beginLevelDraft(g))return show('draft')
     if(g.finish==='won')return next()
     show('play')
     if(document.hidden||!document.hasFocus())pause()
     return
   }
   if(g.run.floor%5===0){
     g.run={...g.run,shop:true,selected:0,selectedReplace:null,draftSkipped:true,draftRerolls:0}
     save.run=g.run
     store()
     show('shop')
     return
   }
   const run=advance(g.run,null)
   if(run)enterRun(run)
   if(document.hidden||!document.hasFocus())pause()
   return
 }
 if(a==='swap-cancel'&&mode==='draft'){
   g.pendingSwapSlot=null;sound.click();show('draft');return
 }
 if(a.startsWith('swap-pick-')&&mode==='draft'){
   const slot=g.pendingSwapSlot
   if(slot!=null)chooseUpgrade(slot,a.slice(10))
   return
 }
 if(a==='deck-open'&&g.run&&!choosing){
   if(mode!=='deck')deckReturn=mode
   g._confirmScrapId=null
   sound.click()
   show('deck')
   return
 }
 if(a==='deck-close'&&mode==='deck'){
   g._confirmScrapId=null
   sound.click()
   show(deckReturn)
   return
 }
 if(a.startsWith('deck-scrap-confirm-')&&mode==='deck'){
   const id=a.slice(19)
   const refunded=scrapDeckCard(g,id)
   g._confirmScrapId=null
   if(refunded){
     sound.purchase()
     if(!g.levelDraft&&g.run){save.run=g.run;store()}
     if(hud&&v)hud.start(g)
     show('deck')
   }
   return
 }
 if(a.startsWith('deck-scrap-')&&mode==='deck'){
   g._confirmScrapId=a.slice(11)
   sound.click()
   show('deck')
   return
 }
 if(mode==='shop'&&a.startsWith('buy-')){
   if(!(a.startsWith('buy-mod-')?market(g,a.slice(8)):purchase(g,a.slice(4))))return
   store()
   sound.purchase()
   const top=screen.scrollTop,list=screen.querySelector('.shopShelf')?.scrollTop
   page('shop',g,save,settings,false)
   screen.scrollTop=top
   const shelf=screen.querySelector('.shopShelf')
   if(shelf)shelf.scrollTop=list||0
   screen.querySelector('[data-act="'+a+'"]')?.focus({preventScroll:true})
   return
 }
 sound.click()
 if(mode==='shop'&&g.workshop==='route'&&/^path-[012]$/.test(a)){
   g.run.route=Number(a.at(-1));enterRun(advance(g.run,g.run.draftSkipped?null:g.run.selected,g.run.selectedReplace));return
 }
 if(a==='leave-shop'&&mode==='shop'){
   if(g.run.floor%5===0){g.workshop='route';show('shop');return}
   enterRun(advance(g.run,g.run.draftSkipped?null:g.run.selected,g.run.selectedReplace))
 }else if(a==='full'){
   toggleFullscreen()
 }else if(a==='endless'){
   if(!g.hero.title)leave()
   climb.open('Hub')
 }else if(a==='rankings'||a==='contracts'||a==='profile'){
   if(!g.hero.title)leave()
   climb.open(a[0].toUpperCase()+a.slice(1))
 }else if(a==='confirm-endless'&&mode==='replace')enterRun(newRun())
 else if(a==='resume-run'&&save.run)enterRun(save.run)
 else if(a==='home')leave()
 else if(a==='back')show(back)
 else if(a==='resume')show('play')
 else if(a.startsWith('gun-')){
   const k=Number(a.slice(4))
   if((g.run?g.guns:save.guns).includes(k)){
     if(back==='pause'){g.equip(k);record()}
     else{save.equipped=k;store()}
     show('arsenal')
   }
 }else if(['arsenal','settings','controls','run-review'].includes(a)){back=mode;show(a)}
}
function previewUpgrade(e){
 if(mode!=='draft'||choosing)return
 const card=e.target.closest('[data-act^="buff-"]')
 if(!card||card.contains(e.relatedTarget))return
 const slot=Number(card.dataset.act.slice(5))
 sound.hoverBuff(buffs[g.run.offers[slot]].rarity,slot)
}
screen.addEventListener('pointerover',previewUpgrade)
screen.addEventListener('focusin',previewUpgrade)
// Tactile 3D collector-card tilt + specular foil tracking on Draft cards
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
screen.addEventListener('pointermove',e=>{
 if(mode!=='draft'||choosing||reducedMotion.matches)return
 const card=e.target.closest('.perk')
 if(!card)return
 const rect=card.getBoundingClientRect()
 const px=(e.clientX-rect.left)/Math.max(1,rect.width)
 const py=(e.clientY-rect.top)/Math.max(1,rect.height)
 card.style.setProperty('--rx',((.5-py)*7).toFixed(2)+'deg')
 card.style.setProperty('--ry',((px-.5)*7).toFixed(2)+'deg')
 card.style.setProperty('--mx',(px*100).toFixed(1)+'%')
 card.style.setProperty('--my',(py*100).toFixed(1)+'%')
})
screen.addEventListener('pointerout',e=>{
 const card=e.target.closest('.perk')
 if(!card||card.contains(e.relatedTarget))return
 card.style.setProperty('--rx','0deg')
 card.style.setProperty('--ry','0deg')
})
screen.addEventListener('click',e=>{const button=e.target.closest('button');if(button)action(button.dataset.act)})
screen.addEventListener('input',e=>{
 const {type,dataset,value,checked}=e.target,k=dataset.key
 if(e.target.id==='fullscreen'){toggleFullscreen();return}
 if(!k)return
 if(k==='fpsCap'||k==='showFps'){
   if(k==='fpsCap'){frames.configure(Number(value));settings.fpsCap=frames.cap}
   else{settings.showFps=checked;counter.hidden=!checked}
   store();return
 }
 settings[k]=type==='checkbox'?checked:type==='select-one'?Number(value):Number(value)/100
 if(type==='range'){
   e.target.style.setProperty('--amount',value+'%')
   e.target.nextElementSibling.value=value+'%'
 }
 g.blood=settings.blood;g.easy=false
 if(k==='quality'){
   for(const option of ['resolution','shadows','reflections']){
     settings[option]=-1
     screen.querySelector('[data-key="'+option+'"]').value='-1'
   }
 }
 if(type==='select-one')v.configure(settings)
 if(k==='reduceMotion'){v.calm=checked;document.documentElement.classList.toggle('calm',checked)}
 dirty=true;sound.update(g,0,false,settings.volume,settings.music,settings.sfx);store()
})
// Button chords can end on a different layer when a draft interrupts play.
// Suppress native image dragging and menu gestures across that boundary.
let combatPress=false
const editable=e=>e.target?.closest?.('input,textarea,select,[contenteditable=true]')
for(const kind of ['contextmenu','dragstart','selectstart','auxclick','drop','dragover']){
 window.addEventListener(kind,e=>{
   if(cheatMenu.isOpen()||e.target?.closest?.('#cheatOverlay'))return
   if(combatPress||!editable(e))e.preventDefault()
 },{capture:true,passive:false})
}
window.addEventListener('mousedown',e=>{
 if(cheatMenu.isOpen()||e.target?.closest?.('#cheatOverlay'))return
 if(mode==='play'||co.live||combatPress){
   combatPress=true
   e.preventDefault()
 }
},true)
window.addEventListener('mouseup',e=>{if(!e.buttons)combatPress=false},true)
for(const event of ['pointercancel','blur'])window.addEventListener(event,()=>{combatPress=false})
playSurface.addEventListener('pointerdown',e=>{
 // Cancelling pointerdown would suppress mouse buttons pressed together.
 // Keep the pointer here until the last button is up, even across the HUD.
 if(cheatMenu.isOpen())return
 if(e.isPrimary&&e.isTrusted&&!playSurface.hasPointerCapture(e.pointerId)){
   playSurface.setPointerCapture(e.pointerId)
 }
})
function aimAtMouse(e){u.mx=2*e.clientX/innerWidth-1;u.my=1-2*e.clientY/innerHeight}
window.addEventListener('pointermove',aimAtMouse)
// Mouse events report every button transition. Pointer down/up only
// report the first press and final release when buttons overlap.
playSurface.addEventListener('mousedown',e=>{
 if(cheatMenu.isOpen())return
 e.preventDefault()
 if(mode!=='play'&&!co.live)return
 aimAtMouse(e)
 if(e.button===0)u.fire=u.tap=true
 if(e.button===2)u.focus=u.abilityTap=true
})
window.addEventListener('mouseup',e=>{if(e.button===0)u.fire=false;if(e.button===2)u.focus=false})
window.addEventListener('pointercancel',release)
window.addEventListener('wheel',e=>{if(!cheatMenu.isOpen()&&(mode==='play'||co.live)&&e.deltaY){u.cycle=Math.sign(e.deltaY);e.preventDefault()}},{passive:false})
window.addEventListener('keydown',e=>{
 if(exclusive())return
 const isEdit=!!editable(e)
 const k=e.code
 if((k==='Digit0'||k==='Numpad0')&&!isEdit&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   e.preventDefault()
   cheatMenu.toggle()
   return
 }
 if(cheatMenu.isOpen()){
   if(k==='Escape'&&!e.repeat){e.preventDefault();cheatMenu.close()}
   return
 }
 // Track physical key press state unconditionally (including across modals/drafts)
 // so holding WASD/Shift/R while a buff draft opens and closes keeps moving cleanly.
 input.keyDown(e.code,isEdit)
 if(mode==='ascent'&&isEdit&&e.code!=='Escape')return
 const activePlay=mode==='play'||co.live
 if(k==='Tab'&&!isEdit&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   if(mode==='deck'){e.preventDefault();if(!e.repeat)action('deck-close');return}
   if(g?.run&&['play','draft','shop','pause'].includes(mode)&&!choosing){
     e.preventDefault();if(!e.repeat)action('deck-open');return
   }
   if(activePlay)e.preventDefault()
 }
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(mode==='coop'||mode==='guest'){
   if(co.key(k)){e.preventDefault();return}
   if(!co.live)return
 }

 if(activePlay){
   e.preventDefault()
   if(k==='Escape'){show('pause');return}
   if(k==='Space')u.dash=true
   if(k==='KeyR')u.reload=true
   if(k==='KeyE')u.take=true
   if(k==='KeyQ'){if(g.run)u.stim=true;else u.cycle=1}
   if(/^Digit[1-6]$/.test(k)){
     const slot=Number(k.at(-1))-1
     if(slot<g.guns.length)u.slot=slot
   }
 }else if(mode==='shop'&&/^Digit[1-3]$/.test(k)){
   const id=g.guns[Number(k.at(-1))-1]
   if(id!=null){e.preventDefault();action('buy-'+id)}
 }else if(mode==='draft'&&g.pendingSwapSlot!=null){
   if(k==='Escape'){e.preventDefault();action('swap-cancel')}
 }else if(mode==='draft'&&k==='KeyR'){
   e.preventDefault();action('draft-reroll')
 }else if(mode==='draft'&&(k==='ArrowLeft'||k==='ArrowRight')){
   e.preventDefault()
   const cards=[...screen.querySelectorAll('[data-act^="buff-"]')]
   const current=cards.indexOf(document.activeElement)
   const next=current<0?(k==='ArrowRight'?0:2):(current+(k==='ArrowRight'?1:2))%3
   if(!choosing)cards[next]?.focus()
 }else if(mode==='draft'&&/^Digit[1-3]$/.test(k)){
   e.preventDefault();action('buff-'+(Number(k.at(-1))-1))
 }else if(k==='Escape'){
   if(mode==='deck')action('deck-close')
   else if(mode==='shop'&&g.workshop)action('buy-mod-close')
   else if(mode==='ascent')action('asc-exit')
   else if(mode==='pause')action('resume')
   else if(mode==='run-review')show('over')
   else if(['settings','controls','arsenal','replace'].includes(mode))action('back')
 }else if(k==='KeyH'&&mode==='title')action('controls')
 else if(k==='Enter'&&mode!=='shop'&&document.activeElement?.tagName!=='BUTTON')screen.querySelector('.hot')?.click()
})
window.addEventListener('keyup',e=>{
 input.keyUp(e.code)
})
function pause(){input.clearAll();if(mode==='play')show('pause');else release()}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{
 if(exclusive())return
 if(document.hidden)pause()
 if(mode==='guest'||g?.finish==='down'||g?.hero.title||g?.run?.offers)sound.update(g,0,false,settings.volume,settings.music,settings.sfx)
 last=0
})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();locked=true;fallback()})
window.addEventListener('resize',()=>{if(v&&hud){v.resize();hud.resize();dirty=true}})
function frame(now){
 requestAnimationFrame(frame)
 if(locked||devHold||document.hidden||!g||exclusive())return
 if(mode==='coop')return
 const ctrl=input.readControls(mode==='play'||mode==='fall'||co.live)
 u.guard=ctrl.guard
 u.sprint=ctrl.sprint
 if(mode==='guest'){
   const dt=last?Math.min(.068,(now-last)*.001):.016
   if(co.live){
     const aim=v.pointer(u.mx,u.my)
     u.ax=aim.x;u.az=aim.z
     u.x=ctrl.x;u.z=ctrl.z
   }
   if(co.frame(dt,u,now))last=now
   return
 }
 const live=!cheatMenu.isOpen()&&(mode==='play'||mode==='fall'),poster=!cheatMenu.isOpen()&&g.hero.title&&(mode==='title'||mode==='ascent')
 if(!live&&!poster&&!dirty)return
 if(!frames.due(now,poster?30:0))return
 const dt=last?Math.min(.068,(now-last)*.001):.016
 last=now;dirty=false
 if(live){
    if(intro>0){
      const go=u.fire||u.tap||u.dash||u.focus||u.abilityTap||u.take||u.stim||u.slot!=null||ctrl.anyHeld
      intro=go?0:Math.max(0,intro-dt)
      v.opening=(intro/1.36)**2
      v.frame(g,dt,0,0,false,true)
      if(intro>0){
        g.time+=dt;render(dt)
        sound.update(g,dt,true,settings.volume,settings.music,settings.sfx)
        document.body.classList.add('arrival')
        return
      }
      document.body.classList.remove('arrival')
    }
    v.pace(dt*1000)
    const aim=v.pointer(u.mx,u.my)
    u.ax=aim.x;u.az=aim.z
    u.x=ctrl.x;u.z=ctrl.z
    const old=g.time,down=u.fire
    u.fire||=u.tap
    const n=Math.max(1,Math.ceil(dt*100))
    if(g.party)co.beforeStep(g)
    for(let i=0;i<n;i++){
      g.step(dt/n,u)

      empty()
    }
    u.fire=down
    const d=g.time-old
    if(g.events.some(e=>e.type==='equip'||e.type==='acquire'))record()
    const falling=g.finish==='down'
    v.zoom+=((falling?.69:g.flourish>0?.85:g.slow?.96:1)-v.zoom)*(1-Math.exp(-dt*(falling?2.5:6)))
    if(falling)u.mx=u.my=0
    v.frame(g,dt,u.mx,u.my,false)
    render(d)
    hud.draw(g,v,u)
    if(g.run)co.collect(g)
    sound.update(g,dt,true,settings.volume,settings.music,settings.sfx)
    g.events.length=0
    if(beginLevelDraft(g))show('draft')
    else if(g.finish==='won')next()
    else if(g.finish==='down'){
       finish+=dt
       if(mode!=='fall'){
         if(g.run){climb.report(g,false);best();save.run=null;store()}
         show('fall')
       }
       if(finish>1.12)show(g.run?'over':'down')
    }
 }else{
    if(poster)g.time+=dt
    v.frame(g,dt,u.mx,u.my,g.hero.title)
    render(poster?dt:0)
 }
}
async function start(){
 screen.innerHTML='<div class="kicker"><i></i> GUNMETAL GREY</div>'
 v=new View(canvas);v.configure(settings)
 document.documentElement.classList.toggle('calm',!!settings.reduceMotion)
 v.onResize=()=>{if(mode==='settings')syncResolution(v,settings)}
 fx=new Effects(v);figures=cast(v.scene);hud=new HUD();hud.resize()
 await document.fonts.load('900 85px "Barlow Condensed"')
 wake();create(0,true);frame(performance.now())
 const params=new URLSearchParams(location.search)
 if(params.get('autostart')==='1'){
   const roleParam=(params.get('class')||'').toLowerCase()
   const roleMap={gunner:'Gunner',mage:'Mage',weaver:'Weaver'}
   const targetRole=roleMap[roleParam]||'Gunner'
   const opMatch=operators.find(o=>o.role===targetRole&&o.level<=1)||operators[0]
   const routeParam=clamp(Number(params.get('route')||0)|0,0,2)
   await climb.start({operator:opMatch.id,route:routeParam,mode:'casual',direct:true})
   intro=0;document.body.classList.remove('arrival')
 }
 if(import.meta.env.DEV){
  window.lab={get game(){return g},get mode(){return mode},view:v,sound,settings,save,u,input,action,enterRun,show,frame,cheatMenu}
  window.preview=(lv=0,z=0,title=false)=>{
   devHold=true
   create(lv,title);intro=0;if(z)g.hero.z=z
   screen.className='play';document.body.className='preview'
   v.frame(g,.016,0,0,title,true);render(.016)
   return v.r.info.render
  }
 }
}
start().catch(e=>{console.error(e);fallback()})
