import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Builder} from '../src/build.js'
import {Game,distance,clear,sees,arsenal} from '../src/game.js'
import {newCampaign,campaignGame,storyStep} from '../src/campaign.js'
import {missions,favors} from '../src/frequency.js'
import {setParty} from '../src/party.js'
import {cast} from '../src/actors.js'
import {Scene} from 'three'

const roster=Array.from({length:4},(_,id)=>({id,name:'Crew '+id}))
const rest={x:0,z:0,ax:0,az:-1}
const tick=(g,n=1,cmd=rest)=>{
  for(let i=0;i<n;i++){
    g.step(1/60,cmd)
    storyStep(g,1/60,cmd)
  }
}
function field(count=2,kind=null){
  const map=new Builder()
  map.bounds(24,26,0,4)
  if(kind)map.enemy(0,-5,kind)
  const save=newCampaign()
  const g=new Game(map,{guns:[0,2],blood:false})
  g.story={save,m:{archive:'Tape'},tasks:[],index:0,link:0,elapsed:0}
  setParty(g,roster.slice(0,count))
  return g
}
function put(actor,x,z){Object.assign(actor,{x,z,vx:0,vz:0})}

test('Party size changes preserve living players, enemy health fractions and solo state',()=>{
  const g=field(1,'heavy'),foe=g.foes[0]
  assert.equal(g.party,undefined)
  const hp=foe.maxHp
  foe.hp=hp*.25;foe.plating=19
  setParty(g,roster)
  assert.equal(g.party.length,4)
  assert.deepEqual(g.party.map(p=>p.id),[0,201,202,203])
  assert.ok(g.party.every(p=>clear(g.map,p.x,p.z,.36)))
  assert.ok(foe.maxHp>hp*2&&foe.hp===foe.maxHp/4&&g.difficulty.cycle<1)
  const h=g.party[2]
  h.hp=34
  setParty(g,[roster[0],roster[2]])
  assert.equal(g.party[1],h)
  assert.equal(g.party[1].hp,34)
  assert.equal(g.actors.length,3)
  setParty(g,roster.slice(0,1))
  assert.equal(g.party,undefined)
  assert.equal(g.difficulty,null)
  assert.equal(g.actors.length,2)
  assert.ok(Math.abs(foe.hp-hp/4)<1e-6)
  assert.ok(Math.abs(foe.plating-19)<1e-6)
})

test('Each ally has separate motion, loadout, reload, immunity and cooldowns with shared focus',()=>{
  const g=field(4),[h,a,b,c]=g.party
  const ammo=g.ammo[0]
  a.input={x:1,z:0,ax:10,az:1,fire:true,focus:true}
  b.input={x:0,z:-1,dash:true,slot:2}
  c.input={cycle:1}
  const x=a.x,z=b.z
  tick(g,4)
  assert.ok(g.slow&&g.focus<1&&a.x>x&&b.z<z)
  assert.equal(h.x,0);assert.equal(h.z,4)
  assert.equal(g.ammo[0],ammo)
  assert.equal(a.ammo[0],ammo-1)
  assert.ok(a.cd>0&&b.dashCd>0&&g.dashCd<=0)
  assert.deepEqual(g.party.map(p=>p.gun),[0,0,2,2])
  assert.equal(b.input.slot,null);assert.equal(b.input.dash,false);assert.equal(c.input.cycle,0)
  g.hit(a,10,0);g.hit(b,10,0);g.hit(h,10,0)
  assert.equal(h.hp,90);assert.equal(a.hp,90);assert.equal(b.hp,100)
  a.input={reload:true}
  tick(g)
  assert.ok(a.reload>0&&!h.reload&&!b.reload)
  tick(g,160)
  assert.equal(a.ammo[0],ammo)
  assert.ok(!g.slow&&g.focus===1)
})

test('Guests can take shared loot and earn team score with their own hits',()=>{
  const g=field(2,'guard'),[host,ally]=g.party,victim=g.foes[0]
  put(host,8,4);put(ally,0,-1)
  ally.hp=50
  g.items=[{kind:3,x:0,z:-1}]
  ally.input={take:true,ax:0,az:-5}
  tick(g)
  assert.ok(g.guns.includes(3)&&g.items[0].taken)
  assert.equal(ally.gun,3);assert.equal(host.gun,0)
  victim.hp=1
  ally.input={fire:true,ax:0,az:-5}
  tick(g,12)
  assert.ok(victim.dead&&g.score>0&&g.kills===1)
  assert.ok(ally.hp>50&&ally.ammo[3]<arsenal[3].cap)
  assert.equal(g.ammo[3],arsenal[3].cap)
  assert.equal(g.finish,'')
})

