// Original story cues for Night Debt. Offline only. Run node tools/score.mjs
// with ffmpeg on PATH (or FFMPEG set) to rebuild the two stereo masters.
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const R=44100,tau=2*Math.PI,{sin,exp,min,max,tanh,sqrt}=Math
const hz=n=>440*2**((n-69)/12)
const gm=[43,50,53,58,62,69],eb=[39,46,53,55,62,67],cm=[36,43,51,58,62,67]
const bb=[34,41,50,57,60,65],d=[38,45,48,55,57,65],fs=[38,45,48,54,57,63]
const f=[41,48,55,57,60,67],ab=[32,44,51,55,60,67]
function score(name,title,seconds,arrange,loop=false){
  let seed=1739
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const len=Math.round(R*seconds),channel=()=>new Float32Array(len)
  const l=channel(),r=channel(),send=channel()
  // Print dry voices and a separate room send. Notes can cross the loop splice.
  function voice(time,dur,amp,pan,room,fn){
    const start=Math.round(time*R),n=Math.ceil(dur*R)
    const a=amp*sqrt(.5-.5*pan),b=amp*sqrt(.5+.5*pan)
    for(let i=0;i<n;i++){
      const j=loop?(start+i+len)%len:start+i
      if(j>=len)break
      if(j<0)continue
      const x=fn(i/R)*min(1,i/60,(n-i)/230)
      l[j]+=a*x;r[j]+=b*x;send[j]+=x*amp*room
    }
  }
  function bed(t,n,dur,v,pan){
    // Detuned reeds. Slow bow, shared pitch drift and an opening filter.
    for(let k=-1;k<=1;k++){
      const w=tau*hz(n)*(1+k*.0031),a=rand()*tau,b=rand()*tau
      voice(t+rand()*.076,dur,v*(k?.49:.78),k?k*.75:pan,.51,x=>{
        const y=w*x+a+.135*sin(2.27*x+b)+.32*sin(x*1.19+b)
        const bloom=.5-.5*Math.cos(x*3.8/dur)
        const color=.7+.3*sin(b+x*1.55)
        const wave=sin(y)+(.21+.1*bloom)*sin(y*2+.22)+.128*sin(y*3)+.07*bloom*sin(y*5)
        return wave*color*min(1,x/1.1)**1.4*min(1,(dur-x)/2.34)**2
      })
    }
  }
  function wash(t,ch,dur,v=1){
    ch.slice(1).forEach((n,i)=>bed(t+i*.04,n,dur+.19*i,v*[.089,.07,.085,.062,.046][i],(i%2?1:-1)*.38))
  }
  function bass(t,n,dur,v){
    const w=tau*hz(n<39?n:n-12)
    voice(t,dur,v,0,.07,x=>{
      const p=w*x+.13*sin(1.3*x)
      const env=min(1,x/.083)*min(1,(dur-x)/min(dur*.42,.95))**2
      return env*(sin(p)+.37*sin(2*p)+.14*sin(3*p)*exp(-1.3*x)+.06*sin(4*p))
    })
  }
  function key(t,n,v,pan=0,life=1.16){
    const w=tau*hz(n),shade=rand()*.22+.8
    let noise=0
    voice(t,life*5,v,pan,.72,x=>{
      const p=w*x+.067*sin(11*x)+.023*sin(21*x)
      noise+=(rand()-.5-noise)*.24
      const hammer=exp(-x*14)*(.15*sin(p*5.034)+.12*sin(p*7.11)+noise*.38)
      const tone=sin(p+.32*exp(-x*2.4)*sin(p*2.001))+.34*sin(p*1.0018)+
        shade*(.23*sin(p*2.004)+.15*sin(p*3.006))*exp(-x*1.54)
      return min(1,x/.009)*(tone*exp(-x/life)+hammer)*(.94+.06*sin(24*x))
    })
  }
  function lead(t,n,v,pan,life=1.6){
    key(t,n,v,pan,life)
    key(t+.016,n,v*.26,-pan,life*1.5)
    key(t+.561,n,v*.18,-.61,life*.72)
    key(t+1.122,n,v*.074,.69,life*.62)
  }
  function pulse(t,n,v,life=.19){
    const w=tau*hz(n),p=rand()-.5
    voice(t,life*6,v,p*.6,.29,x=>{
      const a=w*x+.22*sin(19*x),f=exp(-x/life)
      return f*min(1,x/.013)*(sin(a)+.5*sin(2*a)+f*(.25*sin(3*a)+.16*sin(4*a)+.087*sin(7*a)))
    })
  }
  function kick(t,v){
    voice(t,.77,v,0,.03,x=>sin(tau*(46*x+1.68*(1-exp(-42*x))))*exp(-8*x))
  }
  function hush(t,dur,amp,pan,attack,coef){
    let lo=0,hi=0
    voice(t,dur,amp,pan,.52,x=>{
      const r=rand()-.5
      lo+=coef*(r-lo);hi+=coef*.28*(lo-hi)
      return (lo-hi)*min(1,x/attack)*min(1,(dur-x)/(dur-attack))**2
    })
  }
  arrange({wash,bass,key,lead,pulse,kick,hush,rand})

  // Four diffuse delay lines with a lossless mixing matrix and damped returns.
  // Warm the feedback through the full piece before printing a cyclic master.
  const delays=[3167,4211,5651,6397].map(n=>new Float32Array(n))
  const vals=new Float64Array(4)
  for(let pass=loop?-1:0;pass<=0;pass++){
    for(let j=0;j<len;j++){
      const i=(pass+1)*len+j
      for(let k=0;k<4;k++){
        const a=delays[k]
        vals[k]+=.36*(a[i%a.length]-vals[k])
      }
      const [a,b,c,d]=vals
      const h=.419,src=send[j]*.45
      delays[0][i%3167]=src+(a+b+c+d)*h
      delays[1][i%4211]=src+(a-b+c-d)*h
      delays[2][i%5651]=-src+(a+b-c-d)*h
      delays[3][i%6397]=src+(a-b-c+d)*h
      if(pass===0){l[j]+=.66*(a+c-.36*d);r[j]+=.66*(b+d-.36*c)}
    }
  }
  const samples=new Float32Array(len*2)
  let sum=0
  for(let j=0;j<len;j++)sum+=l[j]*l[j]+r[j]*r[j]
  const gain=(loop?.144:.132)/sqrt(sum/(len*2))
  for(let j=0;j<len;j++){
    const fade=loop?1:min(1,j/(R*.62),(len-j)/(R*1.73))
    samples[2*j]=fade*.91*tanh(l[j]*gain/.91)
    samples[2*j+1]=fade*.91*tanh(r[j]*gain/.91)
  }
  execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-f','f32le','-ar',String(R),'-ac','2','-i','pipe:0',
    '-codec:a','libmp3lame','-b:a','160k','-metadata','title='+title,'-metadata','album=Night Debt — Original Score',
    'public/score/'+name+'.mp3'],{input:Buffer.from(samples.buffer)})
}
mkdirSync('public/score',{recursive:true})

