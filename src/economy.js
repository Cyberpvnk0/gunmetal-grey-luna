import {allowed} from './class-gear.js'
import {runGear as arsenal} from './melee.js'

export const MAX_GUNS=3, MAX_STIMS=3, STIM_HEAL=42, MAX_ARMOR=65
export const STIM_COST=225, ARMOR_COST=600

const bounties={
  guard:{xp:11,cash:13},runner:{xp:13,cash:15},ace:{xp:18,cash:20},
  heavy:{xp:22,cash:26},boss:{xp:110,cash:375}
}
export const bounty=kind=>bounties[kind]??bounties.guard

// XP stays cumulative. Level one starts at zero and the cost of each
// subsequent level rises by 40. The inverse avoids looping on large saves.
export function progress(xp){
  const n=Math.floor((Math.sqrt(16900+80*xp)-130)/40)
  if(n>=99)return {level:100,into:1,needed:1}
  return {level:n+1,into:xp-n*(130+20*n),needed:150+40*n}
}
const output=w=>w.power*w.count/w.interval
// Rank within rarity by sustained output. Early purchases stay accessible.
const gates=arsenal.map(w=>{
  if(w.unique)return 100
  if(w.cast||w.melee)return w.level??[1,1,3,8,15,24][w.tier]
  const band=arsenal.filter(a=>!a.cast&&!a.melee&&a.tier===w.tier).sort((a,b)=>output(a)-output(b))
  return [1,2,5,10,16,23][w.tier]+Math.floor([0,0,3,5,6,7][w.tier]*band.indexOf(w)/band.length)
})
export const gunLevel=id=>gates[id]
export function gunCost(id){
  const w=arsenal[id]
  if(w.unique)return 50000
  if(w.cast)return w.cost
  if(w.melee)return Math.round(w.cost*[1,1,1.08,1.22,1.34,1.48][w.tier]/25)*25
  if(w.blast)return 10500
  if(!w.tier)return 0
  // Use base values, including multi-hit attacks. Perks never inflate prices.
  const output=w.power*w.count/w.interval
  return Math.round((.026*output**2+2*output)*(1+Math.min(.52,Math.max(0,(output-185)/500)))/25)*25
}

export const priceFor=(r,id)=>arsenal[id].unique?50000:Math.floor(gunCost(id)*(r.buffs.dealer?.9:1))
export function bank(g){
  Object.assign(g.run,{guns:g.guns.slice(),owned:g.owned.slice(),equipped:g.hero.gun,cash:g.cash,
    xp:g.xp,armor:g.armor,stims:g.stims})
}

// The shop is a checkpoint. All checks precede mutation, including for
// repeated presses and for previously purchased equipment.
export function purchase(g,key){
  const r=g.run
  if(!r?.shop||r.floor%5!==0||!r.clear)return false
  let cost
  const routeCost=r.route===2?1.35:1
  if(key==='stim'){
    if(g.stims>=MAX_STIMS)return false
    cost=Math.round((STIM_COST-(r.buffs.thrift?25:0))*routeCost)
  }else if(key==='armor'){
    if(g.armor>=MAX_ARMOR)return false
    cost=Math.round(ARMOR_COST*routeCost)
  }else{
    if(!/^\d+$/.test(key))return false
    const id=Number(key)
    if(!allowed(r,arsenal[id])||g.hero.gun===id)return false
    const owned=g.owned.includes(id)
    if(!owned&&progress(g.xp).level<gunLevel(id))return false
    cost=owned?0:priceFor(r,id)
  }
  if(g.cash<cost)return false
  g.cash-=cost
  if(key==='stim')g.stims++
  else if(key==='armor')g.armor=MAX_ARMOR
  else{
    const id=Number(key)
    if(!g.owned.includes(id))g.owned.push(id)
    if(!g.guns.includes(id)){
      if(g.guns.length<MAX_GUNS)g.guns.push(id)
      else g.guns[g.guns.indexOf(g.hero.gun)]=id
    }
    g.equip(id)
  }
  bank(g)
  return true
}
