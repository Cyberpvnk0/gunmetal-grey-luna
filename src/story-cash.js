import {gear as arsenal} from './melee.js'

import {missions,favors} from './frequency.js'
import {kitFor} from './mastery.js'

// Mission deliveries stay free. The remaining collection can be bought
// in any order, priced on base output before attachments or coatings.
const gifts=new Set([0,...missions.map(m=>m.gun)])
const prices=new Map()
for(const w of arsenal)if(!gifts.has(w.id)){
  const output=w.power*w.count/w.interval
  prices.set(w.id,w.cost??50*Math.round((350+.02*output**2)/50))
}
export const price=id=>prices.get(id)
export const shopIds=[...prices.keys()].sort((a,b)=>price(a)-price(b))

export function purchase(g,id){
  const q=g.story,s=q?.save,cost=price(id)
  if(!q?.hub||s.scene!=='base'||!cost||s.guns.includes(id)||!Number.isSafeInteger(s.cash)||s.cash<cost)return false
  // A missing kit normally means "carry the first three owned weapons".
  // Freeze that list before adding a purchase so it never changes a slot.
  s.kit??=kitFor(s)
  s.cash-=cost
  s.guns.push(id)
  g.owned.push(id)
  q.banked=true
  return true
}

export const payout=(next,side=-1)=>side>=0?500+100*side:550+50*next

export function restoreWallet(s){
  if(s.cash===undefined){
    s.cash=0
    for(let i=0;i<s.next;i++)s.cash+=payout(i)
    for(const side of s.favors)s.cash+=payout(s.next,side)
  }
  s.bounties??={}
}

// Arithmetic bits keep older masks intact and allow up to 52 posts per map.
// JS bitwise operators truncate at 32, which would pay some bounties twice.
export function validWallet(s){
  if(s.cash!==undefined&&(!Number.isSafeInteger(s.cash)||s.cash<0))return false
  if(s.bounties===undefined)return true
  if(!s.bounties||typeof s.bounties!=='object'||Array.isArray(s.bounties))return false
  return Object.entries(s.bounties).every(([key,mask])=>{
    if(!Number.isInteger(mask)||mask<0||mask>=2**52)return false
    if(key==='prologue')return mask<4
    const match=/^([mj])(0|[1-9]\d?)\.([0-3])$/.exec(key)
    return match&&(match[1]==='m'?+match[2]<missions.length:+match[2]<favors.length)
  })
}

export function payEnemy(g,p){
  const q=g.story,s=q.save
  if(q.hub||g.foes[p.id-1]!==p)return
  restoreWallet(s)
  // A crew job can be abandoned and retried after the next main mission.
  // Its identity must not depend on the main mission number.
  const job=s.side>=0?'j'+s.side:'m'+s.next
  const key=q.prologue?'prologue':job+'.'+(q.ride?3:q.stage??s.leg??0)
  const bit=2**(p.id-1)
  const paid=s.bounties[key]??0
  if(Math.floor(paid/bit)%2)return
  s.bounties[key]=paid+bit
  const amount=p.kind==='boss'?125:p.kind==='heavy'?25:15
  s.cash+=amount
  q.banked=true
  g.emit('story-cash',g.hero,{amount})
}
