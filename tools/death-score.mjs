// Afterhours. Run from project root with ffmpeg on PATH, or set FFMPEG.
// Twelve bars. The last guitar harmonic rings through the return to G minor.
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const {sin,cos,exp,sqrt,tanh,PI,max,min}=Math
const rate=48000,beat=.9,total=48*beat,N=Math.round(rate*total)
const tau=2*PI,hz=n=>440*2**((n-69)/12)
const channel=()=>new Float32Array(N)
const left=channel(),right=channel(),room=channel(),tape=channel()
let seed=2957
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const noise=()=>2*random()-1
const fade=(x,t)=>min(1,max(0,x/t))
function play(at,length,gain,pan,send,echo,tone){
  const start=Math.round(at*rate)+N,count=Math.round(rate*length)
  const L=sqrt(.5-.5*pan),R=sqrt(.5+.5*pan)
  for(let i=0;i<count;i++){
    const j=(start+i)%N
    const f=gain*tone(i/rate)*min(1,i/70,(count-i)/360)
    left[j]+=L*f;right[j]+=R*f
    room[j]+=send*f;tape[j]+=echo*f
  }
}
function rhodes(t,n,gain,pan,life=1.31){
  const w=tau*hz(n),phase=tau*random()
  let thud=0
  play(t,life*4.5,gain,pan,.48,.037,x=>{
    const y=w*x+.045*sin(13.2*x+phase)+.07*sin(5.8*x)
    const bite=exp(-x*3.61)
    thud+=.124*(noise()-thud)
    const reed=sin(y+(.081+.53*bite)*sin(y*2.0014))+.38*sin(y*.999)
    const tine=.18*sin(y*2.003)+.064*sin(y*5.028)
    return fade(x,.011)*(.94+.06*cos(22*x))*
      (reed*exp(-x/life)+tine*bite+exp(-36*x)*(.19*thud+.079*sin(y*7.23)))
  })
}
function guitar(t,n,hold,level,scoop=0){
  const w=tau*hz(n),p=random()*tau
  let phase=0,lo=0,hi=0
  const duration=hold*beat+.61
  play(t*beat+.041,duration,.175*level,.105,.55,.6,x=>{
    const vibrato=.00273*sin(x*30.4+p)*fade(x,.51)
    phase+=w/rate*(1+vibrato+.0033*exp(-x*36)-scoop*exp(-x*20))
    const y=phase+.014*sin(x*16)
    const f=exp(-1.27*x),ring=sin(y)+.285*sin(y*1.0019)
    const string=ring+f*(.54*sin(2.001*y)+.22*sin(3.004*y)+.094*sin(4.01*y))
    lo+=.194*(noise()-lo);hi+=.034*(lo-hi)
    const finger=(lo-hi)*.41+.067*sin(6.042*y)+.037*sin(9.073*y)
    const release=fade(duration-x,.61)**2
    return release*fade(x,.006)*(tanh(string*1.04)*exp(-x*.985)+finger*exp(-x*34))
  })
}
function bass(t,n,dur,v){
  const w=tau*hz(n)
  play(t,dur,v,0,.076,0,x=>{
    const y=w*x+.19*(1-exp(-26*x))
    return fade(x,.061)*fade(dur-x,min(.64,dur*.38))**2*exp(-.32*x)*
      (sin(y)+.38*sin(y*2+.16)+.21*exp(-3*x)*sin(y*3))
  })
}
function veil(t,n,dur,v){
  for(const side of [-1,1]){
    const w=tau*hz(n)*(1+side*.0029),p=random()*tau
    play(t,dur,v,side*.81,.48,0,x=>{
      const y=w*x+p+.18*sin(x*4.4+p)+.43*sin(x*.649)
      return fade(x,1.32)**1.5*fade(dur-x,1.78)**2*(.78+.22*cos(x*2.41+p))*
        (sin(y)+.29*sin(2*y)+.13*sin(3*y+.1)+.056*sin(5*y))
    })
  }
}
function brush(t,dur,v,pan,rise,cut){
  let m=0,b=0
  play(t,dur,v,pan,.36,0,x=>{
    m+=cut*(noise()-m);b+=cut*.22*(m-b)
    return (m-b)*fade(x,rise)*fade(dur-x,dur-rise)**2
  })
}
// Sparse open voicings leave the minor ninth to the lead. The electric
// piano takes the reply when the guitar rests at the end of each phrase.
const changes=[
  [31,50,53,58,62],[39,46,50,55,58],[36,46,51,55,62],[38,48,55,57,64],
  [34,48,53,57,62],[33,48,53,55,60],[32,48,51,55,58],[31,47,53,56,62],
  [36,46,51,55,62],[34,50,53,57,62],[33,48,51,55,62],[38,48,54,57,63]
]
for(const [i,[root,...upper]] of changes.entries()){
  const t=i*4*beat
  bass(t,root,3.57,.143)
  upper.forEach((n,j)=>{
    rhodes(t+.019*j+random()*.014,n,[.038,.051,.049,.056][j],-.32+j*.079,1.12+random()*.27)
    veil(t-.71+j*.051,n,5.6,j===3?.014:.022)
  })
  if(i===3){
    rhodes(t+1.818,54,.058,-.22)
    rhodes(t+1.867,63,.071,-.03)
  }else{
    rhodes(t+1.796,upper[0],.032,-.39,.74)
    rhodes(t+1.839,upper[2],.043,-.17,.81)
  }
  if(i%4===3)brush(t+1.47,3.62,.031,-.51,2.18,.18)
  if(i>=4&&i<10){
    for(const pulse of [0,2.54]){
      play(t+pulse*beat,.71,pulse?.051:.074,0,.031,0,
        x=>sin(tau*(43*x+1.14*(1-exp(-35*x))))*exp(-8.42*x))
    }
    brush(t+1.822,.612,.047,.28,.056,.53)
    for(const k of [.56,1.54,2.57,3.57])brush(t+k*beat,.19,.017,-.32,.027,.82)
  }
}
for(const note of [
  [.03,70,.66,.96,.057],[.75,69,1.44,1.03],[2.55,65,.8,.79],[3.53,62,1.7,.87],
  [6.52,67,1,.8,.083],[7.6,65,.39,.6],[8,63,1.52,.88],[10,62,1.82,.89],
  [13.49,60,.77,.67],[14.47,57,1.45,.72],
  [16,70,.67,1,.077],[16.73,69,1.23,.93],[18.54,72,.7,.79],[19.56,74,1.61,.86,.092],
  [22.55,72,.86,.83],[23.57,67,.37,.59],[24,70,1.87,.91,.058],
  [26.57,68,.94,.73],[27.57,67,1.68,.88],[30.54,65,.64,.71],[31.57,62,.32,.53],
  [32,63,1.44,.94],[33.56,67,.79,.78],[34.53,70,1.04,.73],[35.59,69,1.57,.88],
  [38.51,65,1.24,.78],[40.01,63,1.08,.84,.063],[41.56,60,1.74,.78],
  [44.03,62,2.92,.82,.098]
])guitar(...note)
for(const [t,n,v] of [
  [5.49,74,.041],[6,70,.054],[11.57,67,.039],[12,64,.052],[15.58,66,.041],
  [21.56,69,.045],[25.49,75,.036],[29.55,71,.048],[37.57,74,.045],[42.58,67,.04],
  [43.51,63,.051],[45.53,69,.043],[46.47,66,.056],[47.53,62,.039]
])rhodes(t*beat,n,v,-.51,1.08)

