// A close-up gets its own face vertices. Only these short ranges move, so
// gameplay meshes remain shared and the original single-joint rig still works.
import {surface} from './cinema-material.js'
import {DynamicDrawUsage} from 'three'

const {abs,min,max,sin,cos,sqrt,PI,exp}=Math
const clamp=(t,a=0,b=1)=>min(b,max(a,t))
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>(t=clamp(t),t*t*(3-2*t))
const point=(p,i,x,y,z)=>{p[i]=x;p[i+1]=y;p[i+2]=z}
const samples=16
const band=(samples+1)*6

// Two vertices per sample. Mouth and eye surfaces share a local curve but
// have separate vertices for sharp color breaks at the lip, tooth and lash.
function ribbon(g,color,shade=1){
  const base=g.p.length/3
  for(let i=0;i<=samples;i++){
    g.pt(0,0,0,color,shade)
    g.pt(0,0,0,color)
    const k=base+i*2
    if(i)g.panel(k-2,k,k+1,k-1)
  }
}

// One continuous face surface, with extra loops through the lids, nose
// and jaw. Densely sample the middle third for the bridge and nostrils.
function sculpt(g,f,skin){
  const id=g.hairId||'hale'
  const wide=['ox','scar','vincent'].includes(id)
  const young=id==='young',lean=['lucas','jamie','sinclair'].includes(id)
  const old=['aaron','harry','vincent'].includes(id)
  const beard=['hale','aaron','ox','scar','gabriel'].includes(id)
  const taper=young?.90:f.rosy?.89:wide?1.075:lean?.92:1.02
  const chin=({harry:-.008,vincent:-.004,aaron:-.007,gabriel:-.009,sinclair:-.005,kit:-.005,scar:.003,inez:.003,june:-.002,young:.011,jamie:.004,hale:-.005})[id]??-.002
  const cheekbone=f.rosy||id==='kit'||id==='sinclair'?.008:young?.003:.005
  const square=wide||id==='hale'||id==='aaron'||id==='gabriel'
  const age=id==='harry'||id==='vincent'?1:id==='aaron'?.84:id==='gabriel'?.32:0
  const nose=young?.73:f.rosy?.82:old?1.12:wide?1.08:1
  const gauss=(x,r)=>exp(-(x*x)/(r*r))
  const rings=[
    [.003,.036,.042,.052],[.011,.05,.058,.046],[.019,.059,.068,.04],
    [.031,.068,.079,.029],[.041,.072,.086,.021],[.049,.074,.09,.019],
    [.054,.075,.092,.018],[.058,.076,.091,.018],[.065,.077,.094,.014],
    [.071,.079,.096,.012],[.073,.08,.097,.012],[.076,.081,.097,.012],
    [.079,.082,.098,.011],[.083,.083,.099,.01],[.087,.084,.101,.009],
    [.094,.086,.102,.008],[.1,.087,.101,.007],[.105,.087,.099,.007],
    [.111,.088,.098,.007],[.118,.088,.1,.006],[.124,.088,.102,.007],
    [.13,.089,.104,.006],[.137,.089,.105,.006],[.144,.089,.105,.005],
    [.158,.089,.103,.005],[.18,.087,.098,.002],[.207,.076,.084,-.006],
    [.231,.052,.057,-.01],[.245,.014,.017,-.014]
  ]
  const start=g.p.length/3,n=40
  for(const [j,[y,w,d,z]] of rings.entries()){
    const jaw=1-ease((y-.033)/.057)
    for(let i=0;i<n;i++){
      const a=2*PI*i/n,theta=a-.57*sin(a)
      const front=max(0,cos(theta))
      const corner=square?.115*gauss(y-.029,.026)*(1-front):0
      const X=w*sin(theta)*(1+jaw*(taper-1)+corner),x=abs(X)
      const Y=y+chin*jaw+(square?.005:.012)*jaw*(1-front)
      const iris=gauss(x-.034,.022),socket=iris*gauss(y-.113,.014)
      const cheek=gauss(x-.053,.027)*gauss(y-.088,.017)
      const temple=gauss(x-.068,.017)*gauss(y-.068,.014)
      const bridge=gauss(x,.0095+.002*nose)*gauss(y-.099,.027)
      const tip=gauss(x,.0105*nose)*gauss(y-.082,.007)
      const wing=gauss(x-.011*nose,.0065)*gauss(y-.078,.005)
      const brow=gauss(y-.133,.011)*gauss(x-.029,.03)
      const fold=gauss(x-.021-.58*(.078-y),.004)*gauss(y-.064,.017)
      const lid=iris*gauss(y-.098-.004*(x/.055)**2,.0034)
      const Z=z+d*cos(theta)+front*(cheekbone*cheek-(lean?.004:.0016)*temple-.003*socket+.002*brow-
        age*(.0026*fold+.001*lid)+.004*jaw*gauss(y-.019,.011)*gauss(x,.022)+
        nose*(.015*bridge+.013*tip+.01*wing)-.002*gauss(x,.003)*gauss(y-.066,.006))
      const jawShade=beard?clamp((.042+.05*(x/.09)**2-Y)/.023)*(.38+.043*sin(3447*X+8941*Y)):0
      const furrow=gauss(y-.146-.006*(x/.065)**2,.002)*gauss(x,.053)
      const ageShade=age*(.24*fold+.32*lid+.21*socket+.14*furrow)
      const ao=1-jawShade-front*(ageShade+.32*socket+.15*temple+.29*gauss(y-.073,.003)*gauss(x,.014)
        +.18*gauss(y-.036,.005)*gauss(x,.019))-.12*(1-front)
      g.pt(X,Y,Z,skin,ao)
      const blush=front*(.14*cheek+.14*tip+.1*wing)
      g.c[g.c.length-2]*=1-blush;g.c[g.c.length-1]*=1-.69*blush
      if(j){
        const row=start+j*n,k=(i+1)%n
        g.panel(row-n+i,row-n+k,row+k,row+i)
      }
    }
  }
  for(let i=1;i<n-1;i++)g.i.push(start,start+i+1,start+i)
  // Blend the cheek and jaw loops while preserving the center of the nose.
  for(let pass=0;pass<1;pass++){
    const pos=g.p.slice(f.start)
    for(let j=1;j<rings.length-1;j++)for(let i=0;i<n;i++){
      const b=3*(j*n+i),weight=.26*ease((abs(pos[b])-.011)/.021)
      for(let k=b;k<b+3;k++)g.p[f.start+k]+=weight*(pos[k-3*n]+pos[k+3*n]-2*pos[k])
    }
  }
  f.skin=g.p.slice(f.start)
  // Sample a meridian on the animated cheek from the lower lid to the jaw.
  if(young)f.tearPath=Array.from({length:15},(_,j)=>start+(16-j)*n+13)
  for(const a of [-1,1]){
    g.pearl(skin,a*.087,.1,-.002,.014,.029,.017,12)
    g.pearl(0x995d46,a*.099,.099,.002,.003,.016,.009,10)
    g.cord(skin,[[a*.096,.084,.006,.001],[a*.099,.106,.009,.003],[a*.099,.12,.004,.003],[a*.096,.121,-.008,.0015]],6)
    g.cord(0x4e2824,[[a*.004*nose,.074,.115,.0002],[a*.008*nose,.075,.115+.004*nose,.0012],[a*.013*nose,.077,.114+.004*nose,.0002]],6)
    if(old&&id!=='harry'){
      g.cord(0x986048,[[a*.022,.099,.107,.0002],[a*.039,.095,.104,.0008],[a*.056,.097,.095,.00012]],5)
      for(let k=0;k<2;k++)g.cord(0x945d46,[[a*.054,.11,.092,.0003],[a*.065,.108-k*.005,.079,.0006],[a*.073,.107-k*.009,.068,.00012]],5)
    }
    if(id==='jamie'||id==='printer')for(let i=0;i<6;i++)g.pearl(0x98503b,(.023+i*.006)*a,.091+.005*cos(i*2+a),.111-.0027*i,.001,.001,.0016,5)
  }
  if(id==='inez')g.pearl(0x54251f,.056,.078,.094,.002,.002,.003)
}