// Spin Cycle. Thirty-two bars at 80 BPM, returning to the downbeat in G minor.
score('spin-cycle','Last Wash',96,({wash,bass,key,lead,pulse,kick,hush,rand})=>{
  const changes=[gm,eb,cm,d,gm,f,eb,cm,bb,f,cm,eb,gm,ab,eb,fs]
  changes.forEach((ch,i)=>{
    const t=i*6
    wash(t-.53,ch,8.36,i===12?.52:.88)
    bass(t,ch[0],5.85,i===12?.107:.169)
    const pan=i%2?.32:-.32
    for(let j=1;j<=3;j++)key(t+.045*j,ch[j],.058+rand()*.028,pan,1.41)
    if(i%4!==3){
      key(t+3.37,ch[2]+12,.051,-pan)
      key(t+3.415,ch[1],.059,pan)
    }
    if(i>=2&&i<12||i===14){
      for(let q=0;q<2;q++){
        const u=t+q*3
        kick(u,.109)
        if(i%4===2||q)kick(u+1.129,.066)
        hush(u+1.498,.54,.073,.09,.035,.47)
        for(const k of [1,3,5,7])hush(u+k*.375+rand()*.022,.17,.022+rand()*.014,rand()-.5,.013,.85)
      }
    }
    if(i>=4&&i<12){
      const seq=[0,1,2,1,3,1,2,4]
      seq.forEach((index,j)=>{
        if(j===6&&i%2)return
        pulse(t+j*.75+(j%2?.012:0),ch[index],j%4?.036:.053,.25)
      })
    }
    if(i%4===3)hush(t+3.52,4,.074,-.31,2.52,.14)
  })
  // Short calls with space for the radio operator to answer.
  const phrases=[
    [1.51,74],[2.257,69],[3,67],[7.14,65],[7.52,67],[10.51,62],
    [15.01,63],[16.12,67],[16.5,70],[18.75,69],[20.25,65],
    [25.5,74],[26.25,69],[27.02,67],[31.49,72],[33,69],[34.12,65],
    [39.37,67],[40.5,62],[43.49,63],[46.5,60],
    [48.76,65],[49.88,69],[50.25,70],[52.5,74],[55.5,72],[57.37,69],
    [60.76,67],[61.51,70],[63,75],[67.13,74],[67.5,70],[69.76,67],
    [75,62],[76.5,57],[77.24,55],[82.12,60],[84.76,62],[87.01,58],
    [90,57],[91.12,60],[93.01,66]
  ]
  phrases.forEach(([t,n],j)=>lead(t,n,(.067+rand()*.032)*(n>=72?.79:1),.23*sin(j*.56),1.33))
},true)

