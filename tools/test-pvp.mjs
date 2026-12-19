import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {attachArena} from '../multiplayer/server.mjs'
import {Match} from '../multiplayer/match.mjs'
import {standing,profile,reward,tune,weapons,unlocked,prestige,ladder} from '../multiplayer/rules.mjs'
import {arena} from '../src/pvp-world.js'
import {Game,clear} from '../src/game.js'

test('Multiplayer progression, unlocks, stats, prestige and attachment effects',()=>{
  const rookie=profile({name:'<Wolf>',tag:'//A1',gun:29,mods:[4,0,0],card:6,outfit:3})
  assert.equal(rookie.name,'Wolf')
  assert.equal(rookie.tag,'A1')
  assert.deepEqual([rookie.gun,rookie.mods,rookie.card,rookie.outfit],[0,[0],0,0])
  assert.deepEqual(prestige(rookie),rookie)
  const p=reward(rookie,'ladder',{k:12,d:4,hold:0,best:5},true,true)
  assert.deepEqual([p.kills,p.deaths,p.best,p.wins,p.ladder,p.matches,p.xp],[12,4,5,1,1,1,790])
  assert.ok(unlocked(p,0)&&unlocked(p,2)&&unlocked(p,3)&&unlocked(p,4))
  const veteran=profile({...p,xp:12000,gun:29,mods:[4,5,3],outfit:4})
  assert.equal(standing(veteran.xp).level,20)
  assert.deepEqual([veteran.gun,veteran.mods,veteran.outfit],[29,[4,5],4])
  const veteran2=prestige(veteran)
  assert.deepEqual([veteran2.gun,veteran2.xp,veteran2.prestige,veteran2.outfit,veteran2.wins],[0,0,1,4,1])
  for(const w of weapons){
    const a=tune(w.id,[0,1]),b=tune(w.id,[2,3]),c=tune(w.id,[4,5])
    assert.ok(a.cap>w.cap&&a.load<w.load&&b.spread<w.spread&&b.rate>w.rate&&c.speed>1)
    if(w.count>1){
      assert.equal(c.power,w.power)
      assert.equal(c.spread,w.spread*.75)
    }else assert.ok(c.power>w.power)
  }
})

test('Three arena meshes share reachable host spawn points, zones and collision footprints',()=>{
  for(let i=0;i<3;i++){
    const m=new Match('zone',i)
    m.add({});m.start()
    const g=new Game(arena(i))
    assert.ok(m.spawns.length>=8)
    assert.equal(m.walls.length,g.map.walls.length)
    for(let a=0;a<m.walls.length;a++)for(const key of ['l','t','r','b'])assert.equal(m.walls[a][key],g.map.walls[a][key])
    for(let z=0;z<3;z++){
      m.zone=z
      for(const p of [...m.spawns,m.zoneCenter]){
        assert.ok(clear(g.map,p.x,p.z,.36))
        assert.ok(g.field.dist[g.field.closest(p)]<30000)
      }
    }
  }
})
test('Team and solo score caps, respawn and all 32 Gun Game stages',()=>{
  for(const mode of ['teams','free','ladder']){
    const m=new Match(mode,0,false)
    const a=m.add({name:'A'}),b=m.add({name:'B'})
    assert.ok(m.start())
    m.time=5
    for(let i=0;i<m.rules.target;i++){
      assert.equal(a.k,i)
      if(mode==='ladder')assert.equal(a.gear.id,ladder[i])
      Object.assign(a,{x:0,z:1,yaw:Math.PI,mag:5})
      Object.assign(b,{x:0,z:-1,hp:1,shield:0})
      m.shoot(a)
      assert.equal(b.hp,0)
      assert.equal(b.d,i+1)
      if(i+1<m.rules.target){
        for(let t=0;t<155;t++)m.step()
        assert.equal(b.hp,100)
        assert.ok(b.shield>0)
      }
    }
    assert.equal(m.phase,'final')
    assert.equal(m.win,mode==='teams'?a.team:a.id)
  }
})
test('Zone changes place every 30s and a contested point never awards hold time',()=>{
  const m=new Match('zone',1,false)
  const a=m.add({}),b=m.add({})
  m.start();m.time=.005
  Object.assign(a,{x:0,z:0});Object.assign(b,{x:0,z:1})
  m.step();assert.equal(m.holder,2);assert.equal(a.hold,0)
  b.z=5;m.step();assert.equal(m.holder,0);assert.ok(a.hold>0)
  m.time=30;m.step();assert.equal(m.zone,1)
  m.totals[0]=74.999;Object.assign(a,m.zoneCenter)
  m.step();assert.equal(m.phase,'final');assert.equal(m.win,0)
})
test('Joins replace bots and transfer host without changing the human team',()=>{
  const m=new Match('teams',0,true),p=m.add({})
  m.start();assert.equal(m.players.length,8)
  const q=m.add({name:'B'})
  assert.notEqual(q.team,p.team)
  assert.equal(m.players.length,8)
  m.remove(p)
  assert.equal(m.host,q.id);assert.equal(m.players.length,8)
  assert.equal(m.players.filter(x=>x.team===0).length,4)
  assert.equal(m.players.filter(x=>x.team===1).length,4)
})

test('Two native WebSocket clients join, move, score the same elimination and leave a real room',{timeout:11000},async()=>{
  const server=createServer(),api=attachArena(server),peers=[]
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port
  const client=async()=>{
    const socket=new WebSocket('ws://'+host+'/arena',{headers:{Origin:'http://'+host}})
    peers.push(socket)
    const queue=[],waiting=[]
    socket.onmessage=e=>{
      const data=JSON.parse(e.data),i=waiting.findIndex(w=>w.matches(data))
      if(i>=0)waiting.splice(i,1)[0].resolve(data)
      else queue.push(data)
    }
    await once(socket,'open')
    return {
      send:data=>socket.send(JSON.stringify(data)),
      wait:matches=>new Promise(resolve=>{
         const i=queue.findIndex(matches)
         if(i>=0)resolve(queue.splice(i,1)[0])
         else waiting.push({matches,resolve})
      })
    }
  }
  try{
    const a=await client(),b=await client()
    a.send({type:'create',mode:'free',map:0,bots:false,profile:{name:'First'}})
    const h=await a.wait(m=>m.type==='welcome')
    b.send({type:'join',code:h.code,profile:{name:'Second'}})
    const q=await b.wait(m=>m.type==='welcome')
    assert.notEqual(h.id,q.id)
    await a.wait(m=>m.type==='info'&&m.players.length===2)
    a.send({type:'start'})
    await b.wait(m=>m.type==='frame')
    const match=api.rooms.get(h.code).match
    match.time=1
    const [p1,p2]=match.players
    Object.assign(p1,{x:0,z:2,cd:0});Object.assign(p2,{x:0,z:-1,hp:1,shield:0})
    a.send({type:'input',yaw:Math.PI,tap:true,x:.05,z:-1})
    const hit=f=>f.type==='frame'&&f.players[0]?.k===1
    const [one,two]=await Promise.all([a.wait(hit),b.wait(hit)])
    assert.deepEqual(one,two)
    assert.equal(one.players[1].d,1)
    assert.ok(one.players[0].z<2)
    peers[1].close()
    const exit=await a.wait(f=>f.type==='frame'&&f.phase==='final')
    assert.equal(exit.win,-2)
  }finally{
    for(const ws of peers)ws.close()
    api.close()
    server.close()
  }
})
