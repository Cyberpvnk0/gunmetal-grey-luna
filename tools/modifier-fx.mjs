// Render at a known age in a street scene. The production app needs no
// playback or timing hooks for these shader, compositing and draw-call checks.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/effect-test',r=>r.fulfill({contentType:'text/html',body:
   '<body style="margin:0"><canvas style="width:100%;height:100%"></canvas></body>'}))
 await page.goto(new URL('/effect-test',process.argv[2]||'http://127.0.0.1:5188/').href)
 await page.evaluate(async()=>{
   const {Effects}=await import('/src/fx.js'),{View}=await import('/src/view.js')
   const {Game}=await import('/src/game.js'),{layout}=await import('/src/layout.js')
   const {cast}=await import('/src/actors.js')
   const v=new View(document.querySelector('canvas')),fx=new Effects(v),figures=cast(v.scene)
   const g=new Game(layout(0)),h=g.hero,target=g.foes[0]
   const yaw=Math.atan2(5,-4)
   Object.assign(h,{x:-2.5,z:21,yaw})
   Object.assign(target,{x:2.5,z:17,yaw:yaw-Math.PI})
   g.actors=[h,target];g.foes=[target];g.rand=()=>.1;v.load(g)
   window.burst=({kind,quality,age})=>{
     fx.reset();v.configure({quality});v.frame(g,.016,.7,.31,false,true)
     g.time=3.4;target.hp=100;target.chilledUntil=0
     g.story={save:{mastery:{0:{xp:1360,parts:[],modifier:kind??'none'}}}}
     g.ammo[0]=10;g.fire()
     figures.draw(g.actors,.016,g.time,true,g.map)
     fx.draw(g,age,{blood:true},false);g.events.length=0;fx.draw(g,0,{blood:true},false)
     v.render(g,age)
     return {calls:v.r.info.render.calls,error:v.r.getContext().getError(),tint:v.flash.tint}
   }
 })
 for(const quality of [2,0,4,1,3]){
   // Warm the cached district shadow and reflections before the comparison.
   await page.evaluate(quality=>burst({quality,age:.05}),quality)
   const base=await page.evaluate(quality=>burst({quality,age:.05}),quality)
   assert.equal(base.error,0)
   assert.equal(base.tint,null)
   const tints=new Set()
   for(const kind of ['fire','cold','electric','piercing']){
     // Medium renders the moving shadow pass on alternate frames.
     if(quality===1)await page.evaluate(quality=>burst({quality,age:.05}),quality)
     const shot=await page.evaluate(data=>burst(data),{kind,quality,age:.05})
     assert.equal(shot.error,0)
     assert.equal(shot.calls,base.calls)
     assert.ok(shot.tint)
     tints.add(shot.tint)
     await page.screenshot({path:'../../work/night/modifier-'+quality+'-'+kind+'.png',clip:{x:330,y:150,width:620,height:420}})
   }
   assert.equal(tints.size,4)
   console.log('Quality',quality,'all four effects rendered in',base.calls,'scene calls')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
