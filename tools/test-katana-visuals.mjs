import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {cast} from '../src/actors.js'
import {katana} from '../multiplayer/rules.mjs'

test('Last rank has one alternating sweep with impact tint and no residual blade after a swap or recycle',()=>{
  const scene=new Scene(),wardrobe=cast(scene)
  const p={id:23,kind:'hero',seed:0,gun:0,x:0,z:11,yaw:0,vx:0,vz:0,dash:0,reload:0,recoil:0,hurt:0}
  function draw(ms){
    p.recoil=1-ms/350
    wardrobe.draw([p],.016,ms/1000)
    scene.updateMatrixWorld(true)
  }
  draw(350)
  assert.equal(scene.getObjectByName('Night edge'),undefined)
  Object.assign(p,{gun:katana,slashSide:1,slashHit:false})
  draw(0)
  const model=scene.getObjectByName('Night edge'),arc=scene.getObjectByName('Afterimage')
  assert.ok(model.visible&&!arc.visible)
  const angle=model.rotation.y
  assert.ok(angle>.5)
  draw(90)
  assert.ok(Math.abs(model.rotation.y)<.1)
  assert.ok(arc.visible)
  assert.ok(arc.geometry.attributes.position.array.every(Number.isFinite))
  const miss=arc.material.color.getHex()
  draw(350)
  assert.ok(!arc.visible)
  assert.ok(Math.abs(model.rotation.y+angle)<1e-5)
  Object.assign(p,{slashSide:-1,slashHit:true})
  draw(0)
  assert.ok(Math.abs(model.rotation.y+angle)<1e-5)
  draw(90)
  assert.notEqual(arc.material.color.getHex(),miss)
  draw(350)
  assert.ok(Math.abs(model.rotation.y-angle)<1e-5)
  p.gun=0
  draw(350)
  assert.ok(!arc.visible&&!model.visible)
  p.gun=katana
  draw(95)
  assert.ok(model.visible&&arc.visible)
  wardrobe.draw([],0,0)
  p.id=24;p.gun=0
  draw(350)
  assert.equal(scene.getObjectByName('Night edge'),model)
  assert.ok(!model.visible&&!arc.visible)
  wardrobe.dispose()
  assert.equal(scene.children.length,0)
  assert.equal(model.parent,null)
  assert.equal(arc.parent,null)
})
