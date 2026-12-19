// The packaged HTTP server keeps its direct endpoints. The deployed site
// sends both game modes through one same-origin HTTPS function.
export function hostedRooms(site=location){return site.protocol==='https:'}
export function roomURL(mode,site=location){
  return hostedRooms(site)
    ?'wss://'+site.host+'/api/rooms?mode='+mode
    :'ws://'+site.host+'/'+mode
}

// A hosted guest can reach a different process from the one holding the
// room. Only retry an explicit miss during the initial join. Once a seat
// exists, the normal match and relay code owns its entire lifetime.
export function guestSocket(open,delays=[200,400,800]){
  let active,timer,closed=false,attempt=0
  const guest={
    get readyState(){return closed?3:active?.readyState??0},
    get bufferedAmount(){return active?.bufferedAmount??0},
    send(data){active?.send(data)},
    close(){
      closed=true
      clearTimeout(timer)
      active?.close()
      active=null
    }
  }
  function connect(){
    if(closed)return
    let socket
    try{socket=active=open()}catch{
      closed=true
      queueMicrotask(()=>guest.onclose?.())
      return
    }
    let joining=true
    socket.onopen=e=>{if(active===socket)guest.onopen?.(e)}
    socket.onclose=e=>{
      if(active!==socket)return
      closed=true
      guest.onclose?.(e)
    }
    socket.onmessage=e=>{
      if(active!==socket||closed)return
      if(joining){
        joining=false
        const m=JSON.parse(e.data)
        if((m.type==='error'||m.t==='error')&&m.reason==='missing'&&attempt<delays.length){
          active=null
          socket.close()
          timer=setTimeout(connect,delays[attempt++])
          return
        }
      }
      guest.onmessage?.(e)
    }
  }
  connect()
  return guest
}
