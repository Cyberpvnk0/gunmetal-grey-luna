// Controlled in-engine chase reel. Each shot starts near a different stretch
// of the same highway. All movement, contacts, damage and effects are live.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
const dir='../../work/night/ride-reel/'
mkdirSync(dir,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log(e.stack))
 p.on('console',m=>console.log(m.text().slice(0,400)))
 await p.routeWebSocket(/.*/,()=>{})
 await p.route('**/ride-demo',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><div id="screen"></div><canvas></canvas></body>'}))
 await p.goto(new URL('/ride-demo',process.argv[2]||'http://127.0.0.1:5188/').href)
 await p.evaluate(async()=>{
   const {Effects}=await import('/src/fx.js'),{View}=await import('/src/view.js')
   const {cast}=await import('/src/actors.js'),{newCampaign}=await import('/src/campaign.js')
   const {rideDraw}=await import('/src/ride-view.js'),{rideGame}=await import('/src/ride.js')
   const {Sound}=await import('/src/sound.js')
   await import('/src/ui.js')
   await document.fonts.load('900 66px "Barlow Condensed"')
   await document.fonts.load('500 16px "IBM Plex Mono"')
   const v=new View(document.querySelector('canvas')),fx=new Effects(v),figures=cast(v.scene)
   const out=document.createElement('canvas')
   out.width=1280;out.height=720
   const c=out.getContext('2d')
   const sound=new Sound(),ctx=new OfflineAudioContext(2,24000*12,24000)
   sound.start(ctx);await sound.reactions.ready
   v.configure({quality:2})
   let g,h,suspended,rendering
   window.take=async i=>{
     const j=i%120,k=Math.floor(i/120)
     if(!j){
       const s={...newCampaign('normal'),guns:[0,7,9],gun:k===0?0:9,scene:'job',next:5,leg:3}
       s.mastery={[s.gun]:{parts:[],xp:1360,modifier:['piercing','fire','electric'][k]}}
       g=rideGame(s,{})
       h=g.hero;h.x=-1;h.z=.25
       g.time=[4.6,34.2,76.7][k]
       for(const p of g.foes)p.entry=999
       const cars=g.foes.filter(p=>p.rideCar)
       const setup=(p,x,z)=>Object.assign(p,{x,z,entry:g.time-.17,rideActive:true,cd:.84})
       setup(g.foes[0],-4.66,.29)
       setup(g.foes[1],2.76,-1.77)
       setup(cars[0],2.28,3.68)
       setup(g.foes[3],-4,-5.24)
       if(k===2)setup(cars[1],4.51,-4.71)
       v.load(g);fx.reset()
     }
     const start=g.time
     for(let sub=0;sub<4;sub++){
       const car=g.foes.find(e=>e.rideCar)
       const target=k===0?[g.foes[1],car,g.foes[3]].find(p=>!p.dead):
         k===1?[car,g.foes[1],g.foes[3],g.foes[0]].find(p=>!p.dead):
           [g.foes[1],g.foes.filter(e=>e.rideCar)[1],car,g.foes[0],g.foes[3]].find(p=>!p.dead)
       const move=k===0?(j<60?-1:1):k===1?(j<44?-1:1):j<45?1:-1
       const fire=target&&(k===0?j>46:k===1?j>16:j>20)
       g.step(1/120,{x:Math.abs(h.x)>4.94&&Math.sign(h.x)===move?0:move*.45,z:.33*Math.sin(j*.095),
         ax:target?.x??2,az:target?.z??-3,fire:!!fire,
         dash:k===0&&j===13&&sub===0,focus:k===0?j>11&&j<57:j>22&&j<73})
     }
     if(i)await suspended
     const dt=g.time-start
     v.frame(g,dt,0,0,false)
     rideDraw(g,v,dt,figures,fx,sound,{blood:true,shake:true,quality:2})
     sound.update(g,1/30,true,.82,0,1)
     for(const e of g.events)if(['wreck','ram'].includes(e.type))console.log(i,e.type,e.id||'-')
     g.events.length=0
     if(i!==359)suspended=ctx.suspend((i+1)/30)
     if(!i)rendering=ctx.startRendering()
     else await ctx.resume()
     c.drawImage(v.r.domElement,0,0,1280,720)
     const shade=c.createLinearGradient(0,512,0,720)
     shade.addColorStop(0,'rgba(4,5,18,0)');shade.addColorStop(1,'rgba(4,5,18,.87)')
     c.fillStyle=shade;c.fillRect(0,512,1280,208)
     const color=['#ff3158','#ffad5a','#6eeafa'][k]
     c.fillStyle=color
     c.fillRect(54,593,5,78)
     c.font='500 16px "IBM Plex Mono"'
     c.fillText('NIGHT DEBT   /   THE VAN WITH NO PLATES',80,605)
     c.fillStyle='#fff'
     c.font='900 60px "Barlow Condensed"'
     c.fillText(['FDR DRIVE','UNDERPASS','THE LAST EXIT'][k],78,669)
     c.font='500 16px "IBM Plex Mono"';c.textAlign='right'
     c.fillText('02:28   /   MANHATTAN',1226,663)
     c.textAlign='left'
     const fade=Math.max(0,1-Math.min(j,119-j)/6)
     if(fade){c.fillStyle='rgba(5,7,15,'+fade+')';c.fillRect(0,0,1280,720)}
     return out.toDataURL('image/jpeg',.94).split(',')[1]
   }
   window.audio=async()=>{
     const b=await rendering,l=b.getChannelData(0),r=b.getChannelData(1),a=new Int16Array(l.length*2)
     for(let i=0;i<l.length;i++){
       const scale=32600*Math.min(1,(l.length-i)/9400)
       a[2*i]=Math.max(-32767,Math.min(32767,scale*l[i]))
       a[2*i+1]=Math.max(-32767,Math.min(32767,scale*r[i]))
     }
     const bytes=new Uint8Array(a.buffer)
     let raw=''
     for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
     return btoa(raw)
   }
 })
 for(let i=0;i<360;i++){
   const frame=Buffer.from(await p.evaluate(i=>take(i),i),'base64')
   writeFileSync(dir+'shot'+String(i).padStart(3,'0')+'.jpg',frame)
 }
 writeFileSync(dir+'sound.pcm',Buffer.from(await p.evaluate(()=>audio()),'base64'))
}finally{await browser.close()}
const ffmpeg=process.env.FFMPEG||'ffmpeg'
const result=spawnSync(ffmpeg,['-v','error','-y','-framerate','30','-i',dir+'shot%03d.jpg',
 '-f','s16le','-ar','24000','-ac','2','-i',dir+'sound.pcm','-ss','24.1','-t','12','-i','public/music/06.mp3',
 '-filter_complex','[2:a]volume=0.28,afade=t=in:st=0:d=0.24,afade=t=out:st=11.3:d=0.7[music];[1:a][music]amix=inputs=2:duration=first:dropout_transition=0,volume=1.64[audio]',
 '-map','0:v','-map','[audio]','-vf','scale=in_range=pc:out_range=tv,format=yuv420p',
 '-c:v','libx264','-crf','16','-preset','veryfast','-movflags','+faststart','-c:a','aac','-b:a','144k','../NIGHT-DEBT-Ride.mp4'],{stdio:'inherit'})
if(result.status!==0)throw result.error||Error('Video encoding failed')
