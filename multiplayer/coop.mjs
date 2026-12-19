// Private co-op is host-simulated. The relay owns the party roster and
// player IDs. It never accepts a state snapshot from a guest.
import {socketRoute,frame,key} from './server.mjs'
import {clean} from './rules.mjs'

const maxSnapshot=32*1024,maxInput=4096
function reject(socket,message,reason){
  frame(socket,{t:'error',message,reason})
  frame(socket,Buffer.alloc(0),8)
  socket.end()
}

function announce({code,members}){
  const players=members.filter(Boolean).map(({id,name})=>({id,name}))
  for(const {id,socket} of members.filter(Boolean))frame(socket,{t:'party',code,id,players})
}

// Give the simulation a little slack for uneven browser frame timings.
// Late snapshots or inputs should never build up behind a slow receiver.
function budget(hz){
  let time=performance.now(),credit=4
  return ()=>{
    const now=performance.now()
    credit=Math.min(4,credit+(now-time)*hz/1000)
    time=now
    if(credit<1)return false
    credit--
    return true
  }
}
function relay(socket,data){
  if(socket.writableLength<maxSnapshot*2)frame(socket,data)
}

export function attachCoop(server){
  const rooms=new Map()
  const detach=socketRoute(server,'/coop',socket=>{
    let room,id,ready
    const timer=setTimeout(()=>reject(socket,'Choose a co-op room to play.'),12000)
    timer.unref()
    socket.once('close',()=>{
      clearTimeout(timer)
      if(!room||rooms.get(room.code)!==room)return
      room.members[id]=null
      if(id!==0)return announce(room)
      rooms.delete(room.code)
      for(const p of room.members)if(p)reject(p.socket,'The host disconnected. Return to co-op to start another room.')
    })
    return (msg,packet)=>{
      if(!room){
        clearTimeout(timer)
        const name=clean(msg.name,16)
        if(!name||packet.length>512)return reject(socket,'Enter a player name to join co-op.')
        if(msg.t==='host'){
          if(rooms.size>=16)return reject(socket,'All co-op rooms are busy. Try again later.')
          let code=key()
          while(rooms.has(code))code=key()
          id=0
          room={code,members:[null,null,null,null]}
          rooms.set(code,room)
        }else if(msg.t==='join'&&typeof msg.code==='string'){
          const found=rooms.get(msg.code.trim().toUpperCase())
          if(!found)return reject(socket,'No co-op room with that code. Check the code and host address.','missing')
          // A migrating crew requests its previous seats, never an occupied one.
          id=Number.isInteger(msg.seat)&&msg.seat>0&&msg.seat<4&&!found.members[msg.seat]
            ?msg.seat:found.members.indexOf(null)
          if(id<1)return reject(socket,'This co-op room is full.')
          room=found
        }else return reject(socket,'Create or join a co-op room to play.')
        room.members[id]={id,name,socket}
        ready=budget(id===0?20:55)
        announce(room)
        return
      }
      if(id===0){
        if(msg.t!=='state'||!ready())return
        // The packet was parsed and bounded at the WebSocket boundary. Send
        // its original UTF-8 bytes to all guests without serializing it again.
        for(const guest of room.members)if(guest?.id)relay(guest.socket,packet)
      }else if(msg.t==='input'&&packet.length<=maxInput&&ready()){
        msg.id=id
        relay(room.members[0].socket,msg)
      }
    }
  },maxSnapshot)
  function close(){
    rooms.clear()
    detach()
  }
  server.once('close',close)
  return {close,rooms}
}
