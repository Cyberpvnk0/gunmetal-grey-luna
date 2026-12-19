import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const folder='../../work/night/endings'
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1088,height:612}})
 const problems=[]
 p.on('pageerror',e=>{console.log(e.stack);problems.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
 await p.routeWebSocket(/.*/,()=>{})
 await p.route('**/reels',r=>r.fulfill({contentType:'text/html',body:
   '<style>body{margin:0}canvas{width:100%;height:100%;display:block}.ndHalt{visibility:hidden}</style><canvas id="movie"></canvas><main></main>'}))
 await p.goto(new URL('/reels',process.argv[2]||'http://127.0.0.1:5188/').href)
 await p.evaluate(async()=>{
   const [{playEnding},{Sound},{View}]=await Promise.all([import('/src/ending.js'),import('/src/sound.js'),import('/src/view.js')])
   document.body.insertAdjacentHTML('beforeend','<div id="screen" class="play"></div>')
   await import('/src/ui.js')
   document.body.style.cssText='--mono:"IBM Plex Mono";--cond:"Barlow Condensed";background:black'
   document.head.insertAdjacentHTML('beforeend','<style>button{background:transparent;border:none}</style>')
   await document.fonts.load('900 64px "Barlow Condensed"')
   const renderer=new View(document.querySelector('canvas')).r
   renderer.setSize(innerWidth,innerHeight)
   const container=document.querySelector('main'),sound=new Sound()
   sound.start(new AudioContext())
   sound.update(null,0,false,.28,.64,.68)
   window.done=0
   window.openReel=(ending,guest=false)=>{
     const save={ending,answers:{0:0,2:0,5:1,9:1},tapes:[0,1,2,3,4,5,6,7],favors:[0,1,2]}
     window.reel=playEnding({renderer,container,save,sound,guest,quality:2,onDone:()=>window.done++})
   }
   window.stats=()=>({error:renderer.getContext().getError(),memory:{...renderer.info.memory}})
 })
 for(let i=0;i<4;i++){
   await p.evaluate(i=>openReel(i),i)
   await p.waitForSelector('.ndEnding')
   await p.waitForTimeout(250)
   await p.keyboard.press('Space')
   assert.equal(await p.locator('.ndEnding.ndPaused').count(),1)
   for(const t of [2,5,8,12,17,21,26,31,35,38]){
     const result=await p.evaluate(t=>{
       reel.preview(t)
       const sub=document.querySelector('.ndCaption')
       return {...stats(),line:sub.textContent,width:sub.scrollWidth}
     },t)
     assert.equal(result.error,0)
     assert.ok(result.width<=1088)
     if(t>3&&t<36)assert.ok(result.line.length)
     await p.screenshot({path:folder+'/'+i+'-'+t+'.jpg',quality:91})
   }
   await p.evaluate(()=>reel.preview(39.83))
   if(i%2===0)await p.keyboard.press('Escape')
   else await p.locator('[data-cine=pause]').click()
   await p.waitForFunction(i=>done===i+1,i)
   assert.equal(await p.locator('.ndEnding').count(),0)
   const after=await p.evaluate(()=>stats())
   console.log('Ending',i,JSON.stringify(after))
   // Three retains its shared sprite quad. A second one indicates a leak.
   assert.ok(after.memory.geometries<=1)
   assert.equal(after.memory.textures,0)
 }
 await p.evaluate(()=>{openReel(0,true);reel.pause(true)})
 assert.equal(await p.locator('.ndPaused').count(),1)
 assert.equal(await p.locator('[data-cine=skip]').count(),0)
 await p.evaluate(()=>{reel.pause(false);reel()})
 assert.equal(await p.locator('.ndEnding').count(),0)
 assert.deepEqual(problems,[])
}finally{await browser.close()}