// The crossing. The pulse first appears as the headlights sweep into frame.
// Drop to silence just before Rowan runs, then answer the cassette at the door.
score('crossing','The Last Crossing',63.6,({wash,bass,key,lead,pulse,kick,hush})=>{
  for(const [t,ch,dur,level] of [
    [0,gm,9,.82],[6.46,eb,8.2,.81],[12.38,cm,9,.84],[18.82,d,8.5,.54],
    [25.46,ab,6.5,.83],[29.68,gm,6.53,.91],[34.21,fs,4.85,1.06],
    [39.54,gm,4.65,.91],[42.12,eb,4.42,.93],[44.62,cm,4.35,.88],[47.01,d,4.64,.89],
    [49.67,eb,8.23,.75],[55.76,cm,4.36,.73],[58.06,gm,6.57,.91]
  ]){
    wash(t,ch,dur,level)
    bass(t+.1,ch[0],dur-1.57,level*.16)
  }
  for(const [t,n] of [[2.32,74],[3.51,69],[4.75,67],[8.11,65],[9.47,67],[13.06,62],
    [14.85,63],[17.22,60],[21.8,57],[25.83,60],[27.64,63],[30.22,62],[35.1,60],
    [36.52,57],[50.12,74],[51.41,69],[52.56,67],[55.76,62],[56.99,63],[58.52,67]]){
    lead(t,n,.087,n%2?.21:-.21,1.49)
  }
  hush(9.7,4.72,.062,.4,2.71,.21)
  hush(26.7,5.31,.12,-.28,3.1,.097)
  hush(34.22,4.64,.108,.36,3.79,.18)
  for(let i=0;i<13;i++)pulse(29.81+i*.625,[43,50,55,50][i%4],.058,.237)
  for(let i=0;i<32;i++){
    const t=39.72+i*.3125,ch=[gm,eb,cm,d][i>>3]
    if(i%4===0)kick(t,.128)
    pulse(t,ch[[0,1,2,1,0,1,3,2][i%8]],i%4?.074:.143,.168)
    if(i%8===0)key(t+.031,ch[3]+12,.081,.31,.68)
  }
  hush(47.43,4.59,.123,-.38,2.39,.19)
})
