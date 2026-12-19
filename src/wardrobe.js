import * as T from 'three'
import {firearmGeometry} from './firearm-model.js'
import {surface} from './cinema-material.js'
import {portrait,attachFace} from './acting.js'

// All sections are modelled in joint space. Sleeves, cuffs and folds overlap
// at the moving seams so a deeply bent limb keeps its silhouette.
export const J={hips:0,body:1,head:2,scarf:3,thigh:4,shin:5,shoe:6,arm:7,wrist:8,hand:9,tail:10,other:7,length:18}
const PI=Math.PI,FULL=PI*2
const v=(x,y,z)=>new T.Vector3(x,y,z)
const dye=new T.Color()
// Half profiles are mirrored around the center pleat. Keep the planes broad
// enough to catch the sidelight even when the camera is high above the floor.
const jacket=[[0,1],[.46,.953],[.79,.718],[.976,.34],[1,-.27],[.852,-.722],[.54,-.95],[0,-1]]
const sleeve=[[0,1],[.72,.88],[1,.34],[.94,-.54],[.53,-.956],[0,-1]]
const leg=[[0,1.05],[.67,.88],[.992,.39],[.963,-.51],[.55,-.894],[0,-1]]
const shoe=[[0,1],[.63,.964],[.964,.687],[1,.334],[.84,-.221],[.87,-.787],[.61,-.962],[0,-1]]
const cheek=[[0,1],[.41,.942],[.776,.718],[.95,.377],[1,-.165],[.827,-.657],[.5,-.926],[0,-1]]
class Atelier {
  p=[];c=[];i=[];j=[]
  bind=0
  pt(x,y,z,color,shade=1){
    if(this.finishes)this.finishes.push(this.finishId??this.palette.get(color)??surface.plain)
    dye.set(color)
    this.p.push(x,y,z)
    this.c.push(dye.r*shade,dye.g*shade,dye.b*shade)
    this.j.push(this.bind,0,0,0)
  }
  panel(a,b,c,d){this.i.push(a,b,c,c,d,a)}
  // A signed pitch skews a row into a diagonal cuff, dart or bent fold.
  tailor(color,profile,rows,side=1){
    const base=this.p.length/3,n=(profile.length-1)*2
    for(let k=0;k<rows.length;k++){
      const [y,w,d,z=0,x=0,shade=1,slope=0,tilt=0]=rows[k],row=base+k*n
      for(let i=0;i<n;i++){
        const [u,dz]=profile[Math.min(i,n-i)]
        const dx=i<n/2?u:-u
        this.pt(x+dx*w,y+side*slope*dx+tilt*dz,z+dz*d,color,shade)
        if(k)this.panel(row-n+i,row-n+(i+1)%n,row+(i+1)%n,row+i)
      }
    }
    const top=base+(rows.length-1)*n
    for(let i=1;i<n-1;i++)this.i.push(base,base+i+1,base+i,top,top+i,top+i+1)
  }
  // A lock is a tapered blade with a raised ridge. Its wide axis follows
  // the local scalp tangent, instead of making every strand a round tube.
  sweep(color,rows){
    const base=this.p.length/3
    for(let k=0;k<rows.length;k++){
      const [x,y,z,w,h,d,shade=1]=rows[k]
      const p=rows[Math.max(0,k-1)],q=rows[Math.min(rows.length-1,k+1)]
      const ridge=v(q[0]-p[0],q[1]-p[1],q[2]-p[2]).cross(v(w,h,d)).normalize()
      if(ridge.dot(v(x,y-.155,z))<0)ridge.negate()
      ridge.multiplyScalar(Math.hypot(w,h,d)*.26)
      this.pt(x-w,y-h,z-d,color,shade*.69)
      this.pt(x+ridge.x,y+ridge.y,z+ridge.z,color,shade*1.05)
      this.pt(x+w,y+h,z+d,color,shade*.87)
      this.pt(x-ridge.x,y-ridge.y,z-ridge.z,color,shade*.59)
      if(k)for(let i=0;i<4;i++){
        const a=base+4*k,next=(i+1)%4
        this.panel(a-4+i,a-4+next,a+next,a+i)
      }
    }
  }
  // Elliptical cross-sections, with optional partial arc for tailored hems.
  cut(color,sections,n=10,start=0,end=FULL,cap=true,box=false){
    const base=this.p.length/3,closed=end-start===FULL,m=closed?n:n+1
    for(let k=0;k<sections.length;k++){
      const [y,w,d,z=0,x=0,s=1]=sections[k]
      const row=base+k*m
      for(let i=0;i<m;i++){
        const a=start+(end-start)*i/n
        let dx=Math.sin(a),dz=Math.cos(a)
        if(box){
          dx=[.8,1,1,.8,-.8,-1,-1,-.8][i]
          dz=[1,.77,-.77,-1,-1,-.77,.77,1][i]
        }
        this.pt(x+dx*w,y,z+dz*d,color,s)
        // Open arcs (hoods, collars and the back of a bob) must not grow
        // a flat panel across the front of the face or neck.
        if(k&&(closed||i<n))this.panel(row-m+i,row-m+(i+1)%m,row+(i+1)%m,row+i)
      }
    }
    if(cap&&closed){
      const top=base+(sections.length-1)*m
      for(let i=1;i<m-1;i++)this.i.push(base,base+i+1,base+i,top,top+i,top+i+1)
    }
  }
  pearl(color,x,y,z,a,b,c,n=8){
    this.cut(color,[[-1,.2,.54],[-.63,.77,.77],[0,1,1],[.65,.75,1],[1,.16,.94]].map(([t,f,s])=>[y+t*b,f*a,f*c,z,x,s]),n)
  }
  bar(color,x,y,z,w,h,d){
    this.cut(color,[[-.5,.88,.62],[-.33,1,.89],[.36,1,1],[.5,.9,1]].map(([t,f,s])=>[y+t*h,f*w/2,f*d/2,z,x,s]),8,0,FULL,true,true)
  }
  strip(color,rows){
    const b=this.p.length/3
    for(let i=0;i<rows.length;i++){
      const [x,y,z,u,w,d,s=1]=rows[i]
      this.pt(x,y,z,color,s);this.pt(u,w,d,color,s)
      const a=b+i*2
      if(i)this.panel(a-2,a-1,a+1,a)
    }
  }
  cord(color,points,n=6){
    const base=this.p.length/3
    let q=v(0,0,1)
    for(let i=0;i<points.length;i++){
      const [x,y,z,r,s=1]=points[i]
      const before=v(...points[Math.max(0,i-1)]),along=v(...points[Math.min(points.length-1,i+1)]).sub(before).normalize()
      if(Math.abs(along.dot(q))>.97)q=Math.abs(along.y)<.87?v(0,1,0):v(1,0,0)
      const p=v(0,0,0).crossVectors(along,q).normalize()
      q.crossVectors(p,along).normalize()
      const a=base+i*n
      for(let j=0;j<n;j++){
        const pt=v(x,y,z).addScaledVector(p,r*Math.sin(FULL*j/n)).addScaledVector(q,r*Math.cos(FULL*j/n))
        this.pt(pt.x,pt.y,pt.z,color,s)
        if(i)this.panel(a-n+j,a-n+(j+1)%n,a+(j+1)%n,a+j)
      }
    }
  }
  lock(color,points){
    const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)))
    const n=points.length-1
    const strand=curve.getPoints(n*3).map((p,j)=>{
      const i=Math.min(n-1,Math.floor(j/3)),r=T.MathUtils.lerp(points[i][3],points[i+1][3],j/3-i)
      return [p.x,p.y,p.z,r,.8+.2*Math.sin(j*Math.PI/(n*3))]
    })
    this.cord(color,strand,7)
  }
  finish(skin=true){
    const g=new T.BufferGeometry()
    g.setIndex(this.i)
    if(this.finishes)g.setAttribute('finish',new T.Uint8BufferAttribute(this.finishes,1))
    // Keep the physics joint at unit scale. Bake the silhouette into the
    // mesh unless the dialogue rig will be writing face vertices each frame.
    if(skin&&!this.expression){
      const size=this.shell?1.025:1.145
      for(let i=0;i<this.j.length;i+=4)if(this.j[i]===J.head){
        const k=i*3/4
        this.p[k]*=size
        this.p[k+1]=.06+(this.p[k+1]-.06)*size
        this.p[k+2]*=size
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    if(skin){
      const weight=new Float32Array(this.j.length)
      for(let i=0;i<weight.length;i+=4)weight[i]=1
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.j,4))
      g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
    }
    g.computeVertexNormals()
    attachFace(g,this.expression)
    return g
  }
}

const wool={
  // coat, lapel, trousers, accent, trim, shirt, skin, hair
  hero:[0x171a24,0x343644,0x111421,0x11101a,0xc9ac75,0xfaf6ee,0xe7a384,0xe9bc70],
  guard:[0x424150,0x211e2b,0x282634,0xef3342,0xc6b299,0xf8e3d0,0xa76249,0x271e24],
  runner:[0xbc282c,0x771422,0x2a2432,0xffb136,0xffe3c2,0x191720,0xb66c51,0x241b25],
  heavy:[0x425166,0x262a33,0x252532,0xfd6840,0xffae47,0x0e1523,0x975743,0x1c1a20],
  ace:[0xf3debb,0xb7936e,0x252031,0xdb1a43,0xffcc57,0x2e2636,0xcc8568,0x2a1c25],
  boss:[0x951d49,0x3a1634,0x261128,0xffcc60,0xffdc85,0x251623,0xa96443,0xb1a191]
}
const boot=0x141523, glove=0x201c28,metal=0xa8becb,black=0x0f111a
// The swept hair and glasses sit on a squared jaw. Vary the beard shadow
// along each cheek rather than adding a second shell above the skin.
function rowanHead(g,skin){
  const first=g.p.length
  const jaw=[[0,1],[.24,.988],[.461,.929],[.665,.81],[.828,.66],[.935,.45],[.983,.19],[1,-.142],[.933,-.487],[.731,-.778],[.463,-.932],[0,-1]]
  g.tailor(skin,jaw,[
    [.004,.037,.033,.062,0,.52],[.012,.055,.05,.052,0,.72],
    [.023,.071,.065,.043],[.034,.078,.072,.036],[.044,.081,.079,.029,0,.93],
    [.055,.083,.087,.023],[.066,.084,.094,.017],
    [.076,.085,.099,.012],[.089,.089,.102,.009],[.101,.09,.104,.006],
    [.114,.089,.1,.007,0,.76],[.131,.091,.106,.007],
    [.145,.091,.107,.006],[.175,.088,.098,.003],[.21,.077,.083,-.005]
  ])
  if(g.young){
    for(let k=first;k<g.p.length;k+=3){
      const y=g.p[k+1]
      g.p[k]*=.88+.12*Math.min(1,y/.08)
      if(y<.046)g.p[k+1]+=(.046-y)*.18
    }
    return
  }
  for(let k=first;k<g.p.length;k+=3){
    const x=Math.abs(g.p[k]),y=g.p[k+1],z=g.p[k+2]
    const band=.041+.044*(x/.09)**2+.016*Math.max(0,1-x/.031)
    const beard=Math.max(0,Math.min(1,(band+.006-y)/.015))
    g.c[k]*=1-.63*beard
    g.c[k+1]*=1-.5*beard
    g.c[k+2]*=1-.4*beard
    if(y<.07)g.p[k+1]+=.014*(1-Math.min(1,y/.07))*Math.max(0,1-z/.1)
  }
  // Short, irregular strokes lie just above each jaw plane. They are part
  // of the same vertex range as the cheek, so they move with the mouth.
  const ring=(jaw.length-1)*2
  for(let i=0;i<68;i++){
    const a=i%2?1:-1
    const col=Math.floor(i*.79)%7,row=1+Math.floor((i*.3547%1)*(3+col*.59))
    if(col<2&&row===3)continue
    const k=first+3*(row*ring+(ring+col*a)%ring)
    const l=first+3*(row*ring+(ring+(col+1)*a)%ring)
    const u=.16+(i*.314159%1)*.64,v=.12+(i*.70461%1)*.65
    const xyz=[0,1,2].map(j=>(1-v)*((1-u)*g.p[k+j]+u*g.p[l+j])+v*((1-u)*g.p[k+3*ring+j]+u*g.p[l+3*ring+j]))
    const x=xyz[0]+a*.0006*col/6,y=xyz[1],z=xyz[2]+.0006
    const len=.0014+.0014*(i*.2453%1),dx=a*len*.32
    g.strip(i%3?0x694b41:0x54403b,[[x,y,z,x+.00055,y,z],[x+dx,y+len,z,x+dx+.00028,y+len,z]])
  }
}
// Low-profile black shell with a single fitted band beneath the hair.
function maskBand(g){
  const leather=0x151b28
  function band(path,across,half){
    const start=g.p.length/3
    const section=[[-1,-.003,.45],[-1,0,.69],[-.78,.001,1],[.78,.001,1],[1,0,.69],[1,-.003,.45]]
    for(let i=0;i<path.length;i++){
      const p=path[i],tangent=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)])
      const normal=across.clone().cross(tangent).normalize()
      const row=start+i*section.length
      for(const [u,depth,shade] of section){
        const q=p.clone().addScaledVector(across,u*half).addScaledVector(normal,depth)
        g.pt(q.x,q.y,q.z,leather,shade)
      }
      if(i)for(let k=0;k<section.length-1;k++){
        const a=row+k,b=a-section.length
        g.panel(b,b+1,a+1,a)
      }
    }
  }
  const side=[[.078,.136,.064],[.092,.139,.053],[.095,.14,.044],[.097,.14,.028],[.098,.14,.009],[.098,.14,-.009],
    [.096,.139,-.028],[.09,.138,-.049],[.085,.137,-.063],[.078,.136,-.077],
    [.069,.135,-.088],[.057,.134,-.098],[.043,.133,-.106],[.028,.132,-.112],[.015,.132,-.116],[0,.132,-.117]]
  const loop=side.concat(side.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z]))
  band(loop.map(p=>v(...p)),v(0,-1,0),.007)
  g.bar(0x273041,0,.134,-.119,.022,.019,.004)
  for(const s of [-1,1]){
    g.bar(0x273041,s*.094,.14,.046,.007,.017,.011)
    g.pearl(0x967244,s*.098,.14,.046,.001,.002,.002)
  }
}

