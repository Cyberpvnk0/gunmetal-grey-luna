import {Builder} from './build.js'

// Keyed by duel ID. These are the people behind the door, never combatants.
export const guests={
 firth:['Arthur Firth','Pension trustee','#cca787'],
 ortiz:['Luis Ortiz','Port Morris foreman','#f4a880'],
 russo:['Carlo Russo','Bellanti accounts','#dee1cc'],
 cole:['Warren Cole','The Collector','#ff9092'],
 pike:['Ellis Pike','Auction director','#d0d4ff'],
 double:['Daniel Weiss','Parallax stand-in','#d2baed'],
 kent:['Neil Kent','Deputy commissioner','#a6cded'],
 shaw:['Martin Shaw','State senator','#efb679']
}
const room=(guard,id,place,tone,lines,spare=false)=>({guard,id,place,tone,lines,spare})
export const privateRooms=[
 room('Felix Ward','sinclair','Sinclair’s study',0xffc175,[
 'sinclair|Mr. Hale? Jesus. If you wanted a meeting you could’ve just called.',
 'ro|My father did. Every morning for eleven days. You told your secretary to put him on hold.',
 'sinclair|Your father? I thought you said your name was—',
 'ro|Hale Law Offices. You put half a million in his account on paper. The real money went to the senator.',
 'sinclair|Oh. God. You’re the boy who came in with the photograph.',
 'ro|You kept it. All these years you had that picture.',
 'sinclair|Please. My wife’s still downstairs.',
 'ro|She can wait.']),
 room('Idris Cole','firth','Trustees’ vault',0x74d6c5,[
 'ro|My father represented those retirees for free. You told the papers he’d stolen their pensions.',
 'firth|Now, hold on. I had the paper run a correction. I paid for it myself.',
 'ro|Six lines on page thirty. A week after we buried him.',
 'firth|The union was satisfied. I don’t know what else you expect me to say.',
 'ro|Say his name. You’ve called him “the attorney” three times.']),
 room('Denny Cruz','ortiz','Dispatch cabin',0xfd794e,[
 'ortiz|Hey, could you pull that blind down? My brother works the crane. He can see in here.',
 'ro|Six boxes came down here from Hale Law. You signed for them.',
 'ortiz|I was nineteen. I signed for everything. Fish, tires, whatever came off the truck.',
 'ro|My father’s clerks came looking for those boxes. What did you tell Scar?',
 'ortiz|Where they lived. That’s it. I swear to God, I didn’t know the kids were home.',
 'ro|You knew the second time, Luis.']),
 room('Nico Serra','russo','Back dining room',0xf3b070,[
 'russo|You hungry? I can have them bring you something.',
 'ro|My mother came here to ask Vincent for her house back. You made her wait in the kitchen.',
 'russo|She wouldn’t leave. I bought her dinner.',
 'ro|You made her sign a receipt for thirty thousand dollars.',
 'russo|She needed money. She signed.',
 'ro|She brought me home a roll wrapped in a napkin. I looked in her purse. That was all she had.']),
 room('Andre Knox','scar','Forward carriage',0xf05647,[
 'scar|You get the watch?',
 'ro|You called me from Jamie’s phone. He had my number under “Office.”',
 'scar|He knew it by heart. Wouldn’t shut up till I wrote it down.',
 'ro|Did he know why you took him?',
 'scar|No. He thought you’d come get him.',
 'ro|I would have.']),
 room('Lou Mercer','cole','Flamingo sound booth',0xfb5894,[
 'cole|I can erase yours. Everything I’ve got. Here, I’ll show you.',
 'ro|You recorded my mother at her worst. Then you played it for a judge.',
 'cole|It was a custody hearing. They asked me for a minute. She talked for an hour.',
 'ro|You cut out the part where she asked for help.',
 'cole|Hang on. I’ve still got the whole thing. Give me a second, it’s right—',
 'ro|I heard it tonight.']),
 room('Kit Hollis','pike','Auction office',0xcfafff,[
 'ro|Lot seventeen. My father’s office. You let a man who’d died in March bid on it in June.',
 'pike|That would’ve been his estate. Happens all the time.',
 'ro|You did it again tonight. The same dead man.',
 'pike|Wait, wait. You’re looking for somebody, right? Jamie? I can make a call.',
 'ro|Tell me where he is.',
 'pike|I don’t know. Oh, Jesus, I don’t know.']),
 room('Soren Beck','double','Executive suite',0xa28fff,[
 'ro|Turn around, Gabriel.',
 'double|Wait. I can’t get these damn contacts out. Look at me. Look at my eyes.',
 'ro|Your name.',
 'double|Daniel Weiss. I do the car, the walk to the elevator. They said nobody would get up here.',
 'ro|Who told you that?',
 'double|Lucas. He gave me the list of names.',
 'ro|Give me the list. Take the stairs.'],true),
 room('Frank Keane','kent','Judge’s chambers',0x86baff,[
 'kent|Caldwell put you up to this?',
 'ro|He took my statement when I was twelve. You changed it.',
 'kent|You were in shock.',
 'ro|I told him the bank called before I heard the shot. You wrote that the phone was disconnected.',
 'kent|They caught my son with a bag in his pocket. He was seventeen. I changed one line and they let him go.',
 'ro|Did you tell him what it cost?',
 'kent|No. He thinks I talked to the judge.']),
 room('Jules Kane','shaw','Trust archive',0xff9756,[
 'shaw|Did you ever get that C in geometry up?',
 'ro|You buried forty-one cases. How the hell do you know my grades?',
 'shaw|You wrote me a thank-you letter for the scholarship. I used to get one from each of you.',
 'ro|When did you pick us? Was my father still alive?',
 'shaw|Oh, yes. She picked you the summer before. You’d asked to see the accounts.']),
 room('Sal Greco','vincent','Bellanti family chapel',0xd99b68,[
 'vincent|You’ve got his hands. He’d tap that finger on the desk till I signed.',
 'ro|He said you were his friend.',
 'vincent|I was. I gave him a chance to drop the case.',
 'ro|When he wouldn’t, you sent Sinclair.',
 'vincent|I went to the funeral. Your mother threw my flowers down the stairs.',
 'ro|I remember. I helped her.']),
 room('Malcolm Rook','gabriel','Virelli’s corner office',0x89cefc,[
 'gabriel|You can take that off. I know who you are.',
 'ro|You paid to frame my father. You paid Scar to kill a kid who worked for me. Why Jamie?',
 'gabriel|He found the second payroll. Honestly, I’d have hired him. You were going to promote him on Monday, weren’t you?',
 'ro|His name was already on the door. I wanted him to see it when he came in.',
 'gabriel|And I thought you’d come straight here. Instead you took my company apart. She was right about you.',
 'ro|Who?',
 'gabriel|Ask Elena to turn over the photograph in my file. It’s in my handwriting.'],true)
]

