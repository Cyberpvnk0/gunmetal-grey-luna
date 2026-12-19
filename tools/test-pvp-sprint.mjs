import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,tick,stepMotion} from '../multiplayer/match.mjs'
import {MotionBuffer,Prediction} from '../src/pvp-motion.js'

function duel(){
 const m=new Match('free',0,false)
 const p=m.add({name:'A'})
 m.add({name:'B'})
 m.start()
 m.time=1
 Object.assign(p,{x:0,z:0})
 const step=input=>{m.input(p,input);m.step()}
 return {m,p,step}
}

test('Arena sprint is held, movement-only and server-controlled. Space still slides independently.',()=>{
 const {m,p,step}=duel()
 step({sprint:true})
 assert.equal(p.stamina,1)
 assert.equal(p.sprinting,false)
 step({x:1,sprint:true})
 assert.equal(p.dash,0)
 assert.equal(p.sprinting,true)
 assert.ok(Math.abs(p.vx-6.28*.36*1.35)<1e-8)
 const charge=p.stamina
 step({x:1,sprint:true,dash:true,stamina:1})
 assert.ok(p.dash>0)
 assert.equal(p.sprinting,false)
 assert.equal(p.stamina,charge)
 while(p.dash)step({x:1,sprint:true})
 assert.equal(p.stamina,charge)
 step({x:1,sprint:true})
 assert.ok(p.stamina<charge)
 for(let i=0;i<30;i++)m.step()
 assert.equal(p.sprinting,false,'stale movement must expire after a disconnect')
})

test('Exhaustion, recharge and respawn publish authoritative stamina to every client',()=>{
 const {m,p,step}=duel()
 for(let i=0;i<240;i++)step({x:i%60<30?1:-1,sprint:true,stamina:1,sprintLocked:false})
 const state=m.snapshot().players[0]
 assert.equal(state.sprinting,false)
 assert.equal(state.stamina,0)
 assert.equal(state.sprintLocked,true)
 assert.equal(state.sprintDelay,.55)
 for(let i=0;i<77;i++)step({z:1,sprint:true})
 assert.ok(p.sprintLocked&&p.stamina<.25)
 step({z:1,sprint:true})
 assert.equal(p.sprintLocked,false)
 step({z:1,sprint:true})
 assert.equal(p.sprinting,true)
 Object.assign(p,{hp:0,dead:tick})
 m.step()
 assert.equal(p.stamina,1)
 assert.equal(p.sprinting,false)
 assert.equal(p.sprintDelay,0)
 assert.equal(p.sprintLocked,false)
})

test('Input replay, sub-tick practice rendering and remote animation follow sprint state',()=>{
 const {m,p}=duel(),actor={...p},prediction=new Prediction([],1.06)
 const packets=[]
 prediction.accept(m.snapshot().players[0],true)
 for(let seq=1;seq<=375;seq++){
   const u={x:seq%60<30?1:-1,z:0,yaw:0,seq,sprint:seq<350,dash:seq===16}
   stepMotion([],p,u,1.06)
   p.seq=seq
   if(seq%3===0)packets.push(m.snapshot().players[0])
   if(packets.length>2)prediction.accept(packets.shift())
   prediction.place(actor,u,tick)
   assert.equal(actor.sprinting,p.sprinting)
   for(const key of ['stamina','sprintDelay','sprintLocked'])assert.equal(prediction.state[key],p[key])
   assert.ok(Math.abs(actor.x-p.x)<.002)
 }
 // Sampling a fractional frame cannot grant extra speed at exhaustion.
 Object.assign(p,{stamina:.08,sprintLocked:true,sprinting:false,vx:0,input:{sprint:true,x:1}})
 prediction.place(actor,p.input,tick/2,{elapsed:tick/2,player:p})
 assert.ok(Math.abs(actor.vx-6.28*1.06*.36*.5)<1e-8)
 const remote=new MotionBuffer(true)
 remote.push(m.snapshot(),0)
 p.sprinting=true
 m.time+=tick
 remote.push(m.snapshot(),tick)
 actor.net=p
 remote.sample(tick,tick*.75)
 remote.place(actor,tick)
 assert.equal(actor.sprinting,true)
})
