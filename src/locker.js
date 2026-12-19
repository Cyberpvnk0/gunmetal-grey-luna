import {gear as arsenal,byWeaponType} from './melee.js'
import {tierColors} from './arsenal.js'
import {missions} from './frequency.js'
import {kitFor,mastery,attachmentsFor,storyParts,modifiers,lockerAction,killXP,coatingChance,masteryKills} from './mastery.js'
import {shopIds,price,purchase} from './story-cash.js'
import {mountStudio} from './studio.js'
import {weaponBars} from './weapon-bars.js'
import {pveStats} from './weapon-stats.js'
import './locker.css'

const num=n=>String(n).padStart(2,'0')
const glyphs={
 lock:'M6 10h12v10H6z M8 10V7a4 4 0 0 1 8 0v3 M12 14v2',
 check:'M4 12l5 5L20 6',
 plus:'M5 12h14M12 5v14',
 fire:'M13 2c2 5-5 6-1 11 2-1 4-4 4-6 7 7 4 15-4 15S1 14 7 8c0 2 0 3 1 4C8 7 12 7 13 2Z M9 21c-1-3 1-4 3-6 1 3 4 3 3 6',
 cold:'M12 1v22M9 3l3 3 3-3M9 21l3-3 3 3M2 6l20 12M3 10l4-1-1-4M18 19l-1-4 4-1M2 18 22 6M3 14l4 1-1 4M18 5l-1 4 4 1',
 electric:'M14.5 1 4 14h7l-2 9L20 9h-7l1.5-8Z',
 piercing:'M2 12h19M14 5l8 7-8 7M10 3 6 21M15 3l-4 18'
}
const icon=k=>`<svg class="lockerIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`
const art=(s,id)=>`<canvas class="lockerGun" width="168" height="84" data-model="${id}" data-parts="${storyParts(id,s.mastery?.[id]?.parts)}" aria-hidden="true"></canvas>`
const displayGun=(id,parts)=>`<canvas class="lockerDisplay" data-preview="${id}" data-parts="${storyParts(id,parts)}" tabindex="0" role="img"
  aria-label="${arsenal[id].name} 3D preview. Drag or use arrow keys to rotate. Double-click or press Home to reset."
  title="Drag to rotate · Double-click to reset"></canvas>
  <small class="dragHint" aria-hidden="true">↔ &nbsp; Drag to rotate</small>`
const cash=n=>'$'+n.toLocaleString('en-US')

function slots(s,kit,hub){
 return [0,1,2].map(i=>{
   const id=kit[i],key=`<kbd>${i+1}</kbd>`
   if(id==null)return `<div class="lockerSlot empty">${key} Empty slot</div>`
   const active=s.gun===id
   return `<button class="lockerSlot" data-act="fm-${hub?'carry':'equip'}${id}" aria-pressed="${active}">
     ${key}${art(s,id)}<span><b>${arsenal[id].name}</b><small>${active?'Active':'Lv '+num(mastery(s,id).level)}</small></span>
   </button>`
 }).join('')
}
let order='default'
const sortControl=`<label class="lockerOrder">Sort by
  <select aria-label="Sort weapons">
    <option value="default">Default</option>
    <option value="rarity">Rarity ↓</option>
    <option value="damage">Damage ↓</option>
    <option value="type">Type · Melee first</option>
  </select></label>`
