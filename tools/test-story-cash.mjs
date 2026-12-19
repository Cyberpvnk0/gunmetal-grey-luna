import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gear as arsenal} from '../src/melee.js'
import {newCampaign,validStory,restoreCampaign,campaignGame,complete} from '../src/campaign.js'
import {missions} from '../src/frequency.js'
import {kitFor,lockerAction} from '../src/mastery.js'
import {price,purchase,shopIds,payout} from '../src/story-cash.js'
import {setParty} from '../src/party.js'
import {packRoom,mirror,collectEvents} from '../src/coop-state.js'

const play=s=>campaignGame(s,{blood:false})
const restore=s=>restoreCampaign(JSON.parse(JSON.stringify(s)),{})
const job=(s,leg=0,side=-1)=>play(Object.assign(s,{scene:'job',leg,side}))

test('Story pays once per enemy across checkpoints, retries and abandoned jobs',()=>{
  const s=newCampaign()
  assert.equal(s.cash,0)
  s.scene='prologue'
  const intro=play(s)
  intro.hit(intro.foes[0],999,0)
  assert.equal(s.cash,15)
  const replay=play(s)
  for(const p of replay.foes)replay.hit(p,999,0)
  assert.equal(s.cash,30)
  assert.ok(replay.story.banked)
  const first=job(s,1)
  first.hit(first.foes[0],999,0)
  const saved=restore(s),cash=s.cash
  const retry=job(saved,1)
  retry.hit(retry.foes[0],999,0)
  assert.equal(saved.cash,cash)
  const second=job(saved,2)
  second.hit(second.foes[0],999,0)
  assert.ok(saved.cash>cash)
  const boss=job(saved,2),prior=saved.cash
  Object.assign(boss.story.chief,{dead:false,offstage:false,age:0})
  boss.hit(boss.foes.at(-1),10000,0)
  assert.equal(saved.cash,prior+125)
  complete(saved,0)
  assert.equal(saved.cash,prior+125+payout(0))
  assert.ok(saved.cash>=price(shopIds[0])&&saved.cash<price(shopIds.at(-1)))
  complete(saved,0)
  const side=job(saved,0,0)
  side.hit(side.foes[0],999,0)
  delete saved.leg;saved.side=-1;saved.scene='base'
  complete(saved,0)
  const before=saved.cash,again=job(saved,0,0)
  again.hit(again.foes[0],999,0)
  assert.equal(saved.cash,before)
  complete(saved,0)
  assert.equal(saved.cash,before+payout(3,0))
  assert.ok(validStory(saved))
})

test('Highway kills including side smashes share one host wallet with guests',()=>{
  const s=newCampaign()
  while(s.next<5)complete(s,0)
  const crew=[{id:0,name:'Host'},{id:1,name:'Guest'}]
  const g=job(s,3),before=s.cash
  setParty(g,crew)
  assert.ok(g.story.ride)
  const p=g.foes.at(-1)
  p.rideActive=true
  g.hit(p,1000,0,g.party[1],false)
  assert.equal(s.cash,before+15)
  const events=[]
  collectEvents(g,events)
  const msg=JSON.parse(packRoom(g,2,{mode:'play'},events))
  const guest=mirror(msg,null,crew,1,{blood:false})
  assert.equal(guest.story.save.cash,s.cash)
  assert.equal(guest.events.find(e=>e.type==='story-cash').amount,15)
  const retry=play(restore(s)),foe=retry.foes.at(-1)
  foe.rideActive=true
  retry.hit(foe,1000,0)
  assert.equal(retry.story.save.cash,s.cash)
})

test('The Story store complements deliveries and never changes equipped slots on purchase',()=>{
  assert.equal(shopIds.length,24)
  assert.equal(new Set([0,...missions.map(m=>m.gun),...shopIds]).size,arsenal.length)
  const s={...newCampaign(),scene:'base'},g=play(s)
  const id=shopIds.at(-1)
  assert.equal(purchase(g,id),false)
  s.cash=price(id)
  for(const bad of [0,missions[0].gun,String(id),-1,12345])assert.equal(purchase(g,bad),false)
  assert.ok(purchase(g,id))
  assert.equal(s.cash,0)
  assert.deepEqual(g.guns,[0])
  assert.deepEqual(kitFor(restore(s)),[0])
  assert.deepEqual(g.owned,[0,id])
  assert.ok(lockerAction(g,'equip',id))
  s.cash=50000
  assert.equal(purchase(g,id),false)
  assert.equal(s.cash,50000)
  const mission=job(s)
  assert.equal(purchase(mission,shopIds[0]),false)
  assert.equal(s.cash,50000)
})

test('Legacy campaign cash backfills only completed reports, once, preserving progression',()=>{
  const s=newCampaign()
  for(let i=0;i<3;i++)complete(s,0)
  s.side=0;complete(s,0)
  s.mastery={0:{xp:120,parts:['relay'],modifier:'none'}}
  delete s.cash;delete s.bounties
  const old=restore(s)
  assert.equal(old.cash,payout(0)+payout(1)+payout(2)+payout(3,0))
  assert.deepEqual(old.mastery,s.mastery)
  assert.deepEqual(old.guns,s.guns)
  old.cash=0
  assert.equal(restore(old).cash,0)
  for(const cash of [-1,'25',.2,null,NaN])assert.equal(validStory({...old,cash}),false)
  for(const bounties of [null,[],{bogus:1},{'m0.2':-1},{prologue:4}])assert.equal(validStory({...old,bounties}),false)
})