test('Live allies draw aggro and can be hit by incoming shots and shared boss marks',()=>{
  const g=field(3,'boss'),[host,a,b]=g.party,boss=g.foes[0]
  put(host,8,5);put(a,0,-2);put(b,1,-2)
  assert.equal(g.nearest(boss),a)
  g.shots.push({x:1,z:-2.1,vx:0,vz:6,ttl:1,dmg:20,yaw:0})
  tick(g)
  assert.equal(b.hp,80)
  assert.equal(a.hp,100)
  assert.equal(host.hp,100)
  b.inv=0
  boss.duel.marks=[{x:.5,z:-2,r:2,hole:0,weight:1,life:.001,total:1,delay:0}]
  tick(g)
  assert.ok(a.hp<100&&b.hp<80&&host.hp===100)
  a.inv=0;g.hit(a,999,0)
  assert.ok(a.downed&&g.nearest(boss)===b)
})

test('Proximity revives either seat, blocked or abandoned revives decay, loss only on a wipe',()=>{
  const g=field(),[host,a]=g.party
  g.hit(host,999,0);tick(g,65)
  assert.equal(g.finish,'')
  assert.ok(host.downed&&host.revive>.5&&host.revive<1)
  put(a,7,3);tick(g,60)
  assert.equal(host.revive,0)
  put(a,host.x+1,host.z);tick(g,122)
  assert.ok(!host.dead&&!host.downed&&host.hp===40&&g.inv>0)
  g.hit(a,999,0);tick(g,125)
  assert.ok(!a.dead&&!a.downed&&a.hp===40&&a.inv>0)
  a.inv=0;g.inv=0
  g.hit(a,999,0);g.hit(host,999,0)
  assert.equal(g.finish,'down')
  assert.equal(g.kills,0)
  const next=field()
  next.hit(next.hero,999,0)
  setParty(next,[roster[0]])
  assert.equal(next.finish,'down')
})

test('Home base stays noncombat and only the host can open terminals',()=>{
  const g=campaignGame({...newCampaign(),scene:'base',next:9},{})
  setParty(g,roster)
  const [host,a]=g.party,t=g.story.terminals[0]
  const spot=g.field.nodes[g.field.closest(t)]
  assert.ok(distance(spot,t)<2.1)
  put(host,-3,2);put(a,spot.x,spot.z)
  a.input={take:true,fire:true}
  tick(g)
  assert.equal(g.story.request,undefined)
  assert.ok(!g.events.some(e=>e.type==='fire'))
  put(host,spot.x,spot.z)
  tick(g,1,{...rest,take:true})
  assert.equal(g.story.request,t.key)
  const scene=new Scene(),figures=cast(scene)
  for(const p of g.actors)p.speaking=true
  figures.draw(g.actors,1/60,2)
  scene.updateMatrixWorld()
  assert.equal(scene.children.length,g.actors.length)
  for(const child of scene.children){
    assert.ok(child.geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(child.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
  }
  figures.dispose()
})

test('All story and favor objectives, tapes, passenger routes and exits work for a guest with the host down',()=>{
  for(let i=0;i<missions.length+favors.length;i++){
    const s={...newCampaign(),scene:'job',next:i<missions.length?i:5,side:i<missions.length?-1:i-missions.length}
    const g=campaignGame(s,{})
    setParty(g,roster.slice(0,2))
    const q=g.story,guest=g.party[1]
    for(const enemy of g.foes)if(!enemy.duel)g.hit(enemy,999999,0)
    g.hit(g.hero,999999,0)
    assert.ok(g.hero.downed)
    if(q.tape){
      put(guest,q.tape.x,q.tape.z)
      guest.input={take:true}
      tick(g)
      assert.ok(s.tapes.includes(i)&&!q.tape)
    }
    for(const [j,t] of q.tasks.entries()){
      if(q.index>j){assert.equal(t.action,'hunt');continue}
      assert.equal(q.index,j)
      put(guest,t.x,t.z)
      for(let n=0;n<2400&&q.index===j;n++){
        for(const e of t.squad||[])if(!e.dead)g.hit(e,99999,0,guest)
        guest.input={take:true}
        tick(g)
      }
      assert.equal(q.index,j+1,'Mission '+i+' '+t.action)
      if(t.action==='lead')assert.ok(distance(q.rescue,t)<3.4)
    }
    if(q.chief){
      tick(g)
      assert.ok(!q.chief.dead&&!q.chief.posted)
      g.hit(q.chief,999999,0,guest)
    }
    put(guest,g.map.exit.x,g.map.exit.z)
    assert.ok(sees(g.map,guest,g.map.exit))
    tick(g)
    assert.equal(g.finish,'won')
  }
})
