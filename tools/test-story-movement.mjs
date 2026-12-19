import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {Builder} from '../src/build.js'
import {Game,distance} from '../src/game.js'
import {campaignGame,newCampaign} from '../src/campaign.js'
import {newRun} from '../src/run.js'
import {setParty} from '../src/party.js'
import {cast} from '../src/actors.js'
import {J} from '../src/wardrobe.js'
import {sprintStep} from '../multiplayer/stamina.mjs'

const forward={x:0,z:-1,ax:0,az:-100}
const shift={...forward,sprint:true}
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
function field(mode='story'){
  const m=new Builder()
  m.bounds(20,80,0,31)
  const g=new Game(m,mode==='endless'?{run:newRun(324)}:{})
  if(mode==='story')g.story={save:newCampaign()}
  return g
}
function tick(g,frames,u=forward){
  for(let i=0;i<frames;i++)g.step(1/120,u)
}

test('Safe house and missions run 8% slower including strafing, leaving Arcade and Endless at their usual pace',()=>{
  for(const scene of ['base','job']){
    const g=campaignGame({...newCampaign(),scene},{})
    tick(g,120,{...forward,x:1})
    near(Math.hypot(g.hero.vx,g.hero.vz),6.65*.92)
    tick(g,120,{...forward,fire:true})
    near(-g.hero.vz,5.85*.92)
  }
  for(const mode of ['story','arcade','endless']){
    const g=field(mode),pace=g.stats?.speed??(mode==='story'?6.118:6.65)
    tick(g,120)
    near(-g.hero.vz,pace)
    tick(g,120,shift)
    near(-g.hero.vz,pace*1.35)
    near(g.hero.stamina,.75)
    assert.equal(g.hero.sprinting,true)
  }
})

test('Story slide has a stronger launch and longer reach with the same protection and cooldown',()=>{
  for(const mode of ['story','arcade','endless']){
    const g=field(mode),h=g.hero,start={...h}
    tick(g,1,{...shift,dash:true})
    const peak=-h.vz
    assert.ok(mode==='story'?peak>21:peak<16)
    assert.equal(h.sprinting,false)
    near(h.stamina,1)
    near(g.dashCd,g.stats?.slide??.89)
    tick(g,27,shift)
    assert.ok(h.dash)
    tick(g,1,shift)
    assert.equal(h.dash,0)
    near(g.inv,g.stats?.recovery??.064)
    near(-h.vz,10,.12)
    near(distance(start,h),mode==='story'?3.56:3.15,.01)
    assert.equal(g.events.filter(e=>e.type==='dash').length,1)
  }
  const g=field()
  g.map.walls.push({l:-2,r:2,t:29.98,b:30})
  g.step(.066,{...forward,dash:true})
  tick(g,60)
  near(g.hero.z,30.35)
})

test('Exhaustion, rest delay, quarter-bar restart and idle recovery are stable at different tick rates',()=>{
  for(const hz of [30,60,120,144]){
    const p={}
    const step=(moving=true)=>sprintStep(p,shift,1/hz,moving,false)
    for(let i=0;i<4*hz;i++)near(step(),1.35)
    assert.equal(p.stamina,0)
    assert.ok(p.sprintLocked&&!p.sprinting)
    for(let i=0;i<Math.ceil(hz*1.3);i++)near(step(),1)
    assert.ok(!p.sprintLocked)
    near(step(),1.35)
    for(let i=0;i<4*hz;i++)near(step(false),1)
    near(p.stamina,1)
    assert.ok(!p.sprinting)
  }
})

test('Host and guests spend independently and a completely exhausted player can still slide',()=>{
  const g=field()
  const [host,peer]=setParty(g,[{id:0},{id:1}])
  peer.input={...shift}
  tick(g,480)
  near(host.stamina,1)
  near(peer.stamina,0)
  peer.input.dash=true
  tick(g,1,shift)
  assert.ok(peer.dash>0&&peer.sprintLocked)
  assert.ok(host.sprinting&&!host.dash)
  assert.equal(g.events.find(e=>e.type==='dash').actor,peer.id)
  tick(g,65)
  near(peer.stamina,0)
  peer.input={...forward}
  tick(g,360)
  near(peer.stamina,1)
})

test('Heel-first slide drops the hips promptly and returns to the running pose',()=>{
  const g=field(),scene=new Scene(),rig=cast(scene)
  const draw=()=>rig.draw(g.actors,1/60,g.time,true,g.map,g.story)
  tick(g,1,{...forward,dash:true})
  for(let i=0;i<5;i++){tick(g,2);draw()}
  const bones=scene.children[0].skeleton.bones
  assert.ok(bones[J.hips].position.y<.5)
  assert.ok(bones[J.shoe].position.z>.6)
  assert.ok(bones[J.shoe].rotation.x<-.25)
  for(let i=0;i<26;i++){tick(g,2,shift);draw()}
  assert.ok(bones[J.hips].position.y>.8)
  for(const b of bones)assert.ok(b.quaternion.toArray().every(Number.isFinite))
  rig.dispose()
})
