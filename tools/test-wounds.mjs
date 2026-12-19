import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {Builder} from '../src/build.js'
import {Game,arsenal} from '../src/game.js'
import {cast} from '../src/actors.js'
import {Effects} from '../src/fx.js'
import {woundPoint} from '../src/wounds.js'
import {collectEvents,mirror,packRoom} from '../src/coop-state.js'
import {campaignGame,newCampaign} from '../src/campaign.js'
import {setParty} from '../src/party.js'

function setup(n=1){
  const m=new Builder()
  m.bounds(16,22,0,3)
  for(let i=0;i<n;i++)m.enemy(i%5-2,-1-Math.floor(i/5))
  return new Game(m,{fxSeed:1227,blood:true})
}

test('Light sidearms and compact automatics occasionally take one limb even at extreme damage',()=>{
  const g=setup(),p=g.foes[0]
  const times=new Set()
  for(const gun of arsenal){
    g.hero.gun=gun.id
    const light=gun.family<=1&&gun.type!=='Heavy pistol'
    let losses=0
    for(let i=0;i<100;i++){
      p.dead=false;p.hp=1
      g.visual=()=>i/100
      g.hit(p,99999,0)
      assert.ok(p.bleedTime>=1&&p.bleedTime<=3)
      times.add(p.bleedTime)
      if(p.cuts.length)losses++
      if(light&&p.cuts.length){
        assert.equal(p.cuts.length,1,gun.name)
        assert.ok(['arm','leg'].includes(p.cuts[0].part),gun.name)
      }
      assert.ok(p.knockback<=3)
      g.events.length=0
    }
    if(light)assert.equal(losses,30,gun.name)
    else assert.ok(losses>=30&&losses<100,gun.name)
  }
  assert.ok(times.size>80)
})

test('A moving wound follows torso rotation, detached sockets and the last hit joint',t=>{
  const g=setup(),p=g.foes[0],render=cast(new Scene())
  t.after(()=>render.dispose())
  g.hit(p,99,0,g.hero,true,.1)
  const start=new Vector3(),end=new Vector3(),axis=new Vector3()
  render.draw([p],.01,0,true,g.map)
  assert.ok(woundPoint(p,null,start,axis))
  p.age=1.1
  render.draw([p],.01,p.age,true,g.map)
  assert.ok(woundPoint(p,null,end,axis))
  assert.ok(start.y-end.y>.74)
  assert.ok(end.distanceTo(p.rag.nodes[1].p)<.49)
  const socket=new Vector3(2,.35,1)
  woundPoint(p,{part:'arm',side:-1,socket},end,axis)
  assert.deepEqual(end,socket)
  woundPoint(p,{joint:4,yaw:1},end,axis)
  assert.ok(end.distanceTo(p.rag.nodes[4].p)<.16)
  const count=p.rag.impactCount
  assert.ok(p.rag.grounded)
  g.hero.x=p.rag.center.x;g.hero.yaw=Math.PI
  g.fire()
  assert.equal(p.rag.impactCount,count)
})

test('Timed jets have a fixed budget, stop on schedule, and clear on gore toggle or scene reset',t=>{
  const g=setup(35),view={scene:new Scene(),cam:new PerspectiveCamera(),quality:0}
  const fx=new Effects(view),render=cast(view.scene)
  t.after(()=>render.dispose())
  g.visual=()=>.72
  for(const p of g.foes)g.hit(p,90,0)
  const draw=(age,blood=true)=>{
    for(const p of g.foes)p.age=age
    render.draw(g.foes,.04,age,blood,g.map)
    fx.draw(g,.04,{blood,weather:false},false)
    g.events.length=0
  }
  draw(0);draw(.1)
  assert.equal(fx.wounds.count,84)
  draw(.15,false)
  assert.equal(fx.wounds.count,0)
  view.quality=2
  draw(.28)
  assert.ok(fx.wounds.count>84&&fx.wounds.count<=240)
  g.foes=g.foes.slice(0,1)
  const p=g.foes[0]
  const stop=Math.ceil(p.bleedTime/.04)
  for(let i=8;i<stop;i++)draw(i*.04)
  const pulses=fx.wounds.states.get(p).index
  assert.ok(pulses>=7)
  for(let i=stop;i<100;i++)draw(i*.04)
  assert.equal(fx.wounds.states.get(p).index,pulses)
  assert.equal(fx.wounds.count,0)
  assert.ok(fx.marks.length&&fx.marks.length<=1020)
  fx.reset()
  assert.equal(fx.marks.length,0)
  assert.equal(fx.wounds.states.has(p),false)
})

test('Guests keep local socket vectors, the original timer, and one copy of a mid-fall impact',()=>{
  const host=campaignGame({...newCampaign('normal'),scene:'prologue'},{blood:true})
  const party=[{id:0,name:'Ro'},{id:1,name:'Brook'}]
  setParty(host,party)
  const p=host.foes[0]
  host.visual=()=>.3
  host.hero.gun=2
  host.hit(p,p.hp+1,1)
  host.emit('bodyhit',p,{target:p.id,y:1,yaw:1.1,strength:3})
  const events=[]
  collectEvents(host,events)
  const snapshot=(prev,evt)=>mirror(JSON.parse(packRoom(host,2,{},evt)),prev,party,1,{blood:true})
  const guest=snapshot(null,events),foe=guest.foes[0]
  assert.equal(foe.impactScale,p.impactScale)
  assert.equal(foe.bleedTime,p.bleedTime)
  assert.equal(foe.cuts[0].part,'waist')
  const local=foe.cuts[0].socket=new Vector3()
  for(const age of [2.1,3.1]){
    p.age=age
    snapshot(guest,[])
    assert.equal(foe.cuts[0].socket,local)
    assert.equal(foe.pendingImpacts.length,1)
  }
})
