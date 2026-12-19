import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required','--mute-audio']})
try{
const page=await browser.newPage()
page.on('console',e=>console.log(e.text().slice(0,240)))
page.on('pageerror',e=>console.error(e))
await page.route('**/*',async req=>{
  const filename=new URL(req.request().url()).pathname
  if(filename==='/voices/reactions.mp3')return req.fulfill({contentType:'audio/mpeg',body:await readFile('./public'+filename)})
  if(filename==='/')return req.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>'})
  return req.fulfill({contentType:'text/javascript',body:await readFile('.'+filename,'utf8')})
})
await page.goto('http://localhost/')
console.log(await page.evaluate(async()=>{
  const {Sound}=await import('/src/sound.js')
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const results=[]
  for(const sr of [0,44100,48000]){
    const s=new Sound()
    if(!sr){s.enable();s.click()}
    else s.start(new AudioContext({sampleRate:sr}))
    if(!await s.reactions.ready)throw Error('Failed to load recorded reactions')
    const ctx=s.ctx
    await ctx.resume()
    const a=ctx.createAnalyser()
    s.output.gain.value=.65; s.output.connect(a)
    const signal=new Float32Array(a.fftSize)
    let max=0
    const g={hero:{x:0,z:0,vx:2,vz:-4},time:0,slow:false}
    const start=performance.now()
    while(!s.convolver.buffer){
      g.events=[];g.level=0
      s.update(g,.02,true,.72,.55)
      await wait(50)
      if(performance.now()-start>18000)throw Error('Bank never ready')
    }
    console.log('Context ready',ctx.sampleRate, Math.round(performance.now()-start))
    for(let i=0;i<64&&!s.voices;i++){s.click();await wait(16)}
    for(const i of [0,6,1,2,3,4,5]){
      g.level=i
      for(let frame=0;frame<6;frame++){
        g.events=frame===0?[{type:'fire',gun:i%6,x:0,z:0,hero:true},{type:'death',style:i%6,x:1,z:2}]:[]
        g.time+=.02
        s.update(g,.02,true,.72,.55)
        await wait(22)
        if(s.convolver.buffer.sampleRate!==ctx.sampleRate)throw Error('Mismatch')
        a.getFloatTimeDomainData(signal)
        for(const x of signal)max=Math.max(max,Math.abs(x))
      }
    }
    if(!(max>.02))throw Error('Silent')
    results.push({state:ctx.state,rate:ctx.sampleRate,max})
    await ctx.close()
  }
  return results
}))
}finally{await browser.close()}
