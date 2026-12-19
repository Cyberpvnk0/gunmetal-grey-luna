import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clear,distance,Field} from '../src/game.js'
import {floorMap,hasStim} from '../src/floors.js'
import {layout} from '../src/layout.js'
import {arsenal} from '../src/arsenal.js'

test('Endless seeds reproduce the cover layout and encounters without changing the story',()=>{
  const args={level:0,seed:78386,floor:1}
  const base=layout(0),a=floorMap(args),b=floorMap(args),other=floorMap({...args,seed:9154})
  for(const key of ['walls','foes','lamps']){
    assert.deepEqual(a[key],b[key])
    assert.notDeepEqual(a[key],other[key])
  }
  assert.ok(a.props.length>base.props.length)
  assert.deepEqual(layout(0).walls,base.walls)
  assert.ok(base.items.some(p=>p.kind==='med')&&base.items.some(p=>Number.isInteger(p.kind)))
  assert.ok(a.items.length>=4&&a.items.every(p=>p.kind==='ammo'&&p.family===arsenal[6].family))
  assert.equal(a.foes.length,10)
  for(const e of a.foes){
    assert.ok(e.kind==='guard'||e.kind==='runner')
    assert.ok(distance(a.start,e)>=9)
  }
  const f=new Field(a)
  f.target(a.start)
  const depth=p=>f.dist[f.closest(p)]*.5
  assert.ok(a.foes.filter(p=>depth(p)<18.5).length>=3)
})

test('Rare stims use a repeatable roll near 23 percent and stay on accessible paths',()=>{
  let total=0
  for(let level=0;level<7;level++){
    let sample
    for(let seed=0;seed<4096;seed++){
      const run={level,seed,floor:seed+1}
      if(hasStim(run)){total++;sample??=run}
    }
    const m=floorMap(sample),f=new Field(m)
    assert.equal(m.items.filter(p=>p.kind==='stim').length,1)
    assert.deepEqual(m.items,floorMap(sample).items)
    const p=m.items.find(p=>p.kind==='stim')
    assert.ok(clear(m,p.x,p.z,.55))
    assert.ok(m.foes.every(a=>distance(p,a)>1.55))
    f.target(m.start)
    const span=f.dist[f.closest(m.exit)],before=f.dist[f.closest(p)]
    f.target(m.exit)
    assert.ok(before>span*.3&&before<span*.8)
    assert.ok(before+f.dist[f.closest(p)]<span+10)
  }
  assert.ok(Math.abs(total/(4096*7)-.23)<.01)
})

test('Endless districts preserve paths to every encounter and pickup across early and late floors',()=>{
  for(let level=0;level<7;level++)for(const floor of [2,5,8,501]){
    const run={level,floor,seed:12345678+level*3,guns:[6,2,3],equipped:3}
    const m=floorMap(run)
    const f=new Field(m)
    f.target(m.start)
    assert.ok(f.free.every((free,j)=>!free||f.dist[j]<30000))
    assert.equal(m.foes.length,Math.min(30,10+Math.round(1.7*(floor-1)))+Math.ceil(66*Math.max(0,Math.min(1,(floor-20)/125))))
    assert.equal(m.foes.filter(p=>p.kind==='boss').length,floor%5===0?1:0)
    const ammo=m.items.filter(p=>p.kind==='ammo')
    assert.ok(ammo.length>=4&&ammo.length<=6)
    assert.equal(m.items.filter(p=>p.kind==='stim').length,Number(hasStim(run)))
    assert.equal(m.items.length,ammo.length+Number(hasStim(run)))
    assert.ok(ammo.every(p=>run.guns.some(id=>arsenal[id].family===p.family)))
    const active=arsenal[run.equipped].family
    assert.ok(ammo.filter(p=>p.family===active).length>ammo.length/2)
    assert.equal(ammo[0].family,active)
    assert.equal(ammo[1].family,arsenal[6].family)
    assert.ok(f.dist[f.closest(ammo[0])]*.5<=5)
    assert.ok(f.dist[f.closest(ammo[1])]*.5<=10)
    for(const p of ammo)assert.ok(m.items.every(q=>p===q||distance(p,q)>=2.5))
    const points=[m.start,m.exit,...m.items,...m.foes]
    for(const [i,p] of points.entries()){
      assert.ok(clear(m,p.x,p.z,.36))
      assert.ok(f.dist[f.closest(p)]<30000)
      for(let j=0;j<i;j++)assert.ok(distance(p,points[j])>1)
    }
    for(const w of m.walls)if(w.prop!=null){
      const p=m.props[w.prop]
      assert.ok(p.solid)
      assert.ok(distance(p,w)<.01)
    }
    for(const p of m.props)if(p.parent!=null)assert.ok(p.parent<p.id)
    for(const p of m.parts)if(p.prop!=null)assert.ok(m.props[p.prop])
    const span=f.dist[f.closest(m.exit)]*.5
    let walked=0
    for(const p of [...ammo,m.exit]){
      walked+=f.dist[f.closest(p)]*.5
      f.target(p)
    }
    assert.ok(walked<=span+4)
  }
})

test('Changing equipment changes ammo families without rearranging the floor or stim',()=>{
  const run={level:0,seed:0,floor:11,guns:[6],equipped:6}
  while(!hasStim(run))run.seed++
  const a=floorMap(run),b=floorMap({...run,guns:[6,1,2,3],equipped:2})
  for(const key of ['foes','walls','lamps'])assert.deepEqual(a[key],b[key])
  const location=({x,z,kind})=>({x,z,kind})
  assert.deepEqual(a.items.map(location),b.items.map(location))
  assert.notDeepEqual(a.items,b.items)
})
