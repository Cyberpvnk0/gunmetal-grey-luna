import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import server from '../api/rooms.js'
import {hostedRooms,roomURL} from '../src/room-url.js'

test('Hosted WebSockets use the game origin while packaged and LAN games keep their direct paths',()=>{
  const site={protocol:'https:',host:'game.example'}
  const lan={protocol:'http:',host:'127.0.0.1:4196'}
  assert.ok(hostedRooms(site))
  assert.ok(!hostedRooms(lan))
  for(const mode of ['coop','arena']){
    assert.equal(roomURL(mode,site),'wss://game.example/api/rooms?mode='+mode)
    assert.equal(roomURL(mode,lan),'ws://127.0.0.1:4196/'+mode)
  }
})

test('One API process serves live co-op and arena sessions on separate room codes',{timeout:30000},async t=>{
  const peers=[]
  t.after(()=>{
    for(const p of peers)p.close()
    server.close()
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port
  const http='http://'+host+'/api/rooms'
  const health=await fetch(http)
  assert.equal(health.status,200)
  assert.equal(health.headers.get('cache-control'),'no-store')
  assert.deepEqual(await health.json(),{ok:true,modes:['coop','arena'],rooms:'temporary'})
  const method=await fetch(http,{method:'POST'})
  assert.equal(method.status,405)
  const connect=(query,origin='http://'+host)=>{
    const ws=new WebSocket('ws://'+host+'/api/rooms'+query,{headers:{Origin:origin}})
    peers.push(ws)
    return ws
  }
  for(const query of ['', '?mode=unknown', '?mode=coop&mode=arena']){
    await once(connect(query),'error')
  }
  await once(connect('?mode=coop','https://different.example'),'error')
  async function open(mode){
    const ws=connect('?mode='+mode)
    const queue=[],waiting=[]
    ws.onmessage=({data})=>{
      const msg=JSON.parse(data)
      if(waiting.length)waiting.shift()(msg)
      else queue.push(msg)
    }
    await once(ws,'open')
    return {
      send:msg=>ws.send(JSON.stringify(msg)),
      next:()=>queue.length?Promise.resolve(queue.shift()):new Promise(resolve=>waiting.push(resolve))
    }
  }
  for(const [mode,field] of [['arena','type'],['coop','t']]){
    const guest=await open(mode)
    guest.send({[field]:'join',name:'Kit',code:'ABCDE'})
    const error=await guest.next()
    assert.equal(error[field],'error')
    assert.equal(error.reason,'missing')
  }
  const [a,b,c,d]=await Promise.all(['arena','arena','coop','coop'].map(open))
  a.send({type:'create',mode:'teams',map:0,bots:false,profile:{name:'One'}})
  c.send({t:'host',name:'Ro'})
  const pvp=await a.next(),party=await c.next()
  assert.equal(pvp.type,'welcome')
  assert.equal(party.t,'party')
  assert.equal((await a.next()).players.length,1)
  b.send({type:'join',code:pvp.code,profile:{name:'Two'}})
  d.send({t:'join',code:party.code,name:'Kit'})
  assert.equal((await b.next()).code,pvp.code)
  assert.equal((await d.next()).code,party.code)
  assert.equal((await c.next()).players.length,2)
  for(const p of [a,b])assert.equal((await p.next()).players.length,2)
  a.send({type:'start'})
  for(const p of [a,b])assert.equal((await p.next()).phase,'live')
  d.send({t:'input',id:0,x:1})
  assert.deepEqual(await c.next(),{t:'input',id:1,x:1})
  c.send({t:'state',view:{mode:'play'}})
  assert.deepEqual(await d.next(),{t:'state',view:{mode:'play'}})
  const first=await a.next(),second=await b.next()
  assert.equal(first.type,'frame')
  assert.deepEqual(second,first)
})
