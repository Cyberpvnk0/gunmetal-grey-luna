import test from 'node:test'
import assert from 'node:assert/strict'
import {Builder,random} from '../src/build.js'
import {Game} from '../src/game.js'
import {newRun,pressure} from '../src/run.js'

function arena(floor,baseline=false,kind='guard'){
  const map=new Builder()
  map.bounds(36,36,0,0)
  map.enemy(0,-6,kind)
  const game=new Game(map,floor?{run:{...newRun(893),floor}}:{})
  // Disable pursuit to isolate its contribution on the same floor.
  if(baseline)game.difficulty.pursuit=0
  return game
}

test('Earlier engagement and a shorter recovery leave windups, health and damage intact',()=>{
  const old=arena(1,true),current=arena(1)
  const [a,b]=[old,current].map(g=>{
    const p=g.foes[0]
    p.z=-12.5
    g.enemy(p,.01)
    const awake=!!p.alert
    p.z=-5
    p.cd=0
    g.enemy(p,.01)
    const windup=p.tell
    p.tell=.001
    g.enemy(p,.01)
    return {awake,windup,cd:p.cd,hp:p.hp,damage:g.shots[0].dmg}
  })
  assert.equal(a.awake,false)
  assert.equal(b.awake,true)
  assert.ok(Math.abs(b.cd/a.cd-1/(1+.055*1.5))<1e-8)
  for(const key of ['windup','damage','hp'])assert.equal(a[key],b[key])
  assert.ok(pressure(1).pursuit<pressure(12).pursuit&&pressure(12).pursuit<pressure(50).pursuit)
})

test('One correction before commitment, never through cover, during a dash or outside Endless',()=>{
  for(const mode of ['open','dash','cover','arcade','story']){
    const g=arena(['arcade','story'].includes(mode)?0:1)
    if(mode==='story')g.story={save:{}}
    if(mode==='dash')g.hero.dash=.4
    if(mode==='cover')g.map.walls.push({l:-1,r:1,t:-3.2,b:-2.8})
    const p=g.foes[0]
    Object.assign(p,{alert:true,tell:.175,yaw:0})
    g.hero.vx=3
    g.enemy(p,.01)
    if(mode==='open')assert.ok(p.yaw>0)
    else assert.equal(p.yaw,0,mode)
    const locked=p.yaw
    g.hero.vx=-3
    for(let i=0;i<12;i++)g.enemy(p,.01)
    assert.equal(p.yaw,locked,mode)
  }
})

test('Boss movement and telegraphs match the original timeline',()=>{
  function timeline(base){
    const g=arena(5,base,'boss'),p=g.foes[0],frames=[]
    for(let i=0;i<300;i++){
      g.time+=.01
      g.enemy(p,.01)
      frames.push([p.x,p.z,p.yaw,p.cd,JSON.stringify(p.duel.marks)])
    }
    assert.ok(frames.some(a=>a[4]!=='[]'))
    return frames
  }
  assert.deepEqual(timeline(true),timeline(false))
})

// Isolate one ordinary attack against actual movement inputs. Mirror each
// path, vary initial distance and guard traits, keep all runs reproducible.
const trials=96
function sample(floor,baseline){
  const rng=random(3489),g=arena(floor,baseline)
  const p=g.foes[0],h=g.hero
  g.field.target=()=>{} // No obstacles to navigate in this room.
  const result={moving:0,dodging:0}
  for(let j=0;j<trials;j++){
    const seed=rng(),d=3+rng()*5.8,x=j%2?-1:1
    for(const path of ['across','firing','towards','away','dodge']){
      Object.assign(p,{x:0,z:-d,alert:false,yaw:0,cd:0,tell:0,recoil:0,seed,special:null,attack:'single',stun:0,sequence:null})
      Object.assign(h,{x:0,z:0,vx:0,vz:0,hp:h.maxHp,dash:0,dead:false})
      Object.assign(g,{real:0,time:0,inv:0,cd:99,dashCd:0,finish:'',stop:0,rand:random(j*37396331+989)})
      g.shots.length=g.events.length=0
      let fired=false,dodged=false
      for(let tick=0;tick<260;tick++){
        const dash=path==='dodge'&&!dodged&&p.tell>0&&p.tell<=.15
        dodged||=dash
        g.step(.01,{x:path==='dodge'&&!dodged?0:x,z:path==='towards'?-1:path==='away'?1:0,
          fire:path==='firing',dash,ax:0,az:-10})
        if(g.shots.length){fired=true;p.cd=5}
        if(h.hp<h.maxHp){result[path==='dodge'?'dodging':'moving']++;break}
        if(fired&&!g.shots.length)break
      }
      assert.ok(fired)
      if(path==='dodge')assert.ok(dodged)
    }
  }
  return result
}

for(const floor of [1,5,10,15,20])test('Moving players face more pressure but can dodge on floor '+floor,()=>{
  const a=sample(floor,true),b=sample(floor,false)
  console.log('Floor',floor,'moving hits',a.moving,'->',b.moving,'of',trials*4,'late dodge hits',a.dodging,'->',b.dodging,'of',trials)
  assert.ok(b.moving>a.moving+trials*1.4&&b.moving<trials*3.3)
  assert.equal(b.dodging,0)
})
test('Post-100 pressure raises real damage and fire density, preserving the opening hundred floors',()=>{
  const floors=[100,125,150,175]
  for(let i=1;i<=100;i++)assert.equal(pressure(i).heat,0)
  let last
  for(const floor of floors){
    const g=arena(floor),p=g.foes[0],d=g.difficulty
    g.rand=random(126) // Compare the same cooldown roll across all four floors.
    Object.assign(p,{special:null,attack:'single',tell:.001})
    g.enemy(p,.01)
    const cooldown=p.cd
    for(let i=0;i<80&&p.sequence;i++)g.enemy(p,.01)
    const volley=g.shots.length,damage=g.shots[0].dmg
    assert.equal(volley,1+(floor-100)/25)
    if(last){
      assert.ok(damage>last.damage*1.3&&cooldown<last.cooldown)
      assert.ok(d.speed>last.d.speed&&d.bolt>last.d.bolt&&d.pursuit>last.d.pursuit)
      assert.ok(d.windup<last.d.windup&&d.aimError<last.d.aimError)
    }
    last={d,damage,cooldown}
  }
  assert.ok(pressure(176).damage>last.d.damage)
  assert.ok(pressure(5000).extraShots<=4&&pressure(5000).windup>.4)
})
