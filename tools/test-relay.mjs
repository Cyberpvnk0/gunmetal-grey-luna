import {test} from 'node:test'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {relay} from '../src/relay.js'
import {attachCoop} from '../multiplayer/coop.mjs'

async function waitFor(ok){
 for(let n=0;n<450;n++){if(ok())return;await delay(20)}
 assert.fail('Room migration timed out')
}
test('A co-op party can renew its hosted room without changing seats or relaunching play',{timeout:24000},async t=>{
 const server=createServer(),service=attachCoop(server)
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const base='127.0.0.1:'+server.address().port
 const address='ws://'+base+'/coop'
 const open=()=>new WebSocket(address,{headers:{Origin:'http://'+base}})
 const clients=[]
 t.after(()=>{for(const c of clients)c.socket.close();service.close();server.close()})
 async function join(name,code){
   const socket=relay(address,open,1500)
   const c={socket,codes:[],messages:[]}
   clients.push(c)
   socket.onopen=()=>socket.send(JSON.stringify({t:code?'join':'host',name,code}))
   socket.onmessage=e=>{
     const m=JSON.parse(e.data)
     if(m.t==='party'){
       if(c.codes.at(-1)!==m.code)c.codes.push(m.code)
       c.party=m
     }else c.messages.push(m)
   }
   socket.onclose=()=>{c.closed=true}
   await waitFor(()=>c.party)
   return c
 }
 const h=await join('Pilot')
 const code=h.party.code
 const a=await join('Blue',code),b=await join('Orange',code),c=await join('Violet',code)
 await waitFor(()=>clients.every(p=>p.party.players.length===4))
 await waitFor(()=>clients.every(p=>p.codes.length===2))
 const second=h.party.code
 for(const [index,p] of clients.entries()){
   assert.deepEqual(p.codes,[code,second])
   assert.equal(p.party.id,index)
   assert.equal(p.messages.length,0)
   assert.equal(p.closed,undefined)
 }
 h.socket.send(JSON.stringify({t:'state',epoch:12}))
 await waitFor(()=>[a,b,c].every(p=>p.messages.at(-1)?.epoch===12))
 b.socket.close()
 await waitFor(()=>h.party.players.length===3)
 await waitFor(()=>[a,c,h].every(p=>p.codes.length===3))
 assert.equal(c.party.id,3)
 assert.equal(a.party.id,1)
 assert.deepEqual(h.party.players.map(p=>p.id),[0,1,3])
 c.socket.send(JSON.stringify({t:'input',take:true}))
 await waitFor(()=>h.messages.at(-1)?.take)
 assert.equal(h.messages.at(-1).id,3)
})
