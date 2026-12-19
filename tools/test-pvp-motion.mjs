import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tick,wallsFor,stepMotion,move,Match} from '../multiplayer/match.mjs'
import {MotionBuffer,Prediction,downed} from '../src/pvp-motion.js'

const actor=(x=0)=>({id:1,x,z:0,yaw:0,vx:5,vz:0,hp:100,dead:0,d:0,dash:0,slide:0,wait:0})
const frame=(t,p=actor(t*5))=>({time:t,round:1,players:[p]})

test('Practice keeps continuous motion above and below the 60 Hz simulation rate',()=>{
  for(const hz of [30,60,90,120,144]){
    const buffer=new MotionBuffer(true),p={...actor(),net:actor()}
    let step=0
    buffer.push(frame(0),0)
    for(let i=1;i<=hz*2;i++){
      const now=i/hz
      while((step+1)*tick<=now)buffer.push(frame(++step*tick),now)
      buffer.sample(now,now-step*tick)
      const old=p.x
      buffer.place(p,1/hz)
      if(now>tick+1/hz)assert.ok(Math.abs(p.x-old-5/hz)<1e-9)
    }
  }
})

test('Remote movement stays bounded through jitter, bunched packets, lost samples and a stall',()=>{
  const buffer=new MotionBuffer(),p={...actor(),net:actor()}
  buffer.push(frame(0),0)
  const packets=[]
  for(let i=1;i<=40;i++){
    if(i===19)continue
    const time=i/20
    const lag=[.012,.021,.003,.04,.004][i%5]
    packets.push({at:i>24&&i<29?1.451:time+lag,time})
  }
  for(let i=1;i<=270;i++){
    const now=i/120
    while(packets.length&&packets[0].at<=now){
      const {time}=packets.shift()
      assert.ok(buffer.push(frame(time),now))
      assert.equal(buffer.push(frame(time-.01),now),false)
    }
    buffer.sample(now)
    const old=p.x
    buffer.place(p,1/120)
    assert.ok(p.x>=old-1e-9)
    assert.ok(p.x-old<=9/120+1e-9)
    assert.ok(buffer.frames.length<=12)
  }
  assert.ok(p.x>=10&&p.x<=10+5*2*tick+1e-9)
})

test('Facing crosses the short arc and a respawn never interpolates to the previous life',()=>{
  const buffer=new MotionBuffer(true),p={...actor(),net:actor()}
  buffer.push(frame(0,{...actor(),yaw:3.1}),0)
  buffer.push(frame(tick,{...actor(),yaw:-3.1}),tick)
  buffer.sample(tick,tick/2);buffer.place(p,tick)
  assert.ok(Math.abs(Math.abs(p.yaw)-Math.PI)<1e-6)
  assert.equal(downed({hp:0,dead:0}),true)
  const corpse={...actor(-12),hp:0,d:1,dead:.001}
  const fresh={...actor(12),d:1}
  buffer.push(frame(2*tick,corpse),2*tick)
  buffer.push(frame(3*tick,fresh),3*tick)
  p.net=fresh;p.x=fresh.x
  buffer.sample(3*tick,tick/2);buffer.place(p,tick)
  assert.equal(p.x,12)
})

test('Rounded wall contacts cannot send a player to the other side during replay',()=>{
  const walls=wallsFor(2)
  for(const sign of [-1,1]){
    const p={x:sign*4,z:sign*3.95}
    move(walls,p,0,0)
    assert.deepEqual(p,{x:sign*4,z:sign*3.95})
  }
})

test('Private input replay matches host movement through a slide, reversal, speed mod and stop',()=>{
  const walls=wallsFor(0),p=actor(),server={...p},predict=new Prediction(walls,1.06)
  const packets=[]
  predict.accept(p,true)
  for(let seq=1;seq<=108;seq++){
    const u={x:seq<20?1:seq<48?-1:0,z:seq>=48&&seq<76?1:0,yaw:1,dash:seq===7,seq}
    server.yaw=u.yaw
    stepMotion(walls,server,u,1.06)
    if(seq%3===0)packets.push({...server,seq})
    if(packets.length>2)predict.accept(packets.shift())
    predict.place(p,u,tick)
    assert.ok(Math.hypot(p.x-server.x,p.z-server.z)<1e-8)
  }
  assert.ok(predict.history.length<=8)
  predict.accept({...actor(11),d:1},true)
  assert.equal(predict.history.length,0)
  assert.equal(predict.errorX,0)
})

test('30 Hz commands and 20 Hz server frames reconcile when both directions have jitter',()=>{
  const game=new Match('free',2,false),a=game.add({})
  game.add({});game.start();game.time=1
  Object.assign(a,{x:-12,z:0})
  const p=actor(-12),predict=new Prediction(game.walls,1),inputs=[],frames=[]
  predict.accept(game.snapshot().players[0],true)
  let seq=0
  for(let i=1;i<=216;i++){
    const u={x:i<108?1:0,z:0,yaw:1}
    if(i===1||i%2===0){
      seq++
      inputs.push({at:i+2+Number(i%5===0),u})
    }
    u.seq=seq
    while(inputs[0]?.at<=i)game.input(a,inputs.shift().u)
    game.step()
    if(i%3===0)frames.push({at:i+2+Number(i%5===0),s:game.snapshot().players[0]})
    while(frames[0]?.at<=i)predict.accept(frames.shift().s)
    const x=p.x
    predict.place(p,u,tick)
    if(i===1)assert.ok(p.x>a.x)
    if(i>20&&i<108)assert.ok(Math.abs((p.x-x)/tick-6.28)<.56)
    assert.ok(predict.history.length<=10)
  }
  assert.equal(game.snapshot().players[0].seq,seq-1)
  assert.ok(Math.abs(p.x-a.x)<.001)
})
