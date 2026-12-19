import {displayModel} from '../src/display-model.js'
import {firearmGeometry} from '../src/firearm-model.js'
import {workshop} from '../src/ascent-market.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Builder} from '../src/build.js'
import {Game} from '../src/game.js'
import {newRun,migrateRun,offersFor,advance,playerStats,takeLevelBuff,validRun} from '../src/run.js'
import {floorMap} from '../src/floors.js'
import {setParty} from '../src/party.js'
import {packRoom,mirror} from '../src/coop-state.js'
import {gunLevel,gunCost} from '../src/economy.js'
import {firearms} from '../src/arsenal.js'
import {castMove} from '../src/bosses.js'
import {wallDist} from '../src/game.js'
import {suit} from '../src/wardrobe.js'

test('Every firearm has a fitted inspection model and matching finite field geometry',()=>{
 const guns=firearms.filter(Boolean)
 assert.equal(guns.length,102)
 for(const w of guns){
   const model=displayModel(w.id),base=model.children[0].geometry
   const held=firearmGeometry(w.id)
   assert.equal(model.name,w.name)
   assert.ok(base.index.count>300)
   assert.ok(base.index.count>=held.index.count)
   base.computeBoundingBox();held.computeBoundingBox()
   const a=base.boundingBox,b=held.boundingBox
   assert.ok(Math.abs(a.max.x-a.min.x-b.max.z+b.min.z)<.001)
   assert.ok(held.attributes.position.array.every(Number.isFinite))
   assert.equal(base.attributes.finish.count,base.attributes.position.count)
   assert.notEqual(firearmGeometry(w.id,['sight']).index.count,held.index.count)
 }
})
test('Every five-floor choice discloses the next range and bonuses',()=>{
 for(const floor of [5,10,175]){
   const s=workshop({workshop:'route',hero:{gun:6},run:{floor,buffs:{}}})
   assert.equal(s.match(/data-act="path-/g).length,3)
   assert.ok(s.includes('— '+(floor+5)))
   for(const word of ['Normal','Hard','Nightmare','+35%','+80%','Guaranteed legendary'])assert.ok(s.includes(word))
 }
})
function stage(seed=8,floor=3,wall=false){
 const m=new Builder()
 m.bounds(20,25,0,3)
 if(wall)m.block(0,0,5,1)
 m.enemy(0,-2,floor%5?'guard':'boss')
 return new Game(m,{run:{...newRun(seed),floor}})
}
test('Old saves keep their run, lose excess hearts and receive a valid replacement',()=>{
 const old={...newRun(34),buffs:{heart:29},offers:['heart','speed','mag'],clear:{score:0,kills:0,longest:0}}
 const hp=playerStats(old).maxHp
 const r=migrateRun(old)
 assert.ok(validRun(r))
 assert.equal(r.buffs.heart,20)
 assert.equal(playerStats(r).maxHp,hp)
 assert.ok(!r.offers.includes('heart'))
 for(let n=0;n<300;n++)assert.ok(!offersFor(r,n).includes('heart'))
 r.offers[0]='heart'
 assert.equal(advance(r,0),null)
 assert.equal(takeLevelBuff({run:r,levelDraft:2},0),false)
})
test('Delayed blast and beam respect countdown, dodge and solid cover',()=>{
 for(const special of ['beam','bomb'])for(const avoid of [true,false]){
   const g=stage(),p=g.foes[0],h=g.hero
   p.special=special
   g.pattern(p,11,10)
   const {total}=g.hazards[0],hp=h.hp
   g.resolveHazards(total-.01)
   assert.equal(h.hp,hp)
   if(avoid)h.x+=3
   g.resolveHazards(.02)
   assert.equal(h.hp<hp,!avoid)
   const after=h.hp
   g.inv=0;g.resolveHazards(.1)
   assert.equal(h.hp,after)
 }
 const g=stage(8,3,true),p=g.foes[0]
 p.special='beam'
 g.pattern(p,11,10)
 assert.ok(g.hazards[0].len<=1.51)
 g.resolveHazards(1)
 assert.equal(g.hero.hp,g.hero.maxHp)
})
test('Shotgun ring and ion burst produce distinct volleys',()=>{
 const g=stage(),p=g.foes[0]
 p.special='nova'
 g.pattern(p,11,10)
 assert.equal(g.shots.length,0)
 g.resolveHazards(1)
 assert.equal(new Set(g.shots.map(s=>s.yaw)).size,24)
 g.shots.length=0;p.special='ion';p.volleyIndex=0
 g.pattern(p,11,10)
 assert.equal(g.shots.length,3)
 assert.ok(g.shots.every(s=>s.ion))
})
test('Only boss deaths invite an optional Warlord, paying exactly five times once',()=>{
 let count=0
 for(let i=0;i<300;i++){
   const normal=stage(i)
   normal.hit(normal.foes[0],1e6,0)
   assert.ok(!normal.invaded)
   const g=stage(i,5)
   g.hit(g.foes[0],1e6,0)
   if(!g.warlord)continue
   count++
   const boss=g.warlord
   assert.equal(g.remaining,0)
   assert.equal(boss.maxHp,5*g.foes[0].maxHp)
   const before=g.cash,xp=g.xp
   g.time=boss.deployUntil
   g.hit(boss,1e6,0);g.hit(boss,1e6,0)
   assert.equal(g.cash-before,5*before);assert.equal(g.xp-xp,5*xp)
 }
 assert.ok(count>14&&count<46)
})
test('Co-op mirrors a live invasion and timed hazards exactly once',()=>{
 const r={...newRun(85),mode:'crew',floor:3},g=new Game(floorMap(r),{run:r})
 const roster=[0,1,2,3].map(id=>({id,name:'P'+id}))
 setParty(g,roster)
 const sync=prev=>mirror(JSON.parse(packRoom(g,1,{mode:'play'},[])),prev,roster,2,{})
 let remote=sync(null)
 g.deployMech(g.foes[0],{cash:375,xp:110})
 g.foes[0].special='bomb'
 g.pattern(g.foes[0],10,12)
 remote=sync(sync(remote))
 assert.equal(remote.foes.length,g.foes.length)
 assert.equal(remote.foes.at(-1).duel.name,g.foes.at(-1).duel.name)
 assert.equal(remote.hazards[0].special,'bomb')
})
test('Eight ion weapons fire tinted shots with escalating unlock levels',()=>{
 const guns=firearms.filter(w=>w?.ion)
 assert.equal(guns.length,8)
 for(const w of guns){
   const g=stage()
   g.hero.gun=w.id
   g.fire(g.hero,{ax:0,az:-5})
   assert.ok(g.events.some(e=>e.type==='trace'&&e.ion===w.tint))
   assert.ok(gunCost(w.id)>0)
   for(const a of guns)if(a.tier<w.tier)assert.ok(gunLevel(a.id)<gunLevel(w.id))
 }
})
