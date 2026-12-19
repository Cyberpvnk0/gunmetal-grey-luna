import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='../../work/night/intro/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1152,height:648}})
 page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 page.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,900));errors.push(e.text())}else if(e.type()==='warning')console.log(e.text().slice(0,160))})
 await page.routeWebSocket(/.*/,()=>{})
 await page.route('**/grade-check',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><body style="margin:0;background:black;overflow:hidden"><canvas id="city" style="width:100vw;height:100vh"></canvas><div id="screen" style="display:none"></div><div id="show"></div><script type=module>
 import {View} from '/src/view.js'
 import {Game} from '/src/game.js'
 import {layout} from '/src/layout.js'
 import {cast} from '/src/actors.js'
 import {Effects} from '/src/fx.js'
 import '/src/ui.js'
 const v=new View(city),fx=new Effects(v),figures=cast(v.scene)
 let g
 window.snap=(lv,q)=>{
   if(!g||g.level!==lv){
      g=new Game(layout(lv));if(lv===5)g.hero.z=4
      fx.reset();v.load(g)
      figures.draw(g.actors,.1,1,true,g.map)
      fx.draw(g,.1,{blood:true},false)
   }
   v.configure({quality:q})
   v.frame(g,0,0,0,false,true)
   v.render(g,.01)
   return [v.r.info.render.calls,v.r.info.memory,v.r.getContext().getError()]
 }
 </script></body>`}))
 await page.goto('http://127.0.0.1:5188/grade-check')
 await page.waitForFunction(()=>window.snap!=null)
 for(const lv of [0,5])for(const q of [2,3,4,2]){
   const data=await page.evaluate(([lv,q])=>snap(lv,q),[lv,q])
   console.log(lv,q,...data)
   assert.equal(data[2],0)
   await page.screenshot({path:dir+'grade-'+lv+'-'+q+'.png'})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
