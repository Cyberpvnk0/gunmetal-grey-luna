import {isKick,isThrust,isCyclone,isSpinAttack} from './strikes.js'
import {cadence,fallTime} from './actors.js'
import {firearms as arsenal} from './arsenal.js'
import {runGear} from './melee.js'
import {Reactions} from './reactions.js'

// Original one-shot synthesis for Black Tie. Most layers are printed together
// up front, keeping the cost of the densest fire to a single source per report.
const R=24000,TAU=Math.PI*2,step=TAU/R
const enemyDeathGain=1.25*10**(2/20) // Base impact mix; vocal death reactions use ~2x presence + dedicated soft limiter.
export function meleeAcousticProfile(weapon,kind){
  const k=kind??weapon?.melee??0
  if(k===6||weapon?.shape===9||(weapon?.unique&&k>=4))return 'energy'
  if(k===2)return 'blunt'
  if(k===3||weapon?.shape===2||weapon?.shape===6||weapon?.shape===7)return 'heavy'
  return 'steel'
}
const {sin,cos,exp,abs,min,max,sqrt,tanh}=Math
function stream(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function tape(seconds,seed){
  const data=new Float32Array(Math.ceil(R*seconds)),r=stream(seed*3329|0)
  function pitch(t,f,end,a,life,rise=.0005,bend=life*.41){
    const i0=t*R|0,fin=min(data.length,i0+life*R*6)
    let theta=r()*.5,d=(f-end)*step,base=end*step,e=a
    const env=exp(-1/(R*life)),slide=exp(-1/(R*bend)),attack=1/(R*rise)
    for(let i=i0;i<fin;i++){
      data[i]+=sin(theta)*e*min(1,(i-i0)*attack)
      theta+=base+d;d*=slide;e*=env
    }
  }
  function grain(t,f,a,life,q=.79,rise=.0005){
    const i0=t*R|0,fin=min(data.length,i0+life*R*5+rise*R)
    const w=f*step,b=sin(w)/(2*q),a1=2*cos(w)/(1+b),a2=(1-b)/(1+b),z=b/(1+b)
    const env=exp(-1/(life*R)),attack=1/(rise*R)
    let e=a*sqrt(q*2350/f),x1=0,x2=0,y1=0,y2=0
    for(let i=i0;i<fin;i++){
      const v=r()*2-1,y=z*(v-x2)+a1*y1-a2*y2
      x2=x1;x1=v;y2=y1;y1=y
      const m=(i-i0)*attack
      data[i]+=min(1,m)*y*e
      if(m>1)e*=env
    }
  }
  function echo(t,mix,seconds=.096,smooth=.58){
    const start=t*R|0,n=min(seconds*R|0,data.length-start)
    let old=0
    for(let i=0;i<n;i++){
      old+=(data[i]-old)*smooth
      data[i+start]+=old*mix*(1-i/n)
    }
  }
  function print(drive=1,boost=.95){
    const b=new AudioBuffer({numberOfChannels:1,length:data.length,sampleRate:R})
    const out=b.getChannelData(0)
    let dc=0,peak=.005
    for(let i=0;i<data.length;i++){
      const y=tanh(data[i]*drive)
      dc+=(y-dc)*.007
      out[i]=(y-dc)*min(1,(data.length-i)/480)
      peak=max(peak,abs(out[i]))
    }
    const norm=boost/peak
    for(let i=0;i<data.length;i++)out[i]*=norm
    return b
  }
  return {pitch,grain,echo,r,print,data}
}
// Pressure, a fractured high edge, resonant after-cracks and a long
// low-frequency signature. The room response is applied separately.
function report(slot,variant){
  const [scale,weight,spit,length,rattle]=[
    [1.06,1,.85,1,.068],[1.22,.88,1.15,.69,.041],[.8,1.4,.87,1.47,.096],
    [1.14,1.1,1.09,.87,.052],[1.1,.93,.98,.81,.059],[.7,1.56,.87,1.63,.128]
  ][slot]
  const {pitch,grain,echo,r,print}=tape(.72,11+slot*7+variant)
  const f=scale*(.955+.09*r()),pre=.001+r()*.0016
  grain(0,2630,1.42,.0036,1,.00008)
  grain(pre,5800,3.46*spit,.014*length,.79,.00007)
  grain(pre+.0003,8150,2.34*spit,.013,.64,.00027)
  grain(pre,1830*f,2.71,.016*length,1.13,.00012)
  grain(pre,899*f,2.07,.026*length,1.39,.00017)
  grain(pre+.0006,420*f,1.93,.027*length,.85)
  grain(pre+.0024,229*f,1.45,.031*length,1.14,.0017)
  grain(pre+.006,113*f,.69*weight,.046*length,1.66,.0038)
  pitch(pre,288*f,68*f,.84*weight,.042*length,.00071,.0133)
  pitch(pre+.012,96*f,45*f,.6,.066*length,.0042,.021)
  // Deliberately irregular secondary transients, different on every take.
  const grit=slot===2?11:slot===5?6:4
  for(let i=0;i<grit;i++){
    const t=pre+r()*.019*length
    grain(t,1120+r()*4810,.37+r()*.5,.005+r()*.008,.84,.0001)
  }
  grain(.018,1150,.43,.055*length,.67,.002)
  grain(.028,3700,.48*spit,.038*length,.64,.003)
  grain(.021,463,.29,.083*length,.77,.009)
  grain(rattle,2891,.46,.008,1.36)
  grain(rattle+.004,1089,.33,.008,2)
  echo(.029+r()*.019,.239,.068,.83)
  echo(.078+r()*.031,.147,.117,.49)
  echo(.148+r()*.046,.047,.179,.51)
  return print(.915)
}
function casing(i){
  const {pitch,grain,print,r}=tape(.32,937+i)
  const f=.86+.21*r()
  for(const [t,g] of [[0,1],[.072+.043*r(),.42],[.129+.05*r(),.19]]){
    grain(t,684*f,.83*g,.007,1.6)
    grain(t,1720*f,.37*g,.005,1.1)
    pitch(t,946*f,917*f,.36*g,.017)
    pitch(t,1473*f,1447*f,.15*g,.013)
  }
  return print(1.28)
}
// Breath fallback while the local voice bank loads or if decoding fails.
function exhale(i){
  const [hz,f1,f2,dur,air]=[
    [158,584,1130,.33,.29],[137,488,982,.39,.35],[189,660,1330,.28,.47],
    [125,511,1050,.42,.31],[169,620,1210,.36,.39],[148,710,1370,.29,.46]
  ][i]
  const {data,r,print}=tape(dur,8837+i)
  const filters=[[f1,102,1],[f2,147,.54],[2450,243,.19]].map(([freq,bw,amp])=>{
    const rad=exp(-Math.PI*bw/R),k=2*rad*cos(freq*step)
    let a=0,b=0
    return x=>{
      const v=x+k*a-rad*rad*b
      b=a;a=v
      return amp*v*(1-rad)
    }
  })
  let phase=0,breath=0,flutter=0
  for(let j=0;j<data.length;j++){
    const t=j/data.length
    const noise=r()*2-1
    breath+=(noise-breath)*.62
    if(j%146===0)flutter=(r()-.5)*.14
    phase=(phase+hz*(.99+.17*sin(5.6*t)-.43*t+flutter)/R)%1
    const pulse=phase<.42?sin(phase*TAU/.42):0
    const drive=pulse*(1-t)**1.15*(1+.17*sin(49*t))+breath*(air*.53+.77*t)
    const env=min(1,t*11)*(1-t)**1.22
    data[j]=env*(filters[0](drive)+filters[1](drive)+filters[2](drive))
  }
  return print(1.6)
}
function flesh(index,kill){
  const {pitch,grain,r,print}=tape(kill?.64:.28,100+index+61*kill)
  const f=.86+r()*.35,t=kill?1.28:1
  grain(0,267*f,1.63,.028*t,.84)
  pitch(0,174*f,62*f,.88,.043*t)
  grain(.002,1180*f,.77,.013*t)
  grain(.006,5490,.4,.018)
  for(let i=0;i<(kill?27:7);i++){
    const x=r(),d=x*x*.183*t,base=328+r()*1465
    const amp=(1-x*.58)*(.255+.452*r())
    pitch(.008+d,base*.62,base,amp*.366,.003+r()*.004,.00063,.0031)
    grain(.009+d,base*2,amp*1.27,.006,1.13)
    grain(.011+d,3991,amp*.88,.0047,.72)
    if(kill&&i%2===0)grain(.051+d,810+r()*1961,amp*.745,.013,1.75)
  }
  if(kill){
    const onset=.033+r()*.067
    grain(onset,197,.73,.069,1.7,.032)
    grain(onset,679,.57,.068,3,.026)
    grain(onset+.047,1466,.25,.062,1.7,.013)
  }
  return print(1.42)
}
function ground(i,foot){
  const {grain,pitch,r,print}=tape(foot?.25:.53,302+i+17*foot)
  const w=.875+.25*r(),t=foot?.62:1
  grain(.001,188*w,1.16,.039*t,1)
  pitch(0,134*w,53*w,.67,.045*t,.003)
  grain(.005,612*w,.69,.026*t,.8)
  grain(.014,3156,.23,.033*t,.93,.003)
  const d=.055*t+r()*.062*t
  grain(d,339*w,.53,.031*t)
  grain(d+.001,1204,.22,.026*t,.97,.004)
  if(!foot){
    grain(d+.011,157*w,.62,.035,1)
    grain(d+.049,2251,.18,.054,.73,.013)
    grain(d+.042,541,.28,.063,.66,.033)
    pitch(d+.064,1311,1219,.103,.024)
  }
  return print(1.36)
}
function stepClip(surface,i){
  const {grain,pitch,r,print}=tape(.37,16*surface+i+336)
  const f=.894+r()*.217
  grain(.002,201*f,.94,.024)
  pitch(.003,128*f,73*f,.83,.031)
  if(surface===1){
    // Soft pile. Small scuff, low heel, no hard return.
    grain(0,876,.34,.042,.76,.013)
    grain(.04,452,.31,.036,.69,.012)
    grain(.052,212,.46,.027,.81,.012)
  }else if(surface===2){
    // Wet paving stone with an irregular run of individual beads.
    grain(.001,512*f,.65,.014)
    grain(.003,2274,.59,.038,.76,.004)
    for(let k=0;k<18;k++){
      const x=r(),t=.006+x*x*.146
      const base=853+r()*2546
      grain(t,base,.34*(1-x*.67),.003+r()*.007,1.7)
      pitch(t,base*.7,base,.076*(1-x*.47),.006,.0014,.004)
    }
  }else{
    grain(.003,1175*f,.73,.013,1.38)
    grain(.008,4491,.58,.012,1.2)
    const t=.059+r()*.024
    grain(t,859,.55,.016)
    grain(t+.003,3681*f,.43,.007,.76)
    pitch(t+.005,551*f,495*f,.115,.022)
  }
  return print(1.23)
}
function hardware(i){
  const {pitch,grain,echo,r,print}=tape(.32,415+i)
  const f=.74+r()*.43
  for(const t of [0,.007+r()*.019]){
    grain(t,629*f,1.1,.009,1.3)
    grain(t,3335*f,1.17,.005,1)
    grain(t,7271,.81,.006,.7)
    pitch(t,1916*f,1880*f,.32,.021)
    pitch(t,3681*f,3643*f,.186,.031)
  }
  if(i%2){
    const t=.067+.041*r()
    grain(.03,3517,.29,.024,.87,.015)
    grain(t,271,.94,.026)
    grain(t,1624,1.15,.009)
    grain(t+.003,4199,.69,.011)
  }
  echo(.036,.136)
  return print(1.26)
}
function motion(i){
  const {pitch,grain,print}=tape(.8,513+i)
  grain(0,224,1,.079,.87,.065)
  grain(0,750,.56,.068,.78,.037)
  grain(.014,3519,.283,.062,.77,.039)
  pitch(.002,189,43,.39,.08,.033,.085)
  if(i===1){grain(.093,1141,.86,.023);grain(.083,441,.97,.037)}
  if(i===2){pitch(0,62,207,.56,.147,.061,.171);grain(.07,2661,.48,.086,.69,.066)}
  return print(1.16)
}
// Heel strike, jacket snap and a decelerating scrape. Bake a few takes
// into the shared pool so a four-player slide still costs one voice each.
function slideClip(i){
  const {pitch,grain,r,print}=tape(.43,811+i)
  pitch(0,151,48,.85,.049,.002,.018)
  grain(.003,183,.95,.035,.8,.004)
  grain(.009,871,.53,.048,.79,.011)
  grain(.01,3130,.38,.043,.64,.021)
  grain(.016,343,.93,.098,.71,.037)
  for(let j=0;j<12;j++){
    const u=(j+r()*.63)/12
    grain(.022+.194*u**1.29,410+(1-u)*1040+r()*395,.49-.21*u,.012+.011*r(),1.3,.003)
  }
  grain(.201,268,.45,.033,.68,.011)
  return print(1.08)
}
function keys(i){
  const {pitch,grain,print}=tape(i===0?.18:1.12,612+i)
  grain(0,768,1,.014)
  grain(.002,2319,.53,.011)
  if(i===0)pitch(0,829,444,.36,.031)
  if(i===1||i===2||i===3){
    const notes=i===1?[294,441]:i===2?[440,659]:[110,147,220,293]
    for(const [j,f] of notes.entries()){
      pitch(.047*j,f,f,.44,.19,.005)
      pitch(.047*j,f*2,f*2,.133,.121,.004)
    }
    if(i===3)pitch(0,94,43,.85,.286,.013)
  }
  return print(1.24)
}
// A very brief stereo scan resolves onto a single overtone. On confirmation
// a second, lower transient locks in as the two channels drift apart.
function buffCue(rank,select){
  const length=select?.49+rank*.052:.127+rank*.008
  const stereo=new AudioBuffer({numberOfChannels:2,length:Math.ceil(R*length),sampleRate:R})
  for(let side=0;side<2;side++){
    const {pitch,grain,echo,print}=tape(length,2784+17*side+rank*25)
    const drift=side?1.002:.998,base=[732,824,924][rank]
    grain(.001,3750,.22,.0038,1.45,.00025)
    pitch(.001,1150,342,.55,.009,.00048,.0023)
    pitch(.002,380,166,.54,.019,.001,.004)
    const sweep=select?.048:.024
    for(let n=0;n<3;n++){
      const pos=.004+n*sweep*.333+side*.0017
      const f=base*(1+n*.25)
      pitch(pos,f*.76,f*drift,.18-.025*n,.008,.0015,.003)
    }
    grain(.004,1880,.084,sweep*.64,2.9,.006)
    if(select){
      pitch(.017,203,59,.78,.07,.003,.021)
      pitch(.024,314,134,.31,.052,.003,.011)
      grain(.049,3180,.25,.008,1.6,.00028)
      pitch(.05,1170,492,.43,.012,.0008,.0023)
      const end=.069+.004*side
      pitch(end,base*.49,base*.5,.385,.084,.003,.006)
      pitch(end+.007,base*drift,base,.189,.078,.005)
      pitch(end+.012,base*1.5,base*1.5*drift,.073,.046,.008)
      grain(.073,3390,.12,.043,1.23,.013)
      echo(side?.071:.055,.23,.34,.48)
      echo(side?.152:.183,.105,.31,.39)
    }else{
      pitch(.023,base*drift,base,.19,.019,.002)
      grain(.025,3100,.09,.008,1.76)
      echo(side?.032:.024,.13,.062,.38)
    }
    stereo.copyToChannel(print(1.12).getChannelData(0),side)
  }
  return stereo
}
// A small glass clink for pocketing a vial, a compressed hiss followed by
// a soft rising chord on recovery, and a bright two-part checkout chime.
function inventoryCue(i){
  const {pitch,grain,echo,print}=tape([.43,.78,.84,.39][i],6389+i)
  if(i===0){
    grain(0,1120,.54,.007,1.3)
    pitch(0,582,164,.5,.023)
    for(const [t,f] of [[.002,740],[.072,1108.73]]){
      pitch(t,f*1.04,f,.27,.056,.002,.004)
      pitch(t,f*2.01,f*2,.06,.034)
    }
    echo(.093,.14)
  }else if(i===1){
    grain(0,526,.68,.013,1.4)
    grain(.022,2610,.24,.063,.94,.013)
    grain(.037,1180,.17,.093,1.64,.023)
    pitch(.005,102,196,.45,.077,.008,.046)
    for(const [j,f] of [293.66,440,587.33].entries()){
      pitch(.049+j*.058,f*.86,f,.23,.134,.013,.017)
      pitch(.058+j*.058,f*1.007,f,.086,.097,.021)
    }
    echo(.175,.19,.275)
  }else if(i===3){
    // Case latch, a small rattle and a bright ascending fifth.
    grain(0,480,.69,.014,1.2)
    pitch(.003,238,108,.39,.041)
    for(const [t,f] of [[.029,810],[.044,1340],[.087,990]]){
      grain(t,f,.36,.008,1.7)
      pitch(t,f*1.05,f,.134,.021)
    }
    pitch(.032,370,370,.22,.061,.004)
    pitch(.094,555,555,.24,.069,.004)
    pitch(.098,1110,1110,.062,.04,.002)
  }else{
    for(const [t,f] of [[0,550],[.038,893],[.081,1440]]){
      grain(t,f,.53,.006,1.86)
      grain(t+.001,f*2.58,.22,.005,.83)
      pitch(t,f,f*.74,.23,.018)
    }
    pitch(.067,255,82,.63,.091,.003,.022)
    for(const [j,f] of [329.63,493.88,830.61,987.77].entries()){
      const t=.071+j*.042
      pitch(t,f*1.03,f,.29-.039*j,.133,.003,.007)
      pitch(t+.009,f*2.008,f*2,.082,.087,.005)
    }
    echo(.117,.22,.38)
    echo(.267,.091,.26,.41)
  }
  return print(1.32)
}
// One source per primary burst. Each has a distinct contour, leaving the
// first transient to the shot and the tail to the actor and the room.
const coatings=['fire','cold','electric','piercing']
function coatingCue(i){
  const {grain,pitch,echo,print,r}=tape(.39,8301+i)
  if(i===0){
    // A low rush of air followed by scattered, dry pops.
    grain(0,227,.9,.063,.7,.032)
    grain(.009,564,.66,.081,.91,.064)
    grain(.02,2410,.49,.078,.8,.058)
    for(let j=0;j<16;j++)grain(.056+r()*.205,1820+r()*3200,.51,.004,1.8)
  }else if(i===1){
    // Ice fractures into short, inharmonic shard tones.
    grain(0,2430,.43,.059,.62,.015)
    for(const f of [1046,2321,1580,3593,2124,3116]){
      const t=.021+r()*.11
      grain(t,1420,.56,.005,1.1)
      pitch(t,f*1.026,f,.164,.046,.001,.005)
    }
  }else if(i===2){
    // Ragged pulses with a short downward current between them.
    pitch(.015,1884,513,.33,.079,.016,.077)
    for(const t of [0,.032,.041,.076,.099,.147,.182]){
      const a=1-.32*(t/.182)
      grain(t,3220,1.05*a,.014,1.64)
      pitch(t,482+r()*360,2310,.19*a,.022,.0006,.017)
      pitch(t,416,113,.22*a,.025,.001,.008)
    }
  }else{
    // A single passing whistle with a muted metallic release.
    grain(0,1245,.51,.046,.95,.059)
    pitch(.006,1990,485,.283,.055,.043,.064)
    grain(.091,800,.63,.011,1.28)
    pitch(.091,1672,1556,.16,.038)
  }
  echo(.046,.14)
  return print(1.23)
}
function katanaCue(i){
  const {pitch,grain,echo,print}=tape(.49,7331+i)
  if(i<3){
    // A short air sweep with a curved attack and a metallic tail.
    grain(0,289,.97,.068,1.24,.043)
    grain(.018,725,.62,.055,.81,.034)
    grain(.035,1750,.36,.041,1.32,.025)
    pitch(.013,1080+i*70,348,.21,.052,.028,.05)
    pitch(.04,320,74,.44,.06,.013,.036)
  }else{
    grain(0,154,.99,.042,.8)
    pitch(0,143,49,1.09,.079,.001,.033)
    grain(.008,823,.84,.032,1.4)
    grain(.023,2040,.61,.019,.74)
    for(const f of [421,685,1204])pitch(.003,f*1.17,f,.23,.076,.002,.005)
    echo(.066,.17)
  }
  return print(1.43)
}
// Printed once, like the firearm and UI banks. Each pair is an approach
// and a contact, so a miss never produces the impact layer.
function meleeCue(index){
  const kind=1+(index>>1),hit=index%2
  const {pitch,grain,echo,print}=tape(hit?.48:.34,931+index)
  if(hit){
    const weight=[0,1.05,1.32,1.28,.83,.94,1.1,1.4][kind]
    pitch(0,186,46,1.16*weight,.068,.001,.024)
    grain(.002,214,1.04*weight,.039,1.1)
    grain(.008,936,.77,.024,.87)
    echo(.061,.18)
  }
  if(kind===6){
    pitch(0,hit?764:153,hit?105:72,.89,.09,.004,.065)
    pitch(.012,hit?1510:291,hit?220:96,.55,.077,.013,.04)
    grain(.012,hit?2900:380,hit?.9:.72,.05,1.6,.018)
    pitch(.051,178,73,.63,.073,.016,.06)
    echo(.082,.22)
  }else if(kind===2||kind===7){
    if(hit){
      grain(.001,1640,.89,.013,.9)
      pitch(.014,108,54,.78,.077,.002,.026)
      grain(.025,430,.57,.04,1.13)
      if(kind===2)for(const f of [882,1415,2052])pitch(.004,f*1.05,f,.19,.036)
    }else{
      grain(0,kind===7?261:443,.78,.042,1,.032)
      grain(.022,760,.35,.033,1,.024)
    }
  }else{
    const edge=[0,1.26,0,.68,1.14,1.04][kind]
    const at=hit?.002:.031
    grain(0,hit?1640:422,.78,.047,1.2,hit?.001:.035)
    grain(at,2650*edge,.77,.039,1.52,hit?.001:.016)
    grain(at+.01,5410*edge,kind===5?.81:.52,.032,.95,.008)
    pitch(at,1810*edge,318*edge,.28,.053,.009,.042)
    if(kind===5){
      // Fast edge noise and a short, inharmonic steel tail.
      for(const f of [1191,1943,3139])pitch(at,f*1.06,f,hit?.24:.095,hit?.079:.044,.002,.009)
      grain(.053,3950,.48,.026,2.1,.009)
      echo(.052,.21)
    }else if(kind===4){
      grain(.067,1770,.63,.044,1.31,.01)
      pitch(.072,1410,395,.26,.042,.006,.03)
    }else if(kind===3){
      pitch(at,247,73,.77,.076,.002,.046)
      grain(.035,431,.73,.051,1.4)
    }else if(hit){
      grain(.014,550,.91,.03,1.4)
      pitch(.008,370,92,.47,.046)
    }
  }
  const clip=print(1.32,.89)
  if(!hit){
    // Roll off the bass once per cached swing. Keep the impact layer intact.
    const samples=clip.getChannelData(0),blend=1-exp(-step*225)
    let low=0
    for(let i=0;i<samples.length;i++){
      low+=blend*(samples[i]-low)
      samples[i]=.62*(samples[i]-.86*low)
    }
  }
  return clip
}
// Elemental Mage cast signatures (0..9): Air, Ice, Lightning, Fire, Chaos, Water, Earth, Light, Poison, Void.
function mageCastCue(mode,variant){
  const {pitch,grain,echo,r,print}=tape(.46,4100+mode*31+variant*13)
  const v=.96+.08*r()
  if(mode===0){
    // Air: pressurized wind-whip + airy harmonic shear
    grain(0,480*v,.88,.075,1.2,.018)
    grain(.012,1680*v,.62,.068,.95,.022)
    pitch(.004,1320*v,460*v,.42,.085,.012,.048)
    pitch(.022,740*v,280*v,.34,.09,.015,.055)
  }else if(mode===1){
    // Ice: crystalline harmonic shimmer + brittle frost crack
    grain(0,3100*v,.72,.018,1.5,.001)
    for(const [j,f] of [1180,1790,2640,3520].entries()){
      pitch(.004+j*.009,f*1.04*v,f*v,.26-.03*j,.095,.0015,.014)
    }
    grain(.014,5400,.42,.045,1.1,.004)
  }else if(mode===2){
    // Lightning: high-voltage snap + electric arc crackle
    grain(0,4200*v,1.15,.014,1.35,.0003)
    pitch(0,2850*v,420*v,.58,.038,.0005,.019)
    for(let k=0;k<5;k++){
      const t=.006+k*.018+r()*.007
      grain(t,2600+r()*3200,.68*(1-k*.12),.009,1.8,.0004)
      pitch(t,920+r()*800,320,.24,.018,.0008,.009)
    }
  }else if(mode===3){
    // Fire: ignition flame whoosh + warm low bloom + ember crackle
    pitch(0,210*v,72*v,.84,.095,.008,.045)
    grain(0,320*v,.98,.085,.82,.024)
    grain(.014,1140*v,.66,.072,.92,.028)
    for(let k=0;k<8;k++)grain(.022+r()*.11,2100+r()*2900,.42,.005,1.9,.0005)
  }else if(mode===4){
    // Chaos: phase-warped detuned pulse + volatile shimmer
    pitch(0,510*v,140*v,.68,.085,.004,.044)
    pitch(.008,765*v,1120*v,.36,.075,.006,.042)
    pitch(.018,1640*v,390*v,.29,.095,.005,.05)
    grain(.004,1950*v,.74,.052,1.6,.004)
  }else if(mode===5){
    // Water: hydro-pressure jet rush + bright splash harmonics
    grain(0,680*v,.86,.075,.88,.014)
    grain(.016,2250*v,.58,.062,1.1,.018)
    pitch(.004,360*v,780*v,.38,.062,.01,.034)
    for(let k=0;k<6;k++)pitch(.018+k*.016,950+r()*1200,1500+r()*900,.14,.022,.002,.012)
  }else if(mode===6){
    // Earth: deep tectonic launch thump + gravel shear
    pitch(0,152*v,46*v,1.08,.095,.002,.038)
    grain(0,220*v,1.05,.064,.9,.004)
    grain(.01,840*v,.64,.048,1.25,.006)
    for(let k=0;k<5;k++)grain(.015+r()*.06,520+r()*980,.48,.012,1.5,.002)
  }else if(mode===7){
    // Light: radiant crystalline fifth + crisp laser shimmer
    pitch(0,880*v,880*v,.38,.11,.003,.022)
    pitch(.004,1320*v,1318*v,.29,.095,.003,.02)
    pitch(.008,2640*v,1760*v,.22,.08,.002,.035)
    grain(0,4400*v,.44,.025,1.7,.002)
  }else if(mode===8){
    // Poison: sibilant caustic spray + acid bubble pops
    grain(0,2450*v,.76,.085,1.05,.012)
    grain(.012,4850*v,.52,.072,.92,.016)
    for(let k=0;k<6;k++){
      const t=.014+k*.02+r()*.008,bf=420+r()*640
      pitch(t,bf*.72,bf*1.38,.25,.018,.002,.011)
    }
  }else{
    // Void: gravitational bass implosion + dark phase hum
    pitch(0,118*v,41*v,1.12,.14,.012,.075)
    pitch(.006,245*v,92*v,.58,.11,.018,.062)
    pitch(.022,1240*v,490*v,.24,.095,.022,.058)
    grain(.008,340*v,.62,.095,1.4,.028)
  }
  echo(.048,.16,.14,.55)
  return print(1.24,.9)
}
function mageImpactCue(mode){
  const {pitch,grain,echo,r,print}=tape(.36,4600+mode*29)
  // Core tactile hit body
  pitch(0,mode===6||mode===9?135:195,46,mode===6||mode===9?1.08:.82,.068,.001,.026)
  grain(.001,mode===6?280:640,.85,.036,1.1,.001)
  if(mode===1){
    for(const f of [1480,2210,3340])pitch(.004+r()*.016,f*1.04,f,.21,.055,.001,.009)
    grain(.003,4100,.68,.024,1.3,.001)
  }else if(mode===2){
    grain(0,4800,1.05,.018,1.5,.0004)
    pitch(.002,2100,480,.46,.028,.0006,.014)
  }else if(mode===3){
    grain(.004,420,.96,.065,.8,.006)
    grain(.014,1950,.54,.045,1.1,.008)
  }else if(mode===5){
    grain(.002,1320,.82,.048,.95,.004)
    for(let k=0;k<4;k++)pitch(.01+k*.014,760+r()*900,1380,.16,.02,.002,.01)
  }else if(mode===7){
    pitch(.002,1560,1170,.32,.075,.0015,.022)
    grain(0,3900,.52,.028,1.4,.001)
  }else if(mode===8){
    grain(.002,2600,.72,.058,1.1,.005)
    for(let k=0;k<4;k++)pitch(.012+k*.016,460+r()*500,820+r()*400,.2,.016,.002,.009)
  }else if(mode===9){
    pitch(.004,96,36,1.1,.11,.004,.055)
    pitch(.012,680,220,.34,.08,.006,.042)
  }else{
    grain(.005,1480,.66,.042,1.2,.003)
    pitch(.004,540,180,.36,.05,.002,.022)
  }
  echo(.042,.15,.11,.52)
  return print(1.28,.88)
}
function forceBlastCue(i){
  const {pitch,grain,echo,r,print}=tape(.68,5200+i*19)
  const v=.96+.08*r()
  // Kinetic shockwave: sub-drop + pressure cone + bright snap + resonant tail
  pitch(0,178*v,34*v,1.35,.18,.0012,.062)
  pitch(.003,440*v,82*v,.88,.11,.0015,.04)
  grain(0,260*v,1.28,.095,.75,.0015)
  grain(.002,1180*v,.98,.055,1.05,.001)
  grain(.004,3400*v,.78,.038,.9,.0008)
  pitch(.012,960*v,310*v,.42,.14,.008,.07)
  pitch(.028,1540*v,620*v,.22,.16,.014,.085)
  echo(.058,.24,.22,.56)
  echo(.135,.13,.2,.48)
  return print(1.38,.94)
}
function lowEnergyCue(){
  const {pitch,grain,print}=tape(.24,5411)
  // Crisp exosuit dry capacitor click + low-voltage buzz
  grain(0,2200,.72,.008,2.2,.0004)
  pitch(0,520,260,.45,.028,.001,.014)
  pitch(.055,340,210,.38,.045,.002,.024)
  grain(.055,1350,.42,.016,2.4,.001)
  return print(1.18,.78)
}
// Material-distinct multi-variation melee synthesis banks:
// 1. Energy / Laser Blades (Single Laser Sword + Dual Laser Swords): Doppler plasma swooshes, electrical crackle impacts, energy lockup blocks.
// 2. Traditional Steel Blades (Dual Blades, Knives, Katana): crisp air-slice, subtle steel ring, visceral flesh slice, ringing parry clangs.
// 3. Heavy Melee (Machete, Maul, Nodachi, Tomahawk, Pike): deep weighted whooshes, heavy sub-transient impacts, braced metallic blocks.
// 4. Blunt / Unarmed (Brass Knuckles, Cestus): tight snap whooshes, bone/body thud impacts, heavy guard thumps.
function energySwingCue(i){
  const {pitch,grain,echo,r,print}=tape(.44,6100+i*31)
  const v=.94+.12*r(),mode=i%4
  // Reactive Doppler plasma swoop + subtle magnetic hum modulation
  const baseF=mode===0?168:mode===1?212:mode===2?148:242
  pitch(0,baseF*v,baseF*(mode===2?1.65:.58)*v,.78,.12,.014,.058)
  pitch(.008,baseF*2.02*v,baseF*1.12*v,.44,.11,.016,.052)
  pitch(.018,baseF*3.98*v,baseF*2.15*v,.24,.09,.012,.045)
  grain(.004,(mode===1?1350:920)*v,.72,.085,1.4,.018)
  grain(.018,(mode===3?3200:2400)*v,.46,.052,1.9,.014)
  // Subtle plasma arc micro-crackles
  for(let k=0;k<3;k++)grain(.014+k*.028+r()*.01,3400+r()*2400,.26,.007,2.4,.0006)
  echo(.048,.16,.12,.52)
  return print(1.36,.9)
}
function energyStabCue(i){
  const {pitch,grain,echo,r,print}=tape(.38,6240+i*19)
  const v=.96+.08*r()
  pitch(0,320*v,112*v,.86,.085,.004,.034)
  pitch(.004,1960*v,480*v,.52,.064,.004,.028)
  grain(0,2200*v,.88,.044,1.8,.005)
  grain(.01,4900*v,.62,.028,2.1,.003)
  echo(.038,.16,.11,.5)
  return print(1.38,.92)
}
function energyCycloneCue(i){
  const {pitch,grain,echo,r,print}=tape(.78,6350+i*29)
  const v=.96+.08*r()
  for(let k=0;k<2;k++){
    const t=k*.175
    pitch(t,175*v,92*v,.88,.16,.024,.09)
    pitch(t+.012,355*v,188*v,.52,.14,.022,.075)
    grain(t+.008,1120*v,.82,.12,1.35,.028)
    grain(t+.032,2950*v,.58,.085,1.8,.018)
    for(let j=0;j<3;j++)grain(t+.02+j*.04,3600+r()*2200,.28,.009,2.2,.0008)
  }
  echo(.065,.20,.19,.55)
  echo(.22,.15,.18,.48)
  return print(1.38,.94)
}
function energyImpactCue(i){
  const {pitch,grain,echo,r,print}=tape(.34,6480+i*23)
  const v=.94+.12*r()
  // Plasma sear crackle + tight kinetic punch + electrical fizz tail
  pitch(0,245*v,64*v,.96,.058,.0008,.022)
  grain(0,3800*v,1.18,.024,1.5,.0004)
  grain(.004,1650*v,.86,.042,1.3,.001)
  for(let k=0;k<5;k++){
    const t=.005+k*.017+r()*.006
    grain(t,2900+r()*3400,.62*(1-k*.12),.009,2.1,.0004)
    pitch(t,840+r()*900,290,.22,.016,.0008,.008)
  }
  echo(.035,.15,.09,.5)
  return print(1.42,.92)
}
function energyBlockCue(i){
  const {pitch,grain,echo,r,print}=tape(.36,6590+i*17)
  const v=.95+.1*r()
  // Iconic plasma blade lockup clash: bright voltage snap + dual-harmonic plasma flare
  grain(0,4400*v,1.15,.022,1.6,.0003)
  pitch(0,620*v,220*v,.74,.085,.001,.032)
  pitch(.004,1240*v,410*v,.48,.075,.001,.028)
  pitch(.012,188*v,136*v,.62,.14,.008,.065)
  for(let k=0;k<4;k++)grain(.008+k*.022,3100+r()*2800,.48*(1-k*.15),.012,2.2,.0005)
  echo(.04,.18,.12,.52)
  return print(1.4,.92)
}
function steelSwingCue(i){
  const {pitch,grain,echo,r,print}=tape(.38,6700+i*27)
  const v=.93+.14*r(),mode=i%4
  // Crisp metallic air-slice + whisper-sharp edge shear + subtle steel harmonic ring
  grain(0,(mode===1?520:360)*v,.94,.062,1.08,.020)
  grain(.012,(mode===3?1850:1280)*v,.88,.048,1.35,.014)
  grain(.022,3850*v,.72,.034,1.6,.010)
  pitch(.010,(mode===2?1680:1260)*v,440*v,.34,.055,.010,.032)
  // Subtle high steel shimmer
  pitch(.018,(2420+mode*260)*v,(2140+mode*210)*v,.14,.072,.006,.028)
  echo(.042,.13,.10,.5)
  return print(1.28,.88)
}
function steelImpactCue(i){
  const {pitch,grain,echo,r,print}=tape(.32,6840+i*19)
  const v=.94+.12*r()
  // Visceral flesh-slice transient + crisp steel bite + wet impact body
  pitch(0,192*v,58*v,.92,.048,.0008,.020)
  grain(0,960*v,1.05,.024,1.0,.0005)
  grain(.003,3650*v,.95,.022,1.45,.0006)
  pitch(.004,2680*v,1940*v,.22,.058,.001,.018)
  for(let k=0;k<4;k++)grain(.008+k*.018,1400+r()*2400,.42*(1-k*.16),.010,1.3,.001)
  echo(.036,.14,.09,.48)
  return print(1.36,.92)
}
function steelBlockCue(i){
  const {pitch,grain,echo,r,print}=tape(.38,6960+i*23)
  const v=.94+.12*r()
  // Sharp ringing steel-on-steel parry clang
  grain(0,4800*v,1.08,.014,1.8,.0002)
  for(const [j,f] of [1380,2190,3420,4680].entries()){
    pitch(.001+j*.002,f*1.03*v,f*v,.36-.05*j,.13-.015*j,.0005,.018)
  }
  pitch(0,310*v,120*v,.52,.045,.001,.018)
  echo(.045,.18,.14,.52)
  return print(1.34,.92)
}
function heavySwingCue(i){
  const {pitch,grain,echo,r,print}=tape(.48,7080+i*29)
  const v=.94+.12*r()
  // Deep weighted momentum whoosh — low-mid air displacement
  pitch(0,165*v,58*v,1.05,.12,.028,.062)
  grain(0,220*v,1.18,.11,.85,.036)
  grain(.022,640*v,.88,.085,1.05,.028)
  grain(.040,1680*v,.46,.055,1.25,.018)
  echo(.055,.16,.14,.52)
  return print(1.34,.92)
}
function heavyImpactCue(i){
  const {pitch,grain,echo,r,print}=tape(.40,7210+i*23)
  const v=.94+.12*r()
  // Massive sub-transient crunch + heavy metallic cleaver bite
  pitch(0,148*v,36*v,1.28,.11,.0008,.042)
  grain(0,310*v,1.18,.048,.85,.0008)
  grain(.003,1420*v,.92,.034,1.2,.0008)
  grain(.008,3200*v,.68,.024,1.5,.001)
  pitch(.006,1180*v,640*v,.24,.065,.002,.022)
  echo(.045,.18,.13,.54)
  return print(1.42,.95)
}
function bluntSwingCue(i){
  const {pitch,grain,r,print}=tape(.28,7330+i*17)
  const v=.93+.14*r()
  // Tight leather/knuckle snap through air
  grain(0,420*v,.92,.038,1.0,.010)
  grain(.008,1380*v,.74,.028,1.25,.008)
  pitch(.004,310*v,118*v,.48,.040,.008,.020)
  return print(1.24,.84)
}
function bluntImpactCue(i){
  const {pitch,grain,echo,r,print}=tape(.30,7450+i*19)
  const v=.94+.12*r()
  // Heavy knuckle / bone thud
  pitch(0,168*v,42*v,1.24,.078,.0008,.030)
  grain(0,280*v,1.15,.036,.82,.0006)
  grain(.003,920*v,.76,.020,1.15,.0008)
  echo(.035,.14,.09,.48)
  return print(1.38,.92)
}
function critAccentCue(){
  const {pitch,grain,print}=tape(.26,7580)
  // Crisp high-craft impact accent for melee crits & Stage-10 finishers
  grain(0,5200,.85,.012,1.9,.0003)
  pitch(0,1760,880,.36,.065,.0006,.024)
  pitch(.003,2640,1320,.24,.055,.0006,.020)
  return print(1.26,.82)
}
function weaverDashCue(i){
  const {pitch,grain,echo,r,print}=tape(.54,5960+i*19)
  const v=.96+.08*r()
  // Slashing Dash: instantaneous air-split snap + kinetic sub-drive + sweeping blade flash tail
  pitch(0,240*v,58*v,1.1,.095,.0012,.036)
  grain(0,920*v,1.08,.045,1.15,.001)
  grain(.003,3200*v,.94,.042,1.45,.0015)
  pitch(.004,2420*v,620*v,.56,.078,.002,.038)
  grain(.022,520*v,.78,.095,.85,.012)
  for(const f of [1120,1880,2960])pitch(.018,f*1.06*v,f*v,.19,.11,.003,.024)
  echo(.048,.2,.17,.54)
  return print(1.36,.92)
}
function laserLoop(){
  const b=new AudioBuffer({numberOfChannels:1,length:2*R,sampleRate:R})
  const d=b.getChannelData(0)
  for(let i=0;i<d.length;i++){
    const t=i*step
    // Integer cycles over two seconds keep the splice phase-continuous.
    const p=83*t+.31*sin(4*t)+.18*sin(13*t)
    d[i]=(.46*sin(p)+.21*sin(2*p)+.16*sin(167.5*t)+.08*sin(4*p+.36*sin(29*t)))*(.9+.09*sin(3*t))
  }
  return b
}
function eliminationCue(){
  const {pitch,grain,echo,print}=tape(.42,3100)
  grain(0,850,.52,.012,1.25)
  pitch(0,192,76,.65,.065,.002,.018)
  pitch(.016,380,415,.31,.054,.005,.012)
  pitch(.081,644,623,.32,.079,.004,.004)
  pitch(.081,1244,1244,.09,.051,.004)
  echo(.06,.16)
  return print(1.37)
}
function levelCue(){
  const {pitch,echo,print}=tape(.78,3219)
  for(const [t,f] of [[0,392],[.088,587.33],[.176,783.99]]){
    pitch(t,f*.995,f,.32,.14,.013,.032)
    pitch(t,f*2,f*2,.042,.092,.01,.025)
  }
  echo(.112,.16,.24)
  return print(1)
}
function masteryCue(){
  const {pitch,grain,echo,print}=tape(.69,9200)
  pitch(0,181,73,.57,.078,.003,.026)
  for(const [t,f] of [[0,415.3],[.071,622.25],[.142,830.61]]){
    grain(t,2270,.35,.006,1.37)
    pitch(t,f*.97,f,.34,.084,.006,.008)
    pitch(t+.003,f*2.006,f*2,.085,.07,.005)
  }
  echo(.13,.21,.37)
  return print(1.26)
}
function atmosphere(i){
  // A wide bed of air, rain and traffic. Use several independently
  // changing bands and overlap the seam so there is no repeating pop.
  const seconds=8.7+i*1.31,frames=seconds*R|0
  const b=new AudioBuffer({numberOfChannels:2,length:frames,sampleRate:R})
  for(let side=0;side<2;side++){
    const r=stream(786+side*513+i*103)
    const data=b.getChannelData(side),overlap=.6*R
    let low=0,mid=0,hiss=0,bass=0
    for(let j=0;j<frames+overlap;j++){
      const t=j/R,v=r()*2-1
      low+=(v-low)*.074;mid+=(v-mid)*.57;hiss+=(v-hiss)*.94;bass+=(low-bass)*.014
      const traffic=(.32+.15*sin(t*1.57)+.08*sin(t*3.07+side))
      const a=(i===0?.91:i===1?.15:.058)
      const h=(hiss-mid)*a*.456+mid*.081
      const air=(low-bass)*.423+bass*traffic*3.13+h
      const hum=.029*sin(TAU*59.7*t+side*.84)+.016*sin(TAU*118*t)
      data[j%frames]+=(air+hum)*min(1,j/overlap,(frames+overlap-j)/overlap)
    }
  }
  if(i===0){
    const r=stream(13301)
    for(let j=0;j<116;j++){
      const side=r()<.5?0:1
      const a=b.getChannelData(side),start=.06+r()*(seconds-.13)
      const i0=start*R|0,decay=.005+.012*r(),f=(1691+r()*4445)*step
      const amp=.028+r()*.148
      for(let j=0;j<.052*R;j++){
        a[j+i0]+=amp*(sin(f*j)+r()*2-1)*exp(-j/(decay*R))*min(1,j/17)
      }
    }
  }
  return b
}
function response(outside,sampleRate){
  const n=Math.round((outside?1.11:.87)*sampleRate)
  const b=new AudioBuffer({numberOfChannels:2,length:n,sampleRate})
  for(let side=0;side<2;side++){
    const r=stream(928+side*41+outside*16),d=b.getChannelData(side)
    const arrivals=outside?[.035,.076,.127,.175,.214,.363]:[.017,.028,.036,.059,.068,.102]
    let low=0,body=0
    const energy=.051*sqrt(R/sampleRate)
    for(let i=0;i<n;i++){
      const t=i/sampleRate
      low+=(r()*2-1-low)*(.74-.45*i/n)
      body+=(low-body)*.26
      const env=min(1,max(0,t/(outside?.059:.023)-.47))*exp(-5.64*i/n)
      d[i]=energy*env*(.34*low+.75*body)
    }
    arrivals.forEach((sec,i)=>{
      const j=(sec+(side*.001+r()*.009))*sampleRate|0
      d[j]=(.34-i*.046)*(i%2?1:-1)
      d[j+2]=d[j]*.71;d[j+4]=d[j]*.33
    })
  }
  return b
}

function crack(i){
  const {pitch,grain,r,print}=tape(.34,339+i)
  if(i===0){
    grain(0,2640,.84,.007,1.9)
    for(let j=0;j<9;j++){
      const f=980+r()*2680
      pitch(.006+.117*r()**2,f*1.012,f,.067,.026+r()*.018)
    }
  }else if(i===1){
    grain(0,793,.73,.016)
    for(const f of [174,422,863])pitch(.004,f*1.17,f,.17,.065)
    grain(.059,1610,.18,.008,2.6)
  }else{
    pitch(0,224,i===2?117:69,.6,.037)
    grain(.003,i===2?590:326,.62,.022)
    for(let j=0;j<7;j++)grain(r()**2*.119,630+r()*1780,.37,.007,i===2?2.3:.81)
  }
  return print(1.23)
}
function crash(i){
  const {r,pitch,grain,print}=tape(i===1?1.64:.93,477+i)
  if(i===0||i===1){
    grain(0,3900,.46,.054)
    for(let j=0;j<41;j++){
      const t=.012+.62*r()**2,f=1100+5400*r()
      pitch(t,f,f*.985,.078*(1-t),.016+.044*r())
      grain(t,f,.19*(1-t),.009,4)
    }
  }
  if(i===1){
    pitch(.008,154,43,.81,.25)
    grain(.015,148,1.36,.315,.66,.012)
    grain(.04,760,.69,.14)
    for(let j=0;j<11;j++)grain(.11+r()*.87,240+900*r(),.29,.032,2)
  }else if(i===2){
    pitch(.004,251,76,.46,.071)
    for(let j=0;j<14;j++)grain(r()**2*.34,390+r()*1500,.57,.024,1.4)
  }else if(i===3){
    grain(0,533,.8,.087)
    for(const f of [139,328,662,971])pitch(.015,f*1.16,f,.13,.12+r()*.061)
    grain(.186,1670,.44,.05,3)
  }
  return print(1.6)
}
const bank={}
const bake=[]
const group=(n,fill)=>{
  const list=new Array(n)
  for(let i=0;i<n;i++)bake.push(()=>{list[i]??=fill(i)})
  return list
}
bank.keys=group(4,keys)
bank.ion=group(4,i=>{
  const {pitch,grain,print}=tape(.32,655+i)
  pitch(0,1730+i*57,425,.54,.063,.002,.027)
  pitch(.003,2520+i*72,710,.23,.041,.001,.021)
  pitch(.037,980,473,.105,.078,.011,.038)
  grain(0,4200,.12,.018)
  return print(1.1,.67)
})
bank.shots=Array.from({length:6},(_,i)=>group(3,j=>report(i,j)))
bank.hits=group(4,i=>flesh(i,false))
bank.deaths=group(7,i=>flesh(i,true))
bank.floors=group(4,i=>ground(i,false))
bank.feet=Array.from({length:4},(_,k)=>group(4,i=>k===0?ground(i,true):stepClip(k,i)))
bank.metal=group(6,hardware)
bank.moves=group(3,motion)
bank.blade=group(4,katanaCue)
bank.melee=group(14,meleeCue)
bank.confirm=group(1,eliminationCue)
bank.slides=group(3,slideClip)
bank.breaks=group(4,crash)
bank.cracks=group(4,crack)
bank.casings=group(5,casing)
bank.voices=group(6,exhale)
bank.hover=group(3,i=>buffCue(i,false))
bank.select=group(3,i=>buffCue(i,true))
bank.inventory=group(4,inventoryCue)
bank.coatings=group(4,coatingCue)
bank.level=group(1,levelCue)
bank.mastery=group(1,masteryCue)
bank.air=group(3,atmosphere)
bank.mageCast=Array.from({length:10},(_,m)=>group(2,v=>mageCastCue(m,v)))
bank.mageImpact=group(10,m=>mageImpactCue(m))
bank.forceBlast=group(2,forceBlastCue)
bank.lowEnergy=group(1,lowEnergyCue)
bank.energySwing=group(4,energySwingCue)
bank.energyStab=group(2,energyStabCue)
bank.energyCyclone=group(2,energyCycloneCue)
bank.energyImpact=group(3,energyImpactCue)
bank.energyBlock=group(2,energyBlockCue)
bank.steelSwing=group(4,steelSwingCue)
bank.steelImpact=group(3,steelImpactCue)
bank.steelBlock=group(2,steelBlockCue)
bank.heavySwing=group(3,heavySwingCue)
bank.heavyImpact=group(3,heavyImpactCue)
bank.bluntSwing=group(3,bluntSwingCue)
bank.bluntImpact=group(3,bluntImpactCue)
bank.critAccent=group(1,critAccentCue)
bank.weaverDash=group(2,weaverDashCue)
let booting=false
function prefetch(){
  if(booting||typeof AudioBuffer==='undefined')return
  booting=true
  function batch(){
    const end=performance.now()+4
    while(bake.length&&performance.now()<end)bake.shift()()
    if(bake.length)setTimeout(batch,7)
  }
  setTimeout(batch,5)
}
const gain=(ctx,to,level=1)=>{
  const g=ctx.createGain()
  g.gain.value=level;g.connect(to)
  return g
}
function tune(param,value,at,lag=.05){
  if(param._target===value)return
  param._target=value
  param.setTargetAtTime(value,at,lag)
}
export class Sound {
  constructor(){
    prefetch()
    this.voices=0;this.deathVoices=0;this.r=stream(10237)
    this.last={};this.drops=[];this.casings=[];this.step=0
    this.catNext={}
    this.world=null;this.focus=false;this.intense=0
  }
  allow(cat,gap){
    const now=this.ctx.currentTime
    if(now<(this.catNext[cat]||0))return false
    this.catNext[cat]=now+gap
    return true
  }
  enable(){
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!AC)return
    if(!this.ctx)this.start(new AC({latencyHint:'interactive'}),true)
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  start(ctx,asyncPrefetch=false){
    this.ctx=ctx
    this.reactions=new Reactions(ctx)
    this.hoverAt=-1;this.hoverSlot=-1;this.buffLock=0;this.purchaseAt=0
    if(asyncPrefetch)prefetch()
    else while(bake.length)bake.shift()()
    const out=ctx.createDynamicsCompressor()
    out.threshold.value=-9;out.knee.value=8;out.attack.value=.002;out.release.value=.126
    out.ratio.value=12;out.connect(ctx.destination)
    this.output=gain(ctx,out,.72)
    // UI, ambience, dry effects and room returns share the SFX fader.
    // Keep the soundtrack on a separate path all the way to the master.
    this.sfx=gain(ctx,this.output)
    this.ui=gain(ctx,this.sfx,.38)
    this.effects=gain(ctx,this.sfx)
    this.dry=gain(ctx,this.effects)
    // Dedicated soft-limited enemy death vocal bus (~2x presence with zero clipping in hordes)
    const vLim=ctx.createDynamicsCompressor()
    vLim.threshold.value=-6;vLim.knee.value=6;vLim.attack.value=.002;vLim.release.value=.085
    vLim.ratio.value=10;vLim.connect(this.dry)
    this.vocalBus=gain(ctx,vLim,1)
    this.space=gain(ctx,this.effects,.274)
    this.send=ctx.createGain()
    this.convolver=ctx.createConvolver()
    this.convolver.normalize=false
    // Room impulses, unlike buffer sources, must use the device clock.
    this.rooms=[response(false,ctx.sampleRate),response(true,ctx.sampleRate)]
    this.send.connect(this.convolver);this.convolver.connect(this.space)
    const focusFilter=bus=>{
      const f=ctx.createBiquadFilter()
      f.type='lowpass';f.Q.value=-.6
      f.frequency.value=min(14900,ctx.sampleRate*.465)
      f.connect(bus)
      return f
    }
    this.filter=focusFilter(this.output)
    this.airFilter=focusFilter(this.sfx)
    this.air=gain(ctx,this.airFilter,0)
    this.musicFilter=ctx.createBiquadFilter()
    this.musicFilter.type='lowpass'
    this.musicFilter.Q.value=.55
    this.musicFilter.frequency.value=520
    this.musicFilter.connect(this.filter)
    this.music=gain(ctx,this.musicFilter,0)
    // The quieter story score bypasses the club-door and Focus filters.
    this.storyMusic=gain(ctx,this.output,0)
    this.ambience=null;this.impulse=-1;this.room=-1
  }
  // Sources are shared by category and varied without immediate repeats.
  choose(key,list){
    let i=Math.floor(this.r()*list.length)
    if(i===this.last[key])i=(i+1)%list.length
    this.last[key]=i
    return list[i]||list[0]
  }
  play(buffer,amp,rate=1,pan=0,delay=0,bus=this.dry,room=.23,when=this.ctx.currentTime){
    if(!buffer||amp<=.001||this.voices>=48)return
    const c=this.ctx,b=c.createBufferSource()
    b.buffer=buffer;b.playbackRate.value=rate
    const volume=c.createGain()
    const crowd=this.voices>24?max(.42,1-(this.voices-24)*.024):1
    volume.gain.value=amp*crowd
    b.connect(volume)
    let tail=volume
    if(abs(pan)>.019&&c.createStereoPanner){
      tail=c.createStereoPanner()
      tail.pan.value=max(-1,min(1,pan))
      volume.connect(tail)
    }
    tail.connect(bus)
    if(room>.01){
      const send=c.createGain()
      send.gain.value=room;tail.connect(send);send.connect(this.send)
    }
    this.voices++
    b.onended=()=>{this.voices--}
    b.start(when+delay)
  }
  dramaticCut(kind,featured=false){
    if(!this.ctx)return
    if(featured){
      const take=this.choose('gun0',bank.shots[0])
      this.play(take,.93,.97,-.09,0,this.sfx,.54)
      this.play(this.choose('hit',bank.hits),.48,.84,.41,.032,this.sfx,.23)
      this.play(take,.17,.81,.53,.085,this.sfx,.31)
      this.play(take,.083,.73,-.42,.162,this.sfx,.24)
      return
    }
    if(kind==='blade'){
      this.play(this.choose('hit',bank.hits),.61,.83,.16,.012,this.sfx,.27)
      this.play(bank.melee[1],.29,.74,-.1,.29,this.sfx,.17)
    }
    const sample=kind==='glass'?bank.breaks[0]:kind==='blade'?bank.melee[1]:
      kind==='hands'?this.choose('hit',bank.hits):this.choose('gun0',bank.shots[0])
    this.play(sample,kind==='report'?.49:.68,.88+this.r()*.08,0,0,this.sfx,.42)
  }
  click(){
    if(this.ctx)this.play(bank.keys[0],.49,.97+this.r()*.06,0,0,this.ui,0)
  }
  elimination(rapid){
    if(!this.ctx||this.sfx.gain._target===0)return
    this.play(bank.confirm[0]??=eliminationCue(),.45,[1,1.122,1.26,1.498][min(3,rapid-1)],0,.091,this.ui,0)
  }
  purchase(){
    if(!this.ctx||this.sfx.gain._target===0||this.ctx.currentTime<this.purchaseAt)return
    this.purchaseAt=this.ctx.currentTime+.14
    this.play(bank.inventory[2]??=inventoryCue(2),.77,1,0,0,this.ui,0)
  }
  levelUp(){
    if(!this.ctx||this.sfx.gain._target===0)return
    this.hoverAt=this.ctx.currentTime+.09
    this.play(bank.level[0]??=levelCue(),.25,1,0,.04,this.ui,0)
  }
  hoverBuff(rarity,slot){this.buffSound(rarity,slot,false)}
  selectBuff(rarity,slot){this.buffSound(rarity,slot,true)}
  buffSound(rarity,slot,select){
    if(!this.ctx||this.sfx.gain._target===0)return
    const now=this.ctx.currentTime
    if(now<this.buffLock)return
    if(select)this.buffLock=now+.285
    else{
      if(now<this.hoverAt+(slot===this.hoverSlot?.17:.064))return
      this.hoverAt=now;this.hoverSlot=slot
    }
    const rank=['epic','legendary','mythic'].includes(rarity)?2:['rare','uncommon'].includes(rarity)?1:0
    const clips=select?bank.select:bank.hover
    // Restoring an open draft can precede the first idle synthesis pass.
    const b=clips[rank]??=buffCue(rank,select)
    const rate=[.975,1,1.037][slot]??1
    this.play(b,select?.78:.34,rate,((slot??1)-1)*(select?.1:.24),0,this.ui,0)
    if(select&&rarity==='mythic')this.play(bank.mastery[0]??=masteryCue(),.42,1.26,0,.18,this.ui,0)
  }
  scene(level){
    const outside=level===0||level===2||level===4||level===6
    const room=level===0||level===4||level===6?0:level===2?1:2
    if(this.impulse!==+outside){
      this.impulse=+outside
      this.convolver.buffer=this.rooms[this.impulse]
    }
    this.bed=room
    if(this.room!==room&&bank.air[room]){
      const c=this.ctx
      this.room=room
      if(this.ambience)this.ambience.stop()
      const src=c.createBufferSource()
      src.buffer=bank.air[room];src.loop=true
      src.connect(this.air)
      src.start(0,this.r()*3)
      this.ambience=src
    }
    this.level=level
    tune(this.space.gain,[.414,.241,.37,.112,.183,.176,.58][level]??.25,this.ctx.currentTime,.16)
  }
  event(g,e,slow){
    const dx=e.x-g.hero.x,dz=e.z-g.hero.z
    const d=Math.hypot(dx,dz)
    const pan=max(-.94,min(.94,dx/8))
    const level=min(1.08,1.12/(1+.11*d)),rate=slow?.701:1
    const jitter=()=>.916+.152*this.r()
    const cue=(b,a,f=1,p=pan,t=0,echo=.29)=>this.play(b,a*level,f*rate,p,t,this.dry,echo)
    switch(e.type){
      case 'field':
        if(e.shape===12){cue(bank.keys[2],.36,e.broken?.56:1.36);if(e.broken)cue(bank.metal[3],.32,.74)}
        else if(e.shape===9&&e.mode===9){
          cue(bank.keys[3],.43,.85,pan);cue(bank.moves[1],.38,.66,pan,.27)
        }else if(e.shape===13&&e.mode===9){
          cue(bank.keys[2],.19,.79,pan,.035)
        }
        break
      case 'mage-cast':{
        if(!this.allow('mageCast',.052))break
        const m=max(0,min(9,e.mode|0))
        const takes=bank.mageCast[m]
        const clip=this.choose('mc'+m,takes)??(takes[0]=mageCastCue(m,0))
        const bias=e.side?.12:-.12
        cue(clip,e.hero?.66:.48,(.96+.08*this.r()),pan+bias,0,.38)
        this.intense=2.6
        break
      }
      case 'mage-impact':{
        if(!this.allow('mageImpact',.044))break
        const m=max(0,min(9,e.mode|0))
        const clip=bank.mageImpact[m]??=mageImpactCue(m)
        cue(clip,.58,.94+.12*this.r(),pan,0,.34)
        this.intense=2.4
        break
      }
      case 'force-blast':{
        if(!this.allow('forceBlast',.08))break
        const clip=this.choose('fb',bank.forceBlast)??(bank.forceBlast[0]=forceBlastCue(0))
        cue(clip,min(.98,.78+(e.power||1)*.08),.96+.08*this.r(),pan,0,.58)
        this.intense=2.85
        break
      }
      case 'low-energy':{
        if(!this.allow('lowEnergy',.24))break
        this.play(bank.lowEnergy[0]??=lowEnergyCue(),.42,.98+.04*this.r(),0,0,this.ui,0)
        break
      }
      case 'weaver-swing':{
        if(!this.allow('weaverSwing',.048))break
        const prof=meleeAcousticProfile(runGear[e.gun],e.kind)
        const bias=e.reverse?-.16:.16
        if(prof==='energy'){
          const clip=this.choose('eSw',bank.energySwing)??(bank.energySwing[0]=energySwingCue(0))
          cue(clip,.76,(e.reverse?1.08:.95)*jitter(),pan+bias,0,.32)
        }else if(prof==='heavy'){
          const clip=this.choose('hSw',bank.heavySwing)??(bank.heavySwing[0]=heavySwingCue(0))
          cue(clip,.78,.94*jitter(),pan+bias,0,.32)
        }else if(prof==='blunt'){
          const clip=this.choose('bSw',bank.bluntSwing)??(bank.bluntSwing[0]=bluntSwingCue(0))
          cue(clip,.62,1.02*jitter(),pan+bias,0,.24)
        }else{
          const clip=this.choose('sSw',bank.steelSwing)??(bank.steelSwing[0]=steelSwingCue(0))
          cue(clip,.74,(e.reverse?1.06:.96)*jitter(),pan+bias,0,.28)
        }
        this.intense=2.5
        break
      }
      case 'weaver-stab':{
        if(!this.allow('weaverStab',.055))break
        const prof=meleeAcousticProfile(runGear[e.gun],e.kind)
        if(prof==='energy'){
          const clip=this.choose('eSt',bank.energyStab)??(bank.energyStab[0]=energyStabCue(0))
          cue(clip,.82,1.02*jitter(),pan,0,.34)
        }else{
          const clip=this.choose('sSw',bank.steelSwing)??(bank.steelSwing[0]=steelSwingCue(0))
          cue(clip,.78,1.22*jitter(),pan,0,.30)
        }
        this.intense=2.6
        break
      }
      case 'weaver-cyclone':{
        if(!this.allow('weaverCyclone',.095))break
        const prof=meleeAcousticProfile(runGear[e.gun],e.kind)
        if(prof==='energy'){
          const clip=this.choose('eCy',bank.energyCyclone)??(bank.energyCyclone[0]=energyCycloneCue(0))
          cue(clip,.86,(.96+.07*this.r()),pan,0,.46)
        }else{
          const clip=this.choose('sSw',bank.steelSwing)??(bank.steelSwing[0]=steelSwingCue(0))
          cue(clip,.82,.92*jitter(),pan,0,.40)
          cue(this.choose('hSw',bank.heavySwing)??(bank.heavySwing[0]=heavySwingCue(0)),.66,1.12*jitter(),pan,.15,.40)
        }
        this.intense=2.85
        break
      }
      case 'weaver-dash':{
        if(!this.allow('weaverDash',.07))break
        const idx=this.r()<.5?0:1
        const clip=bank.weaverDash[idx]??=weaverDashCue(idx)
        cue(clip,min(.96,.78+(e.power||1)*.06),.97+.07*this.r(),pan,0,.52)
        this.intense=2.85
        break
      }
      case 'fire':{
        const gTime=g.time,weapon=arsenal[e.gun]||arsenal[0],slot=weapon.model
        const power=[.87,.67,1.04,.78,.72,1.17][slot]*min(1,sqrt(weapon.interval/.062))
        const bias=slot===4?(e.side?.171:-.171):0
        if(e.gun===107&&e.hero)cue(bank.keys[3],.31,.72,pan,.045)
        if(weapon.ion||e.ion){
          cue(this.choose('ion',bank.ion),e.hero?.42:.28,(weapon.ion?weapon.pitch:1)*(.966+.07*this.r()),pan,0,.32)
          this.intense=2.85
          break
        }
        cue(this.choose('gun'+slot,bank.shots[slot]),power*.75*(e.hero?.86:.65),
          weapon.pitch*(e.hero?1:.886)*(.964+.079*this.r()),pan+bias,0,.96)
        if(e.hero&&gTime>=this.nextShell){
          this.casings.push({at:gTime+.5,level,pan:pan-.13+.26*this.r()})
          this.nextShell=gTime+.085
        }
        this.intense=2.85
        break
      }
      case 'deflect':{
        const prof=meleeAcousticProfile(runGear[e.gun],e.kind)
        if(prof==='energy'){
          const clip=this.choose('eBl',bank.energyBlock)??(bank.energyBlock[0]=energyBlockCue(0))
          cue(clip,e.broken?.92:.78,e.broken?.68:(.96+.10*this.r()),pan,0,.36)
        }else if(prof==='blunt'){
          const clip=this.choose('bIm',bank.bluntImpact)??(bank.bluntImpact[0]=bluntImpactCue(0))
          cue(clip,e.broken?.86:.68,e.broken?.72:1.05*jitter(),pan,0,.28)
        }else{
          const clip=this.choose('sBl',bank.steelBlock)??(bank.steelBlock[0]=steelBlockCue(0))
          cue(clip,e.broken?.92:.76,e.broken?.66:(.95+.12*this.r()),pan,0,.36)
        }
        if(e.broken)cue(bank.metal[0],.44,.54,pan,.02,.32)
        break
      }
      case 'counter':{
        cue(bank.metal[0],.49,.8,pan,0,.42)
        cue(bank.melee[3]??=meleeCue(3),.63,.74,pan,.017,.28)
        break
      }
      case 'clash':{
        if(!e.crit&&!e.heavy)break
        if(e.crit&&this.allow('critHit',.055)){
          cue(bank.critAccent[0]??=critAccentCue(),.62,1.02*jitter(),pan,0,.26)
        }
        break
      }
      case 'katana':{
        const k=isKick(e.move)?7:e.kind||5
        const prof=k===7?'blunt':meleeAcousticProfile(runGear[e.gun],k)
        const speed=(isThrust(e.move)?1.18:e.move==='low'||e.move==='reverseSweep'?.88:e.move==='chop'?.86:1)*jitter()
        const weaverHandled=e.hero&&g.run&&g.stats?.role==='Weaver'&&!e.contact&&!e.ability
        if(!e.contact&&!e.ability&&!weaverHandled){
          if(prof==='energy'){
            const clip=isSpinAttack(e.move)?(this.choose('eCy',bank.energyCyclone)??(bank.energyCyclone[0]=energyCycloneCue(0))):
              isThrust(e.move)?(this.choose('eSt',bank.energyStab)??(bank.energyStab[0]=energyStabCue(0))):
              (this.choose('eSw',bank.energySwing)??(bank.energySwing[0]=energySwingCue(0)))
            cue(clip,.72,speed,pan,0,.28)
          }else if(prof==='heavy'){
            cue(this.choose('hSw',bank.heavySwing)??(bank.heavySwing[0]=heavySwingCue(0)),.72,speed,pan,0,.28)
          }else if(prof==='blunt'){
            cue(this.choose('bSw',bank.bluntSwing)??(bank.bluntSwing[0]=bluntSwingCue(0)),.54,speed,pan,0,.22)
          }else{
            cue(this.choose('sSw',bank.steelSwing)??(bank.steelSwing[0]=steelSwingCue(0)),.68,speed,pan,0,.26)
          }
        }
        if(e.hit){
          if(this.allow('meleeHit',.04)){
            const amp=e.finish?.94:.80
            if(prof==='energy'){
              cue(this.choose('eIm',bank.energyImpact)??(bank.energyImpact[0]=energyImpactCue(0)),amp,jitter(),pan,e.contact?0:.04,.40)
            }else if(prof==='heavy'){
              cue(this.choose('hIm',bank.heavyImpact)??(bank.heavyImpact[0]=heavyImpactCue(0)),amp*1.04,jitter(),pan,e.contact?0:.04,.44)
            }else if(prof==='blunt'){
              cue(this.choose('bIm',bank.bluntImpact)??(bank.bluntImpact[0]=bluntImpactCue(0)),amp*.92,jitter(),pan,e.contact?0:.04,.32)
            }else{
              cue(this.choose('sIm',bank.steelImpact)??(bank.steelImpact[0]=steelImpactCue(0)),amp,jitter(),pan,e.contact?0:.04,.38)
            }
          }
          if(e.finish){
            cue(bank.floors[1],.58,.7,pan,.051,.32)
            cue(bank.critAccent[0]??=critAccentCue(),.54,.92,pan,.01,.28)
          }
        }
        this.intense=2.2
        break
      }
      case 'modifier':{
        const now=this.ctx.currentTime
        if(e.link||now<this.nextCoating||this.voices>=43||this.sfx.gain._target===0)break
        const i=coatings.indexOf(e.kind)
        if(i<0)break
        const side=pan*.4+max(-1,min(1,((e.endX??e.x)-g.hero.x)/8))*.6
        cue(bank.coatings[i]??=coatingCue(i),[.37,.258,.285,.272][i],.966+.068*this.r(),side,.042,.27)
        this.nextCoating=now+.126
        break
      }
      case 'mastery':{
        const now=this.ctx.currentTime
        if(!e.mastered&&(!e.advanced||now<this.nextMastery)||this.sfx.gain._target===0)break
        this.play(bank.mastery[0]??=masteryCue(),.46,1,0,.156,this.ui,0)
        if(e.mastered)this.play(bank.mastery[0],.36,1.498,0,.32,this.ui,0)
        this.nextMastery=now+.68
        break
      }
      case 'trace':
        if(e.solid&&this.r()<.52){
          const dist=Math.hypot(e.tx-g.hero.x,e.tz-g.hero.z)
          cue(bank.metal[2],.115/(1+.11*dist),.83*jitter(),(e.tx-g.hero.x)/8,.027,.71)
        }
        break
      case 'bodyhit':
        cue(this.choose('hit',bank.hits),.37,jitter(),pan,.018,.18)
        break
      case 'hit':
        cue(this.choose('hit',bank.hits),e.hero?.91:.72,jitter(),pan,.015)
        if(e.hero)cue(bank.moves[2],.334,.54)
        break
      case 'damage-prop':{
        if(this.ctx.currentTime<this.nextCrack)break
        const k=e.kind??g.props[e.prop]?.kind
        const i=['window','glass','china','screen'].includes(k)?0:
          k==='car'||k==='metal'?1:k==='wood'||k==='plant'?2:3
        const deep=e.stage===2
        cue(bank.cracks[i],deep?.37:.28,jitter()*(deep?.82:1),pan,.018,.24)
        this.nextCrack=this.ctx.currentTime+.042
        break
      }
      case 'breakage':{
        const k=e.object.kind
        const idx=k==='car'?1:['window','glass','china'].includes(k)?0:['screen','metal'].includes(k)?3:2
        if(e.broken)cue(bank.breaks[idx],idx===1?1.06:e.object.solid||k==='window'?.6:.34,jitter(),pan,.009,.69)
        else if(e.first&&k==='car')cue(bank.breaks[0],.48,.85*jitter())
        break
      }
      case 'death':
        if(!e.hero&&this.voices<46&&this.sfx.gain._target!==0){
          const now=this.ctx.currentTime
          this.deathEnds=(this.deathEnds||[]).filter(t=>t>now)
          if(this.deathEnds.length<3){
            const v=this.reactions.take(now,e.heavy,slow)
            // ~2x louder enemy death vocals routed through dedicated soft-limited vocalBus
            // with smart concurrent voice ducking (max 3 simultaneous) to prevent horde clipping.
            if(v){
              const stackDuck=1/(1+.30*this.deathEnds.length)
              const vAmp=min(1.45,v.gain*level*enemyDeathGain*stackDuck)
              this.deathEnds.push(now+(v.delay||0)+.72)
              this.play(v.clip||this.choose('voice',bank.voices),vAmp,v.rate,pan,v.delay,this.vocalBus||this.dry,.28)
            }
          }
        }
        if(e.cuts?.length)cue(this.choose('hit',bank.hits),.33,.68*jitter(),pan,.089)
        cue(this.choose('death',bank.deaths),e.hero?.96:(e.heavy?.69:.56)*enemyDeathGain,jitter()*(e.heavy?.84:1),pan,.041,.56)
        if(e.hero)cue(bank.moves[2],.62,.49,0,.09,.66)
        this.drops.push({at:g.time+fallTime(e.style),pan,level,heavy:e.heavy})
        break
      case 'detonate':cue(bank.moves[1],e.secondary?.34:.73,e.secondary?.65:.47);if(!e.secondary)cue(bank.metal[0],.34,.37);break
      case 'spark':cue(bank.metal[0],.177,1.59*jitter());break
      case 'intercept':
      case 'conquest':
        for(let i=0;i<3;i++)cue(bank.keys[3],.45,(.53+.041*e.race)*(e.type==='conquest'?1+i*.35:1.5-i*.21),pan,.18*i)
        break
      case 'warning':cue(bank.keys[2],.43,.54+e.phase*.08);cue(bank.keys[2],.31,.83+e.phase*.08,pan,.16);break
      case 'discharge':if(!e.ability){cue(bank.moves[1],.65,.65);cue(bank.metal[0],.45,.59)}break
      case 'dash':
        if(g.story)cue(this.choose('slide',bank.slides),e.actor===g.hero.id?.285:.18,jitter(),pan,0,.34)
        else cue(bank.moves[0],.3,1.3*jitter())
        break
      case 'slash':cue(bank.moves[1],.57,1.26*jitter());break
      case 'reload':
        cue(bank.metal[1],.39,jitter(),-.14)
        cue(bank.metal[4],.197,.81*jitter(),-.22,.169)
        break
      case 'loaded':cue(bank.metal[3],.49,jitter(),.19);break
      case 'equip':cue(bank.metal[5],.38,jitter(),.19);break
      case 'acquire':cue(bank.keys[1],.32,.85);break
      case 'heal':cue(bank.keys[2],.32,.91);break
      case 'cash':{
        const now=this.ctx.currentTime
        if(now<(this.lastBill||0)+.105)break
        this.billNote=now-(this.lastBill||0)>.65?0:Math.min(4,this.billNote+1)
        this.lastBill=now
        const note=1.08*[1,1.125,1.26,1.5,1.68][this.billNote]
        this.play(bank.hover[0]??=buffCue(0,false),.216,note,.17,0,this.ui,0)
        break
      }
      case 'collect-stim':cue(bank.inventory[0]??=inventoryCue(0),.26,1,0,0,.13);break
      case 'collect-ammo':cue(bank.inventory[3]??=inventoryCue(3),.32,[1,1.05,.87,.944,.89,.79][e.family]??1,0,0,.14);break
      case 'stim':cue(bank.inventory[1]??=inventoryCue(1),.42,1,0,0,.19);break
      case 'purchase':this.purchase();break
      case 'clear':this.play(bank.keys[3],.42,1,0,.215,this.ui,.7);break
    }
  }
  film(state){
    if(!this.ctx)return
    if(state)this.laserHum(null)
    this.screening=state
    this.soundtrack?.set(state==='play'?'film':'pause')
    tune(this.music.gain,0,this.ctx.currentTime,.027)
  }
  laserHum(h){
    const c=this.ctx,now=c.currentTime
    const isEnergy=!!h&&!h.dead&&!h.civil&&meleeAcousticProfile(runGear[h.gun],h.bladeKind)==='energy'
    if(!isEnergy){
      if(this.hum){
        tune(this.hum.gain.gain,0,now,.032)
        this.hum.src.stop(now+.19)
        this.hum=null
      }
      return
    }
    if(!this.hum){
      const src=c.createBufferSource(),bus=gain(c,this.dry,0)
      src.buffer=this.laserSample??=laserLoop()
      src.loop=true;src.connect(bus);src.start()
      this.hum={src,gain:bus}
    }
    const swing=h.swing||0
    const dual=h.bladeKind===4
    const motion=max(h.deflect||0,h.guarding?.25:0,swing?sin(Math.PI*swing)**2:0)
    const intensity=Math.round(20*motion)/20
    tune(this.hum.gain.gain,(dual?.066:.052)+.11*intensity,now,.029)
    tune(this.hum.src.playbackRate,(dual?1.06:1)+.52*intensity,now,.038)
  }
  update(g,dt,playing,volume=1,music=1,sfx=1){
    if(!this.ctx)return
    music*=g?.mods?.includes(6)?0:.625 // 25% above the previous half-gain mix on both music buses.
    const now=this.ctx.currentTime
    tune(this.output.gain,volume*.898,now,.018)
    if(this.sfx.gain._target===undefined)this.sfx.gain.value=sfx
    tune(this.sfx.gain,sfx,now,.018)
    tune(this.storyMusic.gain,music*.54,now,.06)
    if(this.screening)return
    const running=!!(g&&playing)
    this.laserHum(running&&!g.finish&&!document.hidden?g.hero:null)
    const defeated=g?.finish==='down'
    const menu=!running&&g?.hero.title&&!document.hidden
    const base=(g?.story?.hub&&running||g?.story?.dialogue)&&!document.hidden
    const intermission=!running&&(!!g?.run?.offers||!!g?.story?.dialogue)&&!document.hidden
    this.soundtrack?.set(defeated?(document.hidden?'pause':'afterhours'):base?'base':running||intermission?'game':menu?'menu':'pause')
    if(base||defeated){
      tune(this.music.gain,0,now,.027)
      tune(this.musicFilter.frequency,520,now,.18)
    }else if(!running){
      // Behind the club door the bass carries, but hats and leads fall away.
      tune(this.musicFilter.frequency,intermission?330:menu?215:520,now,.095)
      tune(this.music.gain,intermission?music*.37:menu?music*.41:0,now,intermission?.135:menu?.42:.027)
    }
    tune(this.air.gain,running?(g.level===0?.126:g.level===6?.101:g.level===4?.082:.088):0,now,.32)
    tune(this.effects.gain,running?1:.05,now,.08)
    const cutoff=running&&g.slow?875:min(15300,this.ctx.sampleRate*.465)
    tune(this.filter.frequency,cutoff,now,.084)
    tune(this.airFilter.frequency,cutoff,now,.084)
    if(!running)return
    if(this.world!==g||this.level!==g.level){
      this.world=g;this.drops.length=0;this.casings.length=0;this.step=0
      this.nextShell=0;this.nextCrack=0
      this.nextCoating=0;this.nextMastery=0;this.catNext={}
      this.intense=0;this.focus=false
      this.scene(g.level)
    }
    // The long rain and pad beds may still be rendering on slow devices.
    // Start shorter cues immediately and fade in the bed when available.
    if(this.room!==this.bed&&bank.air[this.bed])this.scene(g.level)
    if(g.slow!==this.focus){
      this.play(bank.moves[2],.319,g.slow?.768:1.44,0,0,this.dry,.91)
      this.focus=g.slow
    }
    for(const e of g.events){
      if(e.type==='hit'||e.type==='death'||e.type==='slash')this.intense=2.85
      this.event(g,e,g.slow)
    }
    if(!base&&!defeated){
      const fighting=this.intense>0||g.foes?.some(p=>!p.dead&&p.tell>0)
      tune(this.musicFilter.frequency,fighting?min(16000,this.ctx.sampleRate*.46):520,now,fighting?.07:.45)
      tune(this.music.gain,music*(g.level===5?.87:.76)*(fighting?1:.39)*(g.slow?.65:1),now,fighting?.09:.52)
    }
    while(this.casings.length&&this.casings[0].at<=g.time){
      const o=this.casings.shift()
      this.play(this.choose('shell',bank.casings),.112*o.level,g.slow?.79:1,o.pan,0,this.dry,.23)
    }
    // Landings use the actual simulation clock. Releasing focus midway
    // through a fall still leaves picture and body impact in sync.
    for(let i=this.drops.length-1;i>=0;i--){
      const o=this.drops[i]
      if(o.at>g.time)continue
      this.drops.splice(i,1)
      const f=(g.slow?.748:1)*(.927+this.r()*.125)
      this.play(this.choose('fall',bank.floors),o.level*(o.heavy?.5:.37),f,o.pan,0,this.dry,.61)
      this.play(bank.metal[2],o.level*.099,f*.77,o.pan,.064,this.dry,.71)
    }
    const h=g.hero
    if(!g.story?.ride&&!h.dead&&!h.dash){
      const speed=Math.hypot(h.vx,h.vz)
      this.step+=min(.064,dt)*cadence(speed,h.sprinting)*(g.slow?.71:1)
      if(this.step>=1){
        this.step%=1
        let floor=0
        if(g.level===3){
          floor=g.map?.floors.some(f=>f.y>.005&&f.wet<.029&&abs(h.x-f.x)<f.w/2&&abs(h.z-f.z)<f.d/2)?1:3
        }else if(g.level===0||g.level===4||g.level===6){
          if(g.map?.pools.some(p=>{
            const dx=h.x-p.x,dz=h.z-p.z,s=sin(p.yaw),c=cos(p.yaw)
            return ((dx*c-dz*s)/p.rx)**2+((dz*c+dx*s)/p.rz)**2<1
          }))floor=2
          else if(this.r()<(g.level===0?.59:.27))floor=2
        }else if(g.level===1||g.level===2)floor=3
        const loud=min(1,speed/5.6)
        const amp=(.109+.07*loud+(h.sprinting?.026:0))*(floor===1?.526:floor===2?.81:1)
        const rate=(g.slow?.684:1)*(.91+.06*loud+this.r()*.161)
        this.play(this.choose('step',bank.feet[floor]),amp,rate,this.r()*.22-.11,0,this.dry,floor===1?.19:.66)
      }
    }
    this.intense=max(0,this.intense-dt)
  }
}
