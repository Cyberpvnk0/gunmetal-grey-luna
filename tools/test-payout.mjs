import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {floorMap} from '../src/floors.js'
import {newRun,finishFloor} from '../src/run.js'
import {pullCash} from '../src/payout.js'
import {bounty} from '../src/economy.js'

test('Overlapping bill bursts track a moving player and settle exactly once',()=>{
 const run={...newRun(8852),floor:5}
 const g=new Game(floorMap(run),{run})
 let total=0,xp=0
 for(const p of g.foes.slice()){
   const {cash,xp:award}=bounty(p.kind)
   total+=cash;xp+=award
   const n=g.bills.length
   g.hit(p,99999,Math.PI/3)
   g.hit(p,99999,Math.PI/3)
   const bills=g.bills.slice(n)
   assert.equal(bills.reduce((n,b)=>n+b.cash,0),cash)
   assert.equal(bills.length,cash>=100?4:cash>=20?2:1)
   for(const b of bills)assert.ok(b.high<=.8&&Math.hypot(b.dx,b.dz)<=.72)
 }
 assert.equal(g.xp,xp)
 assert.equal(g.inFlight,total)
 assert.equal(g.cash,total)
 let arrivals=0
 for(let i=0;i<240;i++){
   g.hero.x=Math.sin(i*.03)*3
   g.hero.z=Math.cos(i*.03)*4
   pullCash(g,.01)
   for(const b of g.bills)if(b.t>.994){
     assert.ok(Math.hypot(b.px-g.hero.x,b.pz-g.hero.z)<1.5)
     arrivals++
   }
 }
 assert.ok(arrivals)
 assert.equal(g.inFlight,0)
 assert.equal(g.bills.length,0)
 assert.equal(g.events.filter(e=>e.type==='cash').reduce((n,e)=>n+e.cash,0),total)
})
test('Instant exit before the magnet settles banks all money and XP',()=>{
 const run=newRun(127)
 const g=new Game(floorMap(run),{run})
 for(const p of g.foes)g.hit(p,1e6,0)
 assert.ok(g.inFlight>0)
 const saved=finishFloor(g)
 assert.equal(saved.cash,g.cash)
 assert.equal(saved.xp,g.xp)
 assert.equal(saved.bills,undefined)
})
