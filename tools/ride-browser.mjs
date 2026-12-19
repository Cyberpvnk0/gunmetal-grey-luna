import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>{console.log(e.stack);errors.push(e.stack)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,700));errors.push(m.text())}})
 await page.routeWebSocket(/.*/,()=>{})
 await page.route('**/ride-test',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><canvas style="width:100%;height:100%"></canvas></body>'}))
 await page.goto(new URL('/ride-test',process.argv[2]||'http://127.0.0.1:5188/').href)
 await page.evaluate(async()=>{
   const {Effects}=await import('/src/fx.js'),{View}=await import('/src/view.js')
   const {cast}=await import('/src/actors.js'),{newCampaign}=await import('/src/campaign.js')
   const {rideDraw}=await import('/src/ride-view.js'),{rideGame}=await import('/src/ride.js')
   const {Game}=await import('/src/game.js'),{layout}=await import('/src/layout.js')
   const {Sound}=await import('/src/sound.js')
   const v=new View(document.querySelector('canvas')),fx=new Effects(v),figures=cast(v.scene)
   const s={...newCampaign(),scene:'job',next:5}
   const g=rideGame(s,{}),h=g.hero,sound=new Sound()
   sound.start(new OfflineAudioContext(2,48000*5,48000))
   v.load(g)
   window.frame=(t,quality=2)=>{
     if(quality!==v.quality)v.configure({quality})
     g.time=t
     const u={x:0,z:0,ax:4,az:-2}
     const riding=g.foes.filter(e=>!e.rideCar)
     const target=riding[0]
     for(const [i,p] of [target,riding[1],g.foes.find(e=>e.rideCar)].entries()){
       Object.assign(p,{rideActive:true,x:[4,-4,2.1][i],z:[-2,-1,4.6][i],yaw:-1.26+i*1.7,entry:0})
     }
     if(t>36){g.hit(target,1000,1.9);target.age=.16}
     g.step(.016,u)
     v.frame(g,.016,0,0,false)
     h.yaw=Math.atan2(4,-3.7)
     g.ammo[h.gun]=8
     g.fire()
     rideDraw(g,v,.016,figures,fx,sound,{blood:true,shake:false})
     g.events.length=0
     return {calls:v.r.info.render.calls,triangles:v.r.info.render.triangles,error:v.r.getContext().getError()}
   }
   window.leave=()=>{
     const next=new Game(layout(0))
     fx.reset();v.load(next)
     const result=rideDraw(next,v,.016,figures,fx,sound,{})
     v.render(next,.016)
     return {result,error:v.r.getContext().getError()}
   }
 })
 for(const [i,at] of [1.15,12.3,32.52,37.7,42].entries()){
   const stats=await page.evaluate(([t,q])=>frame(t,q),[at,[2,0,1,3,4][i]])
   console.log(at,stats)
   assert.equal(stats.error,0)
   await page.screenshot({path:'../../work/night/ride-check-'+i+'.jpg',quality:90})
 }
 assert.deepEqual(await page.evaluate(()=>leave()),{result:false,error:0})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
