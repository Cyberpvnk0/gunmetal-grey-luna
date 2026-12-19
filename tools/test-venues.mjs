import {test} from 'node:test'
import assert from 'node:assert/strict'
import {venues,venueMap} from '../src/venues.js'
import {floorVenue,populateVenue,floorMap} from '../src/floors.js'
import {clear,distance,Field} from '../src/game.js'

function validate(m){
 const f=new Field(m)
 f.target(m.start)
 assert.ok(f.free.every((open,j)=>!open||f.dist[j]<30000),m.venueName+' has a sealed pocket')
 const span=f.dist[f.closest(m.exit)]*.5
 assert.ok(span>=m.d-5&&span<=m.d*1.9,m.venueName+' has implausible walking distance '+span)
 for(const p of [m.start,m.exit,...m.foes,...m.items]){
   assert.ok(clear(m,p.x,p.z,.37),m.venueName+' spawn in geometry')
   assert.ok(f.dist[f.closest(p)]<30000)
 }
 for(const w of m.walls){
   assert.ok(w.t<w.b&&w.l<w.r)
   if(w.prop!=null){
     assert.ok(m.props[w.prop].solid)
     assert.ok(distance(m.props[w.prop],w)<.01)
   }
 }
}

test('All 74 new venues have original paths, signage and their four furniture sets',()=>{
 assert.equal(venues.length,74)
 assert.equal(new Set(venues.map(v=>v.name)).size,74)
 const layouts=new Set(),plans=new Set(),details=new Set()
 for(const [index,v] of venues.entries()){
   assert.equal(v.index,index)
   assert.equal(v.rows.length,9)
   assert.ok(v.rows.every(r=>r.length===5))
   const m=venueMap(index)
   assert.equal(m.venueName,v.name)
   assert.equal(m.venue,index)
   assert.ok(m.level>=0&&m.level<=6)
   assert.equal(m.items.length+m.foes.length,0)
   assert.ok(m.parts.length>750&&m.labels.some(s=>s.text===v.name.toUpperCase()))
   for(const p of m.parts){
     assert.ok([p.x,p.y,p.z,p.w,p.h,p.d,p.color?.color??p.color].every(Number.isFinite))
     assert.ok(p.w>0&&p.h>0&&p.d>0)
     if(p.prop!=null)assert.ok(m.props[p.prop])
   }
   for(const p of m.props)if(p.parent!=null)assert.ok(p.parent<p.id)
   for(const model of v.furniture){
     assert.ok(m.props.some(p=>p.model===model),v.name+' missing '+model)
     details.add(model)
   }
   layouts.add(m.walls.map(p=>[p.x,p.z,p.w,p.d].join(',')).join(';'))
   plans.add(v.rows.join('').replace(/[a-d]/ig,'x'))
   validate(m)
 }
 assert.equal(layouts.size,74)
 assert.equal(plans.size,74)
 assert.ok(details.size>=80)
})

test('Every Endless circuit visits each venue and all original neighborhoods once',()=>{
 for(const seed of [0,4367,4294967295]){
   assert.equal(floorVenue({seed,floor:1}),-1)
   let prev=null
   for(let cycle=0;cycle<20;cycle++){
     const deck=new Set()
     for(let n=1;n<=81;n++){
       const args={seed,floor:n+81*cycle},id=floorVenue(args)
       assert.equal(id,floorVenue({...args,level:6}))
       assert.ok(id>=-7&&id<74)
       assert.notEqual(id,prev)
       prev=id;deck.add(id)
     }
     assert.equal(deck.size,81)
   }
 }
})

test('Fifty campaign populations stay on authored plans and replay at identical seeds',()=>{
 for(let i=0;i<50;i++){
   const m=populateVenue(i,785624,i+1)
   assert.equal(m.venue,i)
   assert.equal(m.foes.filter(o=>o.kind==='boss').length,Number((i+1)%5===0))
   assert.deepEqual(m.foes,populateVenue(i,785624,i+1).foes)
   validate(m)
 }
})

test('All venue types support late-game crowds with boss, ammo and player access',()=>{
 for(let floor=115;floor<=195;floor++){
   const run={seed:390248,floor,level:floor%7,guns:[7,11,30],equipped:11}
   const m=floorMap(run)
   const expected=30+Math.ceil(66*Math.min(1,(floor-20)/125))
   assert.ok(m.foes.length>=75&&m.foes.length<=expected,'unexpected late-game horde count '+m.foes.length+' on floor '+floor)
   assert.equal(m.foes.filter(e=>e.kind==='boss').length,Number(floor%5===0))
   assert.equal(m.items.filter(p=>p.kind==='ammo').length,6)
   const all=[...m.foes,...m.items]
   for(let j=0;j<all.length;j++)for(let k=0;k<j;k++){
     assert.ok(distance(all[j],all[k])>1,'overlapping spawns on '+(m.venueName||m.level))
   }
   validate(m)
 }
})
