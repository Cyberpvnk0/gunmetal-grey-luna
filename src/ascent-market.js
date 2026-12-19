import {runGear} from './melee.js'
import {bank,gunCost} from './economy.js'
import {playerStats} from './run.js'
import {attachmentsFor,storyParts} from './mastery.js'
import {traits,traitText} from './arsenal.js'
import {recipes} from './ascent-cards.js'
import {pveStats} from './weapon-stats.js'
import {parts as slots,compatible} from './class-gear.js'
import {routes,starter} from './ascent-data.js'
const blueprints=[
 ['Aperture','+28% field width'],['Horizon','+25% targeting range'],['Oscillator','+15% casting speed'],
 ['Hot boot','Swap in 24 ms'],['Overclock','+15% power'],['Spillover','Delayed splash for 18% damage'],
 ['Conductor','Arc to a nearby target for 19% damage'],['Feedback','Double damage on the first cast every five cycles'],
 ['Recursion','Repeat 21% damage after 240 ms'],['Reclaim','+1 shield per target hit']
]
const edges=[['Dense core','+8% damage'],['Flywheel','+45% third hit damage'],['Carbide','+35% vs armor'],['Resonance','Repeat 21% damage after 240 ms'],['Counterweight','Hits restore 6.5% stamina']]
const guns=[['Match chamber','+8% damage'],['Extended magazine','+22% capacity'],['Tungsten core','+12 points of penetration'],['Binary trigger','10% shorter recovery on hit during streaks'],['Pull tabs','+12% reload speed']]
export function modules(w){
 const extra=w.cast?blueprints:w.melee?edges:guns
 return slots.map((id,i)=>{
   if(!w.cast&&i<5){
     if(w.blast&&i===3)return {id,level:5,name:'Burst timer',description:'Cluster blasts land 30% sooner · +8% blast radius'}
     if(w.blast&&i===4)return {id,level:6,name:'HE payload',description:'+10% damage'}
     return attachmentsFor(w.id)[i]
   }
   const [name,description]=w.blast&&id==='lens'?['Fragment sleeve','+14% blast radius']:w.blast&&id==='link'?['Auto loader','10% shorter recovery during streaks']:extra[i-(w.cast?0:5)]
   return {id,name,description,level:i+2}
 })
}
const btn=(action,label,disabled=false)=>'<button data-act="buy-mod-'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const partCost=(r,a)=>(r.buffs.market?100:125)*a.level
function prices(r,id){
 const grade=r.grades?.[id]||0
 return {grade,upgrade:400+grade*325,refund:Math.floor(gunCost(id)*.42)}
}
function threatMark(i){
 const flank=`<path fill="currentColor" d="M0 17 42 30 46 57 39 71 25 77 20 94 5 100 7 75 17 65 0 54Z"/>
 <path fill="#0a101c" d="M0 17 37 32 26 35 9 31 0 45ZM6 44 37 39 31 54 14 55ZM0 54 12 67 0 64ZM42 50 34 65 18 72 28 60ZM13 78 24 73 16 92Z"/>
 <path fill="#fff" d="M12 46 33 43 26 51 20 51Z"/>
 <path fill="#151b28" opacity=".48" d="M0 22 9 31 0 45 0 54 6 70 0 99ZM37 32 46 57 34 49Z"/>
 ${i?'<path fill="currentColor" d="M7 28 54 15 42 36 9 40 0 50ZM53 26 64 12 53 47 45 55Z M42 67 29 93 30 78Z"/><path fill="white" d="M4 36 54 15 20 32Z"/>':''}
 ${i===2?'<path fill="currentColor" d="M17 21 42 -4 50 -29 55 -7 47 13ZM57 14 79 -4 65 25ZM47 61 71 35 56 71 32 92Z"/><path fill="white" d="M50 -29 55 -7 47 13 51 -8Z M47 61 71 35 55 58Z"/>':''}`
 return `<svg viewBox="-120 -39 240 154" aria-hidden="true"><g stroke="currentColor" fill="none" opacity=".48"><circle cy="45" r="65" stroke-dasharray="85 17"/><circle cy="45" r="71" stroke-dasharray="1 6"/><path d="M-108 45H-67M67 45H108M0 -36V5"/></g>
 <g class="crest">${flank}<g transform="scale(-1 1)">${flank}</g></g></svg>`
}
function routePicker(floor){
 return `<section class="routePicker"><header><div><small>Floors ${String(floor+1).padStart(2,'0')} — ${floor+5}</small><h2>Choose difficulty</h2></div>${btn('close','Back to shop')}</header>
 <div class="routeDeck">${routes.map(([name,desc],i)=>`<button class="threat t${i}" data-act="path-${i}">
 <span class="insignia">${threatMark(i)}</span><strong>${name}</strong><span class="resistance">${desc}</span>
 <span class="dangerLine"><span>Enemy health &amp; density</span><b>${['Base','+35% HP · +18% pack','1.55× HP · +50% horde'][i]}</b></span>
 <span class="dangerLine"><span>Damage &amp; aggression</span><b>${['Base','+35% · faster fire','1.60× · fierce'][i]}</b></span>
 <span class="dangerLine"><span>Elites &amp; supplies</span><b>${['Standard','More elites','Floor 1 elites · leaner stims'][i]}</b></span>
 <span class="payout"><b>${['Standard','+35%','+80%'][i]}</b> Cash &amp; XP</span>
 <span class="legend">${i===2?'★ Guaranteed legendary per floor':'Standard floor rewards'}</span>
 <span class="chooseThreat">Select ${name} &nbsp; →</span></button>`).join('')}</div></section>`
}
export function workshop(g){
 const id=g.hero.gun,w=runGear[id],r=g.run,{grade,upgrade,refund}=prices(r,id)
 const active=recipes.filter(c=>c.keys.every(k=>r.buffs[k]))
 const parts=r.fittings?.[id]||[],paid=r.paid?.[id]||[]
 if(g.workshop==='route')return routePicker(r.floor)

 return '<section class="ascentBody wide"><header><small>Workshop &nbsp; / &nbsp; $'+g.cash+'</small>'+btn('close','Back to shop')+'</header>'+(`<figure class="workbench"><canvas class="lockerDisplay" data-preview="${id}" data-parts="${storyParts(id,parts)}" tabindex="0" aria-label="Rotate ${w.name} with the arrow keys"></canvas><figcaption>Drag to rotate · Double-click to reset</figcaption></figure>`)+'<h3>'+(w.cast?'Augment · ':'')+w.name+' &nbsp; '+(' · '+grade+' / 10')+'</h3>'+
 ('<p>'+(w.effect|| (w.blast?'Cursor blast · '+pveStats(id,{stats:g.stats}).radius.toFixed(2)+' m radius':w.trait!=null?traits[w.trait]+' · '+traitText[w.trait]:'Standard issue'))+'</p><div class="tabs">'+btn('upgrade','Upgrade +6% power · +2.5% rate &nbsp; '+(grade>=10?'Max':'$'+upgrade),grade>=10||g.cash<upgrade)+
 btn('sell','Sell '+w.name+' · $'+refund,id===starter(r)||!refund)+'</div><h3>'+(w.cast?'Suit circuits':w.melee?'Augments':'Attachments')+' · '+parts.length+' / 3</h3>'+(r.buffs.market?'<small>Black Market · 20% off</small>':'')+
 modules(w).map((a,i)=>{
   const on=parts.includes(a.id),owned=paid.includes(a.id),cost=partCost(r,a)
   return '<article>'+btn('part'+i,(on?'Remove':owned?'Fit':'$'+cost)+' · '+a.name,!on&&(parts.length>=3||!owned&&g.cash<cost))+' '+a.description+'</article>'
 }).join(''))+
 (active.length?'<h3>Active evolutions</h3>'+active.map(c=>'<p>'+c.name+' · '+c.desc+'</p>').join(''):'')+'</section>'
}
export function market(g,key){
 const r=g.run,id=g.hero.gun,w=runGear[id]
 if(!r?.shop||!compatible(r,w)||!g.owned.includes(id))return false
 if(key==='close'||key==='open'){g.workshop=key==='open';return true}
 if(g.workshop!==true)return false
 const {grade,upgrade,refund}=prices(r,id)
 const n=Number(key.match(/[0-9]+$/)?.[0])
 if(key==='upgrade'&&grade<10&&g.cash>=upgrade){
   g.cash-=upgrade;(r.grades??={})[id]=grade+1
 }else if(key==='sell'&&id!==starter(r)&&refund&&g.owned.includes(id)){
   g.cash+=refund;g.guns=g.guns.filter(v=>v!==id);g.owned=g.owned.filter(v=>v!==id)
   if(!g.guns.length)g.guns.push(starter(r))
   for(const t of [r.grades,r.fittings,r.paid])if(t)delete t[id]
   g.equip(g.guns[0])
 }else if(/^part[0-9]$/.test(key)){
   const a=modules(w)[n]
   if(!a)return false
   const list=(r.fittings??={})[id]??=[],paid=(r.paid??={})[id]??=[]
   if(list.includes(a.id))list.splice(list.indexOf(a.id),1)
   else{
     if(list.length>=3)return false
     if(!paid.includes(a.id)){
       if(g.cash<partCost(r,a))return false
       g.cash-=partCost(r,a);paid.push(a.id)
     }
     list.push(a.id)
   }
 }else return false
 bank(g);g.stats=playerStats(r)
 return true
}