export function portrait(g,who,cloth){
  const [,,,,,,skin,hair]=cloth
  const june=who==='june',inez=who==='inez',ox=who==='ox',kit=who==='kit',ro=who==='ro'
  const brow=['harry','vincent','aaron'].includes(g.hairId)?0x5a504b:ro?0x523421:0x312024
  const iris=({lucas:0x3b7d64,kit:0x7b5133,harry:0x7196ab,ox:0x5088b8,inez:0x97612c,jamie:0x6285ab,sinclair:0x79a8de})[g.hairId]||(ro?0x4295d4:0x55382d)
  const lip=ox?0x805042:kit?0xa06650:inez?0x945442:ro?0x996852:0xaa5a4d
  const slim=june||inez
  // Outer corner, aperture, brow slope, arch, weight and mouth span.
  const id=g.hairId||'hale'
  const [tip,aperture,slope,arch,weight,span]=({
    hale:[.002,.013,.007,.0035,.0058,.028],
    young:[.002,.017,.004,.004,.004,.023],
    printer:[-.002,.014,.002,.005,.0045,.027],
    harry:[-.001,.014,-.002,.0065,.0048,.025],
    aaron:[-.003,.012,.002,.002,.0065,.03],
    ox:[.001,.012,.003,.002,.006,.031],
    scar:[.003,.011,.007,.001,.006,.032],
    vincent:[-.004,.013,-.003,.006,.006,.027],
    gabriel:[.001,.012,.001,.003,.0048,.03],
    sinclair:[.004,.011,.006,.004,.004,.024],
    june:[.006,.014,.006,.004,.0036,.025],
    inez:[.003,.016,.003,.006,.0038,.026],
    rosa:[.005,.013,.007,.006,.0034,.027],
    lucas:[-.001,.015,.001,.004,.004,.024],
    jamie:[.001,.016,.002,.005,.0045,.025],
    kit:[.002,.015,.004,.006,.0054,.03]
  })[id]||[.001,.014,.004,.004,.005,.026]
  const f=g.expression={who,id,start:g.p.length,eye:june?.111:.109,tip,aperture:aperture*1.19,slope,arch,weight:weight*1.24,span,rosy:slim}
  sculpt(g,f,skin)
  f.mouth=g.p.length
  g.finishId=surface.ink
  ribbon(g,0x331a18,.58)
  g.finishId=surface.eye
  ribbon(g,0xffecdb,.85)
  ribbon(g,0xa94e54,.68)
  g.finishId=surface.lip
  ribbon(g,lip,.79)
  ribbon(g,lip,.92)
  f.eyes=g.p.length
  for(let i=0;i<2;i++){
    g.finishId=surface.eye
    ribbon(g,0xffebdc,.88)
    g.finishId=surface.iris
    ribbon(g,0x24212a)
    ribbon(g,iris,1.7)
    ribbon(g,0x11101c)
    g.finishId=surface.glint
    ribbon(g,0xfff8eb)
    g.finishId=surface.ink
    ribbon(g,0x341824)
    ribbon(g,brow,.92)
    ribbon(g,0x703d32,.82)
    ribbon(g,0xa36751,.85)
  }
  g.finishId=null
  f.end=g.p.length
  // Generate normals in a half-open pose so the closed mouth and eyelids
  // never require rebuilding normals for an entire character every frame.
  lips(g.p,f,.48,0,0,0,0)
  eyes(g.p,f,1,0,0,0,0)
}

