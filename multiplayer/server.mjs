// A small, same-origin WebSocket host for private sessions. No CDN, account,
// native modules or external relay is needed in the packaged game.
import {createHash,randomInt} from 'node:crypto'
import {isUtf8} from 'node:buffer'
import {Match,limit,tick} from './match.mjs'
import {profile} from './rules.mjs'

const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const key=()=>Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')
export function frame(socket,data,code=1){
  if(socket.destroyed||socket.writableEnded)return
  if(socket.writableLength>250000)return socket.destroy()
  const body=Buffer.isBuffer(data)?data:Buffer.from(JSON.stringify(data))
  const n=body.length
  const header=n<126?Buffer.from([128|code,n]):Buffer.from([128|code,126,n>>8,n&255])
  socket.write(Buffer.concat([header,body]))
}
function receive(socket,head,onMessage,maxBytes){
  let data=Buffer.alloc(0),count=0,start=Date.now(),bytes=0
  const fragments=[]
  function read(chunk){
    // A TCP read can include the tail of one snapshot plus the next one.
    if(data.length+chunk.length>65536+maxBytes+8)return socket.destroy()
    data=data.length?Buffer.concat([data,chunk]):chunk
    while(data.length>=2&&!socket.destroyed&&!socket.writableEnded){
      const code=data[0]&15,fin=!!(data[0]&128)
      if((data[0]&112)||!(data[1]&128))return socket.destroy()
      let n=data[1]&127,i=2
      if(n===127)return socket.destroy()
      if(n===126){
        if(data.length<4)return
        n=data.readUInt16BE(2);i+=2
      }
      if(code>7?(!fin||n>125):bytes+n>maxBytes)return socket.destroy()
      if(data.length<i+n+4)return
      const mask=data.subarray(i,i+4),body=data.subarray(i+4,i+4+n)
      data=data.subarray(i+4+n)
      for(let j=0;j<n;j++)body[j]^=mask[j%4]
      if(Date.now()-start>=1000){start=Date.now();count=0}
      if(++count>165)return socket.destroy()
      if(code===8){frame(socket,Buffer.alloc(0),8);socket.end();return}
      if(code===9){frame(socket,body,10);continue}
      if(code===10)continue
      if(code!==(fragments.length?0:1)||fragments.length>=32)return socket.destroy()
      if(!fin){fragments.push(body);bytes+=n;continue}
      const packet=fragments.length?Buffer.concat([...fragments,body],bytes+n):body
      fragments.length=0;bytes=0
      if(!isUtf8(packet))return socket.destroy()
      let msg
      try{msg=JSON.parse(packet.toString())}catch{return socket.destroy()}
      if(!msg||typeof msg!=='object'||Array.isArray(msg))return socket.destroy()
      onMessage(msg,packet)
    }
  }
  socket.on('data',read)
  if(head.length)read(head)
}

