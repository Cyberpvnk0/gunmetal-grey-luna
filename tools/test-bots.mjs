import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,tick} from '../multiplayer/match.mjs'

function seeded(run){
 const old=Math.random
 let seed=416
 Math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 try{return run()}finally{Math.random=old}
}

function pair(skill){
 const m=new Match('free',0,true,skill)
 const player=m.add({})
 m.start()
 m.players.length=2
 const bot=m.players[1]
 Object.assign(player,{x:0,z:2,shield:0})
 Object.assign(bot,{x:0,z:-2,shield:0,yaw:0})
 m.time=0
 return {m,player,bot}
}

test('A respawn never publishes a living player at the old death location',()=>seeded(()=>{
 const {m,player}=pair()
 Object.assign(player,{hp:0,dead:2.45})
 for(let i=1;i<=147;i++){
   m.step()
   const state=m.snapshot().players[0]
   assert.equal(state.dead>0,state.hp===0)
   assert.equal(state.hp,i===147?100:0)
   if(i<147)assert.deepEqual([state.x,state.z],[0,2])
   else assert.ok(state.shield>0)
 }
 player.hp=0;player.dead=.0004
 assert.ok(m.snapshot().players[0].dead>0)
}))

test('Bots lose sight behind cover and cannot follow hidden changes of position',()=>seeded(()=>{
 const {m,player,bot}=pair()
 m.think(bot)
 assert.equal(bot.lock,player.id)
 const memory={...bot.brain.goal}
 // The long barrier on the eastern dock interrupts this sight line.
 Object.assign(player,{x:6,z:-6})
 m.time+=.16;m.think(bot)
 assert.equal(bot.lock,0)
 assert.equal(bot.input.shoot,false)
 assert.deepEqual(bot.brain.goal,memory)
 Object.assign(player,{x:4.8,z:-5})
 m.time+=.16;m.think(bot)
 assert.equal(bot.lock,0)
 assert.deepEqual(bot.brain.goal,memory)
}))

// Pin positions to isolate response time and aim error from navigation.
function drill(skill){
 return seeded(()=>{
   const {m,player,bot}=pair(skill)
   let first=0,hits=0,shots=0
   for(let i=0;i<45/tick;i++){
     Object.assign(bot,{x:0,z:-2,vx:0,vz:0})
     player.hp=100
     m.step()
     for(const event of m.events){
       first||=m.time
       shots++
       if(event.hits.length)hits++
     }
     m.events.length=0
   }
   return {first,hits,shots,gear:bot.gear}
 })
}
test('Rookie bots react late, miss and take breaks, with distinct higher settings',()=>{
 assert.equal(new Match().skill,'rookie')
 assert.equal(new Match('free',0,true,'unknown').skill,'rookie')
 const a=drill('rookie'),b=drill('regular'),c=drill('veteran')
 assert.ok(a.first>=.60&&b.first>=.39&&c.first>=.25)
 assert.ok(a.shots>20&&a.shots<b.shots&&b.shots<c.shots)
 assert.ok(a.hits>0&&a.hits/a.shots<.65&&a.hits<b.hits&&b.hits<c.hits)
 assert.deepEqual(a.gear,b.gear)
 assert.deepEqual(b.gear,c.gear)
})

test('Practice bots turn gradually, move continuously and stay outside cover',()=>seeded(()=>{
 for(const [map,mode,skill] of [[0,'free','rookie'],[1,'teams','regular'],[2,'zone','veteran']]){
   const m=new Match(mode,map,true,skill)
   m.add({});m.start();m.time=0
   for(let i=0;i<11/tick;i++){
     const last=m.players.map(p=>({x:p.x,z:p.z,yaw:p.yaw,hp:p.hp}))
     m.step()
     for(const [j,p] of m.players.entries()){
       const prev=last[j]
       if(!p.bot||!p.hp||!prev.hp)continue
       const da=p.yaw-prev.yaw
       assert.ok(Math.abs(Math.atan2(Math.sin(da),Math.cos(da)))<=6.41*tick)
       assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<=(skill==='rookie'?4.8:15.01)*tick)
       const r=.35-1e-8
       assert.ok(!m.walls.some(w=>p.x>w.l-r&&p.x<w.r+r&&p.z>w.t-r&&p.z<w.b+r))
     }
   }
 }
}))
