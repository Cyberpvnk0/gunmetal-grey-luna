// Run with Vite serving the game. Capture in fixed steps so playback speed is
// independent of GPU load. No save, debug unlock, or real-time input required.
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {tmpdir} from 'node:os'

const dir=resolve(process.env.REEL_DIR||tmpdir(),'black-tie-reel')
mkdirSync(dir,{recursive:true})
const fps=24,stills=process.argv.includes('--stills')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.routeWebSocket(/.*/,()=>{})
 await page.route('**/reel.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><canvas></canvas></body>'}))
 await page.goto(new URL('/reel.html',process.env.STORY_URL||'http://127.0.0.1:5188/').href)
 const scenes=await page.evaluate(async fps=>{
   const [{View},{dialogueBeat,stageLine},{crew,missions},{newCampaign,campaignGame},{cast},{inserts}]=
     await Promise.all(['view','dialogue','frequency','campaign','actors','last-look'].map(f=>import('/src/'+f+'.js')))
   const v=new View(document.querySelector('canvas'))
   v.configure({quality:2,resolution:2,shadows:1,reflections:1})
   const models=cast(v.scene),canvas=document.createElement('canvas')
   canvas.width=innerWidth;canvas.height=innerHeight
   const ctx=canvas.getContext('2d')
   const load=next=>campaignGame({...newCampaign(),next,scene:'private'},{blood:true})
   let game,beat,shot,start=0
   const scenes=[]
   for(const next of missions.keys()){
     const {id,place}=load(next).story.room
     if(!inserts[id])continue
     const frames=Math.ceil((inserts[id].cut+.4)*fps)
     scenes.push({next,id,place,name:crew[id][0],start,frames,...inserts[id]})
     start+=frames
   }
   window.begin=({next,id})=>{
     game=load(next)
     v.load(game)
     beat={...dialogueBeat(['ro|',id+'|'],0,0),coda:true}
     shot=stageLine(game,beat)
   }
   window.capture=(scene,t)=>{
     const {id,name,place,beats,cut}=scene
     game.time=t
     if(id==='sinclair'&&t>=beats[0])beat.release=beats[0]
     v.shot=shot
     const actors=shot.frame(t,v,1/fps)
     models.draw(actors,1/fps,t,true,game.map,game.story)
     v.render(game,1/fps)
     ctx.drawImage(v.r.domElement,0,0)
     ctx.fillStyle='#06070b';ctx.fillRect(0,500,960,40)
     ctx.fillStyle='#ff3456';ctx.fillRect(28,513,4,14)
     ctx.font='bold 15px Arial';ctx.fillStyle='#fff';ctx.textAlign='left'
     ctx.fillText(name,44,525)
     ctx.font='14px Arial';ctx.textAlign='right';ctx.fillStyle='#c4cbd9';ctx.fillText(place,930,525)
     ctx.fillStyle='rgba(0,0,0,'+Math.max(0,1-t*9,Math.min(1,(t-cut)/.34))+')'
     ctx.fillRect(0,0,960,540)
     return canvas.toDataURL('image/jpeg',.94).split(',')[1]
   }
   return scenes
 },fps)
 for(const scene of scenes){
   console.log((scene.start/fps).toFixed(2),scene.name)
   await page.evaluate(s=>window.begin(s),scene)
   if(errors.length)throw Error(errors[0])
   if(stills){
     for(const t of scene.id==='ortiz'?[.84,1.19,1.74,2.35]:[scene.beats[0]+.09]){
       const jpg=await page.evaluate(([s,t])=>window.capture(s,t),[scene,t])
       writeFileSync(resolve(dir,scene.id+t.toFixed(2)+'.jpg'),Buffer.from(jpg,'base64'))
     }
     continue
   }
   for(let f=0;f<scene.frames;f+=8){
     const batch=await page.evaluate(([s,f,fps])=>Array.from({length:Math.min(8,s.frames-f)},(_,i)=>window.capture(s,(f+i)/fps)),[scene,f,fps])
     batch.forEach((jpg,i)=>writeFileSync(resolve(dir,'frame'+(scene.start+f+i)+'.jpg'),Buffer.from(jpg,'base64')))
   }
 }
 if(errors.length)throw Error(errors[0])
 if(!stills){
   const frames=scenes.at(-1).start+scenes.at(-1).frames
   const mix=await page.evaluate(async ({scenes,frames,fps})=>{
     const {Sound}=await import('/src/sound.js')
     const snd=new Sound(),ctx=new OfflineAudioContext(1,Math.ceil(frames/fps*44100),44100)
     snd.start(ctx)
     snd.convolver.buffer=snd.rooms[1]
     let at=0
     const play=snd.play.bind(snd)
     snd.play=(buffer,amp,rate,pan,delay=0,bus,room)=>play(buffer,amp,rate,pan,at+delay,bus,room)
     for(const s of scenes)for(const t of s.beats){
       at=s.start/fps+t
       snd.voices=0
       snd.dramaticCut(s.kind,s.id==='sinclair')
     }
     const samples=(await ctx.startRendering()).getChannelData(0)
     const bytes=new Uint8Array(Int16Array.from(samples,s=>Math.max(-32767,Math.min(32767,s*32767))).buffer)
     let result=''
     for(let i=0;i<bytes.length;i+=32768)result+=String.fromCharCode(...bytes.subarray(i,i+32768))
     return btoa(result)
   },{scenes,frames,fps})
   writeFileSync(resolve(dir,'mix.pcm'),Buffer.from(mix,'base64'))
   const ff=spawnSync(process.argv[2]||'ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',resolve(dir,'frame%d.jpg'),'-f','s16le','-ar','44100','-ac','1','-i',resolve(dir,'mix.pcm'),'-frames:v',String(frames),'-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','17','-c:a','aac','-b:a','128k','-movflags','+faststart',resolve(process.argv[3]||'../BLACK-TIE-Assassinations.mp4')],{windowsHide:true,stdio:'inherit'})
   if(ff.status!==0)throw ff.error||Error('Video encode failed')
 }
}finally{await browser.close()}
