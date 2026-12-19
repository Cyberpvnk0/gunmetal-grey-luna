import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Builder} from '../src/build.js'
import {Game,invasionRoll} from '../src/game.js'
import {newRun,validRun,finishFloor,advance,playerStats,pressure} from '../src/run.js'
import {floorMap} from '../src/floors.js'
import {setParty} from '../src/party.js'
import {packRoom,mirror} from '../src/coop-state.js'
import {operators,races,roleOf} from '../src/ascent-data.js'
import {purchase,priceFor,gunLevel} from '../src/economy.js'
import {compatible} from '../src/class-gear.js'
import {modules,market} from '../src/ascent-market.js'
import {runGear} from '../src/melee.js'
import {displayModel} from '../src/display-model.js'
import {clock} from '../src/class-combat.js'
import {pveStats} from '../src/weapon-stats.js'

const pad={x:0,z:0,ax:0,az:-3.5,focus:false}
const ids=[0,8,10]
const roster=ids.concat(2).map((_,id)=>({id,name:'P'+id}))
function room(run,d=1){
 const m=new Builder()
 m.bounds(40,40,0,0);m.enemy(0,-d)
 const g=new Game(m,{run})
 g.hero.yaw=Math.PI
 return g
}
test('Each class has one free starter, 100 distinct models, functional attacks and ten legal modifications per item',()=>{
 const seen=new Set()
 for(const op of ids){
   const r=newRun(73,op),team=operators.filter(o=>o.role===roleOf(r))
   assert.equal(team.length,4)
   assert.equal(team.filter(o=>o.level===1).length,1)
   const items=runGear.filter(w=>compatible(r,w))
   assert.equal(items.length,100)
   for(const w of items){
     const g=room({...r,owned:[...new Set([...r.owned,w.id])],guns:[w.id],equipped:w.id},w.cast?3.5:1)
     const p=g.foes[0];p.hp=p.maxHp=5000;p.plating=0
     g.fire(g.hero,pad)
     if(w.melee)g.advanceSwing(g.hero,g,g.hero.swingDuration*.45)
     if(w.cast&&p.hp===5000)for(let t=0;t<45&&p.hp===5000;t++)g.step(1/60,pad)
     assert.ok(Number.isFinite(p.hp)&&p.hp<5000,w.name+' failed to hit')
     assert.ok(g.cd>0&&Number.isFinite(g.cd),w.name)
     assert.equal(new Set(modules(w).map(a=>a.id)).size,10)
     const model=displayModel(w.id),hash=createHash('sha256')
     model.updateMatrixWorld()
     model.traverse(o=>{
       if(!o.geometry)return
       const pos=o.geometry.attributes.position.array
       assert.ok(pos.every(Number.isFinite),w.name)
       hash.update(pos);hash.update(JSON.stringify(o.matrixWorld.elements))
       o.geometry.dispose();o.material.dispose()
     })
     const key=hash.digest('hex')
     assert.ok(!seen.has(key),w.name+' duplicates another mesh')
     seen.add(key)
   }
 }
 assert.equal(seen.size,300)
})
test('Only the matching mythic draft, level 100 and $50,000 open the Unique purchase, with persistent fittings',()=>{
 for(const op of ids){
   const r={...newRun(75,op),floor:5},g=room(r)
   const items=runGear.filter(w=>w.unique&&compatible(r,w))
   assert.equal(items.length,1)
   const id=items[0].id
   finishFloor(g);r.shop=true;r.selected=1
   g.cash=100000;g.xp=250000
   assert.equal(priceFor(r,id),50000)
   assert.equal(gunLevel(id),100)
   assert.equal(purchase(g,String(id)),false)
   r.offers[1]='key'+roleOf(r)
   g.xp=0;assert.equal(purchase(g,String(id)),false)
   g.xp=250000;g.cash=49999
   assert.equal(purchase(g,String(id)),false)
   g.cash=100000;assert.ok(purchase(g,String(id)))
   assert.equal(g.cash,50000)
   assert.ok(market(g,'open'))
   for(let i=0;i<10;i++)assert.ok(market(g,'upgrade'))
   assert.equal(market(g,'upgrade'),false)
   for(let i=0;i<3;i++)assert.ok(market(g,'part'+i))
   assert.equal(market(g,'part3'),false)
   const cash=g.cash
   assert.ok(market(g,'part1')&&market(g,'part1'));assert.equal(g.cash,cash)
   assert.ok(validRun(g.run))
   const next=advance(g.run,1)
   assert.ok(validRun(next));assert.equal(next.equipped,id)
   assert.ok(pveStats(id,{stats:playerStats(next)}).power>runGear[id].power)
   assert.ok(!validRun({...next,buffs:{}}))
   for(const other of ids)if(op!==other)assert.ok(!validRun({...next,operator:other}))
 }
})
test('Shield absorbs before health, charges replenish, personal Focus never slows allies',()=>{
 const mage=room(newRun(1,8)),h=mage.hero,hp=h.hp,shield=h.shield
 mage.hit(h,10,0,{ttl:1})
 assert.equal(h.hp,hp);assert.equal(h.shield,shield-10)
 for(const op of [8,10]){
   const g=room(newRun(1,op))
   const cap=g.hero.maxCharges
   g.player(.01,{...pad,focus:true});g.player(.01,{...pad,focus:true})
   assert.equal(g.hero.charges,cap-1)
   clock(g,g.hero,pad,6)
   assert.equal(g.hero.charges,cap)
   g.player(.01,{...pad,abilityTap:true})
   assert.equal(g.hero.charges,cap-1)
 }
 const g=room(newRun(71,0),9)
 setParty(g,roster)
 g.party[1].input={...pad,focus:true}
 g.step(.01,pad)
 assert.ok(g.party[1].boost&&!g.slow&&!g.hero.boost)
 assert.equal(g.time,.01)
 assert.equal(g.focus,1)
 assert.ok(Math.abs(g.party[1].focus-.9932)<1e-6)
})
test('All Warlords are optional and pay five times the boss award',()=>{
 const decks=new Set()
 for(const floor of [5,...races.map(([n])=>5*Math.ceil(n/5))]){
   const r={...newRun(0,0),floor}
   while(!invasionRoll(r))r.seed++
   const g=new Game(floorMap(r),{run:r}),boss=g.foes.find(p=>p.duel)
   const before=g.remaining
   assert.ok(boss,'missing boss '+floor)
   g.hit(boss,1e10,0,g.hero)
   const w=g.warlord
   assert.ok(w?.duel.warlord);assert.equal(g.remaining,before-1)
   assert.equal(w.maxHp,5*boss.maxHp)
   decks.add(JSON.stringify(w.duel.deck))
   g.time=2
   const {cash,xp}=g
   g.hit(w,1e10,0,g.hero)
   assert.equal(g.cash,6*cash);assert.equal(g.xp,6*xp)
   assert.equal(g.remaining,before-1)
 }
 assert.equal(decks.size,11)
 assert.ok(pressure(175).damage>pressure(100).damage)
})
test('Late four-player horde snapshots with 200 rounds fit the relay and retain the guest HUD',()=>{
 const r={...newRun(42,8),floor:150,mode:'crew'}
 const g=new Game(floorMap(r),{run:r})
 setParty(g,roster)
 g.party[1].charges=1.25
 g.shots=Array.from({length:200},(_,i)=>({x:i*.426,z:-6.78,yaw:3.232}))
 const wire=packRoom(g,1,'play',[])
 assert.ok(Buffer.byteLength(wire)<32000,wire.length+' bytes')
 const guest=mirror(JSON.parse(wire),null,roster,1,{blood:true})
 assert.equal(guest.hero.charges,1.25)
 assert.equal(guest.hero.shield,g.hero.shield)
 assert.equal(guest.foes.length,g.foes.length)
 assert.equal(guest.shots.length,200)
})
