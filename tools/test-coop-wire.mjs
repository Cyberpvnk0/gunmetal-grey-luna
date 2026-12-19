import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {attachCoop} from '../multiplayer/coop.mjs'
import {attachArena} from '../multiplayer/server.mjs'

const options={timeout:24000}
async function setup(t,arenaFirst=false){
  const server=createServer()
  const arena=arenaFirst?attachArena(server):null
  const coop=attachCoop(server)
  const sockets=[]
  t.after(()=>{
    for(const ws of sockets)ws.close()
    coop.close()
    arena?.close()
    server.close()
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port
  const connect=(path='/coop',origin='http://'+host)=>{
    const ws=new WebSocket('ws://'+host+path,{headers:{Origin:origin}})
    sockets.push(ws)
    return ws
  }
  async function client(path){
    const ws=connect(path),inbox=[],pending=[]
    const closed=new Promise(resolve=>{ws.onclose=resolve})
    ws.onmessage=({data})=>{
      const msg=JSON.parse(data)
      if(pending.length)pending.shift()(msg)
      else inbox.push(msg)
    }
    await once(ws,'open')
    return {
      ws,inbox,closed,
      send:msg=>ws.send(JSON.stringify(msg)),
      next:()=>inbox.length?Promise.resolve(inbox.shift()):new Promise(resolve=>pending.push(resolve))
    }
  }
  async function hostRoom(name='Host'){
    const c=await client()
    c.send({t:'host',name})
    const p=await c.next()
    assert.equal(p.t,'party')
    assert.equal(p.id,0)
    assert.match(p.code,/^[A-Z0-9]{5}$/)
    assert.deepEqual(p.players,[{id:0,name}])
    return {...c,code:p.code}
  }
  async function join(code,name){
    const c=await client()
    c.send({t:'join',code,name})
    return c
  }
  return {hostRoom,join,client,connect,coop}
}

test('Co-op roster is per recipient, stops at four and reuses a vacated slot',options,async t=>{
  const {hostRoom,join}=await setup(t)
  const host=await hostRoom(),group=[host]
  const players=[{id:0,name:'Host'}]
  for(let id=1;id<=3;id++){
    const name='Player '+id
    const p=await join(host.code.toLowerCase(),'<'+name+'>')
    group.push(p)
    players.push({id,name})
    for(const [i,member] of group.entries()){
      assert.deepEqual(await member.next(),{t:'party',id:i,code:host.code,players})
    }
  }
  const fifth=await join(host.code,'Fifth')
  const failure=await fifth.next()
  assert.equal(failure.t,'error')
  assert.match(failure.message,/full/)
  await fifth.closed
  group[2].ws.close()
  for(const i of [0,1,3]){
    const roster=await group[i].next()
    assert.equal(roster.id,i)
    assert.deepEqual(roster.players,players.filter(p=>p.id!==2))
  }
  group[2]=await join(host.code,'New')
  players[2].name='New'
  for(const [i,p] of group.entries())assert.deepEqual(await p.next(),{t:'party',code:host.code,id:i,players})
})

test('Only the host emits state, inputs carry assigned IDs, and two rooms remain isolated',options,async t=>{
  const {hostRoom,join,coop}=await setup(t)
  const a=await hostRoom('One'),b=await hostRoom('Two')
  assert.notEqual(a.code,b.code)
  const x=await join(a.code,'X'),y=await join(b.code,'Y')
  for(const c of [a,b,x,y])assert.equal((await c.next()).t,'party')
  const z=await join(a.code,'Z')
  for(const c of [a,x,z])assert.equal((await c.next()).t,'party')
  x.send({t:'state',spoof:true})
  x.send({t:'party',players:[]})
  x.send({t:'input',id:0,tag:'X',code:b.code})
  assert.deepEqual(await a.next(),{t:'input',id:1,tag:'X',code:b.code})
  z.send({t:'input',id:3,tag:'Z'})
  assert.deepEqual(await a.next(),{t:'input',id:2,tag:'Z'})
  a.send({t:'input',id:1})
  a.send({t:'state',phase:'play',world:{level:1}})
  for(const c of [x,z])assert.deepEqual(await c.next(),{t:'state',phase:'play',world:{level:1}})
  y.send({t:'input',id:2,tag:'Y'})
  assert.deepEqual(await b.next(),{t:'input',id:1,tag:'Y'})
  b.send({t:'state',phase:'lobby'})
  assert.deepEqual(await y.next(),{t:'state',phase:'lobby'})
  a.ws.close()
  for(const c of [x,z]){
    const ended=await c.next()
    assert.equal(ended.t,'error')
    assert.match(ended.message,/host disconnected/i)
    await c.closed
  }
  assert.equal(coop.rooms.size,1)
  assert.ok(coop.rooms.has(b.code))
  const late=await join(a.code,'Late')
  assert.equal((await late.next()).t,'error')
  await late.closed
  b.send({t:'state',phase:'play'})
  assert.equal((await y.next()).phase,'play')
})

test('Invalid requests cannot create rooms and the arena and co-op share one same-origin server',options,async t=>{
  const {coop,client,hostRoom,connect}=await setup(t,true)
  await once(connect('/coop','http://example.invalid'),'error')
  await once(connect('/missing'),'error')
  for(const request of [{t:'state',name:'R'}, {t:'join',name:'R',code:12345},{t:'host',name:{}}]){
    const c=await client()
    c.send(request)
    assert.equal((await c.next()).t,'error')
    await c.closed
  }
  for(const bad of ['[]','null','{']){
    const c=await client()
    c.ws.send(bad)
    await c.closed
  }
  assert.equal(coop.rooms.size,0)
  const a=await client('/arena')
  a.send({type:'create',mode:'zone',map:0})
  assert.equal((await a.next()).type,'welcome')
  await hostRoom()
  assert.equal(coop.rooms.size,1)
})

test('Full 32 KiB snapshots arrive intact, burst traffic is bounded, and oversized packets stay local',options,async t=>{
  const {hostRoom,join}=await setup(t)
  const a=await hostRoom(),x=await join(a.code,'X')
  await a.next();await x.next()
  const state={t:'state',payload:''}
  state.payload='s'.repeat(32768-JSON.stringify(state).length)
  a.send(state)
  assert.deepEqual(await x.next(),state)
  x.send({t:'input',data:'x'.repeat(4096)})
  for(let i=0;i<60;i++)x.send({t:'input',i})
  for(let i=0;i<40;i++)a.send({t:'state',i})
  assert.equal((await a.next()).i,0)
  assert.equal((await x.next()).i,0)
  await delay(110)
  x.send({t:'input',end:true})
  a.send({t:'state',end:true})
  for(const [c,max] of [[a,60],[x,40]]){
    let n=1
    for(;;){
      const msg=await c.next()
      if(msg.end)break
      assert.equal(msg.i>=0,true)
      n++
    }
    assert.ok(n>0&&n<max)
  }
  a.send({...state,payload:state.payload+'s'})
  await a.closed
  assert.equal((await x.next()).t,'error')
  await x.closed
})
