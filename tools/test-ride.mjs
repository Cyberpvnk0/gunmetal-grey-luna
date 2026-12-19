import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,campaignGame,complete} from '../src/campaign.js'
import {setParty} from '../src/party.js'
import {packRoom,mirror,collectEvents} from '../src/coop-state.js'
import {rideGame,rideTime,roadEdge,roadSpeed,fallArc} from '../src/ride.js'
import {routeFor} from '../src/routes.js'

function checkpoint(difficulty='normal'){
 const s=newCampaign(difficulty)
 for(let i=0;i<5;i++)complete(s,0)
 s.gun=9;s.kit=[0,8,9];s.scene='job';s.arrived=true
 s.leg=routeFor(s).findIndex(m=>m.ride)
 return s
}
const crew=[0,1,2,3].map(id=>({id,name:'Seat '+id}))
const pad={x:0,z:0,ax:0,az:-9}
function tick(g,n,input=pad){
 for(let i=0;i<n;i++)g.step(1/120,input)
}

test('The booth pickup leads to the FDR pursuit and a retry keeps the story kit',()=>{
 const s=checkpoint()
 const g=campaignGame(s,{})
 assert.ok(g.story.ride)
 assert.equal(g.map.venueName,'FDR Drive')
 assert.equal(g.hero.gun,9)
 assert.deepEqual(g.guns,[0,8,9])
 const start=g.hero.z
 tick(g,60,{...pad,x:-1,z:-1})
 assert.ok(g.hero.z<start-2&&g.hero.x< -2)
 tick(g,190,{...pad,x:-1,z:1})
 assert.equal(g.hero.x,-roadEdge)
 assert.ok(g.foes.some(p=>p.rideActive))
 tick(g,3600)
 assert.equal(g.finish,'down')
 const retry=campaignGame(s,{})
 assert.equal(retry.time,0)
 assert.equal(retry.hero.hp,retry.hero.maxHp)
 assert.deepEqual(retry.guns,g.guns)
})

test('Either side smash throws a rider, emits one wreck and observes cooldown',()=>{
 for(const side of [-1,1]){
   const g=rideGame(checkpoint()),h=g.hero,p=g.foes[0]
   Object.assign(p,{x:side*3,z:h.z,entry:0,rideActive:true,stun:1})
   tick(g,1,{...pad,x:side,dash:true})
   tick(g,36)
   assert.ok(p.dead)
   assert.equal(g.kills,1)
   assert.equal(g.story.save.mastery?.[h.gun]?.xp??0,0,'Ramming is not a weapon kill')
   assert.equal(g.events.filter(e=>e.type==='wreck').length,1)
   assert.ok(h.x*side>=3)
   tick(g,1,{...pad,x:-side,dash:true})
   assert.equal(h.dash,0)
   assert.ok(g.dashCd>0)
 }
})

test('Running over a fallen rider adds one impact without extra kill credit',()=>{
 const g=rideGame(checkpoint()),p=g.foes[0]
 Object.assign(p,{x:0,z:-5,entry:0,rideActive:true})
 g.hit(p,1e4,1)
 p.age=.62
 const {x,z}=fallArc(p)
 Object.assign(g.hero,{x,z})
 tick(g,30)
 assert.equal(g.events.filter(e=>e.type==='overrun').length,1)
 assert.equal(g.kills,1)
 assert.equal(g.story.save.mastery[9].xp,10)
})

test('The chase uses story modifiers in Focus and vehicles explode only once',()=>{
 const s=checkpoint(),g=rideGame(s),h=g.hero,p=g.foes.find(a=>a.rideCar)
 s.mastery={9:{parts:[],xp:1360,modifier:'fire'}}
 Object.assign(p,{x:0,z:-3,entry:0,rideActive:true,stun:2})
 g.rand=()=>.07
 tick(g,180,{...pad,fire:true,focus:true})
 assert.ok(g.slow&&g.time<.58)
 assert.ok(p.dead)
 assert.ok(g.events.some(e=>e.type==='modifier'&&e.kind==='fire'))
 assert.equal(g.events.filter(e=>e.type==='wreck'&&e.car).length,1)
 assert.equal(g.story.save.mastery[9].xp,1370)
 assert.equal(g.kills,1)
 assert.ok(g.ammo[h.gun]<g.capacity(h.gun))
 assert.equal(g.foes.filter(e=>e.rideActive).length,1)
})

test('Full solo run uses live controls, arrives only after clearing Crown, and crosses 2.8km',()=>{
 const g=rideGame(checkpoint()),h=g.hero
 let closest=0,started=0
 for(let i=0;i<60*115&&!g.finish;i++){
   const p=g.foes.find(f=>f.rideActive&&!f.dead&&Math.abs(f.z)<5.2)
   const u={...pad,x:Math.sign(Math.sin(i*.04)),ax:p?.x??0,az:p?.z??-8,fire:!!p}
   g.step(1/60,u)
   if(p)started++
   closest=Math.max(closest,Math.abs(h.x))
   g.events.length=0
 }
 assert.ok(started>0&&closest>2)
 assert.equal(g.finish,'won')
 assert.ok(g.time>=rideTime&&g.time*roadSpeed>2800)
 assert.equal(g.kills,g.foes.length)
 assert.equal(g.kills,36)
})

test('The whole crew can ride and guests mirror traffic, health and the finish line',()=>{
 const g=rideGame(checkpoint('insane')),first=g.foes[0]
 const before=first.hp
 setParty(g,crew)
 assert.ok(first.hp>before*2)
 const h=g.party[1]
 h.input={...pad,x:1,z:-1,fire:true}
 const x=h.x,z=h.z
 tick(g,250)
 assert.ok(h.x>x&&h.z<z)
 const snapshot=()=>{
   const events=[]
   collectEvents(g,events)
   const message=packRoom(g,33,{mode:'play'},events)
   assert.ok(message.length<27000)
   return JSON.parse(message)
 }
 const copy=mirror(snapshot(),null,crew,1,{})
 assert.ok(copy.story.ride)
 assert.ok(copy.foes[0].rideActive&&!copy.foes[1].rideActive)
 assert.equal(copy.foes[0].hp,first.hp)
 assert.equal(copy.hero.seat,1)
 assert.ok(Math.abs(copy.time-g.time)<.001)
 g.time=rideTime
 tick(g,1)
 assert.notEqual(g.finish,'won')
 for(const p of g.foes)g.hit(p,1e4,0)
 tick(g,1)
 assert.equal(g.finish,'won')
 assert.equal(mirror(snapshot(),copy,crew,1,{}).kills,36)
})
