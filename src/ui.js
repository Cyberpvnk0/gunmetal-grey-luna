import {rewardUI} from './reward-ui.js'
import {WINDUP,COUNTER_RANGE,counterReady,strikeFor} from './strikes.js'
import {fpsCaps} from './frame-clock.js'
import {staminaMeter,showStamina,guardMeter,showGuard} from './stamina-hud.js'
import {allowed} from './class-gear.js'
import {reactions} from './class-catalogue.js'
import {classes,roleOf,starter} from './ascent-data.js'
import {drawFields,sigil} from './class-fx.js'
import {runGear as arsenal,byWeaponType} from './melee.js'
import {route,chapters,clamp,distance,sees} from './game.js'
import {recipes} from './ascent-cards.js'
import {priceFor} from './economy.js'
import {mountStudio,mountThumbnails,clearThumbnails} from './studio.js'
import {storyParts} from './mastery.js'
import {workshop} from './ascent-market.js'
import {mutations} from './ascent-data.js'
import {gunPath,tierColors,penetrationChance} from './arsenal.js'
import {advance,buffs,playerStats} from './run.js'
import {pveStats} from './weapon-stats.js'
import {weaponBars} from './weapon-bars.js'
import {ammoName,ammoMax} from './ammo.js'
import {gunCost,gunLevel,progress,STIM_COST,ARMOR_COST,MAX_ARMOR,STIM_HEAL,MAX_STIMS} from './economy.js'
import {perkArt} from './perk-art.js'
import {drawDanger} from './bosses.js'
import {defeat} from './defeat.js'
import {classCards} from './class-cards.js'
import {pickDisposition,RARITY_LABELS} from './deck.js'
import {deckCapacityBar,swapOverlay,deckScreen,rarityPips} from './deck-ui.js'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './ui.css'
import './deck.css'
const el=id=>document.getElementById(id)
const num=n=>String(n).padStart(2,'0')
const money=n=>n.toLocaleString('en-US')
const arrow='<svg class="arrow" viewBox="0 0 38 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M0 8h35M27 1l9 7-9 7"/></svg>'
const keys=[
 ['W A S D','Move'],['Shift','Hold to sprint'],['Mouse','Aim'],['Left click','Fire · hold to repeat'],['Right click','Class ability'],['Space','Slide / dodge'],['V','Hold to block (melee)'],['R','Quick counter · reload · vent energy'],['1 – 6','Select weapon'],['Wheel','Cycle weapons'],['0','Developer console'],['Esc','Pause']
]
function controlsPage(g,playing){
 const both=!playing,run=!!g.run
 const action=g.stats?.role==='Mage'?{'Left click':'Cast · hold to repeat','Right click':'Force Blast','R':'Counter · hold to vent energy','Wheel':'Cycle Augments','1 – 6':'Select Augment'}:
   g.stats?.role==='Weaver'?{'Left click':'10-stage combo · hold to repeat','Right click':'Slashing Dash','V':'Hold to block incoming attacks','R':'Quick counter'}:{}
 const controls=keys.map(([key,v])=>action[key]?[key==='1 – 6'?'1 – 3':key,action[key]]:key==='1 – 6'&&(both||run)?['1 – 3',both?'Select weapon':v]:[key,v]).concat(run?[['Q','Use health stim']]:[['E',both?'Interact / collect':'Collect weapon'],['Q',both?'Use health stim':'Cycle weapons']])
 if(run||both)controls.push(['Tab','Active Build Deck'],['1 – 3','Choose upgrade'])
 const hints=`<p>${both?'<b>Endless</b> · ':''}Gunner slows time. Mage casts with Exosuit Energy and triggers Force Blast. Weaver chains 10-stage Dual Saber combos, blocks with V, quick-counters with R, and triggers Slashing Dash. Every floor raises your speed and damage. Press Tab anytime to inspect or scrap cards in your Active Build Deck (starts at 10 slots, +2 every 5 floors up to 20). Carry up to ${MAX_STIMS} stims (each restores ${STIM_HEAL} HP) — walk over med stims and ammo to collect automatically.</p>`
 return `<div class="controls">${controls.map(([k,v])=>`<div><kbd>${k}</kbd>${v}</div>`).join('')}</div>${run||both?hints:''}`
}
export function modelArt(id,r){
 return `<canvas class="gun gunThumb" data-model="${id}" data-parts="${storyParts(id,r?.fittings?.[id])}" width="320" height="150" aria-hidden="true"></canvas>`
}
function art(g){return `<svg class="gun" viewBox="0 0 100 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${arsenal[g]?.path??gunPath(g)}"/></svg>`}
const symbols={
  daily:'M3 5h18v16H3ZM7 2v6m10-6v6M3 10h18m-13 5 3 3 5-6',
  trophy:'M6 3h12v5c0 9-12 9-12 0ZM6 5H2c0 6 3 7 6 7m10-7h4c0 6-3 7-6 7m-4 3v5m-5 1h10',
  coop:'M6 7a3 3 0 1 0 .01 0M2 20v-2a4 4 0 0 1 8 0v2m7-18v10m-5-5h10M13 17h8',
  campaign:'M3 5H21V19H3ZM6 8h12v6H6zM8 14l-2 5m10-5 2 5M10 11H8m8 0h-2',
  multiplayer:'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7a4 4 0 0 1 0 7M1 21v-2a7 5 0 0 1 14 0v2m2-7c5 0 6 4 6 7',
  endless:'M12 12C8 6 7 6 5 6a6 6 0 1 0 0 12c5 0 9-12 14-12a6 6 0 1 1 0 12c-2 0-3 0-7-6Z',
  start:'M5 3 21 12 5 21Z',
  resume:'M5 3 21 12 5 21Z',
  chapters:'M2 4h3v3H2zm7 1h13M2 11h3v3H2zm7 1h10M2 18h3v3H2zm7 1h7',
  'fm-saves':'M4 3h13l4 4v14H3V3ZM8 3v6h8V3M8 21v-7h8v7',
  arsenal:'m12 2 10 6-10 6L2 8ZM2 12l10 6 10-6M2 16l10 6 10-6',
  settings:'M2 5h6m4 0h10M2 12h12m4 0h4M2 19h4m4 0h12M8 3h4v4H8Zm6 7h4v4h-4Zm-8 7h4v4H6Z',
  controls:'M2 5h20v14H2ZM6 9h1m4 0h1m4 0h1m-10 5h9',
  home:'M3 12 12 3l9 9m-2-2v11h-5v-7h-4v7H5V10',
  retry:'M3 5v6h6M3 11a9 9 0 1 1 3 8',
  back:'M10 4 2 12l8 8M3 12h18',
  volume:'M3 9h4l5-5v16l-5-5H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  music:'M9 17V5l12-2v12M9 9l12-2M9 17a3.5 3.5 0 1 1-7 1 3.5 3.5 0 0 1 7-1Zm12-2a3.5 3.5 0 1 1-7 1 3.5 3.5 0 0 1 7-1Z',
  sfx:'M2 11v3m4-7v10m4-14v18m4-11v4m4-8v12m4-8v4',
  lock:'M6 10V8a6 6 0 1 1 12 0v2M4 11h16v11H4ZM12 16v2',
  clear:'m3 12 6 6L21 5',
  rising:'M3 17 12 8l9 9M3 11l9-9 9 9M3 23l9-9 9 9'
}
function symbol(name){
 const path=symbols[name]||symbols[name==='continue'?'start':'endless']
 return `<svg aria-hidden="true" viewBox="-2 0 28 24" class="symbol" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`
}
export function button(label,action,hot=false,icon=action){
 return `<button class="entry ${hot?'hot':''}" data-act="${action}">${symbol(icon)}<span>${label}</span>${arrow}</button>`
}
const back=`<button data-act="back" class="back"><kbd>Esc</kbd> Back</button>`
const kicker=(n,tail)=>`<div class="kicker"><i></i>${n} <b> / </b> ${tail}</div>`
function title(save,set){
 return `<section class="splash">
 <h1 class="gunmetal" aria-label="Gunmetal Grey"><span>GUNMETAL</span><span>GREY</span></h1>
 <nav>
 ${save.run?button('Resume Run <small>F'+num(save.run.floor)+'</small>','resume-run',true):''}
 ${button('Start New Run','endless',!save.run)}
 ${button('Multiplayer','multiplayer')}
 ${button('Settings','settings')}</nav>
 <div class="archives"><button data-act="arsenal">Arsenal</button><button data-act="rankings">Rankings</button><button data-act="contracts">Contracts</button><button data-act="profile">Profile</button></div>
 ${save.bestFloor?`<div class="best">Best floor <b>${num(save.bestFloor)}</b> &nbsp; / &nbsp; Best score <b>${money(save.bestScore)}</b></div>`:''}
 </section><div class="stamp">${set.music&&set.volume?'<i class="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></i><span>Midnight Manhattan &nbsp; · &nbsp; Alec Wyld</span>':'Manhattan &nbsp; // &nbsp; New York'}</div>
 <div class="utility"><button data-act="controls"><kbd>H</kbd> Controls</button><button data-act="full" aria-label="Fullscreen"><svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M2 7V2h5m6 0h5v5m0 6v5h-5m-6 0H2v-5"/></svg></button></div>`
}
// Keep the selected scaling mode across resizes, including when two caps
// yield the same number of pixels in the current browser window.
export function syncResolution(view,set){
 const select=el('renderResolution')
 if(!select)return
 const sizes=[0,1,2,3,4].map(q=>view.renderSize(q).join(' × '))
 const labels=['Preset · '+sizes[view.quality],...sizes]
 if(sizes[0]===sizes[1])labels[1]+=' · Low'
 labels[3]+=' · Adaptive'
 for(const [i,label] of labels.entries()){
   if(!select.options[i])select.add(new Option(label,i-1))
   else select.options[i].text=label
 }
 select.value=set.resolution===view.resolution?view.resolution:-1
 const gl=view.r.getContext()
 const actual=gl.drawingBufferWidth+' × '+gl.drawingBufferHeight
 el('renderSize').textContent=actual+(view.limited&&sizes[2]!==actual?' · Reduced for performance':'')
}
function settingsPage(set){
 const range=(key,label)=>{
   const value=Math.round(set[key]*100)
   return `<label class="mix">${symbol(key)}${label}<input type="range" data-key="${key}" value="${value}" style="--amount:${value}%" min="0" max="100"><output>${value}%</output></label>`
 }
 const check=(key,label,help='')=>`<label class="toggle"><span>${label}${help?`<small>${help}</small>`:''}</span><input type="checkbox" data-key="${key}" ${set[key]?'checked':''}><output></output></label>`
 const quality=(key,label)=>{
   const preset=key==='quality',active=set[key]??(preset?2:-1)
   const levels=['Low','Medium','High','Ultra','Insane']
   const option=(v,title)=>`<option value="${v}" ${active===v?'selected':''}>${title}</option>`
   return `<label class="graphics ${preset?'preset':''}">${label}<select data-key="${key}">${preset?'':option(-1,'Use preset')}${levels.map((name,i)=>option(i,name)).join('')}</select></label>`
 }
 return `<div class="options">
   <div>
     <h3>Audio</h3>${range('volume','Master sound')}${range('sfx','Sound effects')}${range('music','Music')}
     <h3>Gameplay</h3>
     ${check('blood','Blood & gore')}${check('shake','Camera kick')}
   </div>
   <div class="display">
     <h3>Display</h3>
     <label class="toggle"><span>Fullscreen</span><input id="fullscreen" type="checkbox" aria-describedby="fullNote"><output></output></label>
     <small id="fullNote" role="status" hidden></small>
     <label class="graphics">FPS cap<select data-key="fpsCap">${fpsCaps.map(n=>
       `<option value="${n}" ${n===set.fpsCap?'selected':''}>${n?n+' FPS':'Uncapped'}</option>`).join('')}</select></label>
     ${check('showFps','Show FPS')}
     <h3>Graphics</h3>
     ${quality('quality','Quality preset')}
     <div class="gpu"><span></span><small>Insane puts a heavy load on your GPU.</small></div>
     <label class="graphics resolution">Resolution<select id="renderResolution" data-key="resolution" aria-describedby="renderSize"></select></label>
     <div class="renderReadout">Rendering at <output id="renderSize"></output></div>
     ${quality('shadows','Shadows')}${quality('reflections','Reflections')}
     <small>Changing quality resets resolution, shadows and reflections.</small>
   </div>
 </div>`
}
function arsenalPage(save,g,playing){
 if(g.run)return runCoat(g)+rack(g.guns,g.hero.gun,true,g)
 if(playing)return rack(g.guns,g.hero.gun,false,g)
 return `<div class="collections">
   <input type="radio" id="endlessGear" checked name="collection"><label for="endlessGear">${roleOf(save.run)} <small>100</small></label>
   <div class="catalogue">${rack([],null,true,null,save.run)}</div>
 </div>`
}
function rack(held,equipped,endless,g,checkpoint){
 const preview=endless&&!g
 const saved=checkpoint?.shop?advance(checkpoint,checkpoint.draftSkipped?null:checkpoint.selected,checkpoint.selectedReplace):checkpoint
 const stats=saved?playerStats(saved):g?.stats??(endless?{damage:1,rate:1}:null),ref=equipped!=null?pveStats(equipped,{stats}):null
 const list=endless?arsenal.filter(w=>allowed(g?.run??saved,w)).sort((a,b)=>Number(held.includes(b.id))-Number(held.includes(a.id))||a.tier-b.tier||a.id-b.id):arsenal.slice(0,6)
 return `<div class="rack">${list.map(a=>{
   const slot=held.indexOf(a.id),chosen=equipped===a.id
   const label=chosen?'Equipped':slot>=0?endless?'Slot '+(slot+1):'Available':!endless?'Uncollected':g?.owned?.includes(a.id)?'Stored · Shop only':a.id===starter(g?.run??saved)?'Starter':'LV '+num(gunLevel(a.id))+' · '+dollars(gunCost(a.id))
   const values=pveStats(a.id,{stats})
   const tag=preview?'article':'button'
   return `<${tag} class="asset ${chosen?'chosen':''}" style="--tier:#${tierColors[a.tier].toString(16)}" ${preview?'':`data-act="gun-${a.id}" ${slot<0?'disabled':''}`}>
   <span>${endless?'Tier '+a.tier:num(a.id+1)} &nbsp; ${label}</span>
   ${modelArt(a.id,g?.run??saved)}<span class="designation"><b>${a.name}</b><small>${a.unique?'★ UNIQUE · ':''}${a.effect||a.type}</small></span>
   ${weaponBars(values,ref)}
   ${a.cast?'<span class="heldReserve">'+a.effect+'</span>':a.melee?'<span class="heldReserve">LMB · 10-Stage Combo · Hold V · Block · R · Counter</span>':endless&&g?.reserve?`<span class="heldReserve">${ammoName(a.family)} reserve &nbsp;${g.reserve[a.family]} / ${ammoMax(a.family)}</span>`:''}</${tag}>`
 }).join('')}</div><p>${preview?saved?'Includes upgrades from your saved Endless run.':'Base stats. Clear floor 5 to open the first shop.':endless?'Includes this floor’s upgrades. White marks show '+arsenal[equipped].name+'. Switch with 1–3 or the wheel.':'Pick up weapons with E. White marks show '+arsenal[equipped].name+'.'} Longer bars are better. Handling measures recovery between shots.</p>`
}
const dollars=n=>'$'+money(n)
const shopOrders={
 melee:['Melee first',(a,b)=>Number(!!b.melee)-Number(!!a.melee)],
 price:['Price ↑',(a,b)=>gunCost(a.id)-gunCost(b.id)],
 level:['Level ↑',(a,b)=>gunLevel(a.id)-gunLevel(b.id)],
 damage:['Damage ↓',(a,b)=>b.power*b.count-a.power*a.count],
 rate:['Fire rate ↓',(a,b)=>a.interval-b.interval],
 accuracy:['Accuracy ↓',(a,b)=>a.spread-b.spread],
 handling:['Handling ↓',(a,b)=>pveStats(a.id).handling-pveStats(b.id).handling],
 reload:['Reload speed ↓',(a,b)=>a.load-b.load],
 penetration:['Penetration ↓',(a,b)=>penetrationChance(b)-penetrationChance(a)],
 capacity:['Capacity ↓',(a,b)=>b.cap-a.cap],
 rarity:['Rarity ↑',(a,b)=>a.tier-b.tier||gunLevel(a.id)-gunLevel(b.id)],
 type:['Type · Melee first',byWeaponType]
}
function sortChoices(role){
 if(role==='Gunner')return shopOrders
 const {price,level,damage,rate,rarity}=shopOrders
 return {rarity,price,level,damage,rate:[role==='Mage'?'Cast speed ↓':'Attack speed ↓',rate[1]],
   range:['Reach ↓',(a,b)=>b.reach-a.reach],type:role==='Mage'?['Element',(a,b)=>a.element.localeCompare(b.element)]:['Style',(a,b)=>a.melee-b.melee]}
}
let shopOrder='rarity'
function wallet(g){
 const {level,into,needed}=progress(g.xp)
 return `<div class="wallet">
   <div><b>LV ${num(level)}</b><small>${level===100?"MAX":money(into)+" / "+money(needed)+" XP"}</small><div class="bar"><i style="transform:scaleX(${into/needed})"></i></div></div>
   <div><small>Cash</small><strong>${dollars(g.cash)}</strong></div>
 </div>`
}
function stock(g){
 const {level}=progress(g.xp)
 // The draft pick is banked only when leaving the store. Preview the
 // actual next floor, including that pick, without touching the save.
 const next=advance(g.run,g.run.draftSkipped?null:g.run.selected,g.run.selectedReplace)
 const stats=next?playerStats(next):g.stats,ref=pveStats(g.hero.gun,{stats})
 const role=roleOf(g.run),orders=sortChoices(role)
 if(!orders[shopOrder])shopOrder='rarity'
 const guns=arsenal.filter(w=>allowed(g.run,w)).filter(w=>{
   if(g.family==null||g.family<0)return true
   if(role==='Mage')return w.mode===g.family
   return role==='Weaver'||(g.family===7?w.ion:w.family===g.family)
 }).sort((a,b)=>orders[shopOrder][1](a,b)||gunCost(a.id)-gunCost(b.id))
 return guns.map(a=>{
   const owned=(g.owned||g.guns).includes(a.id),equipped=g.hero.gun===a.id,slot=g.guns.indexOf(a.id)
   const gate=gunLevel(a.id),price=priceFor(g.run,a.id)
   const locked=!owned&&level<gate,poor=!owned&&g.cash<price
   const swap=slot<0&&g.guns.length>=3
   const label=equipped?'Equipped':owned?swap?'Swap free':'Equip':locked?'Locked':poor?'Short '+dollars(price-g.cash):swap?'Buy & swap':'Buy & equip'
   return `<button class="stock ${equipped?'equipped':''} ${locked?'locked':''}" data-act="buy-${a.id}" style="--tier:#${tierColors[a.tier].toString(16)}" ${locked||equipped||poor?'disabled':''}>
    ${modelArt(a.id,g.run)}
    <span class="model"><strong>${a.name}${g.run.grades?.[a.id]?' +'+g.run.grades[a.id]:''}</strong><small>${a.unique?'★ UNIQUE · ':''}${a.effect||a.type}</small></span>
    ${weaponBars(pveStats(a.id,{stats}),ref)}
    <span class="shopCost"><span class="price">${slot>=0?'Slot '+(slot+1):owned?'Stored':dollars(price)}</span>
     <span class="gate">${locked?symbol('lock'):''} LV ${num(gate)}</span></span>
    <span class="purchase">${label}</span>
   </button>`
 }).join('')
}
function loadout(g){
 const slots=[0,1,2].map(i=>{
   const id=g.guns[i],a=arsenal[id],current=id===g.hero.gun
   if(!a)return `<div><kbd>${i+1}</kbd> Empty</div>`
   return `<button class="${current?'active':''}" data-act="buy-${id}" aria-pressed="${current}" ${current?'disabled':''}><kbd>${i+1}</kbd>${modelArt(id,g.run)}${a.name}${current?symbol('clear'):''}</button>`
 })
 return `<div class="loadout">${slots.join('')}
   <span>${g.guns.length>=3?`<b>Swaps replace ${arsenal[g.hero.gun].name}.</b> Pick a slot to change the active slot.`:`Carry up to three ${roleOf(g.run)==='Mage'?'Augments':'weapons'}. Pick a slot to equip.`}
   <small>Stored items are free to reclaim at shops.</small></span>
 </div>`
}
function shop(g){
 const {floor}=g.run,role=roleOf(g.run),orders=sortChoices(role)
 if(!orders[shopOrder])shopOrder='rarity'
 const filters=role==='Mage'?['All elements',...reactions.map(([name])=>name)]:['All','Pistols','SMGs','Shotguns','Assault','Rifles','LMGs',null,'Energy']
 function supply(id,icon,name,n,max,price,info){
   const full=n>=max
   return `<button data-act="buy-${id}" ${full||g.cash<price?'disabled':''}>
     ${glyph(icon)}<span><b>${name} <em>${n} / ${max}</em></b><small>${info}</small></span>
     <strong>${full?'Full':dollars(price)}</strong>
   </button>`
 }
 return `<section class="safehouse">
   <header><div>${kicker('Endless','Floor '+num(floor)+' clear')}<h2>Safehouse</h2></div>${wallet(g)}</header>
   <div class="supplies">
    ${supply('stim','heal','Health stim',g.stims,MAX_STIMS,Math.round((STIM_COST-(g.run.buffs.thrift?25:0))*(g.run.route===2?1.35:1)),`Buy one · Q restores ${STIM_HEAL} HP`)}
    ${supply('armor','armor','Armor',Math.ceil(g.armor),MAX_ARMOR,Math.round(ARMOR_COST*(g.run.route===2?1.35:1)),'Full refill · Absorbs 50% damage')}
    <button class="tuneKit" data-act="buy-mod-open">${symbol('settings')}<span><b>Workshop</b><small>Mods &amp; upgrades</small></span>${arrow}</button>
   </div>
   ${loadout(g)}
   <div class="sort"><h3>${roleOf(g.run)==='Mage'?'Augments':roleOf(g.run)} <small>${(g.owned||g.guns).length} / 100 owned</small></h3><select aria-label="Category" id="family" ${role==="Weaver"?"hidden":""}>${filters.map((s,i)=>!s?'':'<option value="'+(i-1)+'" '+(g.family===i-1?'selected':'')+'>'+s+'</option>').join('')}</select><label>Sort by <select id="shopOrder">${Object.entries(orders).map(([key,[title]])=>`<option value="${key}" ${key===shopOrder?'selected':''}>${title}</option>`).join('')}</select></label></div>
   <div class="shopShelf">${stock(g)}</div>
   <footer><span>${runCoat(g)||'Floor '+(floor+1)+' stats · White marks show '+arsenal[g.hero.gun].name+'.'}<small>Longer bars are better · Next shop after floor ${floor+5}</small></span>
   <div class="draftActions"><button class="deckBtn" data-act="deck-open">Build Deck <kbd>Tab</kbd></button><button class="entry hot" data-act="leave-shop">Enter floor ${floor+1} ${arrow}</button></div></footer>
 </section>`
}

