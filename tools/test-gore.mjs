import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3,Quaternion} from 'three'
import {Builder} from '../src/build.js'
import {Game} from '../src/game.js'
import {cast} from '../src/actors.js'
import {J,suit} from '../src/wardrobe.js'
import {Debris} from '../src/debris.js'
import {roles} from '../src/enemies.js'
import {newRun} from '../src/run.js'

function fixture(roll,knockback=2){
  const m=new Builder()
  m.bounds(16,22,0,3)
  m.enemy(0,-1)
  const g=new Game(m,{blood:true,fxSeed:235,guns:[2],equipped:2})
  const p=g.foes[0],scene=new Scene(),render=cast(scene)
  p.yaw=0
  g.visual=()=>roll
  g.hit(p,90,Math.PI)
  p.knockback=knockback
  const frame=(age,gore=true)=>{
    p.age=age
    render.draw([p],1/90,age,gore,g.map)
    return scene.children[0].skeleton.bones
  }
  const bones=frame(0)
  return {p,g,render,frame,bones}
}
const at=bone=>bone.getWorldPosition(new Vector3())

test('Waist separation keeps arms on the jacket, legs on the belt, and both sections grounded',()=>{
  const {p,g,render,frame,bones}=fixture(.3)
  const [cut]=p.cuts
  assert.equal(cut.part,'waist')
  assert.equal(p.rag.grip,null)
  let previous
  for(let i=0;i<180;i++){
    frame(i/90)
    const rot=bones[J.hips].getWorldQuaternion(new Quaternion())
    if(previous)assert.ok(rot.angleTo(previous)<.35)
    previous=rot
    for(const {j,base,mid,end} of p.rag.limbs){
      for(const [n,node] of [base,mid,end].entries())assert.ok(at(bones[j+n]).distanceTo(node.p)<.001)
    }
  }
  assert.ok(cut.socket.distanceTo(cut.end)>.5)
  assert.ok(cut.socket.y<.35&&cut.end.y<.35)
  const scene=new Scene(),debris=new Debris(scene)
  const fx={random:()=>.2,blast(){},mark(){},dark:{add(){}}}
  debris.draw(g,.01,true,fx)
  assert.ok(scene.children[2].count>=6)
  debris.draw(g,.01,false,fx)
  assert.equal(scene.children[2].count,0)
  frame(2,false)
  assert.ok(at(bones[J.hips]).distanceTo(at(bones[J.body]))<.001)
  frame(2,true)
  assert.ok(at(bones[J.hips]).distanceTo(at(bones[J.body]))>.5)
  render.draw([],0,2,true,g.map)
  p.dead=false
  p.cuts=[]
  frame(0)
  assert.equal(bones[J.body].position.length(),0)
  render.dispose()
})

test('Intact head follows a free particle through the bounce, while each detached limb retains its own arc',()=>{
  const {p,frame,bones,render}=fixture(.1)
  assert.equal(p.cuts.length,5)
  const [cut]=p.cuts,skull=p.rag.nodes[4],head=bones[J.head]
  assert.ok(cut.whole&&skull.detached)
  let peak=0
  for(let i=0;i<180;i++){
    frame(i/90)
    const center=head.localToWorld(new Vector3(0,.133,0))
    assert.ok(center.distanceTo(skull.p)<.001)
    assert.ok(head.scale.x===1&&center.y>.18)
    peak=Math.max(peak,center.y)
  }
  assert.ok(peak>1.9&&skull.p.y<.24)
  for(const c of p.cuts)assert.ok(c.end.distanceTo(c.socket)>.25)
  frame(2,false)
  assert.ok(at(head).distanceTo(at(bones[J.body]))<.62)
  render.dispose()
})

test('Higher knockback increases displacement without turning the actor or leaving the arena',()=>{
  const distance=force=>{
    const {p,frame,render,bones}=fixture(.99,force)
    frame(.29)
    const travel=-1-p.rag.center.z
    frame(1.9)
    assert.equal(bones[J.hips].parent.rotation.y,p.yaw)
    assert.ok(p.rag.nodes.every(n=>Math.abs(n.p.z)<11&&Math.abs(n.p.x)<8))
    render.dispose()
    return travel
  }
  assert.ok(distance(3)>distance(1)+.1)
})

