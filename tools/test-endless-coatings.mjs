import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Builder,random} from '../src/build.js'
import {Game} from '../src/game.js'
import {purchase} from '../src/economy.js'
import {modifiers} from '../src/mastery.js'
import {newRun,migrateRun,validRun,playerStats,buffs,offersFor,finishFloor,advance} from '../src/run.js'

const coating=id=>buffs[id].modifier
const resume=run=>migrateRun(JSON.parse(JSON.stringify(run)))
function room(run){
  const map=new Builder()
  map.bounds(20,20,0,2)
  map.enemy(0,0)
  const g=new Game(map,{run,blood:false})
  g.foes[0].maxHp=g.foes[0].hp=10000
  g.hero.yaw=Math.PI
  return g
}

test('One percent of seeded drafts offer one of four coatings and preserve boss rewards',()=>{
  const rng=random(1234),run=newRun(0),counts={fire:0,cold:0,electric:0,piercing:0}
  // Saturate every finite regular perk to exercise fallback choices too.
  for(const [id,b] of Object.entries(buffs))if(!b.modifier&&Number.isFinite(b.max))run.buffs[id]=b.max
  for(let i=1;i<=100000;i++){
    run.floor=i;run.seed=Math.floor(rng()*2**32)
    const offers=offersFor(run),rare=offers.filter(coating)
    assert.equal(new Set(offers).size,3)
    if(i%5===0)assert.equal(buffs[offers[0]].rarity,'epic')
    assert.ok(rare.length<=1)
    if(rare.length)counts[coating(rare[0])]++
  }
  const total=Object.values(counts).reduce((n,a)=>n+a,0)
  assert.ok(total>850&&total<1150,String(total))
  for(const n of Object.values(counts))assert.ok(n>175&&n<325,String(n))
})

test('A coating covers the entire inventory, including a later purchase, until the run ends',()=>{
  for(const {id,name,color} of modifiers){
    const key='coat-'+id,b=buffs[key]
    assert.deepEqual([b.name,b.color,b.rarity,b.max,b.modifier],[name,color,'mythic',1,id])
    const r={...newRun(0),floor:5,guns:[6,7,8],owned:[6,7,8],xp:30000,cash:50000}
    while(r.seed<10000&&!offersFor(r).includes(key))r.seed++
    const draft=resume(finishFloor(room(r)))
    const slot=draft.offers.indexOf(key)
    assert.ok(slot>0)
    const skip=advance(draft,0)
    assert.equal(playerStats(skip).modifier,'none')
    assert.deepEqual(draft.offers,offersFor(draft))
    const shop=resume({...draft,shop:true,selected:slot})
    const run=resume(advance(shop,shop.selected))
    assert.equal(playerStats(run).modifier,id)
    const game=room(run)
    function check(g){
      for(const gun of g.guns){
        g.equip(gun)
        for(const roll of [.499,.5]){
          g.events.length=0;g.rand=()=>roll;g.fire()
          const events=g.events.filter(e=>e.type==='modifier')
          assert.deepEqual(events.map(e=>e.kind),roll<.5?[id]:[])
        }
      }
    }
    check(game)
    run.floor=10
    finishFloor(game)
    run.shop=true;run.selected=0
    assert.ok(purchase(game,'28'))
    const restored=resume(run),next=resume(advance(restored,restored.selected))
    assert.ok(next.guns.includes(28))
    check(room(next))
    for(let i=0;i<1000;i++){
      next.floor++
      assert.equal(offersFor(next).some(coating),false)
    }
    assert.equal(playerStats(newRun()).modifier,'none')
  }
})

test('Legacy Cold Open still stacks and saves reject multiple coatings or incompatible offers',()=>{
  const old={...newRun(82),buffs:{cold:3},clear:{kills:5,score:100,longest:2},offers:['heart','rate','dodge']}
  assert.deepEqual(resume(old),old)
  assert.equal(playerStats(old).cold,.36)
  assert.equal(playerStats(old).modifier,'none')
  const saved=advance({...old,offers:['heart','coat-cold','dodge']},1)
  assert.ok(validRun(saved))
  assert.equal(playerStats(saved).cold,.36)
  assert.equal(playerStats(saved).modifier,'cold')
  assert.equal(resume({...old,offers:['heart','coat-cold','coat-fire']}),null)
  const invalid={...old,buffs:saved.buffs,offers:['heart','rate','coat-fire']}
  assert.equal(resume(invalid),null)
  assert.equal(advance(invalid,2),null)
  assert.equal(resume({...saved,buffs:{'coat-fire':1,'coat-cold':1}}),null)
  assert.equal(resume({...saved,buffs:{'coat-fire':2}}),null)
})
