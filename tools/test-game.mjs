import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,chapters,route,Field,arsenal,clear,distance,wallDist} from '../src/game.js'
import {layout} from '../src/layout.js'
import {Builder} from '../src/build.js'
import {auto} from './patrol.mjs'
import {cast} from '../src/actors.js'
import {Scene} from 'three'

const tick=(g,n,cmd={})=>{for(let i=0;i<n;i++)g.step(1/120,{x:0,z:0,ax:0,az:-8,...cmd})}
function sandbox(){
 const b=new Builder();b.bounds(20,24,0,3)
 b.enemy(0,-6);b.enemy(-5,-10);return b
}
test('Chapters, props, pick-ups and combatants are finite and reachable',()=>{
 assert.equal(route.length,7)
 assert.equal(new Set(route).size,chapters.length)
 const guns=new Set([0])
 for(const i of route){
   const m=layout(i),field=new Field(m)
   assert.ok(m.parts.length>2000&&m.lamps.length>20)
   for(const p of m.parts)assert.ok([p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite))
   field.target(m.start)
   for(const p of [m.start,m.exit,...m.foes,...m.items]){
     assert.ok(clear(m,p.x,p.z,.36),chapters[i][0]+' obstruction')
     assert.ok(field.dist[field.closest(p)]<30000)
   }
   for(const p of m.items)if(p.kind!=='med')guns.add(p.kind)
   assert.ok(field.free.every((free,j)=>!free||field.dist[j]<30000))
   assert.equal(m.foes.filter(e=>e.kind==='boss').length,i===5?1:0)
 }
 assert.deepEqual([...guns].sort(),[0,1,2,3,4,5])
})
test('Cover blocks both directions of fire and stops a slide',()=>{
 const b=sandbox();b.block(0,1,10,.3)
 const g=new Game(b)
 assert.equal(wallDist(b,0,3,0,-1,10),1.85)
 tick(g,15,{dash:true,fire:true,z:-1})
 assert.ok(g.hero.z>1.46)
 assert.equal(g.foes[0].hp,65)
 g.shots.push({x:0,z:.6,vx:0,vz:6,ttl:1,dmg:99})
 tick(g,13)
 assert.equal(g.shots.length,0);assert.equal(g.hero.hp,100)
})
test('Six distinct loadouts, magazine use, manual and automatic reload',()=>{
 for(const gun of arsenal){
   const g=new Game(sandbox(),{guns:[0,gun.id],equipped:gun.id})
   tick(g,1,{fire:true,ax:10,az:3})
   assert.equal(g.ammo[gun.id],gun.cap-1)
   assert.equal(g.events.filter(e=>e.type==='trace').length,gun.count)
   tick(g,1,{reload:true});tick(g,180)
   assert.equal(g.ammo[gun.id],gun.cap)
   g.ammo[gun.id]=0;tick(g,180)
   assert.equal(g.ammo[gun.id],gun.cap)
 }
})
test('Pickups, swap, focus and recovery',()=>{
 const m=sandbox();m.pick(0,3,2);m.pick(.32,3,'med')
 const g=new Game(m);g.hero.hp=42
 tick(g,1,{take:true})
 assert.equal(g.hero.hp,87);assert.deepEqual(g.guns,[0,2])
 assert.equal(g.hero.gun,2)
 tick(g,1,{cycle:1});assert.equal(g.hero.gun,0)
 tick(g,14,{focus:true});assert.ok(g.time<g.real*.5)
 const f=g.focus;tick(g,50);assert.ok(g.focus>f)
})
test('Damage, slide protection, kill streak, fatal falls and clear state',()=>{
 const g=new Game(sandbox())
 tick(g,1,{dash:true})
 g.hit(g.hero,18,0);assert.equal(g.hero.hp,100)
 tick(g,50);g.hit(g.hero,18,0);assert.equal(g.hero.hp,82)
 for(const a of g.foes)g.hit(a,300,.1)
 assert.equal(g.chain,2);assert.equal(g.kills,2);assert.ok(g.foes.every(e=>e.dead))
 assert.ok(g.events.some(e=>e.type==='clear'))
 tick(g,162);assert.ok(g.foes.every(e=>e.age>.6))
 g.hit(g.hero,300,0);assert.equal(g.finish,'down')
})
test('A full focus meter gives nearly six seconds of continuous slow motion',()=>{
 const g=new Game(sandbox())
 for(const p of g.foes)p.stun=30
 tick(g,695,{focus:true})
 assert.ok(g.slow&&g.focus>0)
 tick(g,15,{focus:true})
 assert.ok(!g.slow&&g.focus<.004)
})
test('Breaking a counter clears its contents and opens navigation until retry',()=>{
 const b=sandbox()
 b.fragile('counter',()=>{
   b.box(0,.5,1,5,1,.8,0x553311)
   b.block(0,1,5,.8)
   b.fragile('glass',()=>b.box(0,1.1,1,.2,.2,.2,0xaaaaff))
   b.fragile('glass',()=>b.box(2,1.1,1,.2,.2,.2,0xaaaaff))
 })
 const g=new Game(b)
 g.fire()
 assert.ok(g.props[0].life<119&&g.props[0].life>0)
 assert.equal(g.props[1].life,0)
 assert.ok(g.props[2].life>0)
 assert.ok(!clear(g.map,0,1))
 for(let i=0;i<8&&g.props[0].life>0;i++)g.fire()
 assert.ok(clear(g.map,0,1))
 assert.equal(g.props[2].life,0)
 assert.equal(g.changed.length,3)
 g.field.target(g.hero)
 assert.deepEqual(g.field.free,new Field(g.map).free)
 assert.equal(wallDist(g.map,0,3,0,-1,9),9)
 const retry=new Game(g.map)
 assert.ok(!clear(retry.map,0,1)&&retry.props.every(o=>o.life===o.hp))
})
test('Every chapter has breakables, and every type responds to hits',()=>{
 const types=new Set()
 for(const i of route){
   const g=new Game(layout(i))
   assert.ok(g.props.some(o=>o.solid))
   for(const o of g.props.slice().reverse()){
     assert.ok([o.x,o.y,o.z,o.hp,o.w,o.d].every(Number.isFinite))
     types.add(o.kind)
     g.damage(o,999,0,o.x,o.z)
     assert.ok(!o.life)
   }
   assert.equal(new Set(g.changed).size,g.props.length)
   assert.ok(g.map.walls.every(w=>w.prop==null))
   g.field.target(g.hero)
   assert.deepEqual(g.field.free,new Field(g.map).free)
 }
 assert.equal(types.size,10)
})
test('All ten falls and three gore outcomes occur, with independent cosmetic randomness',()=>{
 const styles=new Set(),outcomes=new Set(),b=sandbox()
 for(let seed=0;seed<128;seed++){
   // Use a mid-tier combat rifle for the single-part reaction pool.
   const options={fxSeed:seed*8923,equipped:16}
   const g=new Game(b,options),safe=new Game(b,{...options,blood:false})
   for(const run of [g,safe]){
     run.hit(run.foes[0],100,0)
     run.hit(run.hero,200,0)
     assert.deepEqual(run.hero.cuts,[])
   }
   assert.equal(g.rand(),safe.rand())
   assert.deepEqual(safe.foes[0].cuts,[])
   const p=g.foes[0]
   styles.add(p.style);outcomes.add(p.cuts[0]?.part||'intact')
 }
 assert.equal(styles.size,10)
 assert.deepEqual([...outcomes].sort(),['arm','head','intact','leg'])
})
test('Exit trails follow the incoming direction and stop at cover without extra damage',()=>{
 const b=sandbox()
 b.block(0,-7.3,4,.2)
 const g=new Game(b)
 g.penetrationRoll=()=>0
 g.fire()
 const trail=g.events.find(e=>e.type==='exit')
 const trace=g.events.find(e=>e.type==='trace')
 assert.equal(trail.yaw,trace.yaw)
 assert.ok(trail.z<g.foes[0].z&&trail.reach>0)
 assert.ok(Math.abs(trail.z+Math.cos(trail.yaw)*trail.reach+7.2)<.001)
 assert.equal(g.foes[0].hp,65-arsenal[0].power)
 assert.equal(g.foes[1].hp,65)
})
test('All ten reactions hand off to joint constraints that settle above the floor and stay on this side of cover',()=>{
 const b=sandbox(),fig=cast(new Scene())
 b.block(0,-6.7,13,.2)
 for(let i=0;i<10;i++){
   const g=new Game(b,{fxSeed:i*341}),p=g.foes[0]
   g.hit(p,120,Math.PI);p.style=i
   for(let n=0;n<121;n++){
     p.age=n/60
     fig.draw([p],1/60,p.age,true,g.map)
   }
   assert.equal(p.rag.nodes.length,13)
   assert.ok(p.rag.center.y<.65)
   for(const {p:v,radius} of p.rag.nodes){
     assert.ok(v.y>=radius+.065&&v.z>=-6.601+radius)
     assert.ok(Number.isFinite(v.x+v.y+v.z))
   }
   for(const l of p.rag.links)if(!l.limit)assert.ok(Math.abs(l.a.p.distanceTo(l.b.p)-l.length)<.055)
 }
 fig.dispose()
})
for(const i of route)test(chapters[i][0]+' can be cleared from spawn with the starting loadout',()=>{
 const run=auto(i)
 assert.equal(run.result,'won');assert.equal(run.kills,run.targets)
})