test('All 12 uniforms follow their joints through both new outcomes, and stay attached with gore off',()=>{
  const variants=Object.keys(roles)
  assert.equal(variants.length,12)
  const scene=new Scene(),render=cast(scene),outfits=new Map(),point=new Vector3()
  const baseCounts=new Map()
  const m=new Builder()
  m.bounds(36,36,0,15)
  for(const [i,variant] of variants.entries()){
    m.enemy((i%4-1.5)*7,(Math.floor(i/4)-1)*8,roles[variant].kind)
    m.foes[i].variant=variant
  }
  // Keep one cast alive across all runs so the pool also has to restore
  // previously separated bones and reuse the correct uniform.
  for(const [blood,roll] of [[true,.3],[true,.1],[false,.1],[false,.3]]){
    const run={...newRun(458),floor:10,guns:[6,2],owned:[6,2],equipped:2}
    const g=new Game(m,{run,blood,fxSeed:125})
    g.visual=()=>roll
    render.draw(g.foes,1/60,0,blood,g.map)
    assert.equal(scene.children.length,variants.length)
    for(const [i,p] of g.foes.entries()){
      const mesh=scene.children[i],geo=mesh.geometry
      assert.equal(p.variant,variants[i])
      assert.ok(mesh.isSkinnedMesh)
      assert.equal(mesh.skeleton.bones[J.head].scale.x,1)
      assert.equal(mesh.skeleton.bones[J.body].position.length(),0)
      if(outfits.has(p.variant))assert.equal(geo,outfits.get(p.variant))
      else{
        outfits.set(p.variant,geo)
        if(!baseCounts.has(p.kind)){
          const base=suit(p.kind)
          baseCounts.set(p.kind,base.attributes.position.count)
          base.dispose()
        }
        assert.ok(geo.attributes.position.count>baseCounts.get(p.kind),p.variant)
        const expected=suit(p.kind,p.variant,p.duel)
        for(const key of ['position','color','skinIndex']){
          assert.deepEqual(geo.attributes[key].array,expected.attributes[key].array,p.variant)
        }
        expected.dispose()
        // No triangle may straddle a moving seam.
        const index=geo.index.array,joint=geo.attributes.skinIndex
        for(let k=0;k<index.length;k+=3){
          const j=joint.getX(index[k])
          assert.ok(j<J.length&&j===joint.getX(index[k+1])&&j===joint.getX(index[k+2]),p.variant)
        }
      }
      g.hit(p,10000,.42*i)
      if(!blood)assert.deepEqual(p.cuts,[])
      else if(roll===.3)assert.equal(p.cuts[0].part,'waist')
      else assert.ok(p.cuts.length===5&&p.cuts[0].whole)
    }
    if(!blood)assert.ok(g.events.filter(e=>e.type==='death').every(e=>!e.cuts.length))
    for(const t of [0,.24,.55,1.1,2]){
      for(const p of g.foes)p.age=t
      render.draw(g.foes,1/60,t,blood,g.map)
      scene.updateMatrixWorld(true)
      for(const [i,p] of g.foes.entries()){
        const mesh=scene.children[i],bones=mesh.skeleton.bones
        mesh.skeleton.update()
        assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite),p.variant)
        for(let j=0;j<mesh.geometry.attributes.position.count;j++){
          mesh.getVertexPosition(j,point)
          assert.ok(Number.isFinite(point.lengthSq()),p.variant)
        }
        if(!blood){
          assert.ok(!p.rag.pelvis&&!p.rag.nodes.some(n=>n.detached))
          assert.equal(bones[J.body].position.length(),0)
          assert.equal(bones[J.head].scale.x,1)
          assert.ok(bones[J.head].position.length()<.61)
        }else if(roll===.3){
          assert.ok(p.rag.pelvis)
          if(t===2)assert.ok(p.cuts[0].socket.distanceTo(p.cuts[0].end)>.4,p.variant)
        }else{
          const skull=bones[J.head].localToWorld(new Vector3(0,.133,0))
          assert.ok(skull.distanceTo(p.rag.nodes[4].p)<.001,p.variant)
        }
      }
    }
    render.draw([],1/60,2,blood,g.map)
  }
  assert.equal(new Set(outfits.values()).size,12)
  render.dispose()
})
