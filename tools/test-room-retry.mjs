import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guestSocket} from '../src/room-url.js'

// Closing the transport and delivering its close event are deliberately
// separate so an old connection can finish after the replacement opens.
class FakeSocket{
  readyState=0
  bufferedAmount=0
  sent=[]
  open(){this.readyState=1;this.onopen?.({target:this})}
  send(data){
    assert.equal(this.readyState,1)
    this.sent.push(data)
    this.bufferedAmount+=data.length
  }
  receive(data){this.onmessage?.({target:this,data:JSON.stringify(data)})}
  close(){this.readyState=3}
  finish(){this.close();this.onclose?.({target:this})}
}

function harness(t,key='type'){
  t.mock.timers.enable({apis:['setTimeout']})
  const sockets=[],messages=[],closes=[]
  const join=JSON.stringify({[key]:'join',code:'ABCDE'})
  const ws=guestSocket(()=>{
    const socket=new FakeSocket()
    sockets.push(socket)
    return socket
  },[1,1])
  assert.equal(sockets.length,1)
  ws.onopen=()=>ws.send(join)
  ws.onmessage=e=>messages.push(JSON.parse(e.data))
  ws.onclose=e=>closes.push(e)
  const attempt=i=>{
    assert.equal(sockets.length,i+1)
    const socket=sockets[i]
    assert.equal(ws.readyState,0)
    socket.open()
    assert.equal(ws.readyState,1)
    assert.deepEqual(socket.sent,[join])
    assert.equal(ws.bufferedAmount,join.length)
    return socket
  }
  const tick=(ms=1)=>t.mock.timers.tick(ms)
  const missing={[key]:'error',reason:'missing',message:'No room'}
  return {ws,sockets,messages,closes,attempt,tick,missing}
}

for(const key of ['type','t'])test(key+' protocol retries two missing-room replies, then surfaces the last error',t=>{
  const {attempt,tick,missing,sockets,messages,closes}=harness(t,key)
  for(let i=0;i<2;i++){
    const previous=attempt(i)
    previous.receive(missing)
    assert.equal(sockets.length,i+1)
    assert.deepEqual(messages,[])
    previous.finish()
    assert.equal(closes.length,0)
    tick()
  }
  const last=attempt(2),failure={...missing,message:'No room after three attempts'}
  last.receive(failure)
  tick(100)
  assert.equal(sockets.length,3)
  assert.deepEqual(messages,[failure])
})

test('A replacement forwards welcome and subsequent frames, ignoring a stale close',t=>{
  const {ws,attempt,tick,missing,sockets,messages,closes}=harness(t)
  const old=attempt(0)
  old.receive(missing)
  tick()
  const current=attempt(1)
  old.finish()
  assert.equal(closes.length,0)
  assert.equal(ws.readyState,1)
  const welcome={type:'welcome',id:2}
  current.receive(welcome)
  ws.send('input')
  assert.equal(current.sent.at(-1),'input')
  assert.equal(ws.bufferedAmount,current.bufferedAmount)
  current.receive(missing)
  current.finish()
  tick(100)
  assert.equal(sockets.length,2)
  assert.deepEqual(messages,[welcome,missing])
  assert.equal(closes.length,1)
  assert.equal(ws.readyState,3)
})

test('A nonmissing error reaches the caller without retrying',t=>{
  const {attempt,tick,sockets,messages}=harness(t,'t')
  const error={t:'error',reason:'full',message:'Room full'}
  attempt(0).receive(error)
  assert.deepEqual(messages,[error])
  tick(100)
  assert.equal(sockets.length,1)
})

test('Closing while waiting cancels the scheduled join',t=>{
  const {ws,attempt,tick,missing,sockets,messages}=harness(t)
  const first=attempt(0)
  first.receive(missing)
  ws.close()
  first.finish()
  tick(100)
  assert.equal(sockets.length,1)
  assert.deepEqual(messages,[])
  assert.equal(ws.readyState,3)
})