function lips(p,f,open,round,wide,smile,tilt,press=0,bite=0,shift=0){
  const span=f.span*(1-.34*round+.26*wide+.1*smile)
  const height=open*(.018+.004*round-.004*wide)*(1-.29*bite)
  const thickness=(f.rosy?.0035:.0021)*(1+.34*round-.29*wide-.47*press)
  const reveal=ease((open-.14)/.28)
  for(let i=0;i<=samples;i++){
    const k=f.mouth+i*6
    const u=2*i/samples-1,x=u*span+shift*(1-u*u)
    const curve=1-u*u,edge=sqrt(curve)
    const y=.052+.0049*smile*u*u+tilt*u*.003-.0012*u*u*(1-smile)
    const z=.114-.0051*(x/.027)**2+.005*round*curve-.00045*wide
    const top=y+edge*.16*height+.0013*curve*(bite-press),bottom=top-(height*edge+(.0015-.0012*press)*curve)
    const cupid=1-.13*cos(2*PI*u)
    const teeth=min(.0035*(1+.49*wide),height*.31)*curve*(1-.74*round)*max(reveal,.94*bite)+.0011*curve*bite
    const tongue=min(.004,height*.24)*curve*curve*reveal
    // Dark interior, upper teeth and tongue. Both lips meet at the corners.
    point(p,k,x,bottom,z-.003*curve)
    point(p,k+3,x,top,z)
    point(p,k+band,x,top-teeth,z+.00038)
    point(p,k+band+3,x,top,z+.00038)
    point(p,k+2*band,x,bottom,z-.0023*curve)
    point(p,k+2*band+3,x,bottom+tongue,z-(.0023-.00085*reveal)*curve)
    point(p,k+3*band,x,top-.0003*edge,z+.001)
    point(p,k+3*band+3,x,top+edge*thickness*cupid,z-.0024)
    point(p,k+4*band,x,bottom-edge*thickness*1.1,z-.006*curve)
    point(p,k+4*band+3,x,bottom+.0002*edge,z+.0005-.0025*curve)
  }
}

