import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,160))})
 await page.routeWebSocket(/.*/,()=>{})
 await page.goto(process.argv[2]||'http://127.0.0.1:5188/')
 await page.waitForFunction(()=>window.lab)
 await page.click('[data-act=start]')
 await page.evaluate(()=>{
   const g=lab.game,h=g.hero,original=g.visual
   lab.u.take=true
   for(const [i,f] of g.foes.entries()){
     f.stun=60
     if(i>2)continue
     f.x=h.x+(i-1)*2.65;f.z=h.z-3.75
     // Even an overkill hit with the starting sidearm must leave the
     // model intact. The same damage with Ruin can use both heavy poses.
     h.gun=i===0?0:2
     g.visual=()=>[.05,.30,.10][i]
     g.hit(f,200,Math.PI)
   }
   h.gun=0
   g.visual=original
   const car=g.props.filter(o=>o.kind==='car').sort((a,b)=>Math.abs(a.z-h.z)-Math.abs(b.z-h.z))[0]
   g.damage(car,500,.2,car.x,car.z)
 })
 await page.waitForFunction(()=>lab.game.foes[0].age>.32,null,{timeout:6000})
 if(process.argv[3])await page.screenshot({path:process.argv[3]})
 const snapshot=()=>page.evaluate(()=>({cut:lab.sound.musicFilter.frequency.value,gain:lab.sound.music.gain.value}))
 const loud=await snapshot()
 await page.waitForFunction(()=>lab.game.foes[0].age>1.42)
 const falls=await page.evaluate(()=>lab.game.foes.slice(0,3).map(p=>({
   intensity:p.impactScale,seconds:p.bleedTime,
   settled:p.cuts.every(c=>c.socket&&c.landed),parts:p.cuts.map(c=>c.part)
 })))
 console.log('Falls',falls)
 assert.ok(falls[0].intensity<falls[1].intensity)
 assert.ok(falls.every(p=>p.seconds>=1&&p.seconds<=3&&p.settled))
 assert.deepEqual(falls.map(p=>p.parts),[[],['waist'],['head','arm','leg','arm','leg']])
 await page.waitForFunction(()=>lab.sound.musicFilter.frequency.value<950,null,{timeout:10000})
 const quiet=await snapshot()
 console.log({loud,quiet})
 assert.ok(loud.cut>9000&&loud.gain>quiet.gain*1.5)
 for(let i=0;i<7;i++){
   const result=await page.evaluate(async lv=>{
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     lab.begin(lv,true)
     await frame()
     const g=lab.game
     const hash=()=>{
       let n=0
       lab.view.scene.traverse(o=>{
         const a=o.geometry?.index?.array
         if(a&&!o.isSkinnedMesh&&!o.isInstancedMesh)for(const ix of a)n+=ix
       })
       return n
     }
     const before=hash()
     for(const o of g.props)g.damage(o,999,.25,o.x,o.z)
     await frame()
     const after=hash()
     lab.begin(lv,true)
     await frame()
     return [g.changed.length,g.props.length,after<before,hash()===before]
   },i)
   console.log('Chapter',i,result)
   assert.deepEqual(result,[result[1],result[1],true,true])
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