function setupOrder(screen,s){
  const select=screen.querySelector('.lockerOrder select')
  if(!select)return
  const list=screen.querySelector('.caseguns')
  const entries=[...list.querySelectorAll('button')].map((button,index)=>{
    const id=Number(button.querySelector('[data-model]').dataset.model)
    const item=arsenal[id],stats=fitted(s,id)
    button.style.setProperty('--rarity','#'+tierColors[item.tier].toString(16).padStart(6,'0'))
    return {button,index,item,damage:stats.power*stats.count}
  })
  const teaser=list.querySelector('.lockerTeaser')
  function apply(){
    order=select.value
    const rank=({default:(a,b)=>a.index-b.index,rarity:(a,b)=>b.item.tier-a.item.tier,
      damage:(a,b)=>b.damage-a.damage,type:(a,b)=>byWeaponType(a.item,b.item)})[order]
    for(const {button} of entries.slice().sort(rank))list.insertBefore(button,teaser)
    list.scrollTop=list.scrollLeft=0
  }
  select.value=order
  select.onchange=apply
  apply()
}
function library(s,kit,deliveries){
 const reward=missions[s.next]?.gun
 const teaser=s.guns.length<3&&reward!=null&&!s.guns.includes(reward)
 const full=kit.length===3
 const owned=[...deliveries,...s.guns.filter(id=>!deliveries.includes(id))]
 return `<div class="lockerLibrary">
    <h3>Collection <small>${num(s.guns.length)} owned</small></h3>
    ${sortControl}
    <div class="caseguns">
      ${owned.map(id=>{
        const slot=kit.indexOf(id)
        const hint=slot>=0?'Activate slot '+(slot+1):full?'Replace '+arsenal[s.gun].name:'Add to slot '+(kit.length+1)
        return `<button data-act="fm-equip${id}" aria-pressed="${id===s.gun}" title="${hint}">
           ${art(s,id)}<span><b>${arsenal[id].name}</b><small>Lv ${num(mastery(s,id).level)}${slot>=0?'<span class="lockerNum"> · Slot '+(slot+1)+'</span>':''}</small></span>
           ${deliveries.includes(id)?'<span class="lockerNew">New</span>':id===s.gun?icon('check'):''}
        </button>`
      }).join('')}
      ${teaser?`<div class="lockerTeaser">${art(s,reward)}<span><b>${arsenal[reward].name}</b><small>Mission ${num(s.next+1)} reward</small></span>${icon('lock')}</div>`:''}
    </div>
    <p>${full?'New selections replace <strong>'+arsenal[s.gun].name+'</strong> in slot '+(kit.indexOf(s.gun)+1)+'.':'Carry up to three weapons. Select one to equip it.'}</p>
  </div>`
}

function preview(id,m){
 const weapon=arsenal[id],max=m.next==null
 const progress=max?100*m.progress/masteryKills:100*(m.xp-m.floor)/(m.next-m.floor)
 const remaining=max?0:Math.ceil((m.next-m.xp)/killXP)
 const coat=modifiers.find(mod=>mod.id===m.modifier)
 return `<article class="lockerInspect" style="--tone:${coat?.color||(max?'#ffce76':'#80e9fa')}">
   <div class="lockerName"><div><small>${weapon.type}</small><h3>${weapon.name}</h3></div>
      <small class="lockerRank">Level <b>${num(m.level)}</b></small>
   </div>
   <div class="lockerStudio">${displayGun(id,m.parts)}</div>
   <div class="lockerMeter">
    <div><b>${max?m.progress+' / '+masteryKills+' kills':(m.xp-m.floor)+' / '+(m.next-m.floor)+' XP'}</b><small>${m.mastered?'Mastered':max?'Mastery':remaining+(remaining===1?' kill':' kills')+' to level '+(m.level+1)}</small></div>
    <div class="lockerTrack"><i style="width:${progress}%"></i></div>
    <div><span>${m.kills} ${m.kills===1?'kill':'kills'} · ${m.xp} XP total</span><span>${killXP} XP per kill</span></div>
   </div>
 </article>`
}

function parts(m,hub,id){
 const full=m.parts.length>=2
 return `<div class="lockerParts">
  <h3>${arsenal[id].melee?'Techniques':'Attachments'} <small>${m.parts.length} / 2 fitted</small></h3>
  ${attachmentsFor(id).map(a=>{
    const fitted=m.parts.includes(a.id),locked=m.level<a.level
    return `<button data-act="fm-part-${a.id}" aria-pressed="${fitted}" ${!hub||locked||!fitted&&full?'disabled':''}>
      ${icon(locked?'lock':fitted?'check':'plus')}
      <span><b>${a.name}</b><span>${a.description}</span></span>
      <small>${fitted?'Fitted':'LV '+num(a.level)}</small>
    </button>`
  }).join('')}
  <p>${arsenal[id].melee?'LMB chains nearby enemies. Hold V to block or tap R on the cyan cue to counter.':!hub?'Edit your loadout at The Perch.':full?'Remove an attachment to free a slot.':m.next==null?'All attachments unlocked. Fit up to two.':'Level up this weapon to unlock attachments.'}</p>
 </div>`
}

