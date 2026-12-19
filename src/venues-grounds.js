import {R,sides,many,BLACK,DARK,IRON,STEEL,IVORY,GOLD,BRASS,WOOD,TILE,VIOLET,RED,ORANGE,BLUE,LEAF} from './venues-kit.js'

export function grounds(key,g,v){
 const {m,b,c,o,base,roll,rand,trim,ring,line,sign,glow,hot,linen,gilt,tabletop}=g
 const {accent:a,fill:f}=v
 function bouquet(x,y,z,r=.23){
   for(let i=0;i<9;i++){
     const th=i*2.399,s=r*(.36+.062*i),u=x+s*Math.sin(th),t=z+s*Math.cos(th),h=y+.085+rand()*.161
     line(x,y,z,u,h,t,.014,LEAF)
     o(u,h,t,.069,.061,.084,roll([IVORY,a,RED,f]),.91,th)
   }
 }
 function leaves(x,y,z,r){
   for(let i=0;i<13;i++){
     const th=i*2.399,s=r*(.946-.031*i),u=x+s*Math.sin(th),t=z+s*Math.cos(th),h=y+.041*i
     line(x,y,z,u,h,t,.019,0x22503c)
     o((x+u)*.5,h,(z+t)*.5,.145,.056,r*.483,roll([0x377748,0x508746,0x224a45,LEAF]),0,th)
   }
 }
 switch(key){
 case 'boat':
   base(2.548,1.413,'wood',()=>{
     b(0,.162,0,2.389,.257,1.214,WOOD)
     b(0,.61,0,2.503,.656,1.32,DARK)
     for(const s of sides){
       b(0,.828,.646*s,2.498,.486,.112,roll([BLUE,ORANGE,RED]))
       b(s*1.194,.822,0,.118,.469,1.333,STEEL)
       b(s*.518,1.048,0,.211,.078,1.281,IVORY)
       c(s*.859,1.036,0,.278,.108,ORANGE)
       c(s*.859,1.098,0,.186,.022,BLACK)
       for(const k of sides)b(s*.859,1.107,k*.213,.076,.021,.094,IVORY)
       line(-1.087,1.194,.26*s,1.028,1.194,-.26*s,.029,BRASS)
     }
     sign('HARBOR',0,.862,.711,.812,.194,IVORY,null,0,0)
   })
   break
 case 'car':
 case 'lift':{
   const raised=key==='lift',paint=roll([0x602239,0x2b4568,0xe1851d,0xc4404a,0x839299])
   base(raised?2.476:1.997,4.107,'car',()=>{
     const h=raised?.567:0
     b(0,h+.302,0,1.746,.217,3.797,DARK)
     b(0,h+.563,0,1.847,.465,4.04,paint)
     b(0,h+.784,0,1.932,.21,3.854,paint)
     b(0,h+1.066,.017,1.567,.442,2.117,0x192a42)
     b(0,h+1.335,.023,1.434,.127,1.491,paint)
     b(0,h+1.403,.042,1.114,.021,.913,DARK)
     b(0,h+.894,-1.507,1.71,.075,.779,paint)
     for(const s of sides){
       b(0,h+1.1,s*.988,1.562,.081,.773,0x354766,0,0,s*.692)
       b(0,h+.417,s*2.044,1.681,.154,.112,IRON)
       b(0,h+.598,s*2.049,.58,.19,.055,0xe0a556)
       b(.809*s,h+1.068,0,.045,.456,2.23,BLACK,0,0,0,.214*s)
       b(.842*s,h+1.073,0,.04,.483,.118,paint)
       b(.954*s,h+.999,-.763,.178,.135,.253,paint)
       b(.799*s,h+.946,0,.055,.052,2.169,STEEL)
       b(.95*s,h+.669,0,.041,.471,.044,BLACK)
       b(.651*s,h+.776,-2.034,.457,.172,.065,IVORY,2.1)
       b(.685*s,h+.764,2.035,.439,.163,.083,RED,1.961)
       glow(.691*s,h+.78,2.106,RED,1.051,.43)
       for(const t of sides){
         c(.844*s,h+.356,1.286*t,.334,.249,BLACK,0,12,.334,0,R)
         c(.978*s,h+.356,1.286*t,.207,.039,STEEL,0,12,.207,0,R)
         c(s,h+.356,1.286*t,.109,.04,IRON,0,10,.109,0,R)
         b(.937*s,h+.764,.372*t,.056,.063,.179,STEEL)
         b(.752*s,h+1.108,.998*t,.089,.068,.831,paint,0,0,t*.688)
       }
       if(raised){
         b(1.131*s,1.041,0,.18,2.082,.418,RED)
         b(.884*s,.495,0,.464,.15,3.554,STEEL)
         b(1.131*s,2.135,0,.22,.147,.417,ORANGE,1.3)
       }
     }
     hot(0,h+.726,-2.25,IVORY,1.017)
   })
   break
 }
 case 'palm':
 case 'orchid':
 case 'wreath':
 case 'candle':
   base(1.51,1.376,key==='candle'?'wood':'plant',()=>{
     c(0,.363,0,.551,.715,TILE,0,12,.644)
     c(0,.696,0,.686,.109,GOLD,0,12)
     c(0,.748,0,.584,.023,WOOD)
     if(key==='palm'){
       c(0,1.111,0,.091,.865,BRASS,0,7,.062)
       leaves(0,1.37,0,1.077)
       leaves(.211,.788,-.103,.549)
     }else if(key==='orchid'){
       leaves(0,.726,0,.797)
       for(const s of sides){
         line(0,.785,0,.326*s,1.422,-.138,.036,LEAF)
         bouquet(.326*s,1.427,-.138)
       }
     }else if(key==='wreath'){
       c(0,1.176,0,.05,.964,BRASS)
       for(let i=0;i<15;i++){
         const th=i*.419
         o(.517*Math.cos(th),1.531+Math.sin(th)*.478,0,.181,.169,.178,LEAF)
         o(.517*Math.cos(th),1.531+Math.sin(th)*.478,.149,.089,.098,.083,roll([IVORY,RED,0xffa3b0]),.98)
       }
       b(0,1.262,.268,1.12,.214,.037,IVORY,0,0,0,.221)
     }else{
       for(let i=-2;i<=2;i++)gilt(i*.216,.772,0,.621-.127*Math.abs(i))
       hot(0,1.37,0,0xff8644,.951)
     }
   })
   break
 case 'casket':
 case 'grave':
   base(2.375,1.177,'wood',()=>{
     const grave=key==='grave'
     b(0,.205,0,2.364,.389,1.157,grave?IRON:DARK)
     b(0,.463,0,2.301,.163,1.106,grave?STEEL:BRASS)
     if(grave){
       b(-.751,.87,0,.278,.922,.912,TILE)
       b(-.764,1.348,0,.346,.17,.935,STEEL)
       sign('IN PEACE',.33,.555,0,.884,.23,DARK)
       if(rand()<.67)bouquet(.884,.574,.126)
     }else{
       b(0,.814,0,2.177,.619,.956,0x512433)
       b(0,1.135,0,2.256,.103,1.011,BRASS)
       b(0,1.224,0,2.181,.146,.947,WOOD)
       trim(0,1.304,0,2.061,.819,.029,GOLD)
       b(-.331,1.326,0,.819,.029,.076,GOLD)
       b(-.468,1.326,0,.066,.03,.399,GOLD)
       for(const j of [-1,0,1])b(j*.68,.761,.482,.345,.069,.119,GOLD)
       bouquet(.564,1.299,0)
     }
   })
   break
 case 'pool':
 case 'pond':
 case 'ice':
   base(2.578,2.298,key==='ice'?'window':'metal',()=>{
     const col=key==='pond'?0x207262:0x5293c1
     b(0,.27,0,2.568,.53,2.271,STEEL)
     b(0,.571,0,2.361,.138,2.042,col,.731)
     trim(0,.654,0,2.416,2.112,.131,IVORY)
     for(const s of sides){
       b(0,.366,1.147*s,2.526,.112,.029,col,1.059)
       ring(s*.453,.665,s*.296,.391,.025,0x94cce9,.92,14)
       if(key==='pond'){
         c(.651*s,.673,.677*s,.262,.034,LEAF)
         bouquet(.651*s,.69,.677*s,.144)
       }else if(key==='pool'){
         line(.247*s,.663,.587,.247*s,.918,1.081,.055,IRON)
         line(.247*s,.918,1.081,.247*s,.662,1.17,.058,IRON)
       }else{
         b(s*.594,.932,0,.739,.681,1.352,0x96cfec,.98,.15*s)
         b(s*.51,1.315,.142,.604,.126,.902,IVORY)
       }
     }
     hot(0,.808,0,0x56cfff,.871)
   })
   break
 case 'statue':
 case 'sphere':
 case 'sculpt':
 case 'canvas':
   base(2.341,1.187,'wood',()=>{
     b(0,.238,0,2.33,.469,1.164,0x8a7a7c)
     b(0,.495,0,2.372,.061,1.191,GOLD)
     if(key==='canvas'){
       b(0,1.217,0,2.237,1.527,.097,BLACK)
       many(8,i=>b((i-3.5)*.25,1.277,.063,.18,.244+rand()*.957,.024,roll([a,f,IVORY]),1.284))
       b(0,1.979,0,2.302,.087,.117,IVORY,1.288)
     }else if(key==='statue'){
       c(0,.922,0,.344,.918,STEEL,0,9,.218)
       o(0,1.459,0,.315,.357,.236,IVORY)
       o(0,1.906,0,.15,.183,.147,IVORY)
       for(const s of sides){
         b(.431*s,1.635,0,.759,.135,.113,STEEL,0,0,0,s*.373)
         for(let i=0;i<5;i++)o((.34+.109*i)*s,1.58+i*.079,-.164,.075,.387,.172,IVORY)
       }
     }else if(key==='sculpt'){
       for(let i=0;i<6;i++){
         const h=.858+Math.cos(i+v.index)*.344+rand()*.382
         b((i-2.5)*.314,.522+h/2,0,.211,h,.246,i%2?a:f,1.074,0,0,.242)
       }
     }else{
       o(0,1.203,0,.691,.691,.691,0x688c9e,.829)
       ring(0,1.366,0,.789,.064,f,1.393)
       ring(0,1.086,0,.942,.044,GOLD,1.262)
     }
     hot(0,.579,.53,f,1.06)
   })
   break
 case 'fruit':
 case 'fish':
   base(2.506,1.252,'counter',()=>{
     tabletop(.842,2.459,1.222)
     for(const s of sides){
       trim(s*.59,.94,0,1.127,1.116,.089,BRASS)
       b(s*.59,.903,0,1.012,.076,.981,key==='fish'?IVORY:IRON)
       if(key==='fish'){
         many(4,i=>{
           const x=s*.59,z=(i-1.5)*.225
           o(x,.998,z,.344,.103,.089,i%2?STEEL:0xc48276)
           b(x-.317,1.016,z,.123,.067,.109,RED,0,.829)
           c(x+.199,1.083,z,.026,.018,BLACK,0,6)
         })
       }else{
         const col=roll([RED,ORANGE,0x7ab03a,0xeaba4a])
         many(20,i=>o(s*.592+((i%5)-2)*.176,1.043,.247*(Math.floor(i/5)-1.5),.089,.111,.096,col))
       }
       b(s*.599,1.157,-.459,.39,.323,.029,BLACK)
       sign(s===1?'$ 7':'$ 5',s*.599,1.146,-.437,.293,.149,IVORY,null,0,0)
     }
   })
   break
 case 'ring':
   base(2.53,2.5,'wood',()=>{
     b(0,.257,0,2.526,.512,2.505,BLUE)
     b(0,.53,0,2.507,.046,2.476,0xb6ccdb)
     for(const s of sides)for(const t of sides)c(s*1.186,1.024,t*1.184,.091,1.192,s===1?RED:BLUE)
     for(const s of sides)many(3,i=>{
       b(0,.866+i*.273,1.195*s,2.392,.036,.035,[BLUE,IVORY,RED][i])
       b(s*1.189,.866+i*.273,0,.036,.035,2.387,[BLUE,IVORY,RED][i])
     })
     ring(0,.565,0,.638,.079,RED)
     sign('RLB',0,.58,0,1.036,.367,BLUE)
   })
   break
 case 'bagstand':
 case 'bell':
 case 'gym':
 case 'treadmill':{
   base(1.355,2.131,'metal',()=>{
     b(0,.129,0,1.301,.259,2.102,DARK)
     if(key==='treadmill'){
       b(0,.269,0,1.038,.026,1.817,IRON)
       for(const s of sides){
         line(s*.557,.166,-.741,s*.557,1.202,-.455,.062,STEEL)
         b(s*.553,.953,-.274,.092,.064,.814,STEEL)
       }
       b(0,1.171,-.467,1.173,.154,.432,BLACK)
       b(0,1.248,-.453,.646,.061,.301,f,1.248)
       many(8,i=>b(0,.288,i*.206-.665,.824,.016,.016,BLACK))
     }else if(key==='bagstand'){
       b(0,1.166,-.706,.164,1.967,.19,STEEL)
       b(0,2.042,-.245,.145,.12,1.119,IRON)
       line(0,2.036,.25,0,1.566,.25,.046,IRON)
       c(0,1.027,.25,.344,1.204,RED,0,12)
       for(const t of sides)c(0,1.047+.422*t,.25,.354,.061,DARK,0,12)
     }else if(key==='bell'){
       b(0,.531,0,1.225,.577,2.018,WOOD)
       c(0,.949,-.421,.416,.311,GOLD,0,12,.182)
       c(0,1.198,-.421,.061,.211,IRON)
       for(const s of sides)o(s*.242,.957,.349,.178,.178,.254,RED)
     }else{
       b(0,.394,.121,.516,.277,1.523,RED)
       for(const s of sides){
         b(.519*s,.661,-.576,.085,1.138,.115,STEEL)
         c(s*.522,1.114,-.59,.287,.204,DARK,0,12,.287,0,R)
         c(.506*s,.325,.521,.258,.116,IRON,0,12,.258,0,R)
       }
       line(-.721,1.114,-.589,.721,1.114,-.589,.051,STEEL)
     }
   })
   break
 }
 case 'bed':
 case 'towel':
 case 'skate':
 case 'ballrack':
 case 'lane':{
   const bed=key==='bed'
   base(2.311,1.108,'metal',()=>{
     tabletop(.737,2.298,1.09,STEEL)
     if(bed){
       b(0,.837,0,2.228,.183,1.013,IVORY)
       b(.438,.949,0,1.197,.131,1.022,0x469b9e)
       b(-.721,.998,0,.462,.167,.812,0xe6e5de)
       for(const s of sides){
         b(.113,1.039,.54*s,1.287,.075,.064,STEEL)
         for(const t of sides)b(.122+.57*t,.927,.54*s,.062,.268,.061,IRON)
       }
     }else if(key==='lane'){
       b(0,.762,0,2.291,.079,1.086,BRASS)
       for(let i=0;i<4;i++)for(let j=0;j<=i;j++){
         const x=(j-i*.5)*.344,z=-.398+.272*i
         c(x,.906,z,.096,.21,IVORY,0,7,.055)
         c(x,1.041,z,.059,.066,RED,0,7)
         o(x,1.116,z,.063,.073,.063,IVORY)
       }
     }else if(key==='ballrack'){
       for(const s of sides)many(4,i=>{
         const x=(i-1.5)*.489
         o(x,.965,.236*s,.225,.225,.225,roll([a,f,ORANGE,RED,BLUE,DARK]))
         c(x,1.192,.236*s,.024,.009,BLACK,0,6)
       })
     }else for(const s of sides)many(4,i=>{
       const x=(i-1.5)*.527,z=.264*s
       if(key==='skate'){
         b(x,.926,z,.199,.376,.263,BLUE)
         b(x,.816,z+.079,.197,.138,.36,IVORY)
       }else linen(x,.748,z,i%2?IVORY:STEEL)
     })
   })
   break
 }
 default:return false
 }
 return true
}