function haleMask(g,skin){
  maskBand(g)
  const carbon=0x080a10,flank=0x141923,edge=0x252b36
  // The shell ends ahead of the ear. Leave the nape, jaw and temple bare.
  g.finishId=surface.skin
  g.cut(skin,[[.006,.038,.047,.032],[.031,.065,.076,.014],[.085,.087,.098,.003],
    [.127,.09,.105,.004],[.158,.089,.104,.004],[.182,.085,.097],[.22,.068,.077,-.006]],32)
  for(const s of [-1,1]){
    g.pearl(skin,s*.09,.092,.001,.014,.031,.017,12)
    g.pearl(0xa7644e,s*.101,.094,.003,.004,.019,.01,10)
  }
  g.finishId=null
  const rows=[
    [[0,.163,.115],[.014,.164,.114],[.037,.168,.105],[.068,.174,.078],[.09,.151,.035],[.092,.139,-.016]],
    [[0,.132,.128],[.014,.134,.125],[.037,.14,.115],[.068,.147,.093],[.091,.149,.045],[.096,.13,-.017]],
    [[0,.119,.137],[.014,.112,.129],[.037,.12,.12],[.068,.125,.095],[.093,.131,.046],[.096,.116,-.016]],
    [[0,.094,.136],[.014,.1,.125],[.037,.095,.113],[.068,.108,.087],[.093,.123,.045]],
    [[0,.077,.133],[.014,.076,.126],[.037,.079,.112],[.068,.091,.085],[.093,.104,.041]],
    [[0,.051,.124],[.016,.052,.12],[.034,.055,.11],[.063,.066,.084],[.088,.084,.039]],
    [[0,.024,.113],[.014,.024,.111],[.031,.03,.104],[.056,.044,.079],[.081,.063,.034]],
    [[0,.006,.098],[.012,.007,.097],[.027,.011,.092],[.05,.026,.068],[.07,.044,.029]],
    [[0,-.002,.078],[.011,-.002,.077],[.024,.002,.073],[.042,.013,.049],[.055,.026,.024]]
  ]
  for(const r of rows){
    const [x,y,z]=r[4]
    r[5]=[x-.009,y-.004,z-.002]
  }
  for(const a of [-1,1]){
    const pair=([x,y,z],[u,v,w])=>[a*x,y,z,a*u,v,w]
    for(let i=0;i<5;i++){
      const section=rows.map(r=>pair(r[i],r[i+1]))
      g.strip(i===0?flank:carbon,section.slice(0,3))
      if(!i||i>=3)g.strip(carbon,section.slice(2,4))
      g.strip([a<0?flank:edge,carbon,flank,carbon,flank][i],section.slice(3,5))
      g.strip(i===0?flank:i===2?0x10141c:carbon,section.slice(4,6))
      g.strip(i===3?flank:carbon,section.slice(5))
    }
    // Recessed almond-shaped eyes. Their rims sit behind the brow return.
    const line=[],socket=[]
    for(let i=0;i<=16;i++){
      const u=i/16,k=4*u*(1-u),x=.015+.046*u,y=.107+.009*u-.003*k,z=.121-6*x*x
      line.push([a*x,y-.005*k,z,a*x,y+.0068*k,z,.56+.36*k])
      socket.push([a*x,y-.012*k,z-.001,a*x,y+.012*k,z-.001,.7])
    }
    g.finishId=surface.skin
    g.strip(0x925d46,socket)
    g.finishId=surface.eye
    g.strip(0xa5b4bf,line)
    g.finishId=surface.iris
    g.pearl(0x163e68,a*.035,.109,.1144,.0083,.0066,.0018,14)
    g.pearl(0x307bc6,a*.035,.109,.1158,.0072,.0058,.0017,16)
    g.pearl(0x081328,a*.035,.109,.1171,.0041,.0043,.0011,12)
    g.finishId=surface.glint
    g.pearl(0xe4faff,a*.035-.002,.112,.1183,.0015,.0014,.0008)
    g.finishId=null
    // Gunmetal welt under the brow and inset cheek vents.
    g.cord(edge,[[a*.014,.134,.126,.0006],[a*.037,.14,.116,.001],[a*.068,.147,.094,.00085],[a*.091,.149,.046,.00025]],5)
    for(let j=0;j<3;j++){
      const t=j*.006
      g.cord(0x030507,[[a*(.024+t),.037,.113-t*.35,.001],[a*(.033+t),.055,.112-t*.84,.0016],[a*(.04+t),.071,.111-t*.88,.0005]],5)
    }
  }
}