// Parametric eyelids clip each iris and pupil instead of scaling the eyes
// during a blink. Small gaze changes move both irises in the same direction.
function eyes(p,f,lift,raise,knit,look,arch,gazeY=0,blink=0,squint=0){
  const ro=f.who==='ro',male=ro||f.who==='ox'
  const depth=6.15
  for(let j=0;j<2;j++){
    const a=j?1:-1,base=f.eyes+j*9*band
    const lid=clamp(lift+.018*a+.028*a*knit,0,1.1)*(1-blink)
    const h=f.eye+gazeY*.26
    const depthY=.0065-.0026*blink-.00145*squint
    for(let i=0;i<=samples;i++){
      const u=i/samples,t=u*2-1,k=base+i*6
      const x=.014+.043*u,curve=1-t*t
      const z=.1121-depth*x*x
      const y=h-.001+u*f.tip
      const lower=y-depthY*curve
      const upper=lower+lid*f.aperture*curve
      point(p,k,x*a,lower,z)
      point(p,k+3,x*a,upper,z)
      for(let layer=1;layer<=4;layer++){
        const radius=layer===1?.0101:layer===2?.0092:layer===3?.0055:.00185
        const xx=.0335+a*look-.0025*a*(layer===4)+radius*t
        const s=(xx-.014)/.043,c=4*s*(1-s)
        const lo=h-.001+s*f.tip-depthY*c
        const hi=lo+lid*f.aperture*c
        const r=sqrt(curve)*radius,mid=h+.00015+.0026*(layer===4)+gazeY*.74
        const z1=.1121-depth*xx*xx+.00035*layer
        point(p,k+layer*band,xx*a,clamp(mid-r,lo,hi),z1)
        point(p,k+layer*band+3,xx*a,clamp(mid+r,lo,hi),z1)
      }
      const lash=(.0013+curve*(male?.0006:.0015))
      point(p,k+5*band,x*a,upper-.00045,z+.0018)
      point(p,k+5*band+3,x*a,upper+lash,z+.0018)
      const bx=.013+.056*u-.005*knit*(1-u)
      const by=(ro?.132:.131)+f.slope*u+f.arch*curve+(a===1?arch:0)+raise-.007*knit*(1-u)
      const browWidth=f.weight*(.62+.48*curve-.43*u)
      const bz=.1175-6.68*bx*bx-82*bx**4
      point(p,k+6*band,bx*a,by-browWidth,bz)
      point(p,k+6*band+3,bx*a,by+browWidth,bz+.0005)
      const fold=upper+.004*curve+.002+.005*blink*curve
      point(p,k+7*band,x*a,fold,z+.0009)
      point(p,k+7*band+3,x*a,fold+.00087*curve,z+.0009)
      point(p,k+8*band,x*a,lower-.00078*curve,z+.0005)
      point(p,k+8*band+3,x*a,lower,z+.0008)
    }
  }
}

export function attachFace(geo,f){
  if(!f)return
  geo.userData.expression=f
  geo.attributes.position.setUsage(DynamicDrawUsage)
}

