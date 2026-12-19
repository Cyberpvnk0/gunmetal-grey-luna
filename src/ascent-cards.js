// The short keys are persisted with the run. A recipe activates automatically.
import {roleOf} from './ascent-data.js'
const cards=[
 ['lungs','Long Game','Regenerate 12% stamina per second while walking.','speed'],
 ['coin','Loose Change','Start each floor with $32 extra.','siphon'],
 ['leather','Hard Leather','Gain 5 armor at each entrance.','armor'],
 ['cool','Cold Hands','Slides clear 25% of weapon recovery.','reload'],
 ['bleed','Payback','Gain 8% Focus when wounded.','focus'],
 ['reserve','Loaded','Start each floor with 15% more reserve ammo.','mag'],
 ['feet','Footwork','+12% sprint speed.','speed'],
 ['buckler','Iron Guard','Guard loses 4% less charge per deflection.','armor'],
 ['thrift','House Credit','Shop stims cost $25 less.','heart'],
 ['read','Study Hall','Gain 20 XP on each floor clear.','crit'],
 ['bloodrush','Blood Rush','Move 15% faster for 2s after a kill.','speed'],
 ['early','First Light','+20% damage for the first 12 seconds.','damage'],
 ['solo','Isolation','+25% damage with three or fewer targets left.','damage'],
 ['knifeWork','Close Quarters','+12% damage within 3m.','slide'],
 ['range','Across the Room','+15% damage beyond 8m.','crit'],
 ['replate','Scrap Metal','Heavy kills give 7 armor.','armor'],
 ['full','Mint Condition','+15% damage at full health.','heart'],
 ['salve','Triage','Stims restore 8 armor.','heal'],
 ['zoom','Dead Calm','+18% fire rate in Focus.','rate'],
 ['revenge','Retaliation','+20% damage for 3s after taking a hit.','fury'],
 ['blast','Chain Reaction','Every fifth kill blasts nearby enemies for 40.','damage'],
 ['stun','Flash Step','Slides stagger enemies within 2.8m.','slide'],
 ['hunt','Head Hunter','Elite kills pay $45 extra.','siphon'],
 ['dealer','Insider','Weapons cost 10% less.','reload'],
 ['perfect','Clean Exit','Unhurt floor clears award $120.','heart'],
 ['heavyHand','Armor Break','+35% damage against plated enemies.','damage'],
 ['reap','Reaper','Melee kills heal 6 HP below half health.','heal'],
 ['tide','Ebb Tide','While wounded, earn 5% Focus per second.','focus'],
 ['thorns','Thorns','Getting hit damages nearby enemies for 35.','armor'],
 ['fresh','Soft Landing','Entering a floor gives 4 seconds of immunity.','dodge'],
 ['phantom','Phantom Step','Slides leave a 60 damage pulse.','slide'],
 ['cashback','Cashback','Gain $4 for each elimination in Focus.','siphon'],
 ['lock','Lock In','A kill restores 12% of your current magazine.','mag'],
 ['echoes','Shock Therapy','Stims stun nearby enemies for 2 seconds.','heal'],
 ['frost','Permafrost','Hits slow nearby foes for 0.8 seconds.','focus'],
 ['duel','Vendetta','Boss hits restore 2 HP every second.','heart'],
 ['blitz','Blitz','Every fourth kill resets your slide.','speed'],
 ['toll','Death Toll','Every sixth kill gives 6 armor.','armor'],
 ['feast','Feast','Boss kills permanently add 4 maximum HP.','heal'],
 ['comboKing','Showtime','At ×6 streak, gain 30% damage.','damage'],
 ['dilation','Time Dilation','Counters grant 2 seconds of free Focus.','focus'],
 ['market','Black Market','20% off all Workshop attachments.','siphon'],
 ['discharge','Discharge','Deflecting sends out a 75 damage pulse.','armor'],
 ['smite','Aftershock','Elite kills blast nearby enemies for 100.','damage'],
 ['loaded','Bottomless','A 20% chance to keep the round you fire.','mag'],
 ['leech','Blood Bank','Every tenth kill awards a stim.','heart'],
 ['nova','Gravity Well','Every eighth kill pulls in nearby enemies and deals 100.','focus'],
 ['immortal','Deathless','Ignore a fatal hit once per ten floors.','heart'],
 ['entropy','Entropy','Each different upgrade adds 1% damage.','damage'],
 ['timeLord','Borrowed Seconds','Kills extend Focus by 0.4 seconds.','focus']
]
export const extra=Object.fromEntries(cards.map(([id,name,desc,icon],i)=>[id,{name,desc,icon,max:1,
 rarity:i<10?'common':i<20?'uncommon':i<30?'rare':i<40?'epic':i<46?'legendary':'mythic'}]))
export const recipes=[
 ['Inferno','coat-fire blast bloodrush','inferno'],['White Noise','frost stun','ice'],['Storm Front','discharge buckler','storm'],
 ['Kill Switch','blitz speed','quick'],['Compound Interest','bounty dealer','dividend'],['Phoenix','heart medic grace','phoenix'],
 ['Night Shift','study read','school'],['Razor Wire','edge knifeWork','razor'],['Red Mist','reap drain','blood'],
 ['Ironclad','leather armor','iron'],['Gunrunner','mag reload rate','runner'],['Overkill','crit raw','overkill'],
 ['Cold Fusion','calm focus','fusion'],['Kingmaker','giant hunt','king'],['Phantom Drive','phantom dodge','drive']
].map(([name,keys,id],i)=>({name,keys:keys.split(' '),id,desc:['Every kill ignites a 4m blast','Slide freezes for 3s','Double deflection damage',
 '+0.8 speed','Double bounty bonus','Stims restore full HP','+5 XP per kill','+30% melee damage','+5 HP per kill',
 '+12% protection','+20% rate and reload','+12% crit chance','Double Focus recovery','+45% boss damage','Double slide damage'][i]}))
