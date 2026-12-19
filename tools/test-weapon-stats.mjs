import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Match} from '../multiplayer/match.mjs'
import {weapons,ladderKit,pvpParts,attachmentFor} from '../multiplayer/rules.mjs'
import {Game,arsenal} from '../src/game.js'
import {Builder} from '../src/build.js'
import {pveStats,pvpStats} from '../src/weapon-stats.js'
import {newRun} from '../src/run.js'

const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<=tolerance,a+' vs '+b)
const idle={x:0,z:0,ax:0,az:-1}
function field(id,carry={}){
 const map=new Builder()
 map.bounds(22,30,0,3)
 return new Game(map,{guns:[id],equipped:id,...carry})
}

test('Every arsenal entry uses its displayed cooldown, resting cone and handling recovery',()=>{
 const times=new Set()
 for(const {id} of arsenal){
   const g=field(id),w=pveStats(id),h=g.hero
   times.add(w.handling)
   assert.ok(w.handling>0)
   g.rand=()=>1
   function fire(){
     g.events.length=0
     g.fire()
     near(g.cd,1/w.rate)
     return g.events.filter(e=>e.type==='trace').at(-1).yaw-h.yaw
   }
   near(fire(),w.cone/2)
   g.player(w.handling*.5,idle)
   near(fire(),w.cone/2*1.18)
   g.player(w.handling,idle)
   near(fire(),w.cone/2)
 }
 assert.ok(times.size>15)
})

test('Held fire preserves the advertised RPM across simulation step sizes',()=>{
 for(const hz of [100,120,144])for(const id of [0,6,8,17,26]){
   const g=field(id),w=pveStats(id),shots=[]
   for(let n=0;n<hz*3&&shots.length<Math.min(w.cap,21);n++){
     g.events.length=0
     g.player(1/hz,{...idle,fire:true})
     if(g.events.some(e=>e.type==='fire'))shots.push(n/hz)
   }
   assert.ok(shots.length>=10)
   shots.forEach((time,i)=>near(time,i/w.rate,1/hz+1e-6))
 }
})

test('Fitted Story parts and Endless upgrades drive real damage, timing, reload and capacity',()=>{
 for(const run of [null,{...newRun(147),floor:12,buffs:{damage:2,rate:3,reload:2,mag:4}}]){
   const id=run?6:0,g=field(id,{run}),parts=run?[]:['pulse','crown']
   if(!run)g.story={save:{mastery:{[id]:{parts}},favors:[2]}}
   const h=g.hero,w=pveStats(id,{parts,stats:g.stats,reloadFavor:!run})
   assert.equal(g.ammo[id],w.cap)
   const dummy={x:h.x,z:h.z-2,hp:500,maxHp:500,kind:'guard'}
   g.foes.push(dummy)
   g.fire()
   near(500-dummy.hp,w.power)
   near(g.cd,1/w.rate)
   g.reload()
   g.player(.12,idle)
   near(h.reload,.001+.12/w.load)
   g.player(w.load-.12,idle)
   assert.equal(g.ammo[id],w.cap)
 }
})

test('Arena host uses the fitted stat block and recovers spread on the same clock as the armory',t=>{
 for(const {id} of weapons){
   const kit=pvpStats(id,[2,3])
   near(kit.handling,ladderKit(id).handling)
   assert.ok(kit.rate>pvpStats(id).rate&&kit.cone<pvpStats(id).cone)
   const base=pvpStats(id),fitted=pvpStats(id,[4,6])
   near(fitted.handling,base.handling*.8)
   near(fitted.cone,base.cone*(kit.count>1?.75:1))
   near(fitted.power,base.power*(kit.count>1?1:1.06))
   assert.equal(attachmentFor(id,4).name,kit.count>1?'Choke':'Heavy barrel')
   assert.equal(pvpParts(id,[4,6]),kit.count>1?'choke,grip':'barrel,grip')
 }
 const match=new Match('free',0,false),p=match.add({gun:8,xp:12000,mods:[2,3]})
 match.add({})
 match.start();match.time=2
 const w=pvpStats(8,[2,3])
 t.mock.method(Math,'random',()=>1)
 function fire(){
   p.cd=0
   match.shoot(p)
   near(p.cd,1/w.rate)
   return match.events.at(-1).beams[0][0]-p.yaw
 }
 near(fire(),w.cone/2,.0006)
 match.step(w.handling/2)
 near(fire(),w.cone/2*1.18,.0006)
 match.step(w.handling)
 near(fire(),w.cone/2,.0006)
})