function animateFace(geo,cue,pose){
  const f=geo.userData.expression
  if(!f)return
  const attr=geo.attributes.position,p=attr.array
  const open=cue.talking?clamp(cue.open):0
  const round=cue.talking?clamp(cue.round):0
  const wide=cue.talking?clamp(cue.wide):0
  const {smile,tilt,brow,squeeze,look,arch,lift}=pose
  const press=cue.press||0,bite=cue.bite||0
  const shift=pose.jaw*open,drop=(open*.68+.32*pose.jawOpen)*(.015+.004*round-.003*wide)
  const squint=clamp(.65*squeeze+.49*max(0,smile))
  const blink=clamp(cue.blink||0)
  for(let i=0;i<f.skin.length;i+=3){
    const x=f.skin[i],y=f.skin[i+1],z=f.skin[i+2]
    const front=clamp((z+.01)/.1)
    const jaw=ease((.075-y)/.042)*front
    const cheek=clamp(1-abs(y-.075)/.032)*clamp(1-abs(abs(x)-.047)/.043)*front
    const widen=clamp(1-abs(y-.054)/.029)*front*clamp(1-abs(x)/.047)
    const browLine=clamp(1-abs(y-.131)/.026)*front*clamp(1-abs(x)/.07)
    const pinch=browLine*squeeze
    point(p,f.start+i,
      x*(1+(.08*wide-.05*round)*widen)+x*.023*cheek*smile+shift*jaw-.04*x*pinch,
      y-drop*jaw+.004*smile*cheek+.0019*squint*cheek+browLine*brow-.002*pinch,
      z-.003*open*jaw+.004*round*widen+.0017*smile*cheek+.0014*pinch+.0015*press*jaw)
  }
  lips(p,f,open,round,wide,smile,tilt,press,bite,shift)
  eyes(p,f,lift,brow,squeeze,look,arch,pose.gazeY,blink,squint)
  attr.clearUpdateRanges()
  attr.addUpdateRange(f.start,f.end-f.start)
  attr.needsUpdate=true
}

