// Keep the old room playable until the same seats have joined a replacement.
// Only the host starts a handoff. The mission itself never leaves that browser.
export function relay(url,open=()=>new WebSocket(url),lifetime=210000){
 let active=open(),standby=null,roster=null,newRoom=null,offer=null
 let scheduled,expiry,advertise,closed=false
 const out={
   get readyState(){return active.readyState},
   get bufferedAmount(){return active.bufferedAmount},
   send(data){active.send(data)},
   close(){closed=true;cancel();active.close()}
 }
 function send(ws,msg){if(ws.readyState===1)ws.send(JSON.stringify(msg))}
 function cancel(){
   clearTimeout(scheduled);clearTimeout(expiry);clearInterval(advertise)
   if(standby){standby.onmessage=standby.onclose=standby.onopen=null;standby.close()}
   standby=null;offer=null;newRoom=null
 }
 function schedule(ms){
   clearTimeout(scheduled)
   if(!closed&&roster?.id===0)scheduled=setTimeout(()=>reserve(null),ms)
 }
 function failed(){cancel();schedule(Math.min(4200,lifetime))}
 function install(ws){
   ws.onclose=()=>{cancel();if(!closed)out.onclose?.()}
   ws.onmessage=e=>{
     const m=JSON.parse(e.data)
     if(m.t==='party'){
       if(standby)failed()
       const first=!roster
       roster=m
       if(first)schedule(lifetime)
     }
     if(m.t==='state'&&m.handoff){
       if(roster?.id>0&&m.handoff!==offer&&/^[A-Z0-9]{5}$/.test(m.handoff)){
         cancel();reserve(m.handoff)
       }
       return
     }
     out.onmessage?.(e)
   }
 }
 function switchRoom(){
   const old=active
   old.onmessage=old.onclose=old.onopen=null
   active=standby;standby=null
   roster=newRoom
   cancel();install(active);schedule(lifetime)
   out.onmessage?.({data:JSON.stringify(roster)})
   // Keep the old connection alive briefly so every guest has time to
   // process the commit on the new channel before seeing a close.
   if(roster.id===0)setTimeout(()=>old.close(),1700)
   else old.close()
 }
 function reserve(number){
   if(closed||standby||active.readyState!==1)return
   const {id,players}=roster
   const ws=standby=open()
   offer=number
   const name=players.find(p=>p.id===id).name
   expiry=setTimeout(failed,11500)
   ws.onopen=()=>send(ws,id?{t:'join',name,code:number,seat:id}:{t:'host',name})
   ws.onclose=failed
   ws.onmessage=e=>{
     const m=JSON.parse(e.data)
     if(m.t==='error'){failed();return}
     if(m.t==='party'){
       if(m.id!==id||m.players.some(p=>!players.some(q=>q.id===p.id&&q.name===p.name))){failed();return}
       newRoom=m
       if(id)return
       if(m.players.length===players.length){
         send(ws,{t:'state',commit:m.code})
         switchRoom()
       }else if(!offer){
         offer=m.code
         const invite=()=>send(active,{t:'state',handoff:offer})
         invite();advertise=setInterval(invite,900)
       }
     }else if(id&&newRoom&&m.t==='state'&&m.commit===number)switchRoom()
   }
 }
 install(active)
 active.onopen=e=>out.onopen?.(e)
 return out
}