export const evolutions=b=>Object.fromEntries(recipes.filter(r=>r.keys.every(k=>b[k])).map(r=>[r.id,true]))
export function rankStats(run,s){
 const b=run.buffs,e=s.evo=evolutions(b)
 switch(run.operator){
 case 8:s.extraShield=12;break
 case 9:s.area=1.24;break
 case 10:s.reachScale=1.12;break
 case 11:s.recharge=1.25;break
 case 1:s.speed+=.7;s.crit+=.12;break
 case 2:s.maxHp+=22;s.edge+=.24;break
 case 3:s.precision*=.65;s.slide*=.78;break
 case 4:s.rate+=.18;s.mag+=.28;break
 case 5:if(s.modifier==='none')s.modifier='fire';s.heal+=3;break
 case 6:s.armor+=.18;s.maxHp+=14;break
 case 7:s.maxHp+=25;s.damage+=.15;s.rate+=.1;s.speed+=.5;s.armor+=.1;break
 }
 if(e.iron)s.armor+=.12
 if(e.quick)s.speed+=.8
 if(e.runner){s.rate+=.2;s.reload+=.2}
 if(e.razor)s.edge+=.3
 if(e.overkill)s.crit+=.12
 if(e.blood)s.heal+=5
 if(b.entropy)s.damage+=Object.keys(b).length*.01
 s.maxHp+=run.bonusHP||0
 s.role=roleOf(run)
 if(s.role==='Mage'){s.maxHp=Math.round(s.maxHp*1.06);s.speed*=.86;s.shield=Math.ceil(s.maxHp*.32)+(s.extraShield||0)+10*(b.ward||0)}
 if(s.role==='Weaver')s.maxHp=Math.ceil(s.maxHp*.79)
 s.recharge=(s.recharge||1)+.12*(b.flux||0)
 s.fittings=run.fittings
 s.grades=run.grades
 return s
}
export function pulse(g,h,origin,radius,power,freeze=0,pull=false){
 if(g.ripple)return
 g.ripple=true
 try{
  g.emit('spark',origin)
  for(const other of g.foes){
   if(other.dead||other.captured)continue
   const x=other.x-origin.x,z=other.z-origin.z,d=Math.hypot(x,z)
   if(d>=radius)continue
   if(freeze&&!other.duel)other.stun=Math.max(other.stun,freeze)
   if(pull&&!other.duel){other.shoveYaw=Math.atan2(-x,-z);other.shove=Math.min(3,d)}
   if(power){
     g.emit('modifier',origin,{kind:pull?'electric':'fire',dx:x/(d||1),dz:z/(d||1),endX:other.x,endZ:other.z,link:true})
     g.hit(other,power*g.stats.damage,Math.atan2(x,z),h,false)
   }
  }
 }finally{g.ripple=false}
}
export function onKill(g,h,p,state,weapon){
 const b=g.run.buffs,e=g.stats.evo
 if(b.bloodrush)h.haste=g.time+2
 if(b.replate&&p.kind==='heavy'||b.toll&&g.kills%6===0)g.armor=Math.min(65,g.armor+(p.kind==='heavy'&&b.replate?7:6))
 if(b.reap&&weapon.melee&&h.hp<h.maxHp/2)h.hp=Math.min(h.maxHp,h.hp+6)
 if(b.blitz&&g.kills%4===0)state.dashCd=0
 if(b.lock&&!weapon.melee)state.ammo[h.gun]=Math.min(g.capacity(h.gun),state.ammo[h.gun]+Math.ceil(.12*g.capacity(h.gun)))
 if(b.leech&&g.kills%10===0)g.stims=Math.min(3,g.stims+1)
 if(b.timeLord&&h.boost)state.focus=Math.min(1,state.focus+.068)
 if(b.feast&&p.duel)g.run.bonusHP=(g.run.bonusHP||0)+4
 const nova=b.nova&&g.kills%8===0
 const dmg=(nova?100:0)+(b.smite&&p.elite?100:0)+(e.inferno?55:b.blast&&g.kills%5===0?40:0)
 if(dmg)pulse(g,h,p,nova?6:4,dmg,0,nova)
}
export function cardHit(g,p,h,dmg){
 const b=g.run.buffs,e=g.stats.evo,d=Math.hypot(p.x-h.x,p.z-h.z)
 if(b.duel&&p.duel&&!(h.siphonAt>g.time)){h.hp=Math.min(h.maxHp,h.hp+2);h.siphonAt=g.time+1}
 if(b.frost&&!g.ripple)for(const a of g.foes)if(!a.dead&&Math.hypot(a.x-p.x,a.z-p.z)<2.25)a.chilledUntil=g.time+.8
 return dmg*(1+(b.early&&g.real<12?.2:0)+(b.solo&&g.foes.length-g.kills<=3?.25:0)+
  (b.knifeWork&&d<3?.12:b.range&&d>8?.15:0)+(b.full&&h.hp>=h.maxHp?.15:0)+
  (b.revenge&&h.revenge>g.time?.2:0)+(b.heavyHand&&p.plating>0?.35:0)+
  (b.comboKing&&g.chain>=6?.3:0)+(p.duel&&e.king?.45:0))
}