// One upgrade dispatcher per HTTP server. The arena and co-op are separate
// protocols with independent limits, lifetimes and room namespaces.
function roomPath(url){
  if(url==='/coop'||url==='/arena')return url
  const index=url.indexOf('?')
  if(index<0||url.slice(0,index)!=='/api/rooms')return null
  const modes=new URLSearchParams(url.slice(index+1)).getAll('mode')
  return modes.length===1&&['coop','arena'].includes(modes[0])?'/'+modes[0]:null
}
const routers=new WeakMap()
export function socketRoute(server,path,onConnect,maxBytes=4096){
  let router=routers.get(server)
  if(!router){
    const routes=new Map()
    const dispatch=(req,socket,head)=>{
      const route=routes.get(roomPath(req.url))
      if(route)route(req,socket,head)
      else if(server.listenerCount('upgrade')===1)socket.destroy()
    }
    router={routes,dispatch}
    routers.set(server,router)
    server.on('upgrade',dispatch)
  }
  const peers=new Map()
  function upgrade(req,socket,head){
    const nonce=req.headers['sec-websocket-key']
    let origin
    try{origin=new URL(req.headers.origin)}catch{return socket.destroy()}
    const proxyHost=process.env.VERCEL==='1'&&req.headers['x-forwarded-host']
    if(req.method!=='GET'||(origin.host!==req.headers.host&&origin.host!==proxyHost)||
       !['http:','https:'].includes(origin.protocol)||req.headers.upgrade?.toLowerCase()!=='websocket'||
       !/^[A-Za-z0-9+/]{22}==$/.test(nonce)||req.headers['sec-websocket-version']!=='13'||peers.size>=96)return socket.destroy()
    const token=createHash('sha1').update(nonce+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+token+'\r\n\r\n')
    socket.setNoDelay(true)
    peers.set(socket,Date.now())
    socket.once('end',()=>socket.end())
    socket.on('error',()=>socket.destroy())
    socket.once('close',()=>peers.delete(socket))
    socket.on('data',()=>peers.set(socket,Date.now()))
    receive(socket,head,onConnect(socket),maxBytes)
  }
  router.routes.set(path,upgrade)
  const heartbeat=setInterval(()=>{
    for(const [socket,last] of peers){
      if(Date.now()-last>45000)socket.destroy()
      else frame(socket,Buffer.alloc(0),9)
    }
  },15000)
  heartbeat.unref()
  return ()=>{
    clearInterval(heartbeat)
    if(router.routes.get(path)===upgrade)router.routes.delete(path)
    if(!router.routes.size&&routers.get(server)===router){
      server.off('upgrade',router.dispatch)
      routers.delete(server)
    }
    for(const socket of peers.keys())socket.destroy()
  }
}

export function attachArena(server){
  const rooms=new Map()
  function broadcast(room,msg){
    for(const [socket] of room.clients)frame(socket,msg)
  }
  const detach=socketRoute(server,'/arena',socket=>{
    let room,player,last=0
    socket.once('close',()=>{
      if(!room||!player)return
      room.clients.delete(socket)
      room.match.remove(player)
      if(!room.clients.size)rooms.delete(room.code)
      else{
        broadcast(room,room.match.info())
        if(room.match.phase==='final')broadcast(room,room.match.snapshot())
      }
    })
    const fail=(message,reason)=>frame(socket,{type:'error',message,reason})
    return msg=>{
      if(msg.type==='ping'){frame(socket,{type:'pong',t:msg.t});return}
      if(room&&msg.type==='input'){room.match.input(player,msg);return}
      const now=Date.now()
      if(!room&&now-last<80)return
      last=now
      if(!room){
        if(msg.type==='create'){
          if(rooms.size>=16)return fail('This host is full. Try again in a minute.')
          let code=key()
          while(rooms.has(code))code=key()
          room={code,clients:new Map(),match:new Match(msg.mode,msg.map,msg.bots!==false)}
          rooms.set(code,room)
        }else if(msg.type==='join'&&typeof msg.code==='string'){
          const found=rooms.get(msg.code.toUpperCase())
          if(!found)return fail('No room with that code. Check the code and host address.','missing')
          if(found.clients.size>=limit)return fail('Room is full.')
          if(found.match.phase==='final')return fail('Match finished. Ask the host to start a rematch.')
          room=found
        }else return fail('Create or join a room to play.')
        player=room.match.add(msg.profile)
        room.clients.set(socket,player)
        frame(socket,{type:'welcome',id:player.id,code:room.code})
        broadcast(room,room.match.info())
        return
      }
      const m=room.match
      if(msg.type==='profile'&&m.phase!=='live'){
        player.profile=profile(msg.profile);broadcast(room,m.info())
      }
      if(msg.type==='start'&&m.host===player.id&&m.phase!=='live'){
        if(!m.start())return fail('Invite another player to start this room.')
        broadcast(room,m.info())
      }
    }
  })
  let prev=performance.now(),acc=0,frames=0
  const timer=setInterval(()=>{
    const now=performance.now()
    acc+=Math.min(.15,(now-prev)/1000);prev=now
    while(acc>=tick){
      acc-=tick;frames++
      for(const room of rooms.values()){
        const m=room.match
        if(m.phase!=='live')continue
        m.step()
        if(frames%3===0||m.phase==='final')broadcast(room,m.snapshot())
      }
    }
  },1000/60)
  timer.unref()
  function close(){
    clearInterval(timer)
    detach()
  }
  server.once('close',close)
  return {close,rooms}
}