function mask(g,role,skin){
  if(role==='hale'||role==='raven')return haleMask(g,skin)
  const dark=0x090d17,edge=0x374053,gold=0xbca072
  const silver=role==='specter'||role==='chessman'
  const shell=silver?0xbfcbe2:role==='shade'?0x3b404d:0x161c2a
  // Continue under the hairline so the room cannot show through at the temples.
  g.cut(dark,[[.131,.097,.119,.007],[.165,.093,.109,.004],[.195,.084,.094]],24)
  g.tailor(shell,cheek,[[-.004,.037,.051,.058],[.025,.073,.084,.038],[.074,.093,.116,.02],[.105,.099,.119,.015],[.134,.103,.121,.008],[.16,.095,.115,.003]])
  for(const a of [-1,1]){
    g.strip(dark,[[.009*a,.101,.139,.01*a,.12,.138],[.036*a,.097,.137,.04*a,.126,.135],[.063*a,.105,.117,.068*a,.136,.111],[.095*a,.127,.07,.097*a,.143,.068]])
    g.lock(silver?0x425062:0x9ed9ff,[[a*.019,.111,.141,.001],[a*.037,.114,.139,.003],[a*.071,.126,.112,.0006]])
    if(role==='grin')g.cord(gold,[[0,.032,.13,.002],[a*.044,.048,.13,.003],[a*.074,.077,.105,.001]],6)
    for(let i=1;i<=3;i++){
      if(role==='tower'||role==='chessman')g.bar(edge,a*i*.014,.065,.138-i*.003,.006,.058,.008)
      if(role==='chessman'||role==='shade')g.bar(silver?edge:0x73d2ff,a*.025,.033+i*.014,.138-i*.001,.043,.003,.004)
    }
  }
}
function face(g,kind,cloth){
  const f=kind==='hero'
  g.bind=J.head
  if(f&&g.mask)mask(g,g.mask,cloth[6])
  else if(f&&g.framed)portrait(g,'ro',cloth)
  else ordinaryFace(g,kind,cloth)
  if(kind==='heavy'||kind==='runner')return
  if(f)haircut(g,cloth[7])
  else hairstyle(g,cloth)
}
function ordinaryFace(g,kind,cloth){
  const [coat,lapel,,accent,trim,,skin]=cloth
  const f=kind==='hero',heavy=kind==='heavy',boss=kind==='boss',runner=kind==='runner'
  // Recess the eye sockets between cheek and brow, then narrow the jaw
  // toward the chin. Skip loops hidden under beards, hair and helmets.
  const masked=heavy||runner,beard=boss||kind==='guard'
  const profile=[
    [.012,f?.023:.036,.026,.066,0,.58],[.023,f?.043:.056,.044,.058,0,.86],
    [.038,f?.057:.073,.066,.036],[.057,f?.068:.079,.085,.023],
    [.087,.082,.102,.009],[.102,.087,.104,.006],[.115,.087,.1,.007,0,.77],
    [.134,.089,.105,.007],[.175,.087,.098,.003],[.21,.077,.083,-.005],[.233,.043,.055,-.015]
  ]
  if(f)rowanHead(g,skin)
  else g.tailor(skin,cheek,profile.slice(masked||beard?3:0,masked?9:10))
  g.cut(skin,[[.069,.01,.005,.111,0,.46],[.074,.018,.013,.115,0,.81],[.08,.015,.016,.117],[.111,.009,.013,.106],[.131,.011,.006,.104]],10)
  if(beard){
    g.tailor(0x39212b,cheek,[[.003,.038,.045,.049,0,.53],[.031,.076,.083,.023],[.063,.084,.09,.018]])
  }
  if(f){
    for(const a of [-1,1]){
      g.strip(0x583a31,[
        [0,.051,.111,0,.0533,.1113],
        [a*.013,.051,.1105,a*.013,.0538,.1107],
        [a*.024,.0506,.108,a*.024,.0524,.108],
        [a*.029,.049,.106,a*.029,.0494,.106]
      ])
      g.strip(0x956557,[[0,.0475,.1094,0,.051,.111],[a*.012,.048,.109,a*.013,.051,.1106],[a*.022,.051,.108,a*.023,.051,.108]])
      g.pearl(0x663a2e,a*.01,.073,.123,.0036,.0018,.002,6)
    }
  }else if(!masked)g.cut(0x281820,[[.048,.019,.005,.109],[.052,.029,.007,.109],[.054,.021,.005,.109]],6)
  for(const a of [-1,1]){
    g.cut(skin,[[.075,.008,.009,0,a*.086,.64],[.096,.013,.018,.001,a*.088],[.119,.011,.017,-.003,a*.087],[.128,.006,.008,-.005,a*.087]],6)
    if(f)g.pearl(metal,a*.098,.082,.008,.004,.004,.004,6)
    if(boss){
      g.cord(trim,[[a*.095,.087,.009,.005],[a*.095,.076,.013,.006],[a*.095,.06,.007,.002]],5)
      g.pearl(accent,a*.096,.066,.01,.004,.008,.004,5)
    }
    if(!masked&&!boss){
      // A graphic brow and high-contrast iris survive the overhead camera.
      g.strip(0xffeade,[
        [a*.013,.107,.11,a*.013,.113,.11],
        [a*.031,.102,.108,a*.031,.117,.108],
        [a*.05,.106,.098,a*.05,.119,.098],
        [a*.058,.113,.091,a*.058,.119,.091]
      ])
      g.pearl(f?0x2a749d:0x38252b,a*.034,.11,.108,.01,.01,.004,7)
      g.pearl(black,a*.034,.11,.111,.006,.008,.002,6)
      g.pearl(0xffffff,a*.032,.114,.114,.002,.002,.001,5)
      g.strip(0x2a1a1c,[
        [a*.011,.12,.114,a*.011,.128,.114],
        [a*.041,.127,.106,a*.041,.14,.106],
        [a*.064,.13,.089,a*.064,.133,.089]
      ])
      continue
    }
    // Wrap the lenses toward the temple. Keep a contrasting thin rim and
    // one reflected neon highlight so they stay legible in the title camera.
    g.strip(f?0x101934:black,[
      [a*.009,.11,.116,a*.007,.126,.117,.73],
      [a*.017,.096,.117,a*.022,.128,.118,.86],
      [a*.043,.095,.112,a*.041,.129,.113],
      [a*.069,.098,.097,a*.068,.13,.099,1.25],
      [a*.078,.109,.086,a*.079,.13,.087,1.3]
    ])
    g.cord(f?metal:accent,[[a*.007,.126,.117,.0022],[a*.036,.129,.115,.0021],[a*.077,.133,.088,.0028],[a*.083,.131,.076,.002]],4)
    g.cord(black,[[a*.075,.126,.091,.004],[a*.091,.121,.049,.004],[a*.094,.116,-.012,.003]],4)
    if(f){
      g.strip(0xda4463,[[a*.018,.122,.119,a*.018,.122,.119],[a*.043,.12,.114,a*.042,.123,.114],[a*.07,.124,.098,a*.072,.125,.097]])
      g.cord(0x493934,[[a*.013,.134,.113,.003],[a*.026,.137,.112,.006],[a*.052,.142,.099,.005],[a*.073,.14,.079,.002]],5)
    }
  }
  if(masked||boss)g.cord(black,[[-.011,.119,.117,.003],[0,.122,.119,.003],[.011,.119,.117,.003]],4)
  if(heavy||runner){
    g.tailor(black,cheek,[[.002,.054,.064,.033],[.034,.083,.095,.024],[.088,.094,.115,.017]])
    g.bar(lapel,0,.06,.132,.072,.037,.015)
    g.tailor(heavy?coat:black,cheek,[[.115,.1,.117,-.004,0,.58],[.127,.107,.129,-.004],[.19,.105,.124,-.01],[.237,.079,.084,-.006],[.25,.04,.046,-.01]])
    if(heavy){
      g.bar(lapel,0,.153,.121,.14,.039,.037)
      g.bar(accent,0,.156,.141,.083,.013,.006)
      for(const a of [-1,1]){
        g.bar(black,a*.108,.106,-.01,.042,.086,.086)
        g.cord(lapel,[[a*.055,.181,.106,.012],[a*.064,.238,.02,.013],[a*.065,.219,-.07,.013],[a*.049,.133,-.124,.013]])
      }
    }else{
      g.bar(coat,0,.147,.151,.198,.02,.122)
      g.bar(trim,0,.19,.117,.032,.028,.012)
    }
    return
  }
}
// One connected scalp. Each meridian starts just under the skin, follows
// the temple and ear, then sweeps back to the crown. No exposed strand ends.
function haircut(g,hair){
  const id=g.hairId||'hale'
  const short=['ox','scar','kit','vincent'].includes(id)
  const bob=id==='june'||id==='rosa'||id==='mother',knot=id==='inez'
  const elder=['kent','shaw','firth','harry','vincent','aaron'].includes(id)
  const wave=['jamie','lucas','young'].includes(id)
  const side=['harry','lucas','printer','june'].includes(id)?-1:1
  const volume=short?.003:bob?.017:wave?.016:.011
  const n=g.framed?36:26,rows=g.framed?10:8,base=g.p.length/3
  const blend=(a,b,t)=>a+(b-a)*t
  const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t))
  const peak=(v,c,r)=>Math.exp(-(((v-c)/r)**2))
  const skull=[[0,.07,.077,-.018],[.057,.083,.09,-.011],[.115,.091,.104,.005],[.147,.092,.107,.006],[.18,.089,.099,.003],[.21,.077,.085,-.005],[.233,.054,.062,-.01],[.244,.026,.032,-.013],[.248,.0,0,-.014]]
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
    const a=i*FULL/n,t=Math.acos(Math.cos(a)),s=Math.sin(a)*side
    const front=1-smooth((t-.62)/.63),back=smooth((t-1.66)/1.13)
    const temple=.127-.033*peak(t,1.19,.10)-(short?.055:.067)*back
    const recession=elder?.014:wave?-.009:short?.003:0
    const hairline=.169+recession+.012*peak(t,.73,.26)-.009*peak(s,-.63,.23)+.012*s
    const low=blend(temple,hairline+(id==='vincent'?.026:0),front)+.0013*Math.sin(a*13)
    const u=(j===0?0:(j-1)/(rows-1)),rise=Math.sin(u*PI/2)
    const y=blend(low,.248,rise)
    let k=1
    while(k<skull.length-1&&skull[k][0]<y)k++
    const A=skull[k-1],B=skull[k],v=(y-A[0])/(B[0]-A[0])
    const w=blend(A[1],B[1],v),d=blend(A[2],B[2],v),z=blend(A[3],B[3],v)
    const part=peak(s,.48,.068)*front
    const flow=side*(short?.055:.4)*Math.sin(u*PI*.94)*front
    const ridge=short?Math.sin(23*a+2.1*j)*.36:Math.cos(8*a+.54*Math.sin(4*a)+u*2.8)
    const lift=volume*(.73+.58*front+.26*peak(s,-.28,.4))*(1-.43*part)
    const bulge=j===0?-.013:.0025+smooth(u*4)*(lift+.0038*ridge)
    const r=bulge*(1-rise*rise)-back*.014*(1-smooth((y-.061)/.065))
    const X=Math.sin(a-flow)*(w+r)-side*.009*rise
    const Y=y+(j===0?-.002:lift*Math.sin(u*PI)*.8+.88*volume*rise)+.0008*ridge*(1-rise)
    const Z=z+Math.cos(a-flow)*(d+r)-.012*rise
    const tone=(.66+.34*rise+.09*ridge-.33*part)*(j===0?.54:1)
    g.pt(X,Y,Z,hair,tone)
    if(j){
      const h=base+j*n,b=(i+1)%n
      g.panel(h-n+i,h-n+b,h+b,h+i)
    }
  }
  // Broad overlapping planes break up the outline at the part.
  if(!short&&!bob&&!knot){
    for(let i=0;i<3;i++){
      const dir=i===2?side:-side
      const offset=g.mask?.012:.004
      const y=elder?.014:wave?-.006:0
      const u=i===1?.021:0
      g.sweep(hair,[
        [dir*(offset+.006),.24,.015,.022,0,0,.8],
        [dir*(offset+.009),.239-u,.066,.022,-dir*.008,-dir*.012,.99],
        [dir*(.036+u),.219+y*.32-u,.099-u*.3,.025,-dir*.01,-dir*.009,1.09],
        [dir*(.059+u),.201+y*.56-u,.098-u,.017,-dir*.009,-dir*.012,.94],
        [dir*(.081+u*.48),.176+y-u,.078-u,.0004,0,0,.72]
      ])
    }
  }
  // Feather the part into the temple, clear of the brows.
  if(id==='kit'){
    // A low taper into a tightly curled top.
    for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){
      const x=i*.021+.004*Math.cos(j*3),z=.077-j*.036
      const y=.25-x*x*5.8-z*z*3.6
      g.pearl(hair,x,y+.003*Math.cos(i*7+j),z,.022,.021,.026,8)
    }
  }
  if(wave||bob)for(let i=0;i<2;i++){
    const x=-side*(.045+i*.014),h=bob?.036:.012
    g.sweep(hair,[
      [side*.012,.222,.064,.014,0,0],
      [x*.52,.209,.096,.021,.009*side,.001],
      [x,.18+.005*i,.106-i*.009,.014,.007*side,.01*side],
      [x-side*.023,.165-h-i*.006,.084-i*.021,.0005,0,.0005,.74]
    ])
  }
  if(bob){
    g.cut(hair,[[-.012,.092,.09,-.026,0,.58],[.038,.107,.112,-.017],[.129,.106,.117,-.01],[.195,.096,.108,-.011],[.228,.073,.078,-.016]],28,1.02,FULL-1.02,false)
    for(const a of [-1,1])g.sweep(hair,[
      [a*.07,.201,.048,.012,0,-a*.026],[a*.091,.139,.06,.012,0,-a*.032],
      [a*.099,.063,.064,.009,0,-a*.026],[a*.083,-.018,.064,.001,0,-a*.002]
    ])
  }
  if(knot){
    g.pearl(hair,.007,.184,-.119,.067,.059,.061,20)
    for(let i=0;i<5;i++)g.pearl(hair,.009+.038*Math.sin(i*1.26),.184+.034*Math.cos(i*1.26),-.147,.032,.027,.034,12)
  }
}

function hairstyle(g,cloth){
  haircut(g,cloth)
}

// Cut all panels on the same chest as the coat. u is a fraction of that
// row's width. Include every bend in the chest and turn the edges back
// into the lining, so a profile shot never sees daylight under the silk.
function jacketFront(g,rows,cloth,resident){
  const [,lapel,,accent,trim,shirt]=cloth
  const id=g.hairId,formal=g.formal,hale=g.lead
  const blend=(a,b,t)=>a+(b-a)*t
  const section=y=>{
    let i=1
    while(i<rows.length-1&&rows[i][0]<y)i++
    const a=rows[i-1],b=rows[i],t=(y-a[0])/(b[0]-a[0])
    return [blend(a[1],b[1],t),blend(a[2],b[2],t),blend(a[3],b[3],t)]
  }
  const depth=u=>{
    const x=Math.abs(u)
    const i=x<=.46?1:x<=.79?2:3
    const [a,z]=jacket[i-1],[b,w]=jacket[i]
    return blend(z,w,(x-a)/(b-a))
  }
  // Each pattern row gives height, left and right bounds, and relief.
  function panel(color,pattern,side=1,roll=0){
    const left=[],right=[],base=g.p.length/3
    let n=0
    function line(y,l,r,h){
      const [w,d,z]=section(y)
      const start=g.p.length/3
      for(let i=0;i<=4;i++){
        const u=side*blend(l,r,i/4),x=u*w,b=z+d*depth(u)
        const top=b+h+roll*(1-(i/2-1)**2)
        g.pt(x,y,top,color,i===0||i===4?.83:1)
        if(i===0||i===4)(i===0?left:right).push([x,y,b-.002,x,y,top,.55])
        if(n&&i)g.panel(start+i-6,start+i-5,start+i,start+i-1)
      }
      n++
    }
    line(...pattern[0])
    for(let i=1;i<pattern.length;i++){
      const a=pattern[i-1],b=pattern[i]
      for(const [y] of rows)if(y>a[0]&&y<b[0]){
        const t=(y-a[0])/(b[0]-a[0])
        line(y,blend(a[1],b[1],t),blend(a[2],b[2],t),blend(a[3],b[3],t))
      }
      line(...b)
    }
    g.strip(color,left)
    g.strip(color,right)
    for(const offset of [base,base+(n-1)*5]){
      const edge=[]
      for(let i=offset;i<offset+5;i++){
        const [x,y,z]=g.p.slice(i*3,i*3+3)
        edge.push([x,y,z-.026,x,y,z,.55])
      }
      g.strip(color,edge)
    }
  }
  const tie=formal?id!=='printer':!resident||resident==='ox'
  const silk=hale?0x0c0b13:id==='harry'?0x852233:id==='vincent'?0x4e1224:accent
  // The opening narrows to a point hidden beneath the jacket button.
  panel(shirt,[[.259,-.012,.012,.0025],[.328,-.19,.19,.0025],[.416,-.316,.316,.0025],
    [.486,-.38,.38,.0025],[.545,-.371,.371,.0025],[.556,-.394,.394,.0025],[.564,-.53,.53,.0025]])
  g.cut(shirt,[[.54,.068,.073,-.003],[.559,.078,.08,-.003],[.575,.076,.079,-.001],
    [.59,.067,.07,0,0,.93]],24)
  for(const s of [-1,1]){
    panel(lapel,[[.247,.002,.036,.004],[.328,.15,.415,.004],[.416,.273,.685,.005],
      [.463,.32,.565,.005],[.489,.329,.777,.004],[.519,.325,.59,.004],
      [.545,.296,.462,.004],[.556,.326,.504,.005],[.564,.415,.627,.005]],s,.003)
    if(tie||formal)panel(shirt,[[.498,.205,.22,.007],[.526,.12,.338,.008],
      [.545,.093,.355,.009],[.556,.067,.382,.01],[.564,.05,.48,.011]],s,.002)
  }
  if(tie){
    g.finishId=surface.satin
    panel(silk,[[.279,-.022,.022,.005],[.37,-.131,.131,.005],
      [.47,-.082,.082,.005],[.532,-.054,.054,.006]],1,.002)
    panel(silk,[[.519,-.059,.059,.009],[.526,-.084,.084,.012],
      [.552,-.127,.127,.014],[.562,-.15,.15,.011]],1,.004)
    g.finishId=null
    if(formal)panel(trim,[[.401,-.122,.135,.01],[.407,-.122,.135,.01]])
  }
  if(formal||!resident){
    const pocket=id==='vincent'?0xa91227:hale?0xe6e2dc:formal?trim:accent
    panel(pocket,[[.397,.601,.826,.008],[.422,.637,.66,.008]])
    panel(pocket,[[.397,.64,.855,.006],[.427,.814,.821,.006]])
    panel(lapel,[[.389,.575,.88,.009],[.402,.575,.88,.009]],1,.001)
  }
  if(hale||id==='harry'){
    panel(trim,[[.419,-.502,-.49,.009],[.443,-.577,-.45,.01],[.452,-.6,-.584,.01]])
    panel(trim,[[.426,-.501,-.499,.011],[.445,-.487,-.414,.012],[.452,-.414,-.399,.012]])
  }
  if(hale){
    // Set the back embroidery into the centre two facets of the coat.
    const rear=(y,x)=>{
      const [w,d,z]=section(y)
      return [x,y,z-d*(1-.05*Math.abs(x)/(.54*w))-.002]
    }
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const line=[]
      for(let k=0;k<=5;k++){
        const t=k/5,x=s*(.004+t*(.076-.017*i)),y=.322-.025*i+t*(.061-.014*i)
        line.push([...rear(y,x),...rear(y+.011-.009*t,x)])
      }
      g.strip(trim,line)
    }
  }
  for(const y of [.189,.246]){
    const [,d,z]=section(y)
    g.pearl(formal?lapel:trim,0,y,z+d+.002,.008,.008,.004)
  }
}