// Separate, enclosed sets. The rear wall and both reverse angles stay in
// frame on wide screens. Furniture sits outside the actors' playing area.
export function chamber(id){
 const m=new Builder(3),{place,tone}=privateRooms[id]
 m.bounds(14,12,0,2);m.venueName=place
 const B=m.box.bind(m),C=m.cyl.bind(m),R=m.rod.bind(m),N=m.neon.bind(m)
 const black=0x090d18,oak=0x522622,steel=m.metal(0x465468),gold=m.metal(0xc99756)
 const lamp=N(tone,1.34),pale=N(0xffd3a2),ruby=N(0xf62c42,1.8),ice=N(0x73ddff)
 const sides=[-1,1],pi=Math.PI
 const wall=[0x0e1930,0x1c2a2b,0x132136,oak,0x2f1618,0x180f26,0x36203c,0x1e2d43,0x151f30,0x251b16,0x26171a,0x16182b][id]
 m.floor(0,0,14,12,wall,.44,id===3||id===10?4:2)
 B(0,2.43,-3.65,14,5,.14,wall)
 for(const a of sides){
   m.shadow(a*.65,0,.49,.37)
   const x=a*(id===5?6.9:3.99)
   B(x,2,0,.14,5,7.26,wall)
   for(let k=-3;k<=3;k++){
     B(x-a*.1,1.83,k,.13,3.86,.06,id===2||id===4?steel:gold)
     if(k%2===0)B(x-a*.19,1.94,k,.08,.91,.06,lamp)
   }
   m.light(a*2.43,2.32,-2.54,tone,4,1.06)
 }
 function disc(x,y,z,r,d,c,n=48){C(x,y,z,r,d,c,n,r,0,pi/2)}
 function led(x,y,z,c,size){
   m.glow(x,y,z,c,size,.54)
   m.ball(x,y,z,.036,.036,.036,N(c,2.15))
 }
 function desk(z,width,material){
   B(0,.78,z,width,.11,.78,material);B(0,.7,z,width,.024,.78,gold)
   for(const a of sides)B(a*(width/2-.22),.35,z,.18,.7,.66,material)
 }
 function lamps(z,x){
   for(const a of sides){
     C(a*x,1.14,z,.03,.64,gold)
     C(a*x,1.5,z,.29,.32,lamp,18,.19)
     m.glow(a*x,1.49,z,tone,1.36,.46)
   }
 }
 function skyline(){
   for(let i=-13;i<=13;i++){
     const x=i*.47,h=.8+m.rand()*2.2
     B(x,h/2,-3.45,.45,h,.18,black)
     for(let y=.3;y<h-.06;y+=.15)for(let j=-1;j<=1;j++)if(m.rand()<.48)
       B(x+j*.133,y,-3.346,.066,.076,.018,m.rand()<.32?pale:N(0x789ec9,.66))
   }
   for(let i=-5;i<=5;i++)B(i*1.36,2.24,-3.13,.06,4.5,.09,steel)
 }
 switch(id){
 case 0: // Sinclair, the study above the auction.
   skyline();desk(-1.92,4.2,oak);lamps(-1.93,1.65)
   B(0,.86,-1.83,.54,.05,.33,0x163063,.2)
   for(let i=0;i<6;i++)B(-.64,.85+.008*i,-1.72,.44,.008,.3,0xe6dac7,.11*i)
   break
 case 1: // Bronze strongroom door and numbered safe boxes.
   for(let i=-8;i<=8;i++)for(let j=0;j<9;j++){
     B(i*.51,.27+j*.38,-3.46,.49,.36,.13,steel)
     B(i*.51,.32+j*.38,-3.38,.084,.058,.02,gold)
   }
   for(const [j,c] of [black,gold,steel,black,steel].entries())disc(-.76,1.66,-3.28+j*.068,1.68-j*.106,.094,c)
   for(let i=0;i<16;i++){
     const a=i*pi/8,x=Math.sin(a),y=Math.cos(a)
     disc(-.76+1.43*x,1.66+1.43*y,-2.869,.055,.14,gold,10)
     if(i%2===0)R(-.76,1.66,-2.86,-.76+x*1.07,1.66+y*1.07,-2.86,.048,gold)
   }
   disc(-.76,1.66,-2.8,.26,.13,black)
   disc(-.76,1.66,-2.71,.2,.08,gold)
   break
 case 2: // Port Morris dispatch cabin. Container yard and gantry silhouettes.
   for(let i=-5;i<=5;i++){
     const x=i*1.26
     for(let j=0;j<(i%3?2:1);j++){
       const c=[0xb44121,0x1a5060,0x91572a][(i+6+j)%3]
       B(x,.36+j*.65,-3.28,1.23,.63,.34,c)
       for(let k=-5;k<=5;k++)B(x+.105*k,.36+j*.65,-3.093,.034,.56,.03,c)
     }
     if(i%3===0){
       B(x,1.71,-3.05,.19,3.4,.1,black)
       R(x-1,2.33,-3.04,x+1.85,3.69,-3.04,.047,steel)
       B(x+1.47,2.3,-3.04,.018,2.36,.022,black)
       led(x,3.43,-3.04,0xff4c29,1.25)
     }
   }
   for(let i=-3;i<=3;i++){
     B(i*1.88,1.94,-2.82,.099,3.92,.13,steel)
     R(i*1.88,1,-2.8,i*1.88+1.82,3.35,-2.8,.042,black)
   }
   B(0,.96,-2.75,12,.093,.14,steel)
   B(0,2.88,-2.61,4.14,.061,.12,pale)
   desk(-1.62,5.5,steel)
   for(let i=-2;i<=2;i++){
     const x=i*.91
     B(x,1.06,-1.72,.78,.45,.12,black,0,-.28)
     for(let j=0;j<8;j++)B(x-.32+j*.089,1.07,-1.63,.022,.07+.25*m.rand(),.012,j%3?ice:lamp,0,-.28)
   }
   m.sign('PIER  04',1.24,2.26,-2.58,1.53,.42,0xffb067,0x122133)
   break
 case 3: // Bellanti supper club, candlelight and red velvet.
   for(let j=-41;j<=41;j++)C(j*.155,2,-3.26,.114,4,j%2?0x651020:0x9f1e20)
   for(const a of sides)for(let j=-1;j<=1;j++){
     const x=a*1.81+j*.59
     C(x,2.89,-2.25,.017,2,gold)
     C(x,2.11+j*.22,-2.25,.27,.53,lamp,24,.073)
   }
   desk(-1.75,4.8,oak)
   for(let j=-3;j<=3;j++){
     C(j*.64,.862,-1.67,.219,.046,0xefe5cd,24)
     C(j*.64+.22,1.02,-1.92,.037,.37,pale)
     led(j*.64+.22,1.24,-1.92,0xffab40,.54)
   }
   break
 case 4: // Express carriage. Tunnel light is animated by the camera rig.
   m.venue=54
   for(let i=-3;i<=3;i++){
     B(i*1.95,1.84,-2.48,1.94,3.5,.12,steel)
     B(i*1.95,1.82,-2.36,1.74,1.62,.17,black)
     for(let j=0;j<6;j++)B(i*1.95,1.33+.192*j,-2.26,1.65,.027,.018,j%2?N(0x336398,.7):0x2c4359)
     B(i*1.95,.67,-1.96,1.8,.9,.32,0x852325);B(i*1.95,.47,-1.5,1.8,.18,.71,0x58212a)
     C(i*1.95+.95,1.81,-1.34,.044,3.62,gold)
   }
   B(0,2.73,-2.19,12,.09,.07,ruby)
   m.sign('EXPRESS',0,2.96,-2.17,1.57,.33,0xff8531,0x0d1117)
   break
 case 5: // Flamingo recording booth.
   for(let i=-11;i<=11;i++)B(i*.41,1.84,-3.24,.33,3.74,.33,0x311836,.78)
   for(let i=-2;i<=1;i++){
     const x=i*1.18
     B(x,1.7,-2.94,1.13,2.36,.35,black)
     for(const y of [1.23,2.22]){
       disc(x,y,-2.74,.458,.17,steel);disc(x,y,-2.62,.38,.07,black)
       disc(x,y,-2.57,.156,.06,0x5b3a59)
     }
   }
   desk(-1.53,4,black)
   for(let i=-16;i<=16;i++)for(let j=0;j<4;j++)B(i*.114,.91+j*.05,-1.29-j*.14,.066,.077,.06,j===3?ruby:i%3?steel:ice)
   m.sign('ON AIR',-.6,2.99,-2.33,1.44,.42,0xff334b,0x1a0716)
   break
 case 6: // Auction house with a gilded abstract triptych.
   for(let i=-1;i<=1;i++){
     const x=i*2.15
     B(x,1.9,-3.31,1.98,3.23,.11,gold);B(x,1.9,-3.21,1.83,3.08,.11,0x351c45)
     disc(x,1.91+.49*i,-3.1,.76,.06,i?0xea9060:0xf5c465)
     disc(x+.12,2.13+.49*i,-3.02,.58,.06,i?0x4e2352:0x812649)
     for(let k=-2;k<=2;k++)B(x+k*.28,1.1,-2.89,.016,1.29,.04,gold,0,0,-.25)
   }
   for(let i=0;i<3;i++){
     C(-1.99+i*.61,.49,-1.81,.27,.98,black,8)
     m.ball(-1.99+i*.61,1.24,-1.81,.2,.3,.2,gold)
   }
   break
 case 7:
   skyline()
   for(let i=-6;i<=6;i++)B(i*.74,1.73,-2.44,.065,3.45,.13,ice,0,0,-.34)
   desk(-1.74,4.7,steel)
   break
 case 8: // Deputy's chambers.
   for(let j=0;j<22;j++)B(0,.4+j*.137,-3.33,11,.081,.16,j%4?0x30608e:lamp,0,.38)
   B(0,1.87,-2.99,2.26,3.98,.24,oak)
   disc(0,1.83,-2.75,.799,.13,gold);disc(0,1.83,-2.66,.734,.09,0x101833)
   for(let i=0;i<5;i++){const t=i*2*pi/5;R(0,1.83,-2.59,.54*Math.sin(t),1.83+.54*Math.cos(t),-2.59,.094,gold)}
   desk(-1.85,4.55,oak)
   for(let i=0;i<12;i++)B(-1.23,.85+i*.051,-1.77,.84,.049,.5,i%2?oak:0xceb59a,i*.028)
   break
 case 9: // Observatory archive.
   for(let i=-4;i<=4;i++)for(let j=0;j<7;j++){
     const x=i*1.13,y=.38+j*.47
     B(x,y,-2.91,1.09,.45,.41,0x663528)
     for(const a of sides){
       B(x+a*.266,y,-2.684,.479,.373,.04,0x382023)
       B(x+a*.266,y+.05,-2.65,.26,.129,.04,gold)
       B(x+a*.266,y-.063,-2.58,.145,.043,.11,steel)
     }
   }
   for(let i=-1;i<=1;i++)B(i*2.56,1.89,-2.44,.044,3.78,.07,lamp)
   break
 case 10: // Vincent's private chapel.
   for(let i=-2;i<=2;i++){
     const x=i*1.89
     for(let j=-3;j<=3;j++){
       const h=3.44-.107*j*j
       B(x+j*.203,h*.5,-3.39,.181,h,.09,N([0x714744,0x83432d,0x3e497a,0xaa5e44][Math.abs(j)],.86))
     }
     disc(x,2.29,-3.21,.55,.07,gold)
     disc(x,2.29,-3.13,.49,.07,0x4d171a)
     for(let j=0;j<8;j++)R(x,2.29,-3.06,x+.45*Math.cos(j*pi/4),2.29+.45*Math.sin(j*pi/4),-3.06,.028,lamp)
     C(x+.87,1.82,-2.96,.134,3.64,oak)
   }
   desk(-1.91,5,oak)
   for(let j=-11;j<=11;j++){
     const y=.99+.36*m.rand()
     C(j*.19,(y+.83)*.5,-1.98,.052,y-.83,0xffdfba)
     led(j*.19,y+.049,-1.98,0xffaf45,.34)
   }
   break
 case 11: // Virelli's eclipse sculpture, suspended over black marble.
   for(let j=-13;j<=13;j++)B(j*.41,2,-3.29,.17,4,.29,steel,.36)
   disc(.52,1.84,-2.92,1.48,.15,lamp,80)
   disc(.52,1.84,-2.81,1.408,.12,gold,80)
   disc(.52,1.84,-2.69,1.36,.14,black,80)
   for(const a of sides)B(.52+a*2.24,1.89,-2.24,.048,3.78,.053,pale)
   desk(-1.91,4.6,black)
   break
 }
 return m
}
