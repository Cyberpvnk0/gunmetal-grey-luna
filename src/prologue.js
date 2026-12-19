import {towerFront} from './hale-tower.js'
import {Builder} from './build.js'
import {kit,R,IRON,STEEL,BLACK,sides} from './venues-kit.js'
import {Game,distance,angle} from './game.js'
import {setStoryLevel} from './story-difficulty.js'

const ice=0x7df8ff,ruby=0xff204b,amber=0xffa745,blue=0x173854,night=0x111629
const door=-3.99
const opening={time:'23:48',name:'Seeds of Vengeance',
 brief:'Those two from the pier are still on you. Keep them outside until it’s safe to go in.'}

function lobby(m){
 const {b,sign,lamp,glow,trim}=kit(m,0,door)
 const gold=0xffd498
 towerFront({box:b,sign:(text,x,y,z,w,h)=>sign(text,x,y,z,w,h,gold,null,0,0),
   pane:(x,build)=>Math.abs(x)<11?m.fragile('window',build):build()},false)
 b(0,3.59,.575,10.42,.041,1.67,0x0d1826)
 trim(0,3.62,.575,10.24,1.48,.024,gold,.97)
 sign('HALE   INTERNATIONAL',0,3.64,.55,7.13,.81,gold)
 b(0,.04,.73,2.41,.056,1.19,0x162233)
 trim(0,.074,.73,2.28,1.05,.02,gold)
 for(const side of sides){
   lamp(side*2.12,2.44,.83,gold,5,.94)
   glow(side*2.76,2.13,.61,gold,1.11,.22)
   lamp(side*8.11,3,.84,ice,5,.72)
 }
}

function corner(m,side){
 const {b,c,shade}=kit(m)
 // Traffic barricades separate the two lanes outside the tower from play.
 const u=side*11.92
 m.block(u,1.41,.42,10.68)
 for(let i=-2;i<=3;i++){
   const v=i*1.71+.37
   b(u,.18,v,.56,.36,1.597,IRON)
   b(u,.65,v,.279,.63,1.549,0xa9a0a5)
   for(let j=-1;j<=1;j++)b(u,.966,v+j*.49,.281,.026,.231,amber,1)
   b(u,.755,v,.289,.139,1.55,0xe65332)
   shade(u,v,.53,1.076)
 }
}

function hydrant(m,x,z){
 const {b,c,o,shade}=kit(m)
 c(x,.39,z,.166,.78,0xcb282c)
 for(const y of [.126,.21,.69])c(x,y,z,.196,.066,y>.65?0xee533d:IRON)
 o(x,.795,z,.17,.104,.17,0xec4335)
 c(x,.902,z,.044,.094,STEEL)
 c(x,.47,z,.107,.55,0xdd3c37,0,8,.107,0,R)
 for(const s of sides)b(x+s*.283,.47,z,.083,.127,.128,STEEL)
 shade(x,z,.54,.34)
 m.block(x,z,.43,.37)
}