function torso(g,kind,cloth,resident=''){
  const [coat,lapel,pants,accent,trim,shirt,skin]=cloth
  const f=kind==='hero',heavy=kind==='heavy',boss=kind==='boss',runner=kind==='runner'
  const long=f||boss
  const fitted=resident==='june'||resident==='inez'
  const sw=fitted?.181:f?.204:heavy?.253:resident==='ox'?.222:.207,waist=fitted?.118:f?.129:heavy?.182:resident==='ox'?.157:.14
  g.bind=J.hips
  g.cut(pants,[[-.11,.052,.043,0,0,.4],[-.084,.132,.089,0,0,.63],[-.048,.176,.118],[.044,.161,.124],[.114,waist,.104]],12)
  if(long){
    g.cut(glove,[[.025,waist+.024,.126],[.096,waist+.014,.127]],14)
    g.bar(trim,0,.058,.126,.082,.042,.013)
    g.bar(lapel,0,.058,.133,.053,.026,.015)
  }
  if(!resident&&!g.young)for(const a of [-1,1])g.bar(black,a*(waist+.021),.03,-.036,.042,.088,.079)
  g.bind=J.body
  const bodyRows=[
    [.042,waist+.014,.124,-.007,0,.61],[.084,waist+.021,.125,-.009,0,.78],
    [.119,waist+.01,.119,-.006,0,.88,0,.012],[.145,waist,.111,-.008,0,.76,0,-.011],
    [.169,waist+.003,.117,-.005],[.229,waist+.012,.124,-.004],[.325,sw*.805,.134,.006],
    [.406,sw*.965,.143,.007],[.47,sw,.133,.001],
    [.505,sw,.118,-.006],[.529,sw*.987,.103,-.008],[.545,sw*.924,.095,-.009],
    [.556,sw*.79,.091,-.009],[.564,.111,.086,-.012],[.573,.073,.07,0,0,.78]
  ]
  g.tailor(coat,jacket,bodyRows)
  g.cut(skin,[[.545,.065,.078,0,0,.42],[.591,.054,.057,0,0,.74],[.648,.055,.056,.002,0,.86],[.696,.049,.052,.002]],14)
  if(g.young){
    g.tailor(0x72383a,jacket,[[.55,.073,.074,-.006],[.561,.092,.096,-.007],[.565,.092,.096,-.007],[.587,.073,.078,-.001],[.59,.069,.074,0]])
  }else if(!runner&&!heavy){
    if(!g.shell)jacketFront(g,bodyRows,cloth,resident)
  }else if(runner){
    g.cord(trim,[[0,.083,.122,.005],[0,.213,.116,.006],[0,.414,.159,.006],[0,.572,.095,.005]])
    g.cut(lapel,[[.53,.135,.112,-.024],[.566,.123,.129,-.037],[.608,.097,.101,-.021]],12)
  }
  if(f||boss){
    if(f){
      g.cut(black,[[.064,.176,.146,-.009],[.094,.174,.143,-.01],[.114,.164,.14,-.011]],16)
      g.bar(trim,0,.091,-.161,.087,.039,.012)
      g.bar(lapel,0,.091,-.169,.06,.022,.008)
    }
    for(const a of [-1,1]){
      g.bind=J.tail+(a===1?J.other:0)
      const start=a===1?1.17:PI+.025,end=a===1?PI-.025:FULL-1.17
      // Pressed pleats with a swept-back hem. Build the
      // facing and trim from identical arcs so they never float apart.
      const pleat=(y,w,d,z,shade,fold)=>{
        const line=[]
        for(let i=0;i<=14;i++){
          const t=i/14,b=start+t*(end-start),r=fold*Math.sin(4*PI*t)
          line.push([Math.sin(b)*(w+r),y+fold*(.8+Math.cos(b))*3.4,z+Math.cos(b)*(d+r)])
        }
        return {line,shade}
      }
      const panels=[
        pleat(-.654,.257,.245,-.129,.68,.022),pleat(-.636,.256,.243,-.126,1,.022),
        pleat(-.627,.255,.241,-.124,.99,.022),pleat(-.4,.221,.21,-.061,1,.016),
        pleat(-.162,.224,.183,-.045,.94,.007),pleat(-.061,.199,.161,-.028,.93,.004),
        pleat(.028,waist+.045,.137,-.018,.72,0),pleat(.089,waist+.017,.123,-.009,.61,0)
      ]
      const base=g.p.length/3
      for(let i=0;i<panels.length;i++){
        const {line,shade}=panels[i]
        for(let j=0;j<line.length;j++){
          const pt=base+i*line.length+j
          g.pt(...line[j],coat,shade)
          if(i&&j)g.panel(pt-1-line.length,pt-line.length,pt,pt-1)
        }
      }
      g.strip(trim,panels[1].line.map(([x,y,z],j)=>{
        const [u,h,d]=panels[2].line[j]
        return [x*1.006,y,z*1.006,u*1.006,h,d*1.006]
      }))
      for(const i of [0,14])g.cord(i===(a===1?0:14)?trim:lapel,panels.map(row=>[...row.line[i],.0035]),4)
    }
    g.bind=J.body
  }else{
    g.bind=J.hips
    g.tailor(coat,jacket,[[.014,.208,.134,-.004,0,.77],[.058,waist+.037,.138,-.002],[.087,waist+.024,.139,-.004]])
    g.tailor(lapel,jacket,[[.046,waist+.043,.142,-.004,0,.71],[.08,waist+.036,.144,-.004]])
    g.bar(trim,0,.062,.137,.073,.034,.012)
    g.bar(lapel,0,.062,.143,.046,.02,.01)
    g.bind=J.body
  }
  if(heavy){
    g.cut(lapel,[[.13,.216,.142],[.225,.225,.144],[.35,.236,.169],[.485,.247,.149],[.53,.204,.121]],12)
    for(const a of [-1,1]){
      for(let n=0;n<4;n++)g.bar(coat,0,.226+n*.068,a*.159,.351,.056,.048)
      g.bar(black,a*.135,.394,-.171,.072,.221,.046)
      g.bar(trim,a*.135,.438,-.199,.051,.015,.015)
      g.bar(black,a*.114,.284,.174,.087,.164,.054)
    }
    g.bar(accent,0,.415,-.189,.164,.027,.011)
  }
}
function limbs(g,kind,cloth,resident=''){
  const [coat,lapel,pants,accent,trim,shirt,skin]=cloth
  const f=kind==='hero',heavy=kind==='heavy',boss=kind==='boss',runner=kind==='runner'
  const fitted=f||resident==='june'||resident==='inez'
  const w=fitted?.93:heavy?1.07:.97
  for(const side of [-1,1]){
    const k=side===-1?0:J.other
    g.bind=J.thigh+k
    // Taper toward the kneecap, with compression folds on the inside
    // of the knee. Keep the asymmetric thigh cut inside the jacket hem.
    g.tailor(pants,leg,[
      [-.501,.036*w,.044,0,0,.65],[-.476,.066*w,.062],[-.424,.071*w,.069,.004],
      [-.394,.072*w,.067,.002,0,.8,.011,-.011],[-.373,.077*w,.069,0,0,1,.016,-.009],
      [-.349,.074*w,.071,-.002,0,.87,-.008],[-.266,.08*w,.084],
      [-.16,.089*w,.097],[-.073,.097*w,.104,0,0,.77],[.036,.087*w,.094,0,0,.57]
    ],side)
    if(heavy||boss)g.bar(lapel,side*.091,-.194,.018,.044,.172,.109)
    if(runner||boss)g.cord(runner?trim:accent,[[side*.097,-.083,.017,.006],[side*.085,-.223,.013,.007],[side*.07,-.404,.012,.005]],4)
    g.bind=J.shin+k
    const boots=f||heavy
    g.tailor(pants,leg,[
      ...(boots?[]:[[-.414,.055*w,.063,0,0,.65],[-.373,.058*w,.062,-.005,0,1,-.012,.014],
        [-.349,.052*w,.056,-.005,0,.73,.007,-.005],[-.268,.058*w,.068,-.013]]),
      [-.175,.065*w,.077,-.018],[-.126,.07*w,.071,-.013],[-.055,.064*w,.063,0,0,.88,-.016],[.012,.062*w,.064]
    ],side)
    if(boots){
      g.tailor(boot,leg,[
        [-.442,.054*w,.059],[-.373,.054*w,.062,-.006,0,.87,.012],
        [-.341,.051*w,.06,-.013],[-.304,.053*w,.065,-.012],[-.195,.066*w,.078,-.017],[-.127,.072*w,.079,-.017]
      ],side)
      g.tailor(lapel,leg,[[-.159,.074*w,.081,-.018,0,.74,.004,.009],[-.123,.075*w,.082,-.019,0,1,.004,.009]],side)
      g.bar(trim,side*.07*w,-.138,-.015,.012,.018,.029)
    }
    if(heavy)g.bar(lapel,0,-.037,.067,.132,.129,.051)
    g.bind=J.shoe+k
    g.tailor(runner?trim:boot,shoe,[[-.091,.058*w,.134,.042,0,.63],[-.068,.062*w,.141,.045]])
    g.tailor(runner?accent:glove,shoe,[
      [-.069,.06*w,.137,.044,0,.8],[-.042,.06*w,.137,.044],
      [-.026,.057*w,.124,.033,0,.88,0,-.01],[.016,.053*w,.088,.005,0,1,0,-.013],[.047,.05*w,.064,-.002]
    ])
    g.cord(lapel,[[-.039*w,-.016,.114,.005],[0,-.007,.113,.005],[.039*w,-.016,.114,.005]],4)

    // The shoulder is squared at the seam and slopes into the upper arm.
    // Use a single sleeve panel under the insignia to avoid double padding.
    g.bind=J.arm+k
    const bw=heavy?.078:fitted?.056:g.hairId==='ox'||g.hairId==='scar'?.068:.06
    const dress=boss||heavy||f&&g.armored
    g.tailor(coat,sleeve,[
      [-.363,bw*.28,bw*.32,0,0,.82],[-.348,bw*.68,bw*.72],[-.323,bw*.855,bw*.92],
      [-.298,bw*.832,bw*.9,0,0,.88,.005],[-.273,bw*.87,bw*.94,0,0,1,.007,.005],
      [-.254,bw*.83,bw*.91,0,0,.87,.008,.006],[-.223,bw*.89,bw*.97],
      [-.149,bw*.99,bw*1.06],
      ...(g.finishes&&!heavy&&!boss?[
        [-.08,bw*1.03,bw*1.06,-.005,0,.94,.004,.003],
        [-.038,bw*1.09,bw*1.12,-.008,-.002*side,.88,-.003],
        [.009,bw*1.08,bw*1.16,-.012,-.005*side,1,-.007],
        [.036,bw*1.03,bw*1.09,-.014,-.009*side,1,-.012],
        [.052,bw*.79,bw*.89,-.018,-.018*side,1,-.013],
        [.063,bw*.42,bw*.61,-.019,-.031*side,.88,-.008]
      ]:dress?[[-.076,bw*.95,bw]]:[[-.061,bw*1.12,bw*1.2],[.025,bw*1.1,bw*1.15,0,0,1,-.009],
        [.053,bw*.87,bw*.96,0,-.006*side,1,-.014],[.063,bw*.45,bw*.56,0,-.012*side]])
    ],side)
    if(runner)for(const d of [-.018,.018]){
      g.cord(trim,[[side*.043,.047,d,.006],[side*.077,-.049,d,.006],[side*.06,-.252,d,.005]],4)
    }
    if(dress){
      g.tailor(boss?trim:f?coat:lapel,f?jacket:sleeve,[
        [-.097,bw*1.04,bw*1.13,0,0,.7,.006],[-.071,bw*1.1,bw*1.16,0,0,1,.009],
        [.015,bw*1.12,bw*1.18,0,0,.95,-.005],[.046,bw*1.09,bw*1.15,0,-.002*side,1,-.007],
        [.053,bw*.93,bw*1.01,0,-.006*side,1,-.008],[.055,bw*.72,bw*.81,0,-.01*side]
      ],side)
      if(!f)g.tailor(heavy?accent:trim,sleeve,[[-.09,bw*1.1,bw*1.17,0,0,1,.009],[-.081,bw*1.11,bw*1.18,0,0,1,.009]],side)
      g.bar(f?accent:coat,side*bw*1.09,-.036,.004,.014,.053,.074)
      if(f){
        // Enamel three-stroke shoulder insignia mirrors the title mark.
        const x=side*(bw*1.09+.0075)
        for(let j=-1;j<=1;j++){
          const z=.003+j*.015
          g.strip(trim,[[x,-.049,z-.008,x,-.049,z-.001],[x,-.023,z+.001,x,-.023,z+.008]])
        }
        g.cord(lapel,[[x*.86,-.094,.009,.002],[x*.74,-.201,.01,.002],[x*.68,-.282,.007,.002]],4)
      }
    }
    g.bind=J.wrist+k
    g.tailor(coat,sleeve,[
      [-.248,bw*.68,bw*.76],[-.219,bw*.69,bw*.79],[-.176,bw*.72,bw*.82,0,0,.87,-.01],
      [-.11,bw*.83,bw*.96],[-.067,bw*.87,bw*.94,0,0,1,.006,-.004],
      [-.048,bw*.82,bw*.895,0,0,.87,-.005],[-.022,bw*.86,bw*.925],
      [.002,bw*.807,bw*.88],[.022,bw*.63,bw*.69],[.034,bw*.32,bw*.38]
    ],side)
    g.tailor(lapel,sleeve,[[-.262,bw*.74,bw*.8],[-.226,bw*.74,bw*.83]])
    g.tailor(f||boss?trim:shirt,sleeve,[[-.274,bw*.66,bw*.74],[-.258,bw*.66,bw*.74]])
    if(f)for(let j=0;j<3;j++)g.pearl(trim,side*bw*.717,-.248+j*.019,.006,.004,.004,.004,5)
    if(g.hairId==='ox')for(let i=0;i<3;i++)g.tailor(trim,sleeve,[
      [-.223+i*.021,bw*.748,bw*.85],[-.216+i*.021,bw*.754,bw*.86]])
    g.bind=J.hand+k
    if(!g.operator&&(resident||f&&g.framed&&!g.mask)){
      const hand=f?glove:skin
      const soft=g.hairId==='mother'
      g.tailor(hand,sleeve,soft?
        [[-.069,.016,.036,.002,0,.8],[-.044,.022,.04,.003],[-.015,.021,.032,.002],[.006,.019,.024],[.032,.017,.021]]:
        [[-.067,.021,.037,.003,0,.78],[-.035,.026,.043,.004],[0,.024,.036,.003],[.04,.03,.034]])
      for(let i=0;i<4;i++){
        const z=.033-.019*i
        if(soft){
          const length=[.118,.128,.122,.103][i]
          g.lock(hand,[[0,-.055,z,.0098],[-side*.005,-.081,z,.009],
            [-side*.012,-length+.01,z+.002,.007],[-side*.018,-length,z+.002,.005],[-side*.019,-length-.002,z+.002,0]])
          continue
        }
        g.lock(hand,[[0,-.051,z,.011],[-side*.008,-.09,z,.009],[-side*.021,-.124+.005*i,z,.008],[-side*.023,-.132+.005*i,z,.003]])
      }
      if(soft)g.lock(hand,[[-side*.009,-.022,.02,.012],[-side*.02,-.043,.042,.011],[-side*.024,-.071,.049,.007],[-side*.024,-.075,.049,0]])
      else g.lock(hand,[[-side*.012,-.012,.025,.016],[-side*.031,-.044,.049,.013],[-side*.042,-.072,.053,.008]])
      continue
    }
    // A tapered palm, folded thumb and distinct knuckle plane read as
    // one gesture from overhead, while the title close-up shows each fold.
    g.tailor(glove,sleeve,[[-.047,.029,.031,.029,side*.005,.71],[-.025,.038,.049,.02,side*.004],[.019,.038,.054,.018],[.044,.029,.039,.013]])
    g.cord(glove,[[-side*.018,.012,.002,.019],[-side*.031,.028,.033,.015],[-side*.03,.013,.061,.012],[-side*.025,.005,.067,.006]],5)
    if(f){
      for(let j=0;j<4;j++){
        const y=.026-j*.019,z=.073-.001*j*j
        g.cord(j===0?0x29283a:glove,[[side*.033,y,z-.039,.011],[side*.033,y,z-.008,.011],[side*.023,y-.002,z,.011],[-side*.004,y-.004,z+.001,.01],[-side*.021,y-.005,z-.007,.008]],5)
      }
    }
    g.strip(lapel,[[side*.037,-.021,.008,side*.041,-.023,.041],[side*.038,.014,.006,side*.041,.019,.044]])
  }
}
// Variant pieces share the existing bones and material. Broad yokes,
// hats, bags and sleeve markings keep the role readable from overhead.
const fabrics={
  june:[0x1b2230,0x121b25,0x151b23,0xb1c7db,0xcde4f5,0x191c25,0xcf9264,0x16131d],
  inez:[0xe9d4b3,0x94664e,0x2a2440,0xce985c,0xffdfba,0xf6f0de,0xe4a778,0x71321f],
  ox:[0x22252a,0x151c26,0x171827,0x212737,0xc7a972,0xeedfbd,0xad7655,0x403d3e],
  kit:[0x1b1721,0x453136,0x191721,0xe7ac43,0xd8ae53,0xffedd9,0x84452c,0x1b1317],
  mother:[0x614152,0x432742,0x212339,0x95534c,0xc8a16a,0xdec9b7,0xe2a076,0x875232],
  officer:[0x122340,0x19273c,0x101a31,0x172537,0xcbb58a,0x1a2947,0xaa704f,0x261813],
  second:[0x142442,0x182639,0x121b32,0x172537,0xcbb58a,0x1a2947,0xe5a77e,0x684233],
  harry:[0x2c3543,0x424953,0x151a25,0x7b2228,0xefcd90,0xe2e8ea,0xdda27e,0xc5c7ce],
  lucas:[0x202536,0x181a21,0x172335,0x6fdacc,0x868b93,0x19202c,0xc48862,0x321d18],
  jamie:[0x344461,0x263149,0x252a30,0x4a85a2,0xf8bd63,0xffffff,0xe7b293,0x191522],
  printer:[0x485864,0x465362,0x342722,0x69422b,0xcbb18d,0xf7d8ab,0xdba27e,0x593a25],
  aaron:[0x593827,0x452820,0x232536,0x29242d,0xb0aa9a,0xbab4aa,0xb57753,0x77716c],
  firth:[0x29222e,0x494237,0x232320,0x776343,0xd8b87d,0xf7e8d3,0xb77251,0x948473],
  ortiz:[0x344038,0x223024,0x242534,0x737768,0xa18268,0x534344,0xb46b46,0x271e1b],
  russo:[0x352023,0x512934,0x201416,0xa5815a,0xc99451,0xd4c5bf,0xc88958,0x38241e],
  cole:[0x3b1b37,0x281631,0x20152a,0x8e264a,0xe09b5b,0x23213a,0x98573a,0x190f13],
  pike:[0x202f48,0x122332,0x252631,0xbb8150,0xeda559,0xfaf8ec,0xe7a381,0x804530],
  double:[0x15182b,0x222838,0x131321,0x144594,0xd6dae1,0xf7ffff,0xda915e,0x170f14],
  kent:[0x162035,0x131930,0x101525,0x312b42,0xdfbc59,0xf8f8fd,0xe2ac8e,0x82817c],
  shaw:[0x1a2227,0x122133,0x171520,0x82363a,0xd9b95a,0xe5edf6,0x945739,0xb2acab],
  sinclair:[0x222837,0x1a1b24,0x181521,0xa03537,0xedefee,0xf5f2ec,0xe6ad87,0xdfd1b3],
  gabriel:[0x121525,0x242d46,0x151723,0x124b90,0xdae3ec,0xf2eff2,0xba7958,0x110f13],
  scar:[0x261d21,0x141317,0x272333,0xb51520,0xe8423b,0x15141c,0xa05f37,0x231920],
  rosa:[0x4d1623,0x321126,0x19172a,0xd75144,0xeac2a2,0xeed8c0,0xda996c,0x251216],
  vincent:[0x222336,0x171820,0x12161f,0x9f1927,0xd5a673,0xefe4db,0xb68662,0x888387],
  courier:[0x2b8876,0x175258,0x333e56,0xe09528,0xffd682,0xdae4cf,0x9a5840,0x25222b],
  patrol:[0x395488,0x1a2136,0x222e42,0x8bc9ff,0xd5eafe,0x263750,0xc3896a,0x302331],
  broker:[0x7e254a,0x221428,0x291726,0xffac46,0xffcd76,0xffe3b5,0x9a6049,0x211422],
  slasher:[0x8d172e,0x340d21,0x181822,0xf84229,0xff8757,0x281721,0xb56a4d,0x201923],
  bouncer:[0x452c67,0x1c1c2d,0x1c1e28,0xad88ee,0xe6c2ff,0x191420,0x90533f,0x151422],
  sprinter:[0x1a6e8d,0x173a53,0x2a3546,0xd7fc40,0xc8fb7e,0x214056,0xae6747,0x1a2228],
  bulwark:[0x885037,0x382c33,0x363142,0xff6b22,0xffd695,0x483341,0xaa6747,0x22202b],
  enforcer:[0x717454,0x313f37,0x2e3332,0xf54427,0xeac473,0x151e1c,0x996552,0x261e26],
  sniper:[0x263447,0x15222c,0x18202c,0x63cfac,0x99cebc,0x202f31,0xe1a688,0x2f2029],
  dancer:[0xcf306e,0x942961,0x341b36,0x57eee1,0xffc697,0x6b1851,0x9d5a40,0x35152e],
  marshal:[0xc29959,0x4b3433,0x423331,0xe1a144,0xffde93,0x402f34,0x9f5a47,0x473427],
  kingpin:[0x531842,0x260f2b,0x201425,0xa31d4a,0xffbe47,0x171322,0x884f3a,0xa29da3]
}

