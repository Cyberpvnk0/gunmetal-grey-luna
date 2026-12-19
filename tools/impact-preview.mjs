// Render both takes with the live game modules, a close camera and a fixed
// simulation clock. Run under the dev server. Add --movie for an 8 s MP4
// (requires ffmpeg on PATH or the path to its executable in FFMPEG).
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

const movie=process.argv.includes('--movie')
const dir='../../work/night/impact-check/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const errors=[]
mkdirSync(dir,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/impact-check',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><canvas></canvas></body>'}))
 const base=process.argv.slice(2).find(a=>a.startsWith('http'))||'http://127.0.0.1:5188/'
 await page.goto(new URL('/impact-check',base).href)
 await page.evaluate(async movie=>{
   const {Effects}=await import('/src/fx.js'),{View}=await import('/src/view.js')
   const {cast}=await import('/src/actors.js'),{Game}=await import('/src/game.js')
   const {layout}=await import('/src/layout.js'),{Sound}=await import('/src/sound.js')
   const v=new View(document.querySelector('canvas')),fx=new Effects(v),figures=cast(v.scene)
   const map=layout(0),sound=new Sound()
   let ctx,suspended,rendered
   if(movie){
     ctx=new OfflineAudioContext(2,48000*8,48000)
     sound.start(ctx)
     await sound.reactions.ready
   }
   v.configure({quality:2})
   let g,h,p,pulses,atRest
   const snapshots=[]
   // Observe actual emissions without changing their timing or geometry.
   const pulse=fx.wounds.pulse.bind(fx.wounds)
   fx.wounds.pulse=(actor,...args)=>{
     const before=fx.wounds.count
     pulse(actor,...args)
     if(fx.wounds.count>before)pulses.push(actor.age)
   }
   window.take=async ({i,capture})=>{
     const j=i%120,heavy=i>=120
     if(!j){
       const gun=heavy?2:0
       g=new Game(map,{guns:[gun],equipped:gun,fxSeed:769,blood:true})
       h=g.hero;p=g.foes[0];pulses=[];atRest=null
       Object.assign(h,{x:-1.87,z:18.15})
       Object.assign(p,{x:.35,z:17.42,yaw:-1.28,alert:true,seed:.72})
       for(const f of g.foes){f.stun=60;f.cd=60}
       h.yaw=Math.atan2(p.x-h.x,p.z-h.z)
       // Repeatable outcomes, including the standard heavy split.
       g.visual=()=>heavy?.3:.76
       g.time=3.5
       figures.draw([],0,g.time,true,g.map)
       fx.reset();v.load(g)
     }
     const start=g.time
     const held=j>=10&&j<(heavy?12:24)
     for(let sub=0;sub<4;sub++)g.step(1/120,{x:0,z:0,ax:.35,az:17.42,fire:held})
     const dt=g.time-start
     v.frame(g,dt,0,0,false)
     const f=Math.min(1,Math.max(0,(j-9)/43)),ease=f*f*(3-2*f)
     const focus=v.focus.set(-.42+ease*(heavy?1.78:2.03),.73-.52*ease,17.54-.43*ease)
     v.cam.position.set(focus.x+.15,4.1-.56*ease,focus.z+3.16-1.04*ease)
     v.cam.lookAt(focus)
     v.cam.updateMatrixWorld()
     figures.draw([h,p],dt,g.time,true,g.map)
     fx.draw(g,dt,{blood:true,shake:false},false)
     if(!atRest&&p.age>=3)atRest=p.rag.nodes.map(n=>n.p.clone())
     if(movie){
       if(i)await suspended
       sound.update(g,1/30,true,.86,0,1)
       if(i!==239)suspended=ctx.suspend((i+1)/30)
       if(!i)rendered=ctx.startRendering()
       else await ctx.resume()
     }
     g.events.length=0
     if(!capture)return
     v.render(g,dt)
     const gl=v.r.getContext()
     if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL frame failed')
     if(j===119)snapshots.push({gun:h.gun,age:p.age,cuts:p.cuts.map(c=>c.part),impactScale:p.impactScale,
       bleedTime:p.bleedTime,followUps:p.rag.impactCount,dead:p.dead,kills:g.kills,
       pulses:pulses.length,lastPulse:pulses.at(-1),drift:Math.max(...atRest.map((q,i)=>q.distanceTo(p.rag.nodes[i].p)))})
     return v.r.domElement.toDataURL('image/jpeg',.96).split(',')[1]
   }
   window.results=()=>snapshots
   window.audio=async()=>{
     const b=await rendered,l=b.getChannelData(0),r=b.getChannelData(1),a=new Int16Array(l.length*2)
     for(let i=0;i<l.length;i++){
       const scale=32600*Math.min(1,(l.length-i)/12000)
       a[2*i]=Math.max(-32767,Math.min(32767,scale*l[i]))
       a[2*i+1]=Math.max(-32767,Math.min(32767,scale*r[i]))
     }
     const bytes=new Uint8Array(a.buffer)
     let raw=''
     for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
     return btoa(raw)
   }
 },movie)
 for(let i=0;i<240;i++){
   const capture=movie||[8,15,22,30,40,55,79,102,119].includes(i%120)
   const shot=await page.evaluate(v=>take(v),{i,capture})
   if(shot)writeFileSync(dir+'frame'+String(i).padStart(3,'0')+'.jpg',Buffer.from(shot,'base64'))
 }
 const [light,heavy]=await page.evaluate(()=>results())
 console.log({light,heavy})
 assert.deepEqual(errors,[])
 assert.ok(light.followUps>0)
 assert.deepEqual(light.cuts,[])
 assert.deepEqual(heavy.cuts,['waist'])
 assert.ok(heavy.impactScale>light.impactScale)
 for(const p of [light,heavy]){
   assert.ok(p.dead&&p.age>3&&p.kills===1)
   assert.equal(p.drift,0)
   assert.ok(p.bleedTime>=1&&p.bleedTime<=3)
   assert.ok(p.pulses>3&&p.lastPulse<p.bleedTime&&p.bleedTime-p.lastPulse<.45)
 }
 if(movie)writeFileSync(dir+'sound.pcm',Buffer.from(await page.evaluate(()=>audio()),'base64'))
}finally{await browser.close()}

if(movie){
 const result=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-framerate','30','-i',dir+'frame%03d.jpg',
   '-f','s16le','-ar','48000','-ac','2','-i',dir+'sound.pcm',
   '-vf','scale=in_range=pc:out_range=tv,format=yuv420p',
   '-c:v','libx264','-crf','16','-preset','veryfast','-movflags','+faststart',
   '-af','volume=-2dB','-c:a','aac','-b:a','160k','../NIGHT-DEBT-Impact.mp4'],{stdio:'inherit'})
 if(result.status!==0)throw result.error||Error('Video encoding failed')
}
