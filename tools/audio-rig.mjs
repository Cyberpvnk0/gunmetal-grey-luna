import {chromium} from 'playwright'
import {writeFile,readFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const page=await browser.newPage()
page.on('console',e=>console.log(e.text().slice(0,240)))
page.on('pageerror',e=>console.error(e))
await page.route('**/*',async req=>{
  const filename=new URL(req.request().url()).pathname
  if(filename==='/voices/reactions.mp3')return req.fulfill({contentType:'audio/mpeg',body:await readFile('./public'+filename)})
  if(filename==='/')return req.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>'})
  return req.fulfill({contentType:'text/javascript',body:await readFile('.'+filename,'utf8')})
})
await page.goto('http://localhost/')
const result=await page.evaluate(async()=>{
  const {Sound}=await import('/src/sound.js')
  const sampleRate=24000,len=27
  const c=new OfflineAudioContext(2,sampleRate*len,sampleRate)
  let a=performance.now()
  const s=new Sound()
  s.start(c)
  const bank=await s.reactions.ready
  if(bank?.flat().length!==22)throw Error('Failed to load recorded reactions')
  for(const clip of bank.flat()){
    const pcm=clip.getChannelData(0)
    const peak=pcm.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
    const rms=Math.sqrt(pcm.reduce((sum,x)=>sum+x*x,0)/pcm.length)
    if(peak>=1||rms<.04||rms>.19)throw Error('Voice level out of range')
    if(Math.abs(pcm[0])>.001||Math.abs(pcm.at(-1))>.001)throw Error('Voice clipped at edge')
  }
  console.log('Ready in',(performance.now()-a).toFixed(1))
  const h={x:0,z:0,vx:-2,vz:2}
  const g={hero:h,events:[],level:0,slow:false,time:0}
  let high=0
  const push=(type,arg={})=>g.events.push({x:0,z:0,type,...arg})
  const clip=(i,from,to,kind,cadence)=>{if(i>=from&&i<to&&(i-from)%cadence===0)push('fire',{gun:kind,hero:true,side:(i-from)/cadence%2})}
  function update(i){
    g.time+=g.slow?.016:.05
    if(i===0)s.click()
    if(i===20)push('dash')
    h.vz=i>28?0:6.54
    h.vx=i>28?0:1.5
    clip(i,30,49,0,6)
    if(i===50)push('reload')
    if(i===64)push('loaded')
    clip(i,72,82,1,2)
    clip(i,90,110,2,12)
    clip(i,120,130,3,3)
    clip(i,140,154,4,3)
    clip(i,166,182,5,10)
    if(i===183)g.slow=true
    if(i===187)push('dash')
    if(i===190)push('fire',{gun:3,hero:true})
    if(i===191)push('death',{x:1,z:2,style:1})
    if(i===235)g.slow=false
    if(i>=250&&i<=315&&i%15===10){
      push('fire',{gun:0,hero:true})
      push('death',{x:i%2?-3:3,z:1,style:i%6,heavy:i%2})
    }
    if(i===320)g.level=3
    if(i>=320&&i<=380)h.vz=5.6
    if(i===337)push('fire',{gun:2,hero:true})
    if(i===350)push('fire',{gun:5,hero:true})
    if(i===380)g.level=5
    if(i>=454&&i<492){
      push('fire',{gun:(i%6),x:5,z:3,hero:i%4===0})
      push('hit',{x:-3,z:1})
      if(i%6===0)push('death',{x:-3,z:1,style:i%6})
    }
    if(i===495)push('clear')
    if(i===405||i===420||i===435)push('death',{style:i%10,x:1,z:1})
    s.update(g,.05,true,.72,.55)
    g.events.length=0
    high=Math.max(high,s.voices)
  }
  update(0)
  let suspended=c.suspend(.05)
  const rendering=c.startRendering()
  for(let i=1;i<len*20;i++){
    await suspended
    update(i)
    if(i+1<len*20)suspended=c.suspend((i+1)*.05)
    await c.resume()
  }
  const b=await rendering
  const l=b.getChannelData(0),r=b.getChannelData(1)
  console.log('Voice peak',high,'remaining',s.voices)
  const out=new Int16Array(l.length*2)
  const stats=[]
  for(let j=0;j<len;j++){
    let peak=0,rms=0,diff=0
    for(let k=0;k<sampleRate;k++){
      const i=j*sampleRate+k
      out[2*i]=Math.round(l[i]*32767)
      out[2*i+1]=Math.round(r[i]*32767)
      peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
      rms+=l[i]**2+r[i]**2
      diff+=Math.abs(l[i]-r[i])
    }
    stats.push([j,+peak.toFixed(3),+Math.sqrt(rms/(sampleRate*2)).toFixed(4),+(diff/sampleRate).toFixed(4)])
  }
  let bytes=new Uint8Array(out.buffer),text=''
  for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return {stats,data:btoa(text)}
})
console.log(JSON.stringify(result.stats))
const pcm=Buffer.from(result.data,'base64')
const h=Buffer.alloc(44)
h.write('RIFF',0);h.writeUInt32LE(pcm.length+36,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22)
h.writeUInt32LE(24000,24);h.writeUInt32LE(96000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
await writeFile('../../work/night/sound.wav',Buffer.concat([h,pcm]))
}finally{await browser.close()}