function coatings(m,hub){
 const status=m.mastered?'Mastered':m.next?'Reach level 6, then earn '+masteryKills+' more kills':'Mastery · '+m.progress+' / '+masteryKills+' kills after level 6'
 return `<div class="lockerMods${m.mastered?'':' locked'}">
   <h3>Modifiers <small>${m.mastered?'':icon('lock')}${status} &nbsp; / &nbsp; ${coatingChance*100}% chance per hit</small>
    ${hub&&m.mastered?`<button data-act="fm-modifier-none" ${m.modifier==='none'?'disabled':''}>${m.modifier==='none'?'Choose one':'Remove modifier'}</button>`:''}
   </h3>
   <div>${modifiers.map(mod=>{
     const on=m.modifier===mod.id
     return `<button style="--tone:${mod.color}" aria-pressed="${on}" data-act="fm-modifier-${mod.id}" ${hub&&m.mastered?'':'disabled'}>
       ${icon(mod.id)}<span><b>${mod.name}</b><span>${mod.description}</span></span>${on?icon('check'):''}
     </button>`
   }).join('')}</div>
 </div>`
}
// Compare using the fittings on each saved weapon. Conditional effects
// like Focus and coatings don't alter the figures shown at the bench.
function fitted(s,id){
 return pveStats(id,{parts:mastery(s,id).parts,reloadFavor:s.favors.includes(2)})
}
function performancePanel(s){
 return `<section class="lockerStats" aria-label="Equipped weapon stats">
   <div class="statLegend"><b>Weapon stats</b><small class="statPin">Base ${arsenal[s.gun].name}</small></div>
   ${weaponBars(fitted(s,s.gun),pveStats(s.gun))}
 </section>`
}
function shop(s,kit,id,bought){
 const item=arsenal[id],cost=price(id),owned=s.guns.includes(id),enough=s.cash>=cost
 const active=arsenal[s.gun],pos=kit.indexOf(id),slot=pos>=0?pos:kit.length<3?kit.length:kit.indexOf(s.gun)
 const tone='#'+tierColors[item.tier].toString(16)
 return `<div class="lockerLibrary">
   <h3>Stock <small>${num(shopIds.length)} items</small></h3>
   ${sortControl}
   <div class="caseguns">${shopIds.map(i=>`<button data-act="fm-inspect${i}" aria-pressed="${i===id}">
     ${art(s,i)}<span><b>${arsenal[i].name}</b><small>${arsenal[i].type}</small></span>
     ${s.guns.includes(i)?icon('check'):'<small class="priceTag">'+cash(price(i))+'</small>'}
   </button>`).join('')}</div>
   <p>Mission rewards arrive in your locker for free.</p>
 </div>
 <article class="lockerInspect" style="--tone:${tone}">
   <div class="lockerName"><div><small>${item.type}</small><h3>${item.name}</h3></div>
     <small class="lockerRank">Stock<b>${num(shopIds.indexOf(id)+1)}</b></small>
   </div>
   <div class="lockerStudio">${displayGun(id,s.mastery?.[id]?.parts)}</div>
   <div class="shopStamp"><span>The Perch &nbsp; / &nbsp; NYC</span><i></i></div>
 </article>
 <section class="shopDetails">
   <h3>Weapon stats <small class="statPin">vs. ${active.name}</small></h3>
   <div class="shopStats">${weaponBars(fitted(s,id),fitted(s,s.gun))}</div>
   <div class="shopBill" aria-live="polite">
     <div>Balance <strong>${cash(s.cash)}</strong></div>
     <div>${owned?'Status':'Price'} <strong>${owned?'Owned':cash(cost)}</strong></div>
     ${owned?`<button class="shopBuy" data-act="fm-equip${id}">${id===s.gun?'View in locker':'Equip in slot '+(slot+1)} <span>↗</span></button>
       <p>${bought?'Added to locker. ':''}${pos<0&&kit.length===3?'Equipping replaces '+active.name+'.':id===s.gun?'Currently active.':'Ready to equip.'}</p>`:
      `<button class="shopBuy" data-act="fm-buy${id}" ${enough?'':'disabled'}>Buy ${item.name} <span>${enough?'↗':icon('lock')}</span></button>
       <p>${enough?'Adds to locker. Your loadout stays the same.':'Earn '+cash(cost-s.cash)+' more from kills and jobs.'}</p>`}
   </div>
 </section>`
}
export function renderLocker(screen,g,deliveries,id=null,bought=false){
 const {save:s,hub}=g.story,kit=kitFor(s),m=mastery(s,s.gun)
 const shopping=hub&&id!==null
 if(shopping&&id==='open')id=shopIds.find(i=>!s.guns.includes(i))??shopIds[0]
 screen.innerHTML=`<section class="storyLocker${hub?shopping?' shopping':'':' inField'}" ${shopping?'data-shop="'+id+'"':''}>
   <header><div><div class="frequencyTag"><i></i> ${hub?'The Perch &nbsp; · &nbsp; '+cash(s.cash):'On mission'}</div>
     <div class="lockerTitle"><h2>${hub?shopping?'Shop':'Locker':'Loadout'}</h2>
     ${hub?`<button class="lockerSwitch" data-act="fm-${shopping?'collection':'shop-open'}"><kbd>${shopping?'I':'B'}</kbd> ${shopping?'Locker':'Shop'}</button>`:''}</div></div>
    <nav aria-label="Carried weapons">${slots(s,kit,hub)}</nav>
    <button class="lockerBack" data-act="fm-return"><kbd>Esc</kbd> Back</button>
   </header>
   <div class="lockerMiddle">
     ${shopping?shop(s,kit,id,bought):(hub?library(s,kit,deliveries):'')+preview(s.gun,m)+parts(m,hub,s.gun)}
   </div>
   ${shopping?'':performancePanel(s)+coatings(m,hub)}
 </section>`
 setupOrder(screen,s)
 mountStudio(screen)
 if(shopping)screen.querySelector('[aria-pressed=true][data-act^=fm-inspect]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
export function editLocker(screen,key,g,store,deliveries,sound){
 const current=screen.querySelector('.storyLocker')?.dataset.shop
 let shopId=null,bought=false
 if(g.story.hub&&key==='shop-open')shopId='open'
 else if(g.story.hub&&current!=null&&/^inspect\d+$/.test(key)){
   shopId=Number(key.slice(7))
   if(!shopIds.includes(shopId))return
 }else if(g.story.hub&&current!=null&&key==='buy'+current){
   shopId=Number(current)
   if(!purchase(g,shopId))return
   store()
   sound.purchase()
   bought=true
 }else if(key!=='collection'){
   const match=/^(equip|carry)(\d+)$|^(part|modifier)-(.+)$/.exec(key)
   if(!match)return
   const id=match[1]?Number(match[2]):g.story.save.gun
   if(!lockerAction(g,match[3]||'equip',id,match[4]))return
   store()
 }
 const list=screen.querySelector('.caseguns'),top=screen.scrollTop
 const sameTab=(current==null)===(shopId==null)
 const position=list&&sameTab&&[list.scrollLeft,list.scrollTop]
 const focus=document.activeElement?.dataset.act
 renderLocker(screen,g,deliveries,shopId,bought)
 if(position)screen.querySelector('.caseguns').scrollTo(...position)
 else if(!sameTab&&shopId==null)screen.querySelector('.caseguns [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 screen.scrollTop=top
 if(focus)screen.querySelector('[data-act="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
}
