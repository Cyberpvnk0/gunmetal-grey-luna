import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const name=process.argv[2]||'run',lite=process.argv[3]==='low'
const levels=process.argv.length>4?process.argv.slice(4).map(Number):[0,6,1,2,3,4,5]
const out='../../work/night/'+name
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-timer-throttling']})
const errors=[],results=[]
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',err=>{errors.push(err.message);if(errors.length<4)console.error(err.message)})
page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,200))})
try{
 await page.routeWebSocket(/.*/,()=>{})
 await page.goto('http://127.0.0.1:5188/')
 await page.waitForFunction(()=>window.lab)
 await page.click('[data-act=controls]');await page.click('[data-act=back]')
 await page.evaluate(async lite=>{
   window.auto=(await import('/tools/patrol.mjs')).autopilot
   lab.settings.quality=lite?0:2;lab.view.configure(lab.settings)
   const gl=lab.view.r.getContext()
   window.gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 },lite)
 console.log(await page.evaluate(()=>gpu))
 for(const index of levels){
   const result=await page.evaluate(async index=>{
     const t0=performance.now()
     lab.begin(index,true)
     const g=lab.game,drive=auto(g),h=g.hero,view=lab.view,input=lab.u
     const load=performance.now()-t0
     let last=0,triangles=0,frames=0,still=0,kills=0,escape=0,angle=0
     const times=[],calls=[]
     const held=new Set();let prevRAF=0
     function press(code,down){
       if(held.has(code)===down)return
       if(down)held.add(code);else held.delete(code)
       window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
     }
     return await new Promise(resolve=>{
       function poll(now){
         if(last&&g.real>1.55){times.push(now-last)}
         last=now
         frames++
         const u=drive()
         if(g.kills!==kills){still=0;kills=g.kills}
         if((still+=now-(prevRAF||now))>5400){
            angle+=2.39;escape=now+390;still=0;input.dash=true
         }
         prevRAF=now
         if(now<escape){u.x=Math.cos(angle);u.z=Math.sin(angle)}
         if(g.finish||g.real>85||performance.now()-t0>89000||lab.mode!=='play'){
           for(const k of held)press(k,false)
           const pct=(a,f)=>+(a.slice().sort((a,b)=>a-b)[Math.ceil(a.length*f)-1]||0).toFixed(2)
           resolve({index,endX:+h.x.toFixed(2),endZ:+h.z.toFixed(2),load:+load.toFixed(1),outcome:g.finish,seconds:+g.real.toFixed(2),kills:g.kills,total:g.foes.length,hp:h.hp,drawCalls:Math.max(...calls),triangles,frames,intervals:times.length,gaps:times.filter(x=>x>50.2).length,p50:pct(times,.5),p95:pct(times,.95),p99:pct(times,.99),peak:Math.round(Math.max(...times)),sound:lab.sound.ctx.state,room:lab.sound.impulse,intervalMs:times.map(x=>+x.toFixed(1))})
           return
         }
         const q=view.project({x:u.ax,z:u.az},1.12)
         input.fire=u.fire;input.mx=q.x/view.w*2-1;input.my=1-q.y/view.h*2
         press('KeyW',u.z<-.39);press('KeyS',u.z>.39);press('KeyA',u.x<-.39);press('KeyD',u.x>.39)
         triangles=Math.max(triangles,view.r.info.render.triangles);calls.push(view.r.info.render.calls)
         requestAnimationFrame(poll)
       }
       requestAnimationFrame(poll)
     })
   },index)
   results.push(result)
   const {intervalMs,...summary}=result
   console.log(JSON.stringify(summary))
   await writeFile(out+'/browser.json',JSON.stringify({channel:'Chrome',version:browser.version(),gpu:await page.evaluate(()=>gpu),resolution:[1280,720],lite,errors,results}))
 }
 assert.deepEqual(errors,[])
 assert.ok(results.every(r=>r.outcome==='won'))
}finally{await browser.close()}
