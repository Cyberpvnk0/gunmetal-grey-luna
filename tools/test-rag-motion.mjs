import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {cast} from '../src/actors.js'
import {Builder} from '../src/build.js'
import {Game} from '../src/game.js'

function fall(t,impactScale=0,parts=[],seed=.31,style=0){
  const map=new Builder()
  map.bounds(16,22,0,3)
  map.enemy(0,-1)
  const g=new Game(map,{blood:false,fxSeed:234})
  const p=g.foes[0],render=cast(new Scene())
  t.after(()=>render.dispose())
  g.hit(p,68,Math.PI)
  // Hold the initial fall constant to isolate the secondary motion.
  Object.assign(p,{seed,style,yaw:0,speed:2.45,knockback:1.12,impactScale})
  p.cuts=parts.map((part,i)=>({part,side:i?1:-1,x:0,z:-1,y:1.36,dx:.7,dz:0,apex:.54,duration:.56,spin:1,yaw:0}))
  const frame=age=>{
    const dt=age-p.age
    p.age=age
    render.draw([p],dt,age,true,g.map)
    return p.rag
  }
  frame(0)
  return frame
}
test('Five ground reactions diverge after landing and settle within three seconds',t=>{
 const traces=new Set()
 for(let style=0;style<5;style++){
   const frame=fall(t,.12,[],.31,style)
   traces.add([.79,.96,1.22,1.43].map(age=>shoulders(frame(age)).toFixed(2)).join(','))
   const end=pose(frame(3.1))
   assert.deepEqual(pose(frame(3.5)),end)
 }
 assert.equal(traces.size,5)
})
const shoulders=r=>r.nodes[3].p.y-r.nodes[1].p.y
const pose=r=>r.nodes.map(n=>n.p.toArray())

test('Light falls roll onto one side and rock back more gently, with less motion for heavier impacts',t=>{
  const light=fall(t),mid=fall(t,.4),heavy=fall(t,1)
  const first=shoulders(light(.89)),second=shoulders(light(1.51))
  assert.ok(first<-.15&&second>.07&&second<-first)
  assert.ok(Math.abs(shoulders(mid(.89)))<-first*.78)
  assert.ok(Math.abs(shoulders(heavy(.89)))<.01)
  const other=fall(t,.12,[],.58)
  assert.ok(shoulders(other(.95))>.14)
  assert.ok(shoulders(other(2.04))<-.06)
  assert.ok(Math.abs(shoulders(other(2.69)))<.01)
})

test('Missing arms or legs allow a smaller roll, but head and waist separations stay passive',t=>{
  for(const parts of [['arm'],['arm','leg']]){
    const frame=fall(t,.92,parts)
    assert.ok(shoulders(frame(.81))<-.055)
    assert.ok(shoulders(frame(1.5))>.025)
  }
  for(const parts of [['head'],['head','leg'],['waist']]){
    const light=fall(t,0,parts),heavy=fall(t,1,parts)
    for(const age of [.73,1.08,1.42,2.21])assert.deepEqual(pose(light(age)),pose(heavy(age)))
  }
})

test('All movement stays grounded and ends by three seconds across render rates',t=>{
  const low=fall(t,.12,[],.58),high=fall(t,.12,[],.58)
  for(let i=1;i<=360;i++){
    const r=high(i/120)
    if(i%6===0)assert.deepEqual(pose(r),pose(low(i/120)))
    if(i>=90){
      assert.ok(r.nodes.every(n=>n.p.y>=.066+n.radius-1e-6))
      assert.ok(Math.min(r.nodes[1].p.y,r.nodes[3].p.y)<.23)
    }
  }
  const rest=pose(high(3))
  assert.deepEqual(pose(high(6)),rest)
  assert.ok(high(6).clock<=3)
})

test('A midair jolt travels from the hit joint and rapid follow-ups stay bounded',t=>{
  const hit=fall(t),passive=fall(t)
  const r=hit(.21),point=r.nodes[1].p
  r.impact(point.x,point.y,point.z,Math.PI/2,1.75)
  const a=hit(.32),b=passive(.32)
  const travel=i=>a.nodes[i].p.x-b.nodes[i].p.x
  assert.ok(travel(1)>.14&&travel(1)>2*travel(0))
  for(let i=0;i<12;i++)r.impact(point.x,point.y,point.z,Math.PI/2,4.5)
  assert.ok(r.nodes.every(n=>n.p.distanceTo(n.prev)<.08))
  assert.ok(hit(3).nodes.every(n=>n.p.y<.6))
})