function sidewalk(m){
 const {b,c,lamp,line,glow,sign,shade,roll}=kit(m)
 m.floor(0,4,54,23,0x253046,.64,1)
 m.floor(0,-1.073,54,5.8,0x546178,.38,3,.011)
 m.floor(0,10.54,54,2.33,0x3c4652,.23,3,.01)
 m.puddle(-4.21,-2,1.68,.46,.02,.37)
 m.puddle(3.72,-.59,1.8,.56,.02,-.276)
 m.puddle(.63,2.562,3.5,.54,.019,-.25)
 m.puddle(-7.21,3.57,2.93,1.116,.019,.29)
 m.puddle(6.51,6.721,1.54,.99,.019,.54)
 for(let j=-22;j<=22;j++)b(j,.024,1.783,.976,.047,.191,j%3?STEEL:0xcd882b)
 for(const z of [2.25,6.51,6.77])b(0,.013,z,48,.021,.081,z>5?0xe6ac43:0xb9b3b0)
 for(let i=-5;i<=5;i++)b(i*4.35,.012,4.41,2.212,.021,.086,0xb3b6ba)
 for(let i=-5;i<=5;i++)b(8.9,.017,5.536+i*.66,2.421,.027,.312,0xabb3c2)
 for(const x of [-8.87,-2.55,4.78]){
   b(x,.031,2.066,1.04,.038,.326,BLACK)
   for(let j=-6;j<=6;j++)b(x+j*.076,.063,2.066,.041,.02,.298,IRON)
 }
 for(const x of [-6.636,2.946]){
   c(x,.026,4.21,.482,.052,IRON,0,21)
   c(x,.056,4.21,.411,.011,BLACK,0,21)
   for(let j=-3;j<=3;j++)b(x,.068,4.21+j*.084,.46,.01,.023,IRON)
 }
 for(const x of [-13,6.17,15.84]){
   c(x,2.43,1.56,.071,4.86,IRON)
   c(x,.38,1.56,.154,.78,STEEL)
   line(x,4.65,1.56,x,5.16,3.45,.061,IRON)
   b(x,5.08,3.34,.42,.097,.85,IRON)
   b(x,4.99,3.34,.329,.074,.72,amber,2)
   lamp(x,4.41,3.45,amber,6.32,1.46)
   glow(x,4.92,3.34,amber,1.6,.57)
   m.block(x,1.56,.36,.36)
 }
 for(const x of [-15,0,15]){
   c(x,.51,1.67,.099,1.03,IRON)
   c(x,.51,1.67,.104,.077,ice,.51)
   c(x,.81,1.67,.101,.05,amber,.62)
   m.block(x,1.67,.26,.26)
 }
 hydrant(m,9.11,1.575)
 hydrant(m,-10.015,1.575)
 for(let j=0;j<98;j++){
   const x=m.rand()*23-11.5,z=j%3?1.619+m.rand()*.74:door+.78*m.rand()
   if(Math.abs(x)<1.1)continue
   const k=.064+m.rand()*.18,a=m.rand()*Math.PI,paper=roll([0x716269,0xb68a54,0xa2a6ae,0x3e4957])
   b(x,.046,z,k,.018,k*.59,paper,0,a)
   if(j%4===0)b(x,.061,z,k*.59,.017,k*.069,IRON,0,a)
 }
 // Low roadwork lights keep the bottom edge readable from the sidewalk.
 m.block(0,7.14,26,.56)
 for(let i=-4;i<=4;i++){
   const x=2.73*i
   b(x,.516,7.15,2.604,.291,.18,0xd43426)
   for(const side of sides){
     const a=x+side*1.051
     b(a,.39,7.15,.071,.78,.12,STEEL)
     b(a,.066,7.15,.31,.133,.67,BLACK)
     for(let j=0;j<3;j++)b(a-side*j*.369,.515,7.15,.183,.3,.195,0xffecd1,0,0,0,-.53)
   }
   c(x,.805,7.15,.093,.256,amber,1.81)
   glow(x,.812,7.15,amber,.76,.64)
   if(i%2===0)lamp(x,.82,7.15,ruby,3.61,.91)
   shade(x,7.15,1.75,.43)
 }
 sign('PARK   AVE',-4.732,.021,3.435,2.713,.61,0xa9a398)
}

export function prologueGame(s,settings){
 const m=new Builder(0)
 m.bounds(24,16,-.075,-2.62,0,door+.54)
 m.venueName='Hale International'
 m.block(0,door-2,26,4.35)
 lobby(m)
 for(const side of sides)corner(m,side)
 sidewalk(m)
 m.enemy(-6.46,-.2)
 m.enemy(-8.45,.78)
 const g=new Game(m,{guns:[0],equipped:0,score:s.score,blood:settings.blood})
 const target=Object.assign(g.map.exit,{label:'Enter Hale International',action:'use'})
 g.hero.yaw=angle(g.hero,g.foes[0])
 for(const [i,p] of g.foes.entries()){
   p.variant=i?'broker':undefined
   p.alert=true;p.yaw=angle(p,g.hero)
   p.cd=1.35+i*.96
 }
 g.story={hub:false,save:s,prologue:true,m:opening,tasks:[target],target:null,index:1,
   elapsed:0,link:0,radio:'',messageTime:0,prompt:''}
 setStoryLevel(g,s.difficulty??'normal')
 return g
}
const near=(h,door)=>!h.dead&&distance(h,door)<1.64
export function prologueObjective(g){
 return g.kills===2?'Enter the private lift':'Stop the two pursuers'
}
export function prologuePrompt(g,h=g.hero){
 if(h.dead)return ''
 if(g.kills===2)return near(h,g.map.exit)?'[ E ]   Enter The Perch':'Return to the private lift'
 return g.story.elapsed<7?'[ LMB ]   Fire     ·     [ RMB ]   Focus':''
}
export function prologueStep(g,dt,u){
 if(g.finish)return
 const q=g.story
 q.elapsed+=dt
 if(g.kills===2){
   q.index=0;q.target=g.map.exit
   const enter=h=>near(h,q.target)&&(h===g.hero?u.take:h.interact)
   if((g.party??[g.hero]).some(enter))g.finish='won'
 }
 q.prompt=prologuePrompt(g)
}
