import {chromium} from 'playwright'
import {enterSpinCycle} from './enter-spin-cycle.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[],dir='../../work/night/score/'
try{
  await mkdir(dir,{recursive:true})
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const key=k=>p.keyboard.press(k)
  const click=a=>p.click('[data-act="'+a+'"]')
  const wait=fn=>p.waitForFunction(fn)
  const hubLines=async()=>{
    for(let n=0;n<16;n++){
      if(!await p.locator('[data-act=fm-next]').count())return
      await key('e')
    }
    throw Error('Unexpected dialogue')
  }
  p.on('pageerror',e=>errors.push(e.message))
  await p.routeWebSocket(/.*/,()=>{})
  await p.addInitScript(()=>{
    localStorage.setItem('nightdebt.music.v1',JSON.stringify({index:4,time:75}))
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:5188/')
  await wait(()=>window.lab?.mode==='title')
  await p.evaluate(()=>{
    const s=window.sound=lab.sound
    window.st=s.soundtrack
    function meter(node){
      const a=s.ctx.createAnalyser()
      node.connect(a)
      const arr=new Float32Array(a.fftSize)
      return ()=>{a.getFloatTimeDomainData(arr);return arr.some(x=>Math.abs(x)>.001)}
    }
    window.hearScore=meter(s.storyMusic)
    window.hearSong=meter(s.musicFilter)
  })
  await click('campaign')
  await click('fm-difficulty-normal')
  await wait(()=>st.mode==='film'&&st.cue.audio.currentTime>.6&&st.current.audio.paused&&hearScore()&&!hearSong())
  await key('Space')
  await wait(()=>st.mode==='pause'&&st.cue.audio.paused&&!hearScore())
  const frozen=await p.evaluate(()=>st.cue.audio.currentTime)
  await p.waitForTimeout(230)
  assert.equal(await p.evaluate(()=>st.cue.audio.currentTime),frozen)
  await key('Space')
  await wait(()=>st.mode==='film'&&hearScore())
  await key('Escape')
  await enterSpinCycle(p)
  await wait(()=>st.mode==='base'&&st.cue.audio.loop&&hearScore())
  await p.evaluate(()=>{window.wash=st.cue.audio})
  await hubLines()
  await wait(()=>lab.mode==='play'&&lab.game.story.hub)
  await p.mouse.move(840,333)
  await wait(()=>Math.abs(lab.u.mx-.3125)<.001&&document.querySelector('#overlay').getContext('2d').getImageData(840,333,1,1).data[1]>220)
  assert.equal(await p.evaluate(()=>document.querySelector('#overlay').getContext('2d').getImageData(849,333,1,1).data[3]<180),true)
  await p.screenshot({path:dir+'dot.png'})
  await key('i')
  assert.ok(await p.evaluate(()=>st.mode==='base'&&wash===st.cue.audio&&!wash.paused))
  await key('Escape')
  await key('Escape')
  await wait(()=>st.mode==='pause'&&wash.paused)
  await click('fm-go')
  await wait(()=>st.mode==='base'&&!wash.paused)
  await p.evaluate(()=>{wash.currentTime=wash.duration-.38})
  await wait(()=>wash.currentTime<1.5&&hearScore())
  await key('j')
  await click('fm-main')
  assert.ok(await p.evaluate(()=>st.mode==='base'&&wash===st.cue.audio&&st.current.audio.paused&&!hearSong()))
  const afterPrologue=await p.evaluate(()=>JSON.parse(localStorage.getItem('nightdebt.music.v1')).time)
  assert.ok(afterPrologue>=75)
  console.log('Passed cinema pause, skip, dialogue, cursor, locker, base loop, briefing and saved position')
  await hubLines()
  await wait(()=>st.mode==='game'&&st.current.index===4&&!st.current.audio.paused&&hearSong()&&!hearScore())
  const first=await p.evaluate(()=>{
    for(const e of lab.game.foes)e.stun=100
    return [st.current.audio.currentTime,sound.musicFilter.frequency.value,sound.music.gain.value]
  })
  console.log('Mission entry',first)
  assert.ok(first[0]>=afterPrologue-.2&&first[0]<afterPrologue+3&&first[1]<=540&&first[2]<.22)
  await p.mouse.click(952,300)
  await wait(()=>sound.musicFilter.frequency.value>12500&&sound.music.gain.value>.22)
  await wait(()=>sound.musicFilter.frequency.value<900&&sound.music.gain.value<.14)
  await key('Escape')
  await click('fm-abandon')
  await wait(()=>st.mode==='base'&&st.current.audio.paused&&hearScore()&&!hearSong())
  const saved=await p.evaluate(()=>st.current.audio.currentTime)
  await key('j')
  await click('fm-main')
  await p.waitForTimeout(650)
  assert.equal(await p.evaluate(()=>st.current.audio.currentTime),saved)
  await hubLines()
  await wait(()=>st.mode==='game'&&!st.current.audio.paused&&hearSong())
  const next=await p.evaluate(()=>[st.current.index,st.current.audio.currentTime])
  console.log('Frozen position and next dispatch',saved,next)
  assert.ok(next[0]===4&&next[1]>=saved-.1&&next[1]<saved+2)
  await key('Escape')
  await click('fm-leave')
  const checkpoint=await p.evaluate(()=>JSON.stringify(lab.save.campaign))
  await click('fm-replay')
  await wait(()=>st.mode==='film'&&hearScore())
  await key('Escape')
  await wait(()=>lab.mode==='title'&&st.mode==='menu'&&hearSong())
  assert.equal(await p.evaluate(()=>JSON.stringify(lab.save.campaign)),checkpoint)
  assert.deepEqual(errors,[])
  console.log('Passed muffled entry, combat lift, recovery, return, resume and independent replay')
}finally{await browser.close()}
