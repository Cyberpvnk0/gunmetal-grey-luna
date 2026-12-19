// Run with a local Vite server, e.g. node tools/rag-gallery.mjs landing 0.8
// Optional arguments label the PNG and select the time in seconds.
// Use --sweep instead of a label to inspect 500 poses numerically.
// Each square follows the actual gameplay rig from its stride into a fall.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'

const name=process.argv[2]||'current'
const sweep=name==='--sweep'
assert.match(name,/^[a-zA-Z0-9_-]+$/)
const age=Number(process.argv[3]??3.17)
assert.ok(age>=0&&age<=5)
const dir='../../work/night/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
try{
  const page=await browser.newPage({viewport:{width:320,height:320}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/rag-gallery',r=>r.fulfill({contentType:'text/html',body:'<canvas></canvas>'}))
  await page.goto('http://127.0.0.1:5188/rag-gallery')
  const {image,rows}=await page.evaluate(async({age,sweep})=>{
    const {Builder}=await import('/src/build.js'),{Game}=await import('/src/game.js')
    const {View}=await import('/src/view.js'),{cast}=await import('/src/actors.js')
    const view=new View(document.querySelector('canvas')),figures=cast(view.scene)
    view.configure({quality:2})
    const map=new Builder(1)
    map.bounds(16,16)
    map.floor(0,0,16,16,0x554154)
    for(const x of [-4,4]){
      map.block(x,0,.24,15)
      map.box(x,.23,0,.24,.46,15,0x22233a)
      map.box(x,.47,0,.05,.02,15,0xd39d70)
    }
    map.light(-2,3,-2,0x67cfff,9,.65)
    map.light(2,3,2,0xffb590,9,.65)
    map.enemy(0,0)
    const sheet=document.createElement('canvas')
    sheet.width=1280;sheet.height=1600
    const ctx=sheet.getContext('2d'),rows=[]
    // Four rows of ordinary falls and four known regressions near walls.
    const cases=sweep?Array(500).keys():[...Array(16).keys(),26,92,124,137]
    const frames=Math.round(age*60)
    for(const [cell,i] of Array.from(cases).entries()){
      const kind=['guard','ace','heavy','runner'][(i+Math.floor(i/4))%4]
      const wall=i<(sweep?250:12)?0:i%2?-1:1
      const gun=[0,6,9,5,0,8,16,2][i%8]
      const g=new Game(map,{fxSeed:97+i,equipped:gun,guns:[gun]}),p=g.foes[0]
      const yaw=[.1,.89,-.94,2.74,1.09,-.39,-1.56,2.19][i%8]
      const open=sweep?13.15*i:[3.1,-2.85,-3.14,2.94,-.17,0,.41,-.28,1.57,-1.5,1.23,-1.83][i]
      const fall=wall?wall*(sweep?1.1+.7*Math.sin(i):1.02+.26*(i%4)):yaw+open
      Object.assign(p,{kind,yaw,x:wall*3.43,z:0,seed:((i*47+17)%103)/103,alert:true,
        vx:2.2*Math.sin(i),vz:2.1*Math.cos(i*1.4),gun:[0,1,2,3][i%4]})
      figures.draw([],0,0,true,g.map)
      for(let t=0;t<15;t++)figures.draw([p],1/60,t/60,true,g.map)
      // Keep every limb intact, including in high-impulse cases.
      const style=(i*7)%10
      let first=true
      g.visual=()=>{if(!first)return .995;first=false;return (style+.5)/10}
      g.hit(p,1000,fall)
      figures.draw([p],1/60,.25,true,g.map)
      // The fixed-step solver also supports advancing in a single call.
      for(let frame=sweep?frames:1;frame<=frames;frame++){
        p.age=frame/60;p.hurt=Math.max(0,1-p.age*3.7)
        figures.draw([p],1/60,p.age+.25,true,g.map)
      }
      const rag=p.rag
      if(!rag||p.cuts.length||rag.nodes.some(n=>!Number.isFinite(n.p.length())))throw Error('Invalid pose '+i)
      const [,left,,right]=rag.limbs
      const across=right.base.p.clone().sub(left.base.p).normalize()
      const span=key=>Number(right[key].p.clone().sub(left[key].p).dot(across).toFixed(2))
      const shoulderY=(rag.nodes[1].p.y+rag.nodes[3].p.y)*.5
      rows.push({id:cell+1,kind,wall,style,impact:p.impactScale,knees:span('mid'),ankles:span('end'),
        hipsY:Number(rag.center.y.toFixed(2)),shouldersY:Number(shoulderY.toFixed(2))})
      if(sweep)continue
      const {x,z}=rag.center
      g.time=p.age+.25
      view.load(g)
      view.focus.set(x,.18,z)
      view.cam.position.set(x,3.78,z+1.83)
      view.cam.lookAt(view.focus);view.cam.updateMatrixWorld()
      view.render(g,1/60)
      const ox=cell%4*320,oy=Math.floor(cell/4)*320
      ctx.drawImage(view.r.domElement,ox,oy)
      ctx.strokeStyle='#11101b';ctx.lineWidth=2;ctx.strokeRect(ox,oy,320,320)
      ctx.fillStyle='#0b1020cf';ctx.fillRect(ox,oy,35,25)
      ctx.fillStyle='white';ctx.font='bold 15px monospace'
      ctx.fillText(String(cell+1).padStart(2,'0'),ox+8,oy+18)
    }
    return {image:sweep?null:sheet.toDataURL().split(',')[1],rows}
  },{age,sweep})
  assert.deepEqual(errors,[])
  const crossed=p=>p.knees<0||p.ankles<0
  // These specific trajectories should slide off the wall and settle flat.
  const raised=p=>p.hipsY>.42||p.shouldersY>.52
  const wide=p=>p.ankles>1.35
  console.table(sweep?rows.filter(p=>crossed(p)||raised(p)||wide(p)):rows)
  for(const wall of [false,true]){
    const group=rows.filter(p=>!!p.wall===wall)
    console.log(wall?'Wall':'Open floor',group.length,{crossed:group.filter(crossed).length,
      raised:group.filter(raised).length,wide:group.filter(wide).length})
  }
  if(sweep&&age>=3)assert.deepEqual(rows.filter(p=>crossed(p)||raised(p)||wide(p)),[])
  if(image){
    const path=dir+'rag-'+name+'.png'
    writeFileSync(path,Buffer.from(image,'base64'))
    console.log(path)
  }
}finally{await browser.close()}
