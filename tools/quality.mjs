import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,320))})
try{
  await page.routeWebSocket(/.*/,()=>{})
  await page.goto('http://127.0.0.1:5188/')
  await page.waitForFunction(()=>window.lab)
  const result=await page.evaluate(async()=>{
    const {newRun}=await import('/src/run.js')
    const run={...newRun(867),floor:18,level:0}
    lab.enterRun(run)
    const {game:g,view:v}=lab,gl=v.r.getContext()
    g.hero.z=0;g.hero.hp=g.hero.maxHp=1e8
    g.hero.x=0;lab.u.fire=true
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const info=[]
    for(const q of [0,1,2,3,4]){
      v.configure({quality:q})
      for(let i=0;i<12;i++)await frame()
      const frames=[]
      let last=await frame()
      for(let i=0;i<40;i++){
        const now=await frame()
        frames.push(now-last)
        last=now
      }
      if(lab.mode!=='play')throw Error('Benchmark stopped during preset '+q)
      frames.sort((a,b)=>a-b)
      info.push({quality:q,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
        median:frames[20].toFixed(1),p95:frames[37].toFixed(1),
        calls:v.r.info.render.calls,triangles:v.r.info.render.triangles,error:gl.getError()})
    }
    return info
  })
  console.table(result)
  assert.deepEqual(result.map(s=>s.width),[854,1280,1280,1600,2112])
  assert.ok(result.every(s=>s.error===0))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