// Traffic beyond the glass. Stereo air with a handful of distant passes.
for(const side of [-1,1]){
  let low=0,mid=0
  play(0,total,.019,side,.124,0,x=>{
    const n=noise()
    low+=.048*(n-low);mid+=.35*(n-mid)
    return (.81+.19*cos(tau*x*5/total))*(.19*mid+.91*low+.029*n)
  })
  for(const t of [-2.2,11.6,25.5,34])brush(t+random()*1.35,7.6,.054,side*.78,3.67,.019)
}
// Ping-pong echo is computed cyclically, including previous-loop notes.
for(let i=1;i<=4;i++){
  const delay=Math.round(i*beat*.75*rate),gain=.46**i
  let memory=0
  for(let j=-512;j<N;j++){
    memory+=.24*(tape[(j-delay+N)%N]-memory)
    if(j<0)continue
    const v=memory*gain
    left[j]+=v*(i%2?.96:.25);right[j]+=v*(i%2?.25:.96)
    room[j]+=.46*v
  }
}
// A damped, diffused room. Run once to seed the tails across beat one.
const lines=[2273,3613,4993,6571].map(n=>new Float32Array(n))
const value=new Float64Array(4)
for(let i=0;i<2*N;i++){
  for(let k=0;k<4;k++){
    const line=lines[k]
    value[k]+=.31*(line[i%line.length]-value[k])
  }
  const [a,b,c,d]=value,q=.398,src=room[i%N]*.38
  lines[0][i%2273]=src+q*(a+b+c+d)
  lines[1][i%3613]=-src+q*(a-b+c-d)
  lines[2][i%4993]=src+q*(a+b-c-d)
  lines[3][i%6571]=src+q*(a-b-c+d)
  if(i>=N){left[i-N]+=.64*(a+c-.37*b);right[i-N]+=.64*(b+d+.41*c)}
}
const master=new Float32Array(N*2)
let square=0
for(let j=0;j<N;j++)square+=left[j]**2+right[j]**2
const gain=.141/sqrt(square/(N*2))
for(let j=0;j<N;j++){
  master[2*j]=.82*tanh(left[j]*gain/.82)
  master[2*j+1]=.82*tanh(right[j]*gain/.82)
}
mkdirSync('public/score',{recursive:true})
execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0',
  '-codec:a','libmp3lame','-b:a','192k','-metadata','title=Afterhours','-metadata','album=Night Debt — Original Score',
  'public/score/afterhours.mp3'],{input:Buffer.from(master.buffer)})
