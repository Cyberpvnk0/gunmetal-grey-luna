import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,wallDist} from '../src/game.js'
import {newRun,finishFloor,advance,offersFor,validRun,playerStats,buffs} from '../src/run.js'
import {floorMap,floorVenue} from '../src/floors.js'
import {suit,prop} from '../src/wardrobe.js'
import {species,operators,needLevel,careerLevel} from '../src/ascent-data.js'
import {recipes,extra} from '../src/ascent-cards.js'
import {castMove} from '../src/bosses.js'
import {setParty} from '../src/party.js'
import {packRoom,mirror} from '../src/coop-state.js'
import {purchase} from '../src/economy.js'
import {market} from '../src/ascent-market.js'
import {pveStats} from '../src/weapon-stats.js'
import {runGear} from '../src/melee.js'
import {counterMove} from '../src/strikes.js'
import {request} from '../multiplayer/ascent.mjs'
const runAt=floor=>({...newRun(165),mode:'ranked',operator:0,skin:0,floor})
const check=g=>{assert.ok(g.getAttribute('position').array.every(Number.isFinite));g.dispose()}
test('All Ascent costumes, 100 enemy variants and 102 firearms support rendering and combat',()=>{
 assert.equal(species.length,100)
 for(const s of species)check(suit(s.kind,s.key))
 for(const o of operators)check(suit('hero',null,null,false,null,false,o.id,2))
 const guns=runGear.filter(w=>!w.melee&&!w.cast)
 assert.equal(guns.length,102)
 for(const w of guns){
   check(prop(w.id));assert.ok(counterMove(w,2))
   const s=pveStats(w.id,{stats:playerStats(newRun())})
   for(const n of ['power','rate','spread','load','handling','penetration'])assert.ok(Number.isFinite(s[n]),w.name+' '+n)
 }
 assert.equal(Object.keys(extra).length,50)
 for(const r of recipes)for(const k of r.keys)assert.ok(buffs[k],k)
 for(let i=1;i<=100;i++)assert.equal(careerLevel(needLevel(i)),i)
})
test('81 locations with breakables, faction gates, boss signatures and four-seat snapshots',()=>{
 const seen=new Set(),bosses=new Set()
 for(let i=1;i<=115;i++){
   const run=runAt(i),map=floorMap(run)
   seen.add(floorVenue(run))
   const g=new Game(map,{run})
   assert.ok(g.props.filter(o=>o.signature).length>=3,i+' props')
   for(const p of g.foes){
     const s=species.find(q=>q.key===p.variant)
     if(s)assert.ok(s.from<=i)
   }
   if(i>=15)assert.ok(g.foes.some(p=>p.variant?.startsWith('asc')))
   if(i%10===0){
     const boss=g.foes.find(p=>p.duel)
     castMove(g,boss,'signature',wallDist);assert.ok(boss.duel.marks.length)
     bosses.add(boss.duel.name)
   }
   if(i%5===0){
     const roster=[0,1,2,3].map(id=>({id,name:'seat'+id}))
     run.mode='crew';run.ticket='private'
     setParty(g,roster)
     const msg=packRoom(g,i,{mode:'play'},[])
     assert.ok(!msg.includes('private'));assert.ok(msg.length<32768,'packet '+msg.length)
     assert.equal(mirror(JSON.parse(msg),null,roster,2,{}).hero.seat,2)
   }
 }
 assert.equal(seen.size,81);assert.equal(bosses.size,10)
})
test('Afterparty tracks the exact cursor past intervening enemies and bursts on simulation time',()=>{
 const r=runAt(21)
 r.guns.push(99);r.owned.push(99);r.equipped=99
 r.buffs={cluster:1,shockwave:1}
 const g=new Game(floorMap(r),{run:r}),h=g.hero
 const aim={ax:h.x,az:h.z-8.375,x:0,z:0,fire:true}
 Object.assign(g.foes[0],{x:h.x,z:h.z-1})
 const bursts=()=>g.events.filter(e=>e.type==='detonate')
 g.player(.01,aim)
 const first=bursts()[0]
 assert.equal(first.x,aim.ax);assert.equal(first.z,aim.az)
 assert.equal(first.radius,3.65*1.2)
 assert.equal(g.ammo[99],g.capacity(99)-1)
 assert.equal(g.foes[0].hp,g.foes[0].maxHp)
 assert.equal(g.cd,.64*1.08/g.stats.rate)
 aim.fire=false;aim.ax+=4
 for(let i=0;i<60;i++)g.step(.01,aim)
 assert.equal(bursts().length,4)
 for(const b of bursts().slice(1)){
   assert.ok(b.secondary&&b.radius<first.radius)
   assert.ok(Math.hypot(b.x-first.x,b.z-first.z)<b.radius)
 }
})
test('Launcher cards only roll while Afterparty is in the loadout',()=>{
 const r=runAt(21),seen=new Set()
 r.owned.push(99)
 for(let n=1;n<=500;n++){
   r.guns=[6]
   assert.ok(!offersFor(r,n).some(id=>id==='cluster'||id==='shockwave'))
   r.guns.push(99)
   for(const id of offersFor(r,n))seen.add(id)
 }
 assert.ok(seen.has('cluster')&&seen.has('shockwave'))
})

test('Workshop validates attachment purchases, inventory, locked cards and checkpoint',()=>{
 const r=Object.assign(runAt(10),{cash:100000,xp:20000}),g=new Game(floorMap(r),{run:r})
 finishFloor(g);Object.assign(r,{shop:true,selected:0})
 assert.ok(purchase(g,'99'));market(g,'open')
 r.buffs.market=1
 const priceBefore=g.cash
 assert.ok(market(g,'part1'));assert.equal(priceBefore-g.cash,300)
 assert.ok(market(g,'part2'));assert.ok(market(g,'part0'));assert.ok(!market(g,'part3'));market(g,'part0')
 const cash=g.cash
 market(g,'part2');market(g,'part2');assert.equal(g.cash,cash)
 assert.ok(market(g,'upgrade'))
 r.marketOffers=['heart']
 const before=structuredClone(r),balance=g.cash
 for(const key of ['draw','pick0','raise0','remove0'])assert.equal(market(g,key),false)
 assert.deepEqual(r,before);assert.equal(g.cash,balance)
 assert.ok(validRun(r))
 const next=advance(r,0)
 assert.equal(next.marketOffers,undefined)
 assert.ok(validRun(next));assert.deepEqual(next.fittings[99],['echo','pulse'])
 const game=new Game(floorMap(next),{run:next})
 game.fire();assert.ok(game.events.some(e=>e.type==='detonate'))
 assert.ok(game.ammo[99]<=game.capacity(99))
})
test('Profiles are separate, reports are single use and private practice stays off the board',{skip:!!process.env.BLOB_READ_WRITE_TOKEN},async()=>{
 const key='1'.repeat(48)
 const {ticket}=await request({action:'start',key,mode:'casual',operator:0,skin:0})
 const report={action:'report',key,ticket,result:{floor:1,seconds:10,kills:6,score:120,melee:1,elemental:0,bosses:0,clears:0}}
 assert.equal((await request(report)).profile.xp,18)
 await assert.rejects(request(report))
 assert.equal((await request({action:'read',key:'2'.repeat(48)})).profile.xp,0)
 assert.deepEqual((await request({action:'board'})).rows,[])
})
