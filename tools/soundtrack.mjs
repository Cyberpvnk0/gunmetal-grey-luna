import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--autoplay-policy=no-user-gesture-required']})
try{
 const p=await browser.newPage({viewport:{width:1024,height:576}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.routeWebSocket(/.*/,()=>{})
 const boot=async()=>{
   await p.waitForFunction(()=>window.lab?.sound.soundtrack.current?.audio.readyState>=3)
   await p.evaluate(()=>{
     window.st=lab.sound.soundtrack
     window.an=lab.sound.ctx.createAnalyser()
     lab.sound.musicFilter.connect(an)
   })
   await p.waitForFunction(()=>st.current.audio.currentTime>12.3&&lab.sound.musicFilter.frequency.value<260)
 }
 await p.goto(process.argv[2]||'http://127.0.0.1:5188/')
 await boot()
 const state=()=>p.evaluate(()=>[st.mode,st.current.index,st.current.audio.currentTime])
 const menu=await state()
 assert.deepEqual(menu.slice(0,2),['menu',0])
 await p.click('[data-act=start]')
 await p.waitForFunction(()=>st.mode==='game')
 assert.ok((await state())[2]>=menu[2])
 await p.evaluate(()=>{for(const f of lab.game.foes)f.stun=1000})
 const close=async()=>p.evaluate(()=>{st.current.audio.currentTime=st.current.track.end-2.24})
 for(let i=0;i<8;i++){
   await p.waitForFunction(i=>st.current.index===i&&st.current.audio.readyState>=3&&!st.current.audio.paused,i)
   await p.waitForFunction(()=>{
     const data=new Float32Array(an.fftSize)
     an.getFloatTimeDomainData(data)
     return data.some(v=>Math.abs(v)>.0001)
   })
   console.log('Playing',await state())
   await close()
   await p.waitForFunction(()=>st.next?.value>.05&&st.current.value>.05)
   if(!i){
     await p.keyboard.press('Escape')
     await p.waitForFunction(()=>st.current.audio.paused&&st.next.audio.paused)
     const a=await state()
     await p.waitForTimeout(300)
     assert.deepEqual(a,await state())
     await p.click('[data-act=resume]')
   }
   await p.waitForFunction(i=>st.current.index===(i+1)%8,i,{timeout:9000})
   if(i===1){
     await p.keyboard.press('Escape')
     const prior=await state()
     await p.click('[data-act=retry]')
     await p.waitForFunction(()=>st.mode==='game'&&!st.current.audio.paused)
     assert.ok(Math.abs((await state())[2]-prior[2])<3)
     await p.evaluate(()=>lab.begin(1,true))
     await p.waitForFunction(()=>st.mode==='game'&&lab.game.level===1)
     assert.equal((await state())[1],2)
     await p.keyboard.press('Escape')
     const saved=await state()
     await p.click('[data-act=home]')
     await p.waitForFunction(()=>st.mode==='menu'&&st.current.index===0)
     await p.reload()
     await boot()
     await p.click('[data-act=continue]')
     await p.waitForFunction(()=>st.mode==='game'&&st.current.index===2&&st.current.audio.readyState>=3)
     assert.ok(Math.abs((await state())[2]-saved[2])<3)
     await p.evaluate(()=>{for(const f of lab.game.foes)f.stun=1000})
   }
 }
 assert.deepEqual(errors,[])
 console.log('Passed wraparound, pause mid-fade, retry, chapter switch, menu and reload')
}finally{await browser.close()}