// The same four silhouettes identify a coating on the card, the shop and HUD.
const seals={
 'coat-fire':'M33 1C54 14 40 25 49 30Q54 27 53 21C68 43 51 60 33 62C6 60 3 38 15 21Q15 30 21 34C19 17 35 14 33 1ZM32 56Q45 48 36 36L33 41Q31 37 29 33Q19 49 32 56Z',
 'coat-cold':Array.from({length:6},(_,i)=>{const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a)
   return 'M'+[[0,-32],[3,-28],[3,-21],[10,-25],[10,-20],[3,-15],[2,-7],[0,-3],[-2,-7],[-3,-15],[-10,-20],[-10,-25],[-3,-21],[-3,-28]].map(([x,y])=>[32+Math.round(c*x-s*y),32+Math.round(s*x+c*y)].join(' ')).join(' ')+'Z'
 }).join(''),
 'coat-electric':'M37 1 11 37H27L18 63 55 24H37L50 1ZM3 33 13 17H4L19 6 24 6ZM43 54 60 31 55 46 61 45 48 56Z',
 'coat-piercing':'M10 62 23 33 13 35 40 14 61 3 50 24 29 51 31 41ZM37 29 54 10 35 27ZM2 52 19 23 34 13 14 14ZM14 61 41 46 51 30 50 50Z'
}
function coatStyle(b){
 if(!b.modifier)return ''
 const rgb=b.color.slice(1).match(/../g).map(pair=>parseInt(pair,16))
 return ` style="--tone:${b.color};--rgb:${rgb}"`
}
function runCoat(g,hud=false){
 // A fifth-floor choice is banked when leaving the shop.
 const pick=g.run.shop&&!g.run.draftSkipped&&buffs[g.run.offers[g.run.selected]]
 const b=pick?.modifier?pick:buffs['coat-'+g.stats.modifier]
 if(!b)return ''
 return `<span class="runCoat mythic"${coatStyle(b)}>${glyph(b.icon)}${b.name}<em>${hud?'50%':'All weapons · 50% on hit'}</em></span>`
}
function coatArt(id){
 const facets=Array.from({length:4},(_,i)=>`<g transform="rotate(${i*90})">
   <path d="M-41-22 -10-53 0-58 10-53 41-22" stroke-width=".8" opacity=".7"/>
   <path d="M-26-35 -6-55 0-64 6-55 26-35 0-53Z" fill="url(#coatSheen)"/>
   <path d="M-3-49 0-53 3-49 0-45Z" fill="white" stroke="none"/>
 </g>`).join('')
 const wing=`<path d="M51 0H154M38-10 61-33H97L118-12H142M38 10 61 33H97L118 12H142" opacity=".44" stroke-width=".65"/>
    <path d="M71-2H136L78 2ZM54-17 72-23H115L76-20ZM54 17 72 23H115L76 20Z" stroke="none" fill="currentColor" opacity=".4"/>
    <path d="M69 0 75-6 81 0 75 6ZM89 0 92-3 95 0 92 3Z" fill="currentColor"/>`
 return `<svg class="perkArt" viewBox="0 0 320 140" aria-hidden="true" fill="none">
   <defs><linearGradient id="coatSheen" x1="0" x2=".32" y2="1">
     <stop stop-color="white"/><stop offset=".42" stop-color="currentColor"/><stop offset=".5" stop-color="white"/><stop offset=".66" stop-color="currentColor"/><stop offset="1" stop-color="white"/>
   </linearGradient></defs>
   <g transform="translate(160 70)" stroke="currentColor">
     ${wing}<g transform="scale(-1 1)">${wing}</g>
     <path d="M-55 0 0-55 55 0 0 55Z" fill="#080d1d" stroke-width="2"/>
     <path d="M-48 0 0-48 48 0 0 48Z" stroke-dasharray="2 3"/>
     ${facets}
     <path class="coatMark" transform="translate(-32 -32)" d="${seals[id]}" fill-rule="evenodd" fill="url(#coatSheen)" stroke-width=".7"/>
   </g>
 </svg>`
}
const glyphs={
  cold:'M32 4v56M9 18l46 28M9 46l46-28M24 10l8 8 8-8M24 54l8-8 8 8M8 27l11-3-3-11M48 51l-3-11 11-3M16 51l3-11-11-3M56 27l-11-3 3-11',
  streak:'M32 56c-26 0-25-31-11-39 0 12 6 11 6 11C37 16 27 6 27 6c19 3 15 21 15 21l6-8c8 10 10 37-16 37Zm0-22q-16 15 0 22 17-6 0-22Z',
  siphon:'M14 7h36M14 57h36M19 7v11l11 14-11 14v11M45 7v11L34 32l11 14v11M24 50l8-9 8 9Z',
  fury:'M9 24l9 5 2 11 12 9 12-9 2-11 9-5V11L32 23 9 11ZM5 41l7 9 10 4M59 41l-7 9-10 4M27 29l-5-3m15 3 5-3',
  rush:'M9 12h21l13 15-26 26H4l21-26Zm31 0h7l13 15-26 26h-7M5 22h9M5 30h6',
  heart:'M32 55 9 32C-4 14 18 0 32 17 46 0 68 14 55 32ZM9 32h12l5-8 6 16 5-10h7',
  speed:'M8 12h15l12 20-26 20H2l22-20ZM33 12h15l12 20-26 20H22l26-20Z',
  damage:'M39 5 13 36h15l-6 23 29-34H35ZM13 13l5 6m-13 1 8 4m38 18 7 3m-13 4 5 6',
  rate:'M7 43a27 27 0 1 1 50 0M13 40a20 20 0 0 1 28-26M32 36 51 20 37 40a4 4 0 1 1-5-4ZM11 51h40M23 56h18',
  reload:'M9 24a24 24 0 0 1 44-3M38 21h15V6M55 40a24 24 0 0 1-44 3m15 0H11v15M22 32h20m-6-6 6 6-6 6',
  armor:'M32 5 54 13v17Q54 45 32 59 10 45 10 30V13ZM32 14V49Q18 39 18 30V19Z',
  slide:'M3 52h48M15 45l18-14-6-13 7-4 11 20-18 11ZM31 24l-15 7H5m29 0 7-3 17 16M31 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
  focus:'M32 8a24 24 0 1 0 24 24A24 24 0 0 0 32 8ZM32 16v16l12 6M7 32h7m36 0h7M32 50v7M25 3h14',
  heal:'M23 7h18v16h16v18H41v16H23V41H7V23h16ZM12 32h11l5-5 6 11 5-6h13',
  mag:'M12 22h40v32H12ZM17 22V12l4-6 4 6v10m4 0V12l4-6 4 6v10m4 0V12l4-6 4 6v10M12 47h40M22 34h21',
  crit:'M11 31a21 21 0 1 0 42 0 21 21 0 1 0-42 0ZM3 31h17m24 0h17M32 3v17m0 23v17M32 25l6 6-6 6-6-6Z',
  dodge:'M15 51 35 13h13L28 51ZM4 24h13M4 32h8M3 40h5m32 7 14-25m-4 25 8-14'
}
function glyph(icon){
 if(seals[icon])return `<svg class="glyph" viewBox="0 0 64 64" aria-hidden="true"><path d="${seals[icon]}" fill-rule="evenodd" fill="currentColor"/></svg>`
 return `<svg viewBox="0 0 64 64" aria-hidden="true" class="glyph" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[icon]||glyphs.damage}"/></svg>`
}
function stackList(run){
 return Object.entries(run.buffs).filter(([id,n])=>buffs[id]&&n>0)
}
function statValues(s){
 const pct=value=>Math.round(value*100)+'%'
 const tail=s.role==='Mage'?[pct(s.rate),s.shield,pct(s.area||1),pct(s.recharge)]:s.role==='Weaver'?[pct(s.rate+s.tempo),pct(1+s.edge),s.reachBonus.toFixed(2)+' m',pct(s.recharge)]:[pct(s.rate),pct(s.reload),pct(s.mag),pct(s.focus)]
 return [s.maxHp,pct(s.damage),s.speed.toFixed(2)+' m/s',pct(s.mitigation??s.armor),s.slide.toFixed(2)+' s',...tail,'+'+s.heal]
}
function runStats(g,offers=[]){
 const labels=['Max HP','Damage','Speed','Resist','Slide',...(g.stats.role==='Mage'?['Cast rate','Shield','Field size','Recharge']:g.stats.role==='Weaver'?['Tempo','Melee','Reach +','Recharge']:['Fire rate','Reload','Mag size','Focus']),'HP/Kill']
 const current=statValues(g.stats)
 // Compare just the selected perk. Floor-wide gains are applied after the pick.
 const projections=offers.map(id=>statValues(playerStats({...g.run,buffs:{...g.run.buffs,[id]:(g.run.buffs[id]||0)+1}})))
 return `<div class="runStats">${labels.map((label,i)=>{
   const gains=projections.map((values,j)=>values[i]===current[i]?'':`<em class="preview${j}">${values[i]}</em>`).join('')
   return `<span>${label}<strong><b>${current[i]}</b>${gains}</strong></span>`
 }).join('')}</div>`
}
function buildList(g,full=false){
 const stack=stackList(g.run)
 if(!stack.length)return full?'<p>Clear 5 floors to reach the first shop. Each floor raises damage and speed. Kills earn cash and XP. Walk over ammo and med stims to collect automatically.</p>':''
 const active=recipes.filter(c=>g.stats?.evo?.[c.id])
 return `<div class="stackList ${full?'full':''}">${active.map(c=>'<span class="legendary" title="'+c.desc+'">◆ '+c.name+'</span>').join('')}${stack.map(([id,count])=>{
   const b=buffs[id]
   if(b.modifier)return `<span class="mythic"${coatStyle(b)}>${glyph(id)}<span>${b.name} <b>50%</b>${full?`<small>All weapons · ${b.desc}</small>`:''}</span></span>`
   return `<span class="${b.rarity}" title="${b.desc}">${glyph(glyphs[id]?id:b.icon)}<span>${b.name} <b>×${count}</b>${full?`<small>${b.desc}</small>`:''}</span></span>`
 }).join('')}</div>`
}
function draft(g){
 const run=g.run,role=roleOf(run)
 return `<section class="picks${g.levelDraft?' levelPick':''}">
   <header>
     ${g.levelDraft?`
     <div>${kicker('Endless','Floor '+num(run.floor)+' · Paused')}<h2>Level up</h2></div>
     <div class="nextFloor">${symbol('rising')}<span>Level ${num(g.levelDraft)}<small>Choose one upgrade</small></span></div>`:`
     <div>${kicker('Endless','Floor '+num(run.floor)+' clear')}<h2>Choose an upgrade</h2></div>
     <div class="nextFloor">${symbol('rising')}<span>${run.floor%5?'Floor '+num(run.floor+1):'Safehouse'}<small>${run.floor%5?'Full HP · Shop after '+Math.ceil(run.floor/5)*5:'Shop before floor '+(run.floor+1)}</small></span></div>`}
   </header>
   ${deckCapacityBar(run,true)}
   <div class="choices">${run.offers.map((id,i)=>{
     const card=buffs[id],{name,desc,rarity,max,modifier}=card,n=run.buffs[id]||0
     const disp=pickDisposition(run,id,buffs)
     const isClassCard=!!classCards[id]
     const isKeystone=rarity==='mythic'&&!modifier&&!id.startsWith('key')
     const effect=(modifier?'50% chance on hit. '+desc:desc).replace(/(\+?\d+(?:\.\d+)?[%×]?)/g,'<b>$1</b>')
     const steps=!Number.isFinite(max)||max<=1?''
       :max<=10?`<span aria-hidden="true" class="steps">${Array.from({length:max},(_,j)=>`<i class="${j<n?'on':j===n?'add':''}"></i>`).join('')}</span>`
       :`<span aria-hidden="true" class="stepsBar"><span class="stepsBarTrack"><i style="transform:scaleX(${Math.min(1,(n+1)/max)})"></i></span>${n+1}/${max}</span>`
     const takeText=modifier
       ?(disp.needsSwap?'Swap Coating · Salvage Old':'Equip Coating · 0 Slots')
       :isKeystone
         ?(disp.needsSwap?'Swap Keystone · Salvage Old':'Equip Keystone · 0 Slots')
         :disp.slotKind==='unlock'
           ?'Unlock Unique · 0 Slots'
           :disp.mode==='upgrade'
             ?`Upgrade · LV ${n} → ${n+1}${Number.isFinite(max)&&max<=10?' · Max '+max:''}`
             :disp.needsSwap
               ?'Swap Into Deck · Salvage'
               :`Equip · Slot ${disp.slotNumber} / ${disp.capacity}`
     const tierText=modifier?'Mythic Coating':isKeystone?'Mythic Keystone':(RARITY_LABELS[rarity]||rarity)
     const extraCls=disp.needsSwap?' isSwap':disp.mode==='upgrade'?' isUpgrade':''
     return `<button class="perk ${rarity}${extraCls}" data-act="buff-${i}" aria-keyshortcuts="${i+1}"${coatStyle(card)}>
        <span class="rarityFrame" aria-hidden="true"></span>
        <span class="foilGlint" aria-hidden="true"></span>
        <span class="rarityEmbers" aria-hidden="true"></span>
        <span class="quality">${rarityPips(rarity)}<span class="tierLabel">${tierText}</span>${isClassCard?`<span class="cardClassTag">· ${role}</span>`:''}<kbd>${i+1}</kbd></span>
        <span class="sigil">${modifier?coatArt(id):perkArt(id,card.icon)}</span>
        <strong>${name}</strong><span class="effect">${effect}</span>
        <span class="take">${takeText}${steps}${arrow}</span>
     </button>`
   }).join('')}</div>
   ${runStats(g,run.offers)}${buildList(g)}
   ${g.pendingSwapSlot!=null?swapOverlay(g,g.pendingSwapSlot,{glyph}):''}
 </section>`
}
function runPage(g,save,dead){
 const run=g.run
 const menu=dead?button('New endless run','endless',true):button('Resume','resume',true)+button('Build Deck','deck-open',false,'arsenal')+button('Arsenal','arsenal')+button('Controls','controls')
 return `<section class="summary">
   <div>
     ${kicker('Endless','Floor '+num(run.floor))}
     <h2>${dead?'Run over':'Paused'}</h2>
     <div class="totals"><b>${money(g.score)}<small>Score</small></b><b>${num(g.kills+run.kills)}<small>Down</small></b><b>×${g.longest}<small>Best streak</small></b></div>
     ${dead?`<p>Best floor <b>${num(save.bestFloor)}</b> &nbsp; / &nbsp; Best score <b>${money(save.bestScore)}</b></p>`:'<p>Returning to the main menu saves your progress at the start of this floor.</p>'}
     <nav>${menu}${dead?button('Back to results','over'):''}${button('Settings','settings')}${button('Main menu','home')}</nav>
   </div>
   <div class="runDetails">
     ${kicker('Your build',arsenal[g.hero.gun].name)}
     ${dead&&g.metric?'<p>+'+g.accountGain+' career XP · '+Math.round(Object.values(g.metric.damage).reduce((a,b)=>a+b,0))+' damage this floor · '+g.metric.melee+' melee kills</p>':''}
     ${wallet(g)}<div class="reserves"><span>${glyph('heal')} ${g.stims} / ${MAX_STIMS} stims</span><span>${glyph('armor')} ${Math.ceil(g.armor)} / ${MAX_ARMOR} armor</span></div>
     ${runStats(g)}
     ${buildList(g,true)}
   </div>
 </section>`
}
function replaceRun(save){
 return `<section class="story">
   ${kicker('Endless','Floor '+num(save.run.floor))}
   <h2>Start over?</h2>
   <p>Starting a new run replaces your floor ${save.run.floor} checkpoint, weapons and upgrades. Your personal bests stay intact.</p>
   <nav>${button('Keep current run','back',true)}${button('Replace run','confirm-endless')}</nav>
 </section>`
}
export function page(mode,g,save,set,playing){
 const screen=el('screen')
 clearThumbnails()
 screen.className=mode
 document.body.className=mode
 if(mode==='play'||mode==='fall'){screen.innerHTML='';return}
 let html='',heading=''
 switch(mode){
 case 'title':screen.innerHTML=title(save,set);return
 case 'draft':screen.innerHTML=draft(g);return
 case 'deck':screen.innerHTML=deckScreen(g,{glyph,symbol,kicker,confirmScrapId:g._confirmScrapId||null});return
 case 'shop':
   if(g.workshop){screen.innerHTML=workshop(g);if(g.workshop===true)mountStudio(screen);return}
   screen.innerHTML=shop(g);mountThumbnails(screen)
   el('family').onchange=e=>{g.family=Number(e.target.value);screen.querySelector('.shopShelf').innerHTML=stock(g);mountThumbnails(screen)}
   el('shopOrder').onchange=e=>{
     shopOrder=e.target.value
     const list=screen.querySelector('.shopShelf')
     list.innerHTML=stock(g);list.scrollTop=0;mountThumbnails(screen)
   }
   return
 case 'replace':screen.innerHTML=replaceRun(save);return
 case 'over':screen.innerHTML=defeat(g,save);return
 case 'run-review':screen.innerHTML=runPage(g,save,true);return
 case 'down':screen.innerHTML=defeat(g,save);return
 case 'controls':heading='Controls';html=controlsPage(g,playing);break
 case 'arsenal':heading='Arsenal';html=arsenalPage(save,g,playing);break
 case 'settings':heading='Settings';html=settingsPage(set);break
 case 'pause':screen.innerHTML=runPage(g,save,false);return
 }
 screen.innerHTML=`<section class="sheet${mode==='arsenal'?(g.run?' catalogue':playing?'':' showcase'):''}"><header>${kicker('GUNMETAL GREY','NYC')}${back}</header><h2>${heading}</h2>${html}</section>`
 if(mode==='arsenal')mountThumbnails(screen)
}
// Update the native range fill without rebuilding the settings view.
el('screen').addEventListener('input',e=>{
 if(e.target.type==='range')e.target.style.setProperty('--amount',e.target.value+'%')
})
function txt(id,s){
 const a=el(id);if(a.textContent!==String(s))a.textContent=s
}
function prompt(g,h){
 if(g.pick&&!g.pick.taken){
   if(g.pick.kind==='stim')return g.stims>=MAX_STIMS?'STIMS FULL  ·  '+MAX_STIMS+' / '+MAX_STIMS:''
   if(g.pick.kind==='ammo'){
     const f=g.pick.family,full=g.reserve[f]>=ammoMax(f)
     return ammoName(f)+' AMMO'+(full?' FULL':'')+'   ·   '+g.reserve[f]+' / '+ammoMax(f)
   }
   const gun=arsenal[g.pick.kind]
   return '[ E ]   '+gun.name+'   ·   '+gun.type
 }

 if(g.run&&!g.ammo[h.gun]&&!g.reserve?.[arsenal[h.gun].family])return 'OUT OF AMMO'
 return h.reload?'RELOADING   '+Math.floor(h.reload*100)+'%':g.slow?'FOCUS':''
}
export function mountHUD(g){
 const i=route.indexOf(g.level),[baseName,area,time]=chapters[g.level],name=g.map.venueName||baseName
 const tag=g.run?kicker('Floor '+num(g.run.floor),'Endless'):''
 el('hud').innerHTML=`<div class="location">${tag}<strong>${name}</strong><span id="left"></span></div>
 <div class="score"><small>Score</small><b id="score"></b>${g.run?`<div class="bounty"><strong id="cash"></strong><small id="lv"></small></div><div class="bar"><i id="progress"></i></div><div id="points"></div><div id="gain"></div><div id="rankup"></div>`:''}<span id="combo"></span></div>
 <div class="health">${g.run?`<div class="reserves"><span id="kits"><kbd>Q</kbd> ${glyph('heal')} <span id="kitsLeft"></span></span><span>${glyph('armor')} <span id="armorLeft"></span></span></div>`:''}<div id="mana" style="color:#73ecff;font:bold 13px monospace"></div><div class="hp"><b>✚</b> <strong id="life"></strong> <span>/ ${g.hero.maxHp}</span></div>
 <div class="bar"><i id="red"></i></div><div class="bar"><i id="blue"></i></div>
 <div id="energyWrap" hidden><div class="energyHead"><span id="energyText"></span><small>[R] VENT</small></div><div class="energyTrack"><i id="energyFill"></i></div></div>
 <div class="meter"><span id="ability" style="white-space:nowrap">RMB &nbsp; FOCUS</span><span id="slide">SLIDE</span></div>
 ${staminaMeter('stamina')+guardMeter()}</div>
 <div class="ammo">
 ${g.run?runCoat(g,true):''}
 <div id="icon"></div><div><small id="weapon"></small><div><strong id="rounds"></strong><span id="capacity"></span><span id="comboStage"></span></div>${g.run?'<small id="reserve"></small>':''}</div><div id="mag"><i></i></div></div>
 <div class="boss" hidden id="boss"><span id="bossname"></span><div class="bar"><i id="bosslife"></i></div><small id="bossmove"></small></div>
 <div id="prompt"></div><div id="notice"></div>
 <div id="learn" ${i?'hidden':''}><kbd>WASD</kbd> Move &nbsp; <kbd>Shift</kbd> Sprint &nbsp; <kbd>LMB</kbd> Attack &nbsp; <kbd>RMB</kbd> ${classes[roleOf(g.run)].skill} &nbsp; <kbd>Space</kbd> Slide ${g.run?'&nbsp; <kbd>Q</kbd> Use stim<br>Walk over ammo &amp; med stims to auto-collect &nbsp; · &nbsp; First shop after floor 5.':'&nbsp; <kbd>E</kbd> Collect'}</div>
 <div class="arrive"><div>${tag}<b>${name}</b>${g.mods?.map(i=>'<small>'+mutations[i].join(' · ')+'</small>').join('')||''}${g.foes.find(p=>p.duel?.asc)?.duel?.name||''}${g.run?.floor===1?'<small>Survive 5 floors to reach the first shop.</small>':''}</div></div>
 <div id="hit"></div>`
}
export class HUD{
 constructor(){
   this.c=el('overlay').getContext('2d')
   this.notice='';this.until=0;this.reticle=0
 }
 resize(){this.c.canvas.width=innerWidth;this.c.canvas.height=innerHeight}
 start(g){
   mountHUD(g);this.gun=-1;this.notice='';this.until=0;this.reticle=0
   this.rewards=g.run?rewardUI(g):null
 }
 draw(g,v,u){
   const h=g.hero,w=arsenal[h.gun],left=g.remaining??g.foes.length-g.kills
   showStamina(el('stamina'),h)
   showGuard(el('guard'),h)
   this.rewards?.()
   for(const e of g.events){
     if(e.type==='intercept'){
       this.until=g.real+3.2;this.notice=e.name.toUpperCase()+'  /  OPTIONAL  ·  '+dollars(e.bounty)+' + '+e.xp+' XP'
     }
     if(e.type==='conquest'){
       this.until=g.real+3;this.notice=e.name.toUpperCase()+' DOWN  /  +'+dollars(e.cash)+'  +'+e.xp+' XP'
     }
     if(e.type==='collect-ammo'){
       this.until=g.real+1.15;this.notice='+'+e.amount+' '+ammoName(e.family)+' AMMO'
     }
     if(e.type==='stim'||e.type==='collect-stim'){
       this.until=g.real+1.15;this.notice=e.type==='stim'?'HEALTH STIM USED':'+1 HEALTH STIM'
     }
     if(e.type==='clear'&&g.warlord&&!g.warlord.dead)continue
     if(e.type==='acquire'||e.type==='heal'||e.type==='clear'){
       if(e.archive||e.task)continue
       this.until=g.real+1.2;this.notice=e.type==='heal'?'+ HEALTH':e.type==='clear'?'CLEAR  /  REACH EXIT':arsenal[e.gun].name+'  /  COLLECTED'
     }
     if((e.type==='hit'||e.type==='death')&&!e.hero){this.reticle=g.real+.105;this.red=e.type==='death'}
   }
   txt('score',money(g.score).padStart(6,'0'));txt('combo',g.chain>1?'×'+g.chain+'  STREAK':'')
   if(g.run){
     txt('kitsLeft',g.stims+' / '+MAX_STIMS);txt('armorLeft',Math.ceil(g.armor)+' / '+MAX_ARMOR)
     el('kits').classList.toggle('empty',!g.stims)
   }
   txt('life',num(Math.ceil(h.hp)));txt('left',!left&&g.warlord&&!g.warlord.dead?'EXIT OPEN · OPTIONAL FIGHT':left?num(left)+' HOSTILE'+(left===1?'':'S'):'AREA CLEAR')
   const charged=w.cast||w.melee
   const maxCh=h.maxCharges||2
   txt('mana',w.cast?'⬡  EXOSUIT SHIELD   '+Math.ceil(h.shield||0)+' / '+(h.maxShield||g.stats.shield):'')
   txt('ability','RMB · '+classes[roleOf(g.run)].skill.toUpperCase()+(charged?'  '+Math.floor(h.charges||0)+'/'+maxCh:''))
   el('blue').style.transform='scaleX('+(charged?clamp((h.charges||0)/maxCh,0,1):g.focus)+')';el('red').style.transform=`scaleX(${clamp(h.hp/h.maxHp,0,1)})`
   const energyWrap=el('energyWrap')
   if(energyWrap){
     energyWrap.hidden=!w.cast
     if(w.cast){
       const eMax=h.maxEnergy||g.stats.energyMax||100,eCur=h.energy??eMax
       const eCost=Math.max(4,Math.round((w.energyCost||18)*(g.stats.energyCostMult||1)))
       txt('energyText','ENERGY  '+Math.floor(eCur)+' / '+Math.round(eMax))
       el('energyFill').style.transform=`scaleX(${clamp(eCur/eMax,0,1)})`
       energyWrap.classList.toggle('low',eCur<eCost||(h.energyLow||0)>g.time)
     }
   }
   el('hit').style.opacity=h.hurt;el('life').classList.toggle('critical',h.hp/h.maxHp<.25);el('slide').style.opacity=g.dashCd>0?.36:1
   el('learn').hidden=(g.run?g.run.floor!==1:g.level!==0)||g.real>9||g.pick!=null||h.reload>0
   const slot=g.run?g.guns.indexOf(h.gun)+1:h.gun+1
   if(h.gun!==this.gun||slot!==this.slot){
     this.slot=slot
     this.gun=h.gun;el('icon').innerHTML=w.cast?sigil(w):art(h.gun)
     el('icon').parentNode.style.setProperty('--tier',g.run?'#'+tierColors[w.tier].toString(16):'var(--white)')
     txt('capacity',w.cast?' / '+Math.round(h.maxEnergy||g.stats.energyMax||100)+' EN':w.melee?'':' / '+g.capacity(h.gun));txt('weapon',slot+'  /  '+w.name)
   }
   const boss=g.foes.find(a=>a.kind==='boss'&&a.alert&&!a.dead)
   el('boss').hidden=!boss
   if(boss){
     el('bosslife').style.transform=`scaleX(${boss.hp/boss.maxHp})`
     const b=boss.duel
     txt('bossname',(b?.name||'Boss')+'   /   '+['I','II','III'][(b?.phase||1)-1])
     txt('bossmove',b?.marks.length?b.active+'  ·  Dodge':b?.cycle?'Opening  ·  Strike':b?.hint||'')
   }
   if(w.cast){
     const eMax=h.maxEnergy||g.stats.energyMax||100,eCur=h.energy??eMax
     const eCost=Math.max(4,Math.round((w.energyCost||18)*(g.stats.energyCostMult||1)))
     txt('rounds',Math.floor(eCur))
     txt('capacity',' / '+Math.round(eMax)+' EN')
     txt('comboStage',(h.energyLow||0)>g.time?'LOW ENERGY':'')
     if(g.run){
       txt('reserve',w.element+'  ·  '+eCost+' EN / cast')
       el('reserve').classList.toggle('empty',eCur<eCost)
     }
   }else if(w.melee){
     const stageNames={
       mainSlash:'1 · SLASH',offReverseSlash:'2 · REVERSE',mainStab:'3 · STAB',cyclone:'4 · CYCLONE',
       xCross:'5 · X-REND',reverseSweep:'6 · SWEEP',twinFlurry:'7 · FLURRY',risingFlip:'8 · RISING FLIP',
       spinCleave:'9 · WHIRLWIND',twinFinisher:'10 · EXECUTION'
     }
     const moveNow=strikeFor(h)
     const activeCombo=(h.swing>0||h.comboUntil>g.time)&&(w.melee===4?stageNames[moveNow]:(h.combo?h.combo+' · '+moveNow.replace(/([A-Z])/g,' $1').toUpperCase():''))
     txt('rounds',h.guarding?'◆':h.riposteUntil>g.time?'+50%':h.comboUntil>g.time?'×'+h.combo:'∞')
     txt('comboStage',activeCombo||'')
     if(g.run){
       txt('reserve',h.guardBroken?'Block recovers at 50%':'Hold V · Block  ·  R · Counter')
       el('reserve').classList.remove('empty')
     }
   }else{
     txt('rounds',num(g.ammo[h.gun]))
     txt('comboStage','')
     if(g.run&&g.reserve){
       const n=g.reserve[w.family]
       txt('reserve',ammoName(w.family)+' reserve  '+n)
       el('reserve').classList.toggle('empty',!n)
     }
   }
   const loaded=w.cast?clamp((h.energy??100)/(h.maxEnergy||g.stats.energyMax||100),0,1):w.melee?1-(h.swing||0):g.ammo[h.gun]/g.capacity(h.gun)
   el('mag').firstChild.style.transform=`scaleX(${h.reload||loaded})`
   el('mag').classList.toggle('low',!h.reload&&loaded<=.2)
   el('mag').classList.toggle('loading',!!h.reload)
   el('left').classList.toggle('clear',!left)
   txt('prompt',prompt(g,h))
   txt('notice',this.until>g.real?this.notice:'')
   document.body.classList.toggle('slow',g.slow||!!h.boost)
   const c=this.c,W=v.w,H=v.h
   c.clearRect(0,0,W,H)
   if(g.run)drawFields(c,v,g)
   if(boss)drawDanger(c,v,boss)
   if(g.hazards?.length)drawDanger(c,v,{duel:{marks:g.hazards}})
   if(!h.dead&&!h.execution&&!h.dash)for(const p of g.foes){
     if(p.dead||!counterReady(p)||p.brawlTarget!==h.id||distance(p,h)>COUNTER_RANGE)continue
     const q=v.project(p,2.3)
     const color='#65fff1'
     c.save()
     c.translate(q.x,q.y-8)
     const size=Math.max(.88,Math.min(1.4,H/820))*1.16
     c.scale(size,size)
     c.shadowColor='#060920';c.shadowBlur=5
     c.lineWidth=2;c.strokeStyle=color;c.fillStyle='#070b1af5'
     c.beginPath();c.moveTo(0,-17);c.lineTo(17,0);c.lineTo(0,17);c.lineTo(-17,0);c.closePath();c.fill();c.stroke()
     c.shadowColor=color;c.shadowBlur=9
     c.beginPath();c.arc(0,0,20,-Math.PI/2,Math.PI*(2*Math.max(0,p.brawl/WINDUP)-.5));c.stroke()
     c.fillStyle=color
     c.font='bold 17px monospace';c.textAlign='center'
     c.fillText('R',0,6)
     c.fillRect(-26,-5,3,10);c.fillRect(23,-5,3,10)
     c.restore()
   }
   let target=null,best=1000
   if(left){
     for(const p of g.foes)if(!p.dead&&distance(h,p)<best){
       target=p;best=distance(h,p)
     }
   }else target=g.map.exit

   if(target){
     const q=v.project(target,left?1:.3)
     if(!left||q.x<10||q.x>W-10||q.y<10||q.y>H-10){
       const x=q.x-W*.5,y=q.y-H*.5,k=Math.min(1,(W*.5-86)/Math.abs(x),(H*.5-70)/Math.abs(y))
       const a=Math.atan2(y,x)
       c.save();c.translate(W*.5+x*k,H*.5+y*k);c.fillStyle=left?'#ff4859':'#68f8eb'
       c.shadowColor='#000';c.shadowBlur=6
       if(!left){c.textAlign='center';c.font='bold 16px Barlow';c.fillText('EXIT',0,23)}
       c.rotate(a);c.beginPath();c.moveTo(10,0);c.lineTo(-5,7);c.lineTo(-2,0);c.lineTo(-5,-7);c.fill();c.restore()
     }
   }
   const x=(u.mx+1)*W/2,y=(1-u.my)*H/2
   if(g.hero.civil){
     // A bright core against a dark edge stays visible over lamps and shadows.
     const radius=Math.max(3.75,Math.min(6,H*.0045))
     c.save()
     c.beginPath();c.arc(x,y,radius,0,Math.PI*2)
     c.shadowColor='#46fff5';c.shadowBlur=8
     c.strokeStyle='#051322';c.lineWidth=3.5;c.stroke()
     c.shadowBlur=0;c.fillStyle='#c0fffa';c.fill()
     c.restore()
     return
   }
   if(g.real<this.reticle){c.save();c.translate(x,y);c.rotate(Math.PI*.25);c.strokeStyle=this.red?'#ff283c':'#fff';c.lineWidth=2.4
    for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(7,0);c.lineTo(15,0);c.stroke()}c.restore()}
   c.save();c.translate(x,y);c.shadowColor='#000';c.shadowBlur=4
   c.fillStyle='#fff';c.fillRect(-1.5,-1.5,3,3)
   for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.fillRect(5+h.recoil*5,-.9,5,1.8)}
   c.restore()
 }
}
