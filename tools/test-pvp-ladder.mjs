import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arsenal} from '../src/arsenal.js'
import {Match,stepMotion} from '../multiplayer/match.mjs'
import {ladder,ladderKit,katana,profile,modes} from '../multiplayer/rules.mjs'

function duel(stage=0){
  const m=new Match('ladder',0,false)
  const a=m.add({gun:29,mods:[1,4],xp:1e4}),b=m.add({})
  m.start();m.time=3
  Object.assign(a,{x:0,z:0,yaw:0,shield:0,stage})
  Object.assign(b,{x:0,z:2,hp:100,shield:0})
  m.arm(a);a.cd=0
  return {m,a,b}
}
test('Every gun in increasing power order, one final blade, no profile shortcuts',()=>{
  const ideal=w=>w.power*w.count/(w.interval+w.load/w.cap)
  const order=arsenal.slice().sort((a,b)=>a.tier-b.tier||ideal(a)-ideal(b)).map(w=>w.id)
  assert.deepEqual(ladder,[...order,katana])
  assert.equal(modes.ladder.target,32)
  assert.equal(profile({xp:99999,gun:katana}).gun,0)
  let dps=0
  for(const id of order){
    const w=ladderKit(id)
    const power=w.power*w.count*w.cap/((w.cap-1)/w.rate+w.load)
    assert.ok(power>dps)
    assert.equal(w.cap,arsenal[id].cap)
    dps=power
  }
  const {m,a}=duel()
  assert.equal(m.info().seconds,240)
  assert.equal(a.gear,ladderKit(ladder[0]))
  assert.equal(m.snapshot().players[0].stage,0)
})
test('A multi-kill grants both eliminations without skipping the final weapon',()=>{
  const {m,a,b}=duel(ladder.length-2),c=m.add({})
  Object.assign(b,{x:-.3,z:2,hp:1})
  Object.assign(c,{x:.3,z:2,hp:1,shield:0})
  m.shoot(a)
  assert.equal(a.k,2)
  assert.equal(a.stage,ladder.length-1)
  assert.equal(a.gear.id,katana)
  assert.equal(m.phase,'live')
  m.spawn(a)
  assert.equal(a.gear.id,katana)
  // A random respawn can have its back against the pier wall. Return
  // both actors to open space before checking the final strike.
  Object.assign(a,{x:0,z:0,yaw:Math.PI})
  Object.assign(b,{x:0,z:-1.5,hp:100,shield:0,dead:0})
  m.shoot(a)
  assert.equal(m.win,a.id)
  assert.equal(m.snapshot().events.at(-1).hits[0].fatal,true)
})
test('Alternating katana swings, protected targets, range, walls and prediction',()=>{
  for(const obstacle of ['shield','dash','behind','distant','wall']){
    const {m,a,b}=duel(ladder.length-1)
    if(obstacle==='shield')b.shield=1
    if(obstacle==='dash')b.dash=.2
    if(obstacle==='behind')b.z=-1
    if(obstacle==='distant')b.z=2.8
    if(obstacle==='wall')m.walls.push({l:-1,r:1,t:.76,b:1.21})
    m.input(a,{yaw:0,tap:true})
    m.step()
    const first=m.snapshot(),s=first.players[0]
    assert.equal(first.events[0].slashSide,1)
    assert.deepEqual(first.events[0].beams,[])
    assert.deepEqual(first.events[0].hits,[])
    assert.equal(b.hp,100)
    assert.equal(a.mag,1)
    assert.equal(s.lunge,.13)
    for(let i=0;i<30;i++){
      m.input(a,{yaw:0,reload:true})
      stepMotion(m.walls,s,{yaw:0},a.gear.speed)
      m.step()
    }
    assert.equal(a.z,s.z)
    assert.ok(a.z>0&&a.z<.91)
    assert.equal(a.reload,0)
    if(obstacle==='wall')assert.ok(a.z<.42)
    Object.assign(b,{x:1,z:a.z,hp:100,shield:0,dash:0})
    m.input(a,{yaw:Math.PI/2,tap:true})
    m.step()
    const frame=m.snapshot()
    assert.equal(frame.phase,'final')
    assert.equal(frame.events[0].slashSide,-1)
    assert.equal(frame.events[0].hits[0].fatal,true)
    assert.equal(frame.win,a.id)
  }
})
test('A bot with the final weapon closes distance and lands a strike',()=>{
  const {m,a,b}=duel()
  b.bot=true;m.spawn(b)
  Object.assign(b,{x:0,z:6,yaw:Math.PI,stage:ladder.length-1,shield:0})
  m.arm(b)
  for(let i=0;i<360&&a.hp;i++)m.step()
  assert.equal(m.phase,'final')
  assert.equal(m.win,b.id)
  assert.equal(a.hp,0)
})
test('The clock compares completed weapons and a rematch resets them',()=>{
  const {m,a,b}=duel(8)
  b.k=9;b.stage=7
  m.time=239.999
  m.step()
  assert.equal(m.win,a.id)
  m.start()
  assert.equal(a.stage,0)
  assert.equal(a.gear.id,ladder[0])
})