function uniform(g,id,cloth){
  const [coat,lapel,,accent,trim,,skin,hair]=cloth
  const sides=[-1,1]
  function sleeves(fn){
    for(const a of sides){
      g.bind=J.arm+(a>0?J.other:0)
      fn(a)
    }
  }
  function pads(color,r){
    g.cut(color,[[-.147,r*.75,r*.9,0,0,.72],[-.11,r,r*1.02],[.011,r*1.06,r*1.09],[.069,r*.8,r*.93],[.092,r*.37,r*.49]],10)
    g.cut(accent,[[-.118,r*.99,r],[-.089,r*1.045,r*1.065]],10)
  }
  function vest(color){
    g.bind=J.body
    g.cut(color,[[.12,.213,.142],[.254,.219,.153],[.414,.231,.186],[.506,.251,.135],[.55,.184,.123]],12)
    for(const a of sides){
      g.bar(lapel,0,.349,a*.16,.287,.207,.05)
      g.bar(accent,0,.418,a*.19,.208,.024,.01)
      g.cord(coat,[[a*.146,.383,-.122,.04],[a*.143,.516,-.09,.04],[a*.137,.55,0,.037],[a*.149,.497,.084,.039],[a*.139,.359,.14,.034]])
    }
  }
  function hood(color){
    g.bind=J.head
    g.cut(color,[[-.047,.154,.154,-.035],[.055,.146,.172,-.022],[.165,.137,.175,-.007],[.246,.127,.168,-.015],[.305,.068,.1,-.044],[.332,.03,.048,-.076]],13,.55,FULL-.55,false)
    g.cut(color,[[.162,.127,.177,.01],[.239,.122,.157,.001],[.293,.095,.127,-.022],[.326,.034,.066,-.068]],12)
    for(const a of sides)g.cord(lapel,[[a*.08,-.036,.11,.01],[a*.079,.161,.15,.016],[a*.053,.164,.173,.013],[0,.172,.187,.011]])
  }
  function hat(color,peak){
    g.bind=J.head
    g.cut(color,[[.141,.115,.139],[.161,.121,.148],[.222,peak?.143:.117,.155],[.271,.108,.137],[.28,.059,.095]],12)
    g.cut(accent,[[.151,.121,.146],[.169,.125,.152]],12)
    g.bar(lapel,0,.141,.146,.219,.023,.172)
    g.bar(trim,0,.209,.157,.039,.041,.01)
  }
  g.bind=J.body
  switch(id){
    case 'courier':{
      g.bar(accent,0,.326,-.194,.352,.374,.193)
      g.bar(lapel,0,.235,-.288,.29,.136,.052)
      g.bar(trim,0,.254,-.317,.249,.024,.011)
      for(const a of sides)g.cord(lapel,[[a*.129,.451,-.226,.025],[a*.139,.557,-.045,.03],[a*.144,.545,.065,.029],[a*.144,.385,.12,.028],[a*.181,.241,-.095,.027]])
      g.cut(coat,[[.459,.17,.122,-.088],[.548,.179,.154,-.082],[.61,.123,.15,-.05]],12,.89,FULL-.89,false)
      hat(coat,false)
      break
    }
    case 'patrol':
      vest(0x263853)
      sleeves(()=>pads(0x293c5e,.105))
      hat(lapel,false)
      g.cord(accent,[[0,.172,.147,.011],[0,.258,.122,.012],[0,.28,0,.012],[0,.252,-.123,.009]])
      break
    case 'broker':
      for(const a of sides){
        g.cord(trim,[[0,.246,.15,.006],[a*.147,.447,.135,.011],[a*.137,.524,.071,.011],[a*.095,.582,.035,.008]])
        g.bar(trim,a*.174,.535,-.014,.125,.035,.077)
      }
      g.cord(trim,[[-.09,.494,-.133,.016],[0,.414,-.166,.018],[.09,.494,-.133,.016]])
      g.bind=J.head
      g.cut(lapel,[[.139,.201,.2],[.154,.212,.207],[.164,.177,.185]],16)
      g.cut(coat,[[.147,.123,.148],[.23,.132,.159],[.287,.104,.132],[.304,.072,.092]],14)
      g.cut(trim,[[.174,.134,.155],[.196,.134,.158]],14)
      break
    case 'slasher':
      hood(coat)
      sleeves(a=>{
        for(let i=0;i<3;i++)g.cord(i===1?trim:accent,[[a*.025,.067,.032*i-.045,.009],[a*.087,.005,.032*i-.04,.013],[a*.083,-.104,.032*i-.021,.004]],4)
        g.bind=J.wrist+(a>0?J.other:0)
        for(let i=0;i<3;i++)g.cut(lapel,[[-.22+.052*i,.073,.071],[-.197+.052*i,.076,.078]],8)
      })
      // Right-hand props inherit the runner's lunge and ragdoll pose.
      g.bind=J.hand
      g.bar(lapel,0,.012,.045,.052,.056,.174)
      g.bar(accent,-.012,.012,.117,.146,.045,.031)
      g.strip(0xe3e9fc,[
        [-.057,.006,.13,.019,.006,.13],[-.084,.011,.31,-.016,.011,.307],
        [-.126,.017,.448,-.079,.017,.407],[-.162,.017,.5,-.126,.017,.448]
      ])
      g.cord(metal,[[-.051,.012,.135,.019],[-.079,.015,.306,.017],[-.123,.021,.442,.01],[-.162,.019,.501,.001]])
      g.cord(accent,[[-.013,.014,.134,.008],[-.043,.019,.31,.007],[-.114,.022,.435,.002]],4)
      break
    case 'bouncer':
      vest(lapel)
      sleeves(a=>{
        pads(coat,.124)
        g.bind=J.wrist+(a>0?J.other:0)
        g.cut(skin,[[-.222,.061,.061],[-.143,.074,.077],[-.067,.085,.087],[.005,.078,.076]],10)
      })
      g.bind=J.head
      g.pearl(skin,0,.195,-.005,.129,.085,.148,12)
      g.cord(lapel,[[-.116,.117,0,.033],[-.112,.225,0,.023],[0,.283,0,.019],[.112,.225,0,.023],[.116,.117,0,.033]])
      g.bind=J.hand
      g.cord(black,[[.019,.006,-.047,.031],[0,.011,.075,.031],[-.023,.016,.156,.043],[-.115,.036,.51,.049],[-.12,.037,.539,.032]],10)
      g.pearl(0x594386,-.119,.036,.532,.045,.045,.031)
      for(const z of [.163,.424,.473]){
        const x=-.023-(z-.156)*.26
        g.cord(z===.424?trim:accent,[[x,.016+z*.04,z,.052],[x-.007,.018+z*.04,z+.025,.052]],10)
      }
      break
    case 'sprinter':
      for(const a of sides)g.cord(accent,[[a*.213,.512,-.062,.022],[a*.124,.396,-.143,.021],[0,.28,-.145,.017]])
      g.bind=J.head
      g.cut(accent,[[.121,.114,.146],[.169,.125,.142]],12)
      g.cut(lapel,[[.168,.123,.138],[.213,.116,.135],[.268,.065,.083,-.016]],12)
      g.bar(accent,0,.137,.16,.241,.034,.135)
      sleeves(()=>g.cut(accent,[[-.214,.082,.081],[-.164,.088,.087]],10))
      break
    case 'bulwark':
      g.cut(lapel,[[.448,.277,.203,-.011],[.563,.248,.19,-.03],[.622,.179,.162,-.04]],12)
      sleeves(a=>{
        pads(lapel,.157)
        g.bar(coat,a*.133,.017,0,.076,.184,.236)
        for(let i=-1;i<=1;i++)g.bar(i===0?trim:accent,a*.13,.108,i*.057,.077,.012,.027)
      })
      g.bind=J.head
      g.cut(coat,[[.103,.132,.154],[.18,.147,.169],[.263,.112,.141],[.302,.056,.088]],12)
      g.bar(black,0,.11,.153,.215,.081,.06)
      g.bar(accent,0,.104,.185,.174,.025,.012)
      g.cord(accent,[[0,.16,.166,.024],[0,.264,.153,.028],[0,.318,0,.024],[0,.265,-.149,.021],[0,.104,-.161,.013]])
      break
    case 'enforcer':
      for(const a of sides){
        g.cord(black,[[-.185,.176,a*.153,.054],[-.017,.314,a*.174,.053],[.135,.493,a*.145,.05],[.116,.557,0,.045]])
        for(let i=0;i<5;i++)g.bar(trim,-.118+i*.055,.246+i*.044,a*.225,.034,.064,.021)
      }
      g.bind=J.head
      g.cut(lapel,[[.154,.121,.143],[.208,.137,.143,-.01,.018],[.258,.129,.137,-.01,.035],[.273,.073,.104,-.012,.039]],11)
      g.cut(accent,[[.15,.122,.149],[.172,.133,.15]],12)
      break
    case 'sniper':
      g.cut(lapel,[[.124,.292,.185,-.086,.018],[.314,.331,.206,-.053],[.462,.335,.189,-.03],[.526,.283,.151,-.02],[.602,.132,.118,-.022]],14,.71,FULL-.71,false)
      for(let j=-2;j<=2;j++)g.cord(j===0?accent:coat,[[j*.053,.531,-.163,.011],[j*.092,.391,-.207+.024*Math.abs(j),.016],[j*.118,.201,-.261+.049*Math.abs(j),.012]])
      hood(0x36495b)
      g.bar(accent,0,.12,.141,.148,.018,.021)
      break
    case 'dancer':
      for(const a of sides){
        g.cord(accent,[[a*.072,.563,.103,.013],[a*.186,.557,.025,.024],[a*.177,.526,-.108,.021],[0,.414,-.164,.012]])
        g.cord(trim,[[a*.067,.536,.12,.008],[a*.173,.534,.025,.015],[a*.169,.491,-.118,.015],[0,.382,-.161,.009]])
      }
      g.bind=J.head
      g.pearl(accent,0,.261,-.107,.071,.058,.062)
      for(let i=-1;i<=1;i++)g.cord(i===0?0x913f69:hair,[[0,.277,-.114,.046],[i*.041,.326,-.2,.047],[i*.055,.281,-.297,.04],[i*.066,.182,-.357,.03],[i*.058,.07,-.368,.008]])
      sleeves(()=>g.cut(accent,[[-.255,.081,.079],[-.232,.088,.081]],9))
      break
    case 'marshal':
      vest(lapel)
      sleeves(a=>{
        pads(coat,.115)
        g.bar(trim,a*.104,.017,0,.037,.082,.086)
      })
      hat(coat,true)
      g.bar(lapel,0,.219,.145,.267,.034,.061)
      g.pearl(trim,0,.218,.179,.028,.029,.009)
      break
    case 'kingpin':
      g.cut(coat,[[.044,.225,.178],[.255,.239,.172],[.434,.293,.197],[.532,.292,.162],[.584,.204,.134]],14,.44,FULL-.44,false)
      for(const a of sides){
        g.cord(0xe4c3a9,[[a*.118,.355,.145,.046],[a*.163,.496,.094,.078],[a*.174,.584,.011,.08],[a*.139,.617,-.117,.077],[0,.616,-.147,.085]],9)
        for(let j=0;j<3;j++)g.cord(trim,[[a*.175,.55,-.144,.009],[a*.099,.461-j*.035,-.182,.011],[0,.424-j*.04,-.208,.011]])
      }
      sleeves(()=>pads(lapel,.137))
      break
  }
}