// Expression targets: mouth corners, one-sided pull, brow height, brow
// compression, asymmetric brow lift, eyelid aperture, pitch and roll.
const moods={
  focused:[-.14,0,-.0006,.38,0,.9,.018,0],
  halfSmile:[.22,.72,0,.13,.001,.92,-.012,-.012],
  privateSmile:[.63,.11,.001,0,.0007,.89,-.021,.019],
  warm:[.92,.24,.002,0,.0008,.9,-.028,.044],
  wry:[.36,.97,.0005,.17,.005,.88,-.046,-.061],
  tense:[-.39,-.13,.0003,.48,0,.89,.032,.009],
  angry:[-.57,-.19,-.0005,.86,0,.78,.059,-.012],
  sad:[-.62,-.26,-.001,-.36,.0014,.8,.088,.053],
  question:[.09,.39,.003,0,.005,.995,-.053,.087],
  neutral:[0,0,0,.08,0,.96,0,0]
}
// A wrist target relative to the waist, followed by forearm rotation and
// weight of the answering hand. The elbow is solved by the same rig as play.
const gestures=[
  [.193,.314,.405,-1.78,.42,-.27,.2], // open invitation
  [.071,.382,.222,-2.62,-.39,-.32,.09], // palm to chest
  [.267,.29,.353,-1.58,.68,.18,.83], // weigh both options
  [.128,.388,.459,-1.21,-.41,-.57,.16], // indicate a direction
  [.184,.335,.33,-1.11,.26,-.33,.36], // short downbeat
  [.075,.269,.313,-1.87,-.4,-.73,.47] // hands drawn together
]
const profiles={
  ro:[-1,.78,.94,.004],
  june:[-1,1.06,1.06,.015],
  inez:[1,.93,.91,-.012],
  kit:[-1,1.11,1.17,-.018],
  ox:[1,.76,.78,.024]
}
export function act(r,cue,dt,time,hips,body,head){
  const who=r.mesh.geometry.userData.expression?.who||'ro'
  const [hand,energy,tempo,rest]=profiles[who]
  // Alexander doesn't mirror the other speaker's smile. Only authored
  // moments with Elena lift the corners of his mouth, even during a long hold.
  let mood=cue.mood
  if(who==='ro'&&r.mesh.geometry.userData.expression?.id!=='young'){
    if(cue.expression==='halfSmile'&&cue.elapsed>.16&&cue.elapsed<.52)mood='halfSmile'
    else if(cue.expression==='privateSmile'&&cue.elapsed>.42&&cue.elapsed<1.63)mood='privateSmile'
    else if(!['angry','tense','sad'].includes(mood))mood='focused'
  }
  const [smile,tilt,brow,knit,arch,lift,pitch,roll]=moods[mood]||moods.neutral
  const now=cue.elapsed,remaining=cue.duration-now
  const talk=cue.talking?1:0,id=cue.gesture|0
  const phase=time*tempo+r.seed*12
  const accent=talk*clamp(cue.stress)
  const strength=(talk?.95:.45)*(.84+.16*ease(remaining+.5))
  const next=r.performance??={smile:0,tilt:0,brow:0,squeeze:0,arch:0,lift:.95,
    jaw:0,jawOpen:0,gazeY:0,look:0,pitch:0,roll:0,turn:0,drive:0,shift:0,gesture:0,breath:0,hand,
    left:[0,0,0,0,0,0],right:[0,0,0,0,0,0]}
  const smooth=1-exp(-dt*8),quick=1-exp(-dt*14)
  const pause=cue.pause||0,beat=cue.inflection||0
  next.jawOpen=mix(next.jawOpen,talk*(cue.open||0),1-exp(-dt*28))
  next.jaw=mix(next.jaw,.0024*sin(phase*2.3)+.0017*tilt,quick)
  next.gazeY=mix(next.gazeY,clamp((cue.down||0)-.0016*pause-.0007*(1-talk)+.00036*cos(phase*1.9),-.004,.003),quick)
  next.smile=mix(next.smile,smile*strength,smooth)
  next.tilt=mix(next.tilt,tilt*strength,smooth)
  next.brow=mix(next.brow,(brow*1.13+.0029*accent-.0012*pause)*strength,quick)
  next.squeeze=mix(next.squeeze,knit*strength,quick)
  next.arch=mix(next.arch,arch*strength+.002*beat,smooth)
  next.lift=mix(next.lift,mix(.96,lift,strength),smooth)
  next.drive=mix(next.drive,accent*(cue.gestureScale??1),1-exp(-dt*10))
  const drive=next.drive*energy
  const aim=clamp(cue.gaze,-.76,.76)
  // Angular changes start in the eyes. A short glance to the side while
  // searching for a word resolves before the following stressed beat.
  const glance=ease((now-.44)/.16)*ease((.98-now)/.16)*hand*(id%3===1?1:0)
  next.look=mix(next.look,clamp(.005*(aim-next.turn)+.0026*aim+.0024*glance+.0019*beat+.00042*sin(phase*2.7),-.0043,.0043),quick)
  next.turn=mix(next.turn,aim*.9+.057*glance+.021*sin(phase*.94),smooth)
  const listen=(1-talk)*ease((now-.67)/.33)*ease((1.37-now)/.36)
  next.pitch=mix(next.pitch,pitch*strength+.041*pause+.059*drive+.079*listen+.012*cos(phase*1.43),smooth)
  next.roll=mix(next.roll,rest+roll*strength*hand+.02*sin(phase*.73),smooth)
  const gate=talk*(cue.gestureScale??1)*ease((now-.08)/.46)*ease((remaining+.11)/.53)
  next.gesture=mix(next.gesture,gate*(.86+.16*drive),smooth)
  const shift=.027*sin(phase*.81)+.017*hand*(talk-.35)
  next.shift=mix(next.shift,shift,1-exp(-dt*4.6))
  next.breath=sin(phase*2.46)
  hips.position.x+=next.shift
  hips.position.y+=next.breath*.003-.006*drive
  body.rotation.set(.027+.019*next.breath+.033*drive+.023*listen,
    .32*next.turn-hand*next.gesture*.069,-next.shift*.8+.018*next.breath,'ZXY')
  head.rotation.set(next.pitch-body.rotation.x*.63,
    next.turn-body.rotation.y,next.roll-body.rotation.z*.59,'ZXY')
  // A little extra clearance at the jaw for downward glances.
  head.position.y+=.008+.004*drive
  animateFace(r.mesh.geometry,cue,next)
  const motion=gestures[id]||gestures[0]
  for(const side of [-1,1]){
    const v=side<0?next.right:next.left
    const main=side===hand
    for(let i=0;i<6;i++)v[i]=mix(v[i],motion[i],smooth)
    const arc=gate*(main?1:motion[6])*(.86+.16*drive)
    v[6]=mix(v[6]||0,arc,smooth)
    v[7]=main?drive:drive*.39
  }
  return next
}

export function handTarget(acting,side,target){
  const v=side<0?acting.right:acting.left
  const amount=v[6],accent=v[7]
  // Move the wrist away from the ribcage before crossing toward the chest.
  const arc=sin(amount*PI)
  target.x=mix(target.x,side*(v[0]+.027*accent),amount)+side*.016*arc
  target.y=mix(target.y,v[1]+.077*accent+.017*acting.breath,amount)
  target.z=mix(target.z,v[2]+.042*accent,amount)+.089*arc
}

export function palm(acting,side,hand){
  const v=side<0?acting.right:acting.left,w=v[6]
  hand.rotation.set(mix(-.16,v[3]-.2*v[7],w),side*w*v[4],side*w*v[5],'YXZ')
}
