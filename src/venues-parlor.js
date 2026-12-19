import {R,sides,many,BLACK,DARK,IRON,STEEL,IVORY,GOLD,BRASS,WOOD,TILE,VIOLET,RED,ORANGE,BLUE,LEAF} from './venues-kit.js'

export function parlor(key,g,v){
 const {m,b,c,o,line,base,roll,rand,trim,ring,sign,lamp,glow,bottle,docs,monitor,panel,till,linen,hot,tabletop}=g
 const {accent:a,fill:f}=v
 const soft=roll([0x712b4b,0x402a54,0x783443,0x2d4c60])
 const rail=key==='bench',pew=key==='pew',row=key==='row'
 function seat(x,z,col){
   b(x,.29,z,.556,.29,.557,DARK)
   b(x,.482,z,.604,.137,.602,col)
   b(x,.765,z-.264,.594,.639,.136,col,0,0,-.094)
   b(x,.952,z-.191,.566,.048,.04,BRASS)
   for(const side of sides)b(x+.287*side,.601,z,.053,.23,.493,IRON)
 }
 function screen(col){
   b(0,.217,0,1.13,.414,.889,IRON)
   b(0,.921,-.103,1.016,1.355,.662,DARK)
   b(0,1.239,.184,.852,.622,.071,BLACK,0,0,-.161)
   b(0,1.236,.224,.761,.551,.018,col,.74,0,-.161)
   for(let i=-3;i<=3;i++)b(i*.091,1.27+.135*Math.sin(i),.253,.056,.12,.015,IVORY,1.2)
   b(0,1.709,-.021,1.087,.253,.868,BLACK)
   b(0,1.845,-.021,.964,.025,.617,col,1.44)
   b(0,.858,.328,1.034,.143,.381,IRON)
   for(const s of sides){
     b(.497*s,1.033,-.04,.096,1.57,.896,col,.923)
     b(.409*s,.411,.244,.039,.593,.047,STEEL)
   }
 }
 switch(key){
 case 'bench':
 case 'pew':
 case 'row':
 case 'sofa':
 case 'booth':{
   const sofa=key==='sofa',booth=key==='booth'
   base(2.434,booth?2.252:.99,rail?'metal':'wood',()=>{
     if(booth){
       tabletop(.797,1.961,.827,IVORY)
       for(const s of sides){
         b(0,.287,s*.871,2.358,.499,.478,RED)
         b(0,.688,s*1.021,2.372,.793,.205,0xa42640)
         b(0,1.093,s*1.019,2.39,.06,.151,IVORY)
         bottle(s*.608,.803,s*.151,s===1?RED:ORANGE)
         c(.241*s,.827,-.18*s,.163,.036,0xd89c64)
       }
       docs(.35,.835,.043)
       return
     }
     b(0,.279,0,2.36,.121,.732,IRON)
     if(row){
       many(4,i=>seat((i-1.5)*.61,0,0x9e1840))
       return
     }
     for(const s of sides){
       b(.875*s,.221,0,.102,.45,.784,rail?STEEL:WOOD)
       b(1.141*s,.619,0,sofa?.173:.092,sofa?.37:.18,.901,sofa?soft:rail?IRON:BRASS)
       b(1.133*s,.57,-.322,.121,.971,.177,sofa?soft:BRASS)
     }
     if(sofa){
       b(0,.647,-.352,2.324,.938,.292,soft)
       many(3,i=>b((i-1)*.694,.456,.101,.672,.299,.797,soft))
       for(const s of sides)b(s*.839,.72,-.092,.461,.52,.208,s<0?a:f,0,s*.41,-.212,s*.27)
     }else{
       many(5,i=>b(0,.433,(i-2)*.137,2.334,.106,.11,rail?STEEL:WOOD))
       if(pew)b(0,.822,-.342,2.26,.492,.161,WOOD)
       else many(4,i=>b(0,.628+i*.134,-.344,2.268,.102,.101,STEEL))
       b(0,1.11,-.349,2.355,.059,.093,rail?IRON:GOLD)
     }
   })
   break
 }
 case 'desk':
 case 'jury':
 case 'bar':
 case 'diner':
 case 'med':
 case 'stove':
 case 'jewel':
 case 'gold':
 case 'ticket':
 case 'turntable':
 case 'mixer':
   base(2.506,1.179,'counter',()=>{
     const color=['med','stove','mixer'].includes(key)?STEEL:['bar','jewel','turntable'].includes(key)?BLACK:WOOD
     b(0,.454,0,2.318,.894,1.025,color)
     b(0,.921,0,2.506,.118,1.179,color)
     b(0,.823,.523,2.322,.071,.052,key==='med'?f:GOLD,1.14)
     b(0,.079,0,2.376,.158,1.066,IRON)
     for(const s of sides)b(.937*s,.453,.52,.057,.597,.031,GOLD)
     if(key==='desk'||key==='jury'||key==='med'||key==='ticket'){
       monitor(-.605,.986,-.186)
       if(key==='desk'||key==='jury'){
         docs(.558,.999,.09)
         docs(.739,1.041,.053)
         c(.809,1.091,-.298,.07,.215,IVORY)
         c(.809,1.203,-.298,.058,.016,WOOD)
         if(key==='jury'){
           b(0,1.178,-.519,2.411,.36,.087,BRASS)
           sign('WITNESS',0,.48,.552,1.246,.291,IVORY,BLACK,0,0)
         }
       }else if(key==='ticket'){
         till(.605,.994,.164)
         b(0,1.212,-.509,2.393,.461,.09,IRON)
         sign('TICKETS',0,1.236,-.459,2.199,.321,a,DARK,0,0)
         glow(0,1.453,-.46,a,1.7,.54)
       }else{
         b(.538,1.119,-.031,.748,.266,.73,IVORY)
         for(const t of sides)b(.538,1.257,-.031,t===1?.394:.153,.02,t===1?.153:.394,RED,1.24)
         for(const t of sides)b(0,.463,.541,t===1?.714:.193,t===1?.193:.714,.023,RED)
         bottle(1.083,.99,.266,BLUE)
       }
     }else if(key==='stove'){
       b(0,1,0,2.385,.03,.973,BLACK)
       for(const s of sides)for(const t of sides){
         c(.692*s,1.048,t*.25,.212,.056,t===s?ORANGE:IRON,t===s?1.39:0,12)
         c(.692*s,1.08,t*.25,.173,.028,DARK)
         if(s<0||t>0){
           c(.692*s,1.161,t*.25,.205,.176,STEEL,0,12)
           c(.692*s,1.254,t*.25,.178,.024,t===s?0x9b5d25:BLACK)
           b(.692*s+.297,1.184,t*.25,.247,.073,.049,IRON)
         }
       }
       many(6,i=>c((i-2.5)*.335,.669,.539,.076,.045,DARK,0,10,.076,R))
     }else if(key==='bar'||key==='diner'){
       till(-.893,.996,-.126)
       many(5,i=>bottle((i-1)*.239,.987,-.293))
       if(key==='bar'){
         trim(0,1.001,0,2.427,1.093,.021,a,1.2)
         for(const s of sides)c(s*.496,1.064,.187,.063,.163,IVORY)
         hot(0,1.1,.49,a,.73)
       }else{
         c(-.234,1.054,.186,.183,.099,IVORY)
         many(3,i=>b(.483+i*.182,1.05,.132,.155,.161,.262,0xc07834))
         linen(.986,.986,.013)
       }
     }else if(key==='jewel'||key==='gold'){
       b(0,1.026,0,2.371,.089,1.043,key==='jewel'?VIOLET:DARK)
       trim(0,1.09,0,2.286,.911,.042,STEEL)
       for(const s of sides)many(5,i=>{
         const x=(i-2)*.426,z=.217*s
         if(key==='gold'){
           b(x,1.124,z,.365,.111,.193,GOLD,.94)
           b(x,1.186,z,.109,.025,.081,BRASS)
         }else{
           c(x,1.111,z,.102,.089,GOLD,0,8)
           c(x,1.194,z,.061,.096,roll([IVORY,f,a]),1.22,6,.112)
         }
       })
       hot(0,1.212,.52,IVORY,.82)
     }else if(key==='mixer'){
       b(0,.997,0,2.386,.112,1.087,IRON)
       many(14,i=>{
         const x=(i-6.5)*.159
         b(x,1.062,.125,.038,.021,.612,BLACK)
         b(x,1.1,.48*rand()-.128,.083,.059,.102,IVORY)
         c(x,1.122,-.394,.05,.092,i%2?a:f,1.31,6)
       })
     }else{
       panel(0,1.018,0,.456,.919,f)
       for(const s of sides){
         c(s*.735,1.039,0,.443,.099,STEEL,0,18)
         c(s*.735,1.099,0,.392,.017,DARK,0,18)
         c(s*.735,1.112,0,.109,.013,s===1?f:a,1.23,12)
         line(s*1.124,1.106,-.413,s*.968,1.16,.091,.025,IVORY)
       }
     }
   })
   break
 case 'files':
 case 'mail':
 case 'vinyl':
 case 'bag':
   base(2.267,1.106,key==='files'?'metal':'wood',()=>{
     if(key==='bag'){
       for(const s of sides){
         const height=rand()*.4+.714
         b(s*.55,height*.5+.041,0,.877,height,.685,s>0?soft:BRASS)
         for(const t of sides){
           c(.558*s+.249*t,.088,.304,.096,.084,DARK,0,8,.096,R)
           b(.55*s+.222*t,height*.5+.053,0,.032,height+.056,.702,BLACK)
           b(.55*s+.114*t,height+.257,0,.037,.447,.038,STEEL)
         }
         b(.55*s,height+.471,0,.285,.054,.077,DARK)
         b(.659*s,height*.779,.348,.206,.204,.034,IVORY)
       }
       return
     }
     b(0,.547,0,2.224,1.081,1.078,key==='files'?IRON:WOOD)
     if(key==='vinyl'){
       for(const s of sides)many(4,j=>{
         many(8,i=>{
           const col=roll([DARK,IVORY,RED,BLUE,BRASS,f])
           b((j-1.5)*.52,1.212,.261*s+(i-3.5)*.048,.44,.411,.037,col,0,0,-.365)
         })
         c((j-1.5)*.52,1.241,.261*s+.197,.114,.015,BLACK,0,12,.114,R)
       })
       sign('NEW RELEASES',0,.672,.552,1.86,.303,IVORY,DARK,0,0)
     }else{
       many(4,i=>many(4,j=>{
         const x=(i-1.5)*.53,y=.198+j*.237
         b(x,y,.557,.491,.209,.049,key==='mail'?DARK:STEEL)
         b(x,y,.593,.193,.055,.046,key==='mail'?IVORY:BLACK)
       }))
       docs(.519,1.107,.051)
       docs(-.594,1.104,-.195)
       b(0,1.222,-.432,2.199,.211,.063,IRON)
     }
   })
   break
 case 'piano':
 case 'organ':
   base(2.396,1.304,'wood',()=>{
     b(0,.556,-.21,2.31,1.112,.727,DARK)
     b(0,.794,.224,2.363,.138,.629,WOOD)
     b(0,1.127,-.21,2.361,.09,.801,BLACK)
     trim(0,1.181,-.21,2.243,.713,.018,GOLD)
     many(29,i=>{
       const x=(i-14)*.074
       b(x,.896,.361,.069,.064,.349,IVORY)
       if(i%7!==2&&i%7!==6)b(x+.031,.956,.266,.038,.077,.208,BLACK)
     })
     if(key==='organ'){
       many(15,i=>{
         const h=.456+.766*Math.cos((i-7)*.219)**2
         c((i-7)*.134,1.138+h*.5,-.331,.062,h,GOLD)
         c((i-7)*.134,1.151+h,-.331,.046,.011,BLACK)
       })
     }else{
       docs(.436,1.192,-.029)
       b(-.317,1.441,-.119,.604,.448,.063,IVORY,0,0,-.15)
       many(6,i=>b(-.305,1.32+i*.046,-.068,.44,.016,.014,DARK))
     }
   })
   break
 case 'arcade':
 case 'slot':
 case 'claw':
 case 'kiosk':
 case 'vending':
 case 'jukebox':{
   const cabinet=key==='arcade'||key==='slot'
   const col=roll([a,f,RED,IVORY])
   base(1.217,1.108,'screen',()=>{
     if(cabinet||key==='kiosk'){
       screen(col)
       if(key==='arcade'){
         c(-.31,.99,.35,.019,.123,STEEL)
         o(-.31,1.078,.35,.059,.059,.059,RED)
         many(3,i=>c(.084+i*.113,.944,.321,.045,.041,i===1?IVORY:f,.93,7))
         sign('L8',0,1.869,-.022,.547,.316,DARK)
       }else if(key==='slot'){
         for(const s of [-1,0,1]){
           b(s*.228,1.22,.285,.212,.322,.033,IVORY)
           sign('7',s*.228,1.221,.31,.158,.251,RED,null,0,0)
         }
         c(.118,1.917,-.038,.16,.176,GOLD)
       }else{
         panel(0,.955,.321,.62,.304,col)
         sign('INFO',0,1.867,-.022,.746,.241,DARK)
       }
     }else{
       b(0,.241,0,1.172,.48,1.018,DARK)
       b(0,1.108,-.434,1.159,1.403,.106,IRON)
       b(0,1.857,0,1.202,.218,1.054,BLACK)
       for(const s of sides)b(.547*s,1.191,0,.099,1.426,.938,col,1.094)
       if(key==='claw'){
         many(19,i=>o(rand()*.827-.411,.568+rand()*.263,rand()*.627-.31,.142,.147,.19,roll([a,f,IVORY,ORANGE])))
         line(0,1.787,0,0,1.298,0,.041,STEEL)
         for(const s of sides)line(0,1.317,0,s*.181,1.04,0,.033,STEEL)
         b(0,.598,.476,.976,.171,.119,IRON)
         c(.22,.715,.482,.09,.091,RED,1.39)
       }else if(key==='vending'){
         many(4,i=>{
           b(0,.532+i*.285,0,1.079,.045,.838,STEEL)
           many(6,j=>c((j-2.5)*.139,.668+i*.285,.191,.056,.225,roll([RED,BLUE,GOLD,LEAF]),.985,7))
         })
       }else{
         c(0,1.63,0,.527,.827,col,.911,16,.527,R)
         c(0,1.547,.428,.413,.073,DARK,0,16,.413,R)
         c(0,1.542,.473,.15,.076,f,1.279,16,.15,R)
         many(9,i=>b((i-4)*.109,.795,.366,.047,.673,.083,i%2?GOLD:BLACK))
       }
       b(0,1.981,0,1.06,.042,.66,col,1.21)
       sign(key==='claw'?'WIN':key==='vending'?'ICE':'45',0,2.017,0,.766,.326,DARK)
     }
     hot(0,1.56,.536,col,1)
   })
   break
 }
 case 'game':
 case 'billiard':
 case 'roulette':
 case 'table':{
   const pin=key==='game',wheel=key==='roulette',dining=key==='table'
   base(2.45,1.406,'counter',()=>{
     tabletop(.871,2.392,1.337,dining?WOOD:BLACK)
     if(dining){
       for(const s of sides){
         bottle(.865*s,.88,-.245,LEAF)
         c(.475*s,.891,.055,.239,.037,IVORY)
         c(.475*s,.918,.055,.17,.023,ORANGE)
         c(.868*s,.962,.176,.061,.171,STEEL)
       }
       return
     }
     b(0,.886,0,2.242,.061,1.204,pin?VIOLET:0x12735a)
     trim(0,.927,0,2.32,1.279,.082,pin?a:GOLD,.91)
     if(wheel){
       const x=-.609
       c(x,.973,0,.493,.117,WOOD,0,24)
       c(x,1.056,0,.396,.086,BLACK,0,24)
       c(x,1.164,0,.109,.137,GOLD)
       many(16,i=>b(x+Math.sin(i*.393)*.302,1.113,Math.cos(i*.393)*.302,.091,.015,.148,i%2?RED:IVORY,0,i*.393))
       many(6,i=>many(3,j=>b(.133+i*.149,.927,(j-1)*.232,.132,.023,.198,(i+j)%2?BLACK:RED)))
     }else if(pin){
       b(-1.026,1.23,0,.209,.731,1.308,DARK)
       b(-1.026,1.612,0,.166,.039,1.163,f,1.393)
       for(const s of sides){
         b(.711,.974,s*.277,.391,.067,.112,IVORY,0,s*.409)
         many(4,i=>c(-.545+i*.283,.984,s*(.233+.079*(i%2)),.103,.124,i%2?a:f,1.155))
       }
       panel(-.399,.942,0,.32,.209,a)
     }else{
       for(const u of [-1,0,1])for(const s of sides)c(u*1.088,.946,s*.559,.084,.02,BLACK)
       many(11,i=>o(.237+(i%4)*.129,.982,(Math.floor(i/4)-1)*.131,.062,.062,.062,roll([RED,ORANGE,BLUE,BLACK,IVORY])))
       o(-.688,.984,.026,.064,.064,.064,IVORY)
       line(-1.083,1.021,.592,.781,1.023,.406,.02,IVORY)
     }
   })
   break
 }
 case 'barber':
 case 'stool':{
   const barber=key==='barber'
   base(1.133,1.133,'metal',()=>{
     c(0,.114,0,.527,.192,IRON,0,16)
     c(0,.408,0,.106,.533,STEEL)
     c(0,.711,0,.423,.148,barber?RED:soft,0,16)
     c(0,.641,0,.43,.051,GOLD,0,16)
     if(barber){
       b(0,.958,-.362,.669,.669,.147,RED,0,0,-.166)
       b(0,1.366,-.424,.518,.17,.281,IVORY)
       for(const s of sides)b(s*.411,.879,0,.128,.181,.633,STEEL)
       b(0,.361,.444,.654,.091,.268,STEEL)
     }
   })
   break
 }
 case 'vault':
   base(2.614,1.062,'metal',()=>{
     b(0,.954,0,2.543,1.885,1.025,IRON)
     for(let i=0;i<4;i++)c(0,.972,.54+i*.043,.893-i*.124,.073,i%2?STEEL:BLACK,0,18,.893-i*.124,R)
     for(let i=0;i<6;i++)b(0,.975,.749,.045,1.072,.062,GOLD,0,0,0,i*.5236)
     c(0,.975,.78,.147,.103,BLACK,0,14,.147,R)
     sign('FEDERAL',0,1.921,0,1.689,.328,IVORY,BLACK)
   })
   break
 default:return false
 }
 return true
}