// Only active conversations need the expressive face and hand surfaces.
function resident(g,who,cloth){
  g.bind=J.head
  if(g.framed)portrait(g,who,cloth)
  else residentFace(g,who,cloth)
  residentDetails(g,who,cloth)
}
function residentFace(g,who,cloth){
  const [,,,,,,skin]=cloth
  const june=who==='june',inez=who==='inez',ox=who==='ox',kit=who==='kit',f=june||inez
  const dark=ox?0x625b56:kit?0x7a432c:0x221519
  const iris=kit?0x457474:ox?0x587075:june?0x57332d:0x713d27
  const lip=ox?0x805042:kit?0xa06650:inez?0x945442:0xaa5a4d
  g.bind=J.head
  g.cut(skin,[
    [.012,f?.021:.034,.026,.058,0,.61],[.021,f?.037:.051,.05,.051,0,.9],
    [.034,f?.05:ox?.066:.064,.069,.036],[.056,f?.065:ox?.076:.074,.09,.021],
    [.082,.081,.101,.013],[.098,.086,.102,.009],[.112,.087,.097,.009,0,.85],
    [.127,.088,.101,.009,0,.93],[.144,.09,.104,.008],[.18,.088,.094,.003],
    [.21,.074,.082,-.006],[.236,.049,.055,-.01],[.245,.013,.012,-.018]
  ],24)
  g.cut(skin,[
    [.071,.009,.006,.112,0,.55],[.076,ox?.021:.014,.014,.114,0,.83],
    [.082,ox?.018:.012,ox?.021:.016,.116],[.099,.009,.012,.11],[.134,.012,.006,.105]
  ],10)
  for(const a of [-1,1]){
    g.pearl(skin,.086*a,.098,0,.015,.031,.019)
    g.pearl(lip,.097*a,.099,.007,.005,.017,.01)
    g.pearl(0x623028,.009*a,.075,.123,.0035,.0018,.002)
    // The upper lid and brow turn with the cheek at the outside corners.
    const y=june?.111:.109,tip=f?.005:0
    g.strip(0xf1dbc8,[
      [.014*a,y-.002,.106,.014*a,y-.001,.106],
      [.026*a,y-.007,.106,.026*a,y+.006,.106],
      [.036*a,y-.007,.103,.036*a,y+.008,.103],
      [.046*a,y-.004,.097,.046*a,y+.007,.097],
      [.056*a,y+tip,.086,.056*a,y+tip+.001,.086]
    ])
    g.pearl(iris,.032*a,y+.001,.105,.0085,.0087,.004)
    g.pearl(black,.032*a,y+.001,.108,.0058,.006,.0025)
    g.pearl(0xfff9e2,.032*a-.0026,y+.004,.111,.002,.002,.001,6)
    g.lock(0x2d191c,[[.014*a,y-.002,.107,.0008],[.026*a,y+.006,.107,.0017],[.039*a,y+.008,.102,f?.0027:.002],[.05*a,y+.006,.095,.002],[.061*a,y+tip+.002,.085,.0005]])
    const rise=inez&&a===1?.005:0
    g.lock(dark,[[.014*a,.129+rise,.11,.002],[.028*a,.132+rise,.107,ox?.007:.004],[.049*a,.136+rise,.096,ox?.006:.0037],[.068*a,.128,.076,.0008]])
    if(kit)for(let i=0;i<5;i++)g.pearl(0xa55b41,(.023+i*.007)*a,.091+.005*Math.cos(i*2+a),.11-.0036*i,.0015,.0015,.003,5)
    if(ox)g.cord(0x724433,[[a*.02,.1,.108,.0008],[a*.037,.095,.103,.0012],[a*.057,.094,.086,.0006]])
  }
  g.pearl(0x4b1a24,0,.053,.111,.025,.0036,.002)
  g.lock(lip,[[-.025,.054,.104,.0008],[-.01,.057,.112,.003],[0,.056,.113,.0025],[.01,.057,.112,.003],[.025,.054,.104,.0008]])
  g.bind=J.scarf
  g.lock(lip,[[-.022,.053,.105,.001],[-.01,.051,.112,.0035],[0,.05,.113,.0035],[.01,.051,.112,.0035],[.022,.053,.105,.001]])
}
function residentDetails(g,who,cloth){
  const [coat,lapel,,accent,trim,shirt,,hair]=cloth
  const june=who==='june',inez=who==='inez',ox=who==='ox',kit=who==='kit'
  const gold=0xffce74
  g.bind=J.head
  haircut(g,hair)
  if(g.hairId==='mother'||g.operator)return
  if(inez)for(const a of [-1,1]){
    g.pearl(gold,.096*a,.079,.015,.007,.008,.006)
    g.cord(gold,Array.from({length:19},(_,i)=>[a*(.097+.014*Math.sin(i*PI/9)),.053+.026*Math.cos(i*PI/9),.016+.013*Math.sin(i*PI/9),.0028]))
  }
  g.bind=J.body
  if(inez){
    for(const a of [-1,1]){
      g.lock(accent,[[a*.061,.566,.073,.005],[a*.061,.529,.1,.005],
        [a*.058,.473,.14,.005],[a*.035,.405,.157,.005],[0,.346,.155,.005]])
      g.lock(gold,[[a*.054,.58,.048,.002],[a*.034,.535,.098,.002],[0,.509,.122,.002]])
    }
    g.pearl(gold,0,.506,.124,.01,.015,.006)
    // Keep the lanyard attached to the card as the chest tapers.
    const badge=g.p.length
    g.bar(lapel,0,.297,.167,.095,.12,.014)
    g.bar(shirt,0,.291,.176,.083,.095,.006)
    g.bar(0x8b3154,0,.325,.18,.083,.014,.003)
    g.bar(coat,-.018,.292,.181,.032,.038,.003)
    for(let i=0;i<4;i++)g.bar(lapel,.019,.307-.009*i,.181,.031,.005,.003)
    g.bar(black,0,.257,.181,.063,.011,.003)
    for(let i=badge;i<g.p.length;i+=3)g.p[i+2]+=.22*(g.p[i+1]-.297)-.022
  }else if(ox){
    if(g.hairId==='ox')for(const a of [-1,1])for(let i=0;i<3;i++)
      g.bar(trim,a*(.134+i*.017),.554-i*.003,-.003,.007,.007,.076)
  }else if(!g.formal&&!['officer','second'].includes(g.hairId)){
    g.cut(lapel,[[.431,.168,.121,-.059],[.505,.18,.154,-.068],[.593,.14,.14,-.047],[.621,.123,.121,-.033]],18,.72,FULL-.72,false)
    g.cut(kit?accent:trim,[[.584,.144,.143,-.046],[.595,.14,.142,-.047]],18,.72,FULL-.72,false)
    for(const a of [-1,1]){
      g.lock(lapel,[[a*.083,.591,.051,.017],[a*.082,.496,.115,.015],[a*.061,.406,.149,.012],[a*.007,.278,.134,.007]])
      g.lock(kit?shirt:trim,[[a*.087,.564,.072,.004],[a*.063,.464,.144,.004],[a*.056,.394+a*.019,.161,.004]])
      g.bar(gold,.056*a,.385+a*.019,.161,.01,.027,.011)
    }
    if(june){
      g.bar(lapel,-.108,.409,.137,.048,.046,.017)
      for(let i=0;i<5;i++)g.bar(i===2?accent:trim,-.124+i*.008,.409,.146,.004,.032-.009*Math.abs(i-2),.004)
    }
  }
}
function glasses(g,id){
  if(id==='harry'||id==='lucas'){
    g.bind=J.head
    const tone=id==='harry'?0x967244:0x1e1c23
    for(const a of [-1,1]){
      g.cord(tone,Array.from({length:25},(_,i)=>{
        const t=i*PI/12,x=.037+.029*Math.cos(t)
        return [a*x,.108+.019*Math.sin(t),.135-.3*x,.00148]
      }),5)
      g.cord(tone,[[a*.065,.111,.116,.0016],[a*.088,.113,.069,.002],[a*.093,.119,.006,.002]],5)
    }
    g.cord(tone,[[-.009,.111,.132,.0014],[0,.115,.134,.0014],[.009,.111,.132,.0014]],5)
  }
}

import {species,skins,operators} from './ascent-data.js'
// Enamel plates wrap around a dark, articulated underlayer. Leave the
// elbows and knees exposed so the silhouette holds through a full bend.
function ceramic(g,shell,trim,light){
 const seal=0x101621
 g.bind=J.head
 g.tailor(shell,cheek,[[.004,.055,.067,.041],[.054,.096,.107,.018],[.124,.108,.13],[.194,.106,.123,-.006],[.242,.081,.092,-.011],[.265,.039,.054,-.011]])
 g.tailor(seal,cheek,[[.056,.069,.094,.047],[.091,.102,.134,.013],[.164,.109,.143,.007],[.176,.106,.134,-.001]])
 g.tailor(trim,cheek,[[.162,.11,.144,.007],[.177,.109,.14,.005],[.184,.106,.132]])
 for(let j=0;j<3;j++)g.bar(j===1?light:seal,0,.026+.008*j,.134,.059-j*.007,.004,.012)
 for(const s of [-1,1]){
   g.bar(trim,s*.106,.117,-.009,.031,.099,.097)
   g.bar(seal,s*.122,.115,-.009,.012,.068,.064)
   g.cord(trim,[[s*.115,.093,.01,.012],[s*.102,.049,.081,.012],[s*.062,.04,.117,.014]],6)
   g.strip(light,[[s*.014,.118,.15,s*.014,.121,.15],[s*.053,.12,.141,s*.053,.127,.141],[s*.085,.129,.116,s*.085,.13,.116]])
   g.bind=J.body
   g.strip(shell,[[0,.354,.165,0,.496,.15],[s*.083,.371,.166,s*.089,.519,.139],[s*.164,.399,.121,s*.182,.497,.089]])
   g.cord(trim,[[0,.353,.165,.007],[s*.083,.37,.166,.007],[s*.166,.398,.122,.007]])
   const k=s===-1?0:J.other
   g.bind=J.arm+k
   g.tailor(shell,sleeve,[[-.123,.078,.085,0,0,.76,.023],[-.026,.091,.096],[.052,.082,.093],[.077,.052,.064]],s)
   g.tailor(trim,sleeve,[[-.133,.079,.087,0,0,.86,.023],[-.111,.081,.088,0,0,1,.023]],s)
   g.bind=J.wrist+k
   g.tailor(shell,sleeve,[[-.219,.051,.056],[-.14,.064,.071],[-.054,.068,.072,0,0,1,.018]],s)
   g.tailor(trim,sleeve,[[-.244,.051,.054],[-.212,.054,.058]],s)
   g.bind=J.shin+k
   g.tailor(shell,leg,[[-.375,.057,.064],[-.197,.076,.089,-.012],[-.14,.082,.094,-.009]],s)
   g.bar(trim,0,-.05,.066,.111,.115,.052)
   g.bind=J.head
 }
 g.bind=J.body
 for(let i=0;i<3;i++)g.tailor(shell,jacket,[[.135+i*.07,.14+i*.009,.135],[.184+i*.07,.146+i*.009,.149]],1)
}
function exosuit(g,race,form,color,glow,elite){
 const dark=0x0b0d18
 g.bind=J.head
 const organic=[2,4,5].includes(race)
 g.cut(color,[[-.036,.064,.074,.015],[.058,.122,.142],[.16,.148,.165],[.245,.129,.138],[organic?.375:.275,.073,.089,-.044]],organic?12:8,0,FULL,true,!organic)
 g.bar(dark,0,.115,.154,.229,.084,.04)
 g.bar(dark,0,.05,.145,.109,.024,.022)
 for(let j=-2;j<=2;j++)g.bar(glow,j*.017,.05,.158,.009,.006+.004*(2-Math.abs(j)),.005)
 for(const s of [-1,1]){
  g.bar(glow,.058*s,.124,.18,.097,.024,.017)
  if(race>=2)g.cord(color,[[s*.102,.144,0,.054],[s*(.14+race*.012),.22,-.038,.031],[s*(.11+form*.014),.28+race*.022,-.083,.004]])
  if(organic)g.cord(glow,[[s*.098,.084,.124,.025],[s*.08,-.05,.16,.019],[s*.03,-.065,.194,.002]])
  if(race>=6)for(let j=0;j<3;j++)g.bar(glow,s*(.12+j*.054),.28+j*.045,0,.029,.118,.03)
 }
 g.bind=J.body
 for(let j=0;j<3;j++)g.bar(color,0,.38-.074*j,.137,.344-j*.036,.062,.055)
 for(const s of [-1,1]){
  g.pearl(color,s*.205,.46,0,.114+.008*form,.091+.006*race,.139)
  g.cord(glow,[[s*.206,.48,.117,.014],[s*.085,.411,.164,.01],[0,.35,.165,.005]])
  if([1,5,6,9].includes(form))g.cord(color,[[s*.17,.361,-.112,.052],[s*.304,.564,-.13,.04],[s*(.32+.021*form),.66+.1*(form%3),-.18,.004]])
  else g.bar(glow,s*.172,.424,-.135,.06,.25+form*.022,.076)
 }
 g.pearl(glow,0,.36,.173,.043,.053,.017)
 if(elite){
  const ink=[0,0xff4214,0xffbb33,0x24ffbc,0xb683ff,0xff2164,0xff7722,0x4bafff][elite]
  for(const s of [-1,1])for(let j=0;j<3;j++)g.bar(ink,s*(.227+j*.03),.56+.018*j,0,.026,.053,.205)
 }
}
export function suit(kind,variant,chief,framed=false,maskRole=null,cinematic=framed,operator,skin=0,elite=0){
  const g=new Atelier(),cloth=(fabrics[variant]||wool[kind]||wool.guard).slice()
  const type=species.find(s=>s.key===variant)
  if(chief?.pilot){
    const steel=chief.color,iron=0x1b283b,hot=0xff6529
    cloth.splice(0,6,steel,iron,iron,hot,hot,steel)
    torso(g,kind,cloth);limbs(g,kind,cloth)
    g.bind=J.head
    ordinaryFace(g,'guard',cloth)
    g.cut(iron,[[.123,.102,.117],[.171,.113,.124],[.23,.084,.103],[.25,.05,.065]],10)
    g.bar(hot,0,.117,.117,.144,.022,.013)
    g.bind=J.body
    g.bar(iron,0,.41,-.179,.49,.52,.16)
    g.bar(steel,0,.42,.154,.335,.32,.096)
    for(let i=0;i<4;i++)g.bar(i===1?hot:iron,0,.5-i*.057,.207,.25-i*.036,.022,.012)
    for(const s of [-1,1]){
      g.bar(iron,s*.293,.461,0,.24,.26,.32)
      g.bar(steel,s*.29,.562,0,.27,.165,.34)
      g.bar(hot,s*.29,.565,.174,.2,.028,.018)
      g.cord(iron,[[s*.272,.58,-.1,.081],[s*.272,.73,-.1,.081],[s*.272,.73,.148,.068]],8)
      g.bar(hot,s*.272,.73,.154,.089,.075,.012)
      const k=s>0?J.other:0
      g.bind=J.wrist+k
      g.cut(steel,[[-.25,.067,.072],[-.194,.102,.105],[-.057,.105,.103],[.022,.061,.063]],8)
      g.bar(iron,.087*s,-.118,0,.038,.17,.104)
      g.bar(hot,.108*s,-.104,0,.012,.072,.03)
      g.bind=J.shin+k
      g.cut(iron,[[-.41,.077,.083],[-.26,.095,.095],[-.11,.105,.105],[.034,.073,.078]],8)
      g.bar(steel,0,-.152,.082,.139,.272,.079)
      for(let j=0;j<3;j++)g.bar(j===0?hot:iron,0,-.082-.048*j,.124,.107,.018,.01)
      g.bind=J.thigh+k
      g.bar(steel,s*.088,-.18,0,.065,.252,.18)
      g.bind=J.body
    }
    return g.finish()
  }
  if(type||chief?.asc||elite){
    g.shell=!!(type||chief?.asc)
    const race=type?.race??chief?.asc-1
    const shell=type?.shell??chief?.color??cloth[0],light=type?.light??chief?.light??0xff6335
    cloth.splice(0,6,shell,0x161723,0x121423,light,light,shell)
    torso(g,kind,cloth);limbs(g,kind,cloth)
    if(chief?.warlord){
      g.bind=J.body
      for(const s of [-1,1]){
        for(let j=0;j<2+race%4;j++){
          g.bar(shell,s*(.23+j*.054),.56-j*.032,-.145,.075,.13+.014*race,.28)
          g.bar(light,s*(.23+j*.054),.56-j*.032,.002,.044,.036,.023)
        }
      }
    }
    if(type||chief?.asc)exosuit(g,race,type?.form??9,shell,light,elite)
    else{face(g,kind,cloth);g.bind=J.body
      for(const s of [-1,1])g.bar([0,0xff4214,0xffbb33,0x24ffbc,0xb683ff,0xff2164,0xff7722,0x4bafff][elite],s*.219,.491,0,.108,.089,.223)}
    return g.finish()
  }
  if(operator!=null&&operators[operator]){
    g.operator=operator
    const op=operators[operator],coat=skins[skin]?.[2]||op.coat,trim=skin===7?0xffcf48:op.trim
    cloth[0]=coat;cloth[1]=skin===7?trim:operator?0x181925:cloth[1];cloth[3]=trim;cloth[4]=trim
    maskRole=['hale',null,'tower','specter',null,'grin','shade',null][operator]
    if(operator===1||operator===4){
      variant=operator===1?'june':'inez';cloth[7]=operator===1?0x171123:0xeee7d5
      cloth[5]=operator===1?0x1e1626:0x252a40
      cloth[1]=operator===1?0x7f223e:0x285476
      cloth[6]=operator===1?0xc98a70:0xa36249
    }
    if(operator>=10){
      maskRole=operator===10?'specter':'grin'
      cloth[7]=operator===10?0xeff3ff:0x4e241f
      g.bind=J.body
      for(let i=0;i<3;i++)g.bar(trim,.14,.4-.04*i,.151,.06,.014,.018)
    }
    if(operator===2||operator===5)cloth[7]=operator===2?0x352423:0x141421
    g.armored=operator===2
    if(operator===2){
      g.bind=J.body
      for(const s of [-1,1])g.tailor(coat,sleeve,[[.38,.073,.085,0,.218*s],[.464,.105,.13,0,.214*s],[.54,.084,.108,0,.209*s],[.571,.046,.071,0,.19*s]],s)
    }
    if(operator===3){
      g.bind=J.head
      cloth[7]=0x161726
      g.cut(0x171526,[[-.062,.152,.123,-.07],[.122,.135,.17,-.038],[.218,.13,.163],[.271,.092,.106]],16,.71,5.57,false)
      g.cut(0x25263b,[[.215,.13,.166],[.271,.094,.112],[.293,.046,.061,-.01]],16)
    }
    if(operator===5){
      g.bind=J.body;g.cut(coat,[[.43,.25,.138],[.59,.195,.137],[.64,.196,.15]],16,.76,5.52,false)
      g.cord(trim,[[-.17,.488,.113,.007],[0,.34,.17,.009],[.17,.488,.113,.007]])
    }
    if(operator===6||operator===8||operator===9||operator===5){
      if(operator!==6){
        g.bind=J.body
        for(const s of [-1,1]){
          g.bar(trim,s*.21,.41,-.14,.035,.27,.06)
          g.bind=J.wrist+(s>0?J.other:0)
          g.cut(coat,[[-.26,.066,.076],[-.21,.086,.092],[-.08,.084,.091],[.01,.062,.07]],8)
          for(let i=0;i<operator-3;i++)g.bar(trim,s*.076,-.10-.023*i,0,.018,.012,.09)
          g.bind=J.body
        }
      }
      cloth.splice(0,6,0x1a2231,0x101621,0x111725,trim,trim,0x1a2231)
      g.shell=true
      torso(g,'guard',cloth);limbs(g,kind,cloth)
      ceramic(g,coat,trim,trim)
      return g.finish()
    }
  }
  g.framed=framed;g.mask=maskRole
  g.hairId=variant
  g.lead=kind==='hero'
  g.formal=kind==='hero'&&variant!=='young'||['firth','russo','cole','pike','double','kent','shaw','harry','jamie','gabriel','vincent','sinclair','kit','ox','lucas','printer'].includes(variant)
  g.young=variant==='young'
  const jumper=g.young?[0x345679,0x355173,0x242b3a,0x436487,0x426388,0x345679,0xefad80,0xd6a252]:null
  if(cinematic){
    g.finishes=[]
    const [coat,lapel,pants,accent,trim,shirt,skin,hair]=jumper||cloth
    g.palette=new Map([[shirt,surface.cotton],[coat,surface.wool],[pants,surface.wool],
      [lapel,surface.satin],[accent,surface.satin],[trim,surface.metal],[skin,surface.skin],
      [hair,surface.hair],[0xffce74,surface.metal],[0x967244,surface.metal],[0xbca072,surface.metal]])
  }
  if(g.young){
    torso(g,'guard',jumper)
    face(g,'hero',jumper)
    limbs(g,'guard',jumper,'kit')
    return g.finish()
  }
  if(operator==null&&kind==='hero'&&['party1','party2','party3'].includes(variant)){
    const [coat,accent,hair]={
      party1:[0x1a2235,0xc0dced,0x16141c],
      party2:[0x201a1f,0xe2a45b,0x1c1013],
      party3:[0x242636,0x7894be,0x453e42]
    }[variant]
    cloth[0]=coat;cloth[3]=accent;cloth[7]=hair
  }
  if(chief){
    cloth[0]=chief.color;cloth[1]=0x171627;cloth[3]=0xff364a;cloth[4]=0xf3b971
    cloth[7]=[0xf0ac69,0x171821,0x885049,0xeae1c2][chief.id%4]
  }
  const role={firth:'ox',ortiz:'kit',russo:'ox',cole:'kit',pike:'kit',double:'kit',kent:'ox',shaw:'ox',mother:'inez',officer:'ox',second:'ox',printer:'kit',harry:'ox',aaron:'ox',vincent:'ox',scar:'ox',lucas:'kit',jamie:'kit',gabriel:'kit',sinclair:'kit',rosa:'inez'}[variant]||variant
  if(['june','inez','ox','kit'].includes(role)){
    torso(g,'guard',cloth,role)
    limbs(g,'guard',cloth,role)
    resident(g,role,cloth)
    if(variant==='officer'||variant==='second'){
      g.bind=J.head
      g.cut(0x101829,[[.15,.109,.128],[.18,.116,.14],[.225,.134,.155],[.26,.105,.126],[.268,.079,.096]],18)
      g.bar(0x0c1019,0,.153,.122,.186,.013,.107)
      g.bar(0xffcc77,0,.202,.149,.038,.05,.012)
      g.bind=J.body
      g.cut(0x15233c,[[.224,.156,.128,.005],[.346,.19,.162,.007],[.41,.193,.17,.005],[.49,.205,.147,.005],[.516,.198,.133]],20,-1.08,1.08,false)
      g.pearl(0xf5cd7a,.083,.42,.155,.022,.028,.01)
      g.cut(0x060918,[[.08,.192,.147],[.137,.183,.142]],18)
    }
    glasses(g,variant)
    if(variant==='scar'||variant==='june'){
      g.bind=J.head
      g.cord(variant==='scar'?0x81292b:0xae6850,[[-.083,.142,.069,.002],[-.072,.114,.086,.003],[-.047,.08,.103,variant==='scar'?.009:.001]])
    }
    return g.finish()
  }
  torso(g,kind,cloth);face(g,kind,cloth);limbs(g,kind,cloth)
  if(fabrics[variant])uniform(g,variant,cloth)
  return g.finish()
}

export function prop(id,visualParts=''){
  return firearmGeometry(id,visualParts?visualParts.split(','):[])
}
