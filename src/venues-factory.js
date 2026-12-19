import {R,sides,many,BLACK,DARK,IRON,STEEL,IVORY,GOLD,BRASS,WOOD,RED,ORANGE,BLUE,LEAF} from './venues-kit.js'

// Graphic shapes on the upper surfaces stay readable while the player passes
// behind a piece. The moving parts sit in pools of individual colored light.
export function factory(key,g,v){
 const {b,c,sign,base,o,line,rand,roll,trim,boxes,panel,hot,dial,glow}=g
 const {accent:a,fill:f}=v
 function plinth(w,h,d,color=IRON){
   b(0,h*.5,0,w,h,d,color)
   b(0,.101,0,w+.048,.178,d+.067,BLACK)
   b(0,h-.08,0,w+.03,.056,d+.034,STEEL)
 }
 function rackFace(x,y,z,w){
   b(x,y,z,w,.13,.082,DARK)
   for(const s of sides)b(x+s*w*.425,y,z+.056,.043,.09,.041,STEEL)
   many(5,j=>b(x+w*.073*(j-2),y,z+.048,.034,.04,.02,rand()>.37?f:RED,1.1))
 }
 switch(key){
 case 'press':
   base(2.45,1.41,'metal',()=>{
     plinth(2.42,.69,1.39,BLUE)
     for(const s of sides){
       b(.971*s,1.036,-.19,.32,.844,.94,IRON)
       c(.735*s,.964,-.36,.086,.71,STEEL)
       dial(.97*s,1.037,.312)
     }
     c(0,.787,.112,.49,.142,STEEL,0,20)
     c(0,.866,.11,.433,.022,BLACK,0,24)
     c(0,.886,.11,.135,.024,a,1.2,16)
     c(0,1.199,.08,.438,.157,IRON)
     c(0,1.34,.08,.237,.32,GOLD)
     b(0,1.5,-.069,2.46,.265,1.035,DARK)
     sign('MONO    33',0,1.643,-.073,1.41,.377,IVORY)
     b(0,1.404,.453,1.931,.042,.061,f,1.6)
     hot(0,1.14,.72,f,.82)
   })
   break
 case 'print':
 case 'belt':{
   const printing=key==='print'
   base(2.733,1.36,'metal',()=>{
     plinth(2.711,.63,1.211,printing?0x506347:IRON)
     many(12,i=>c((i-5.5)*.211,.745,0,.097,1.2,STEEL,0,7,.097,R))
     for(const s of sides)b(0,.73,.636*s,2.746,.261,.086,ORANGE)
     if(printing){
       for(const s of sides){
         b(0,1.126,s*.616,1.466,.66,.126,IRON)
         c(.448*s,1.147,0,.322,1.157,s===1?IVORY:BLACK,0,14,.322,R)
         c(.448*s,1.147,.692,.157,.116,STEEL,0,12,.157,R)
       }
       for(const u of [-1,1])many(6,j=>b(u*1.013,.87+j*.023,0,.607,.02,.93,IVORY,0,.032*j))
       sign('THE LEDGER',1.013,1.01,-.15,.784,.224,BLACK,null,R)
       many(4,i=>b(-1.05,1.007,i*.144-.212,.399,.011,.055,IRON))
     }else{
       boxes(-.86,.84,0,BRASS,.69)
       boxes(.795,.84,.04,0xa56938,.61)
       for(const s of sides)b(0,1.221,s*.623,.191,1.18,.128,BLACK)
       b(0,1.828,0,.32,.144,1.382,DARK)
       b(0,1.747,0,.11,.048,1.14,RED,2.5)
     }
   })
   break
 }
 case 'rack':
 case 'battery':
 case 'tv':{
   const tv=key==='tv',power=key==='battery'
   base(2.185,1.105,tv?'screen':'metal',()=>{
     plinth(2.177,.297,1.098)
     if(power){
       for(const s of sides){
         b(s*.516,.626,0,.968,.711,.925,IRON)
         b(s*.516,1.009,0,.947,.079,.81,BLACK)
         for(const t of sides)c(s*.516,1.116,t*.251,.122,.134,t>0?RED:BLUE,1.1)
         line(s*.516,1.18,-.24,s*.516,1.447,0,.031,ORANGE)
         line(s*.516,1.447,0,s*.516,1.18,.24,.031,ORANGE)
         sign('DC',s*.514,.68,.47,.41,.197,IVORY,null,0,0)
       }
     }else for(const s of sides){
       const x=s*.518
       b(x,.991,0,.994,1.426,.91,IRON)
       if(tv){
         for(const h of [.638,1.329]){
           b(x,h,.445,.908,.617,.084,BLACK)
           many(7,i=>b(x+(i-3)*.114,h,.492,.114,.507,.019,[a,IVORY,f,LEAF,RED,BLUE,GOLD][i],.91))
         }
       }else{
         many(8,i=>rackFace(x,.422+i*.154,.47,.866))
         for(const t of sides)line(x+t*.388,.32,-.514,x+t*.388,1.57,-.514,.025,t>0?a:f)
       }
       many(9,i=>b(x,1.711,(i-4)*.072,.696,.019,.033,BLACK))
       b(x,1.72,.398,.764,.038,.05,s>0?a:f,1.42)
     }
     hot(0,1.449,.588,f,.86)
   })
   break
 }
 case 'hvac':
 case 'kettle':
 case 'boiler':
 case 'coil':
   base(2.47,1.233,'metal',()=>{
     const fan=key==='hvac',coil=key==='coil',h=fan?1.12:.26
     plinth(2.449,h,1.228,fan?STEEL:IRON)
     for(const s of sides){
       const x=.587*s
       if(fan){
         c(x,h+.051,0,.506,.089,DARK,0,16)
         c(x,h+.098,0,.118,.06,STEEL)
         many(7,i=>b(x,h+.111,0,.917,.023,.041,IRON,0,i*Math.PI/7))
         many(13,i=>b(x,h*.535+(i-6)*.058,.62,1.031,.029,.048,DARK))
       }else if(coil){
         c(x,.887,0,.198,1.274,STEEL)
         many(8,j=>c(x,.391+j*.161,0,.373,.093,j%2?IVORY:BLUE,0,12,.365))
         o(x,1.747,0,.224,.224,.224,a,1.54)
         line(x,1.781,0,0,1.334,.076,.039,ORANGE)
       }else{
         const col=key==='boiler'?0x944520:STEEL
         c(x,.961,0,.464,1.47,col,0,14)
         for(const y of [.41,.73,1.34,1.6])c(x,y,0,.489,.073,IRON,0,14)
         c(x,1.711,0,.412,.06,BLACK)
         c(x,1.811,0,.18,.151,BRASS)
         dial(x,1.21,.474)
         for(const t of sides)b(x+.21*t,.892,.429,.057,.678,.061,STEEL)
         line(x,1.91,0,0,1.91,0,.062,STEEL)
       }
     }
     if(coil)hot(0,1.742,0,f,1.34)
   })
   break
 case 'reel':
 case 'drum':
 case 'tire':{
   const tire=key==='tire',reel=key==='reel'
   base(1.967,1.04,'metal',()=>{
     b(0,.086,0,1.936,.169,1.041,WOOD)
     for(const s of sides){
       const x=s*.469
       if(reel){
         for(const h of [.211,1.106])c(x,h,0,.432,.098,BRASS,0,12)
         many(8,i=>c(x,.312+.102*i,0,.391,.091,s===1?ORANGE:LEAF,0,12))
         c(x,1.157,0,.143,.046,BLACK)
         many(5,i=>b(x,1.164,(i-2)*.144,.446,.009,.014,WOOD))
       }else if(tire){
         many(s===1?5:3,i=>{
           c(x,.29+i*.243,0,.441,.222,BLACK,0,12)
           c(x,.29+i*.243,0,.446,.056,IRON,0,12)
           c(x,.407+i*.243,0,.309,.021,IRON,0,12)
           c(x,.421+i*.243,0,.243,.014,DARK)
         })
       }else{
         c(x,.713,0,.426,1.124,s>0?BLUE:RED,0,12)
         many(4,i=>c(x,.214+.333*i,0,.438,.053,DARK,0,12))
         c(x+.222,1.297,.07,.066,.041,GOLD)
         sign('08',x,1.29,-.09,.361,.239,IVORY)
       }
     }
   })
   break
 }
 case 'loader':
   base(1.761,2.817,'metal',()=>{
     b(0,.506,-.25,1.662,.773,1.912,0xd7801c)
     b(0,.91,-.861,1.65,.499,.585,ORANGE)
     b(0,1.09,-.171,.759,.3,.96,DARK)
     b(0,1.289,-.439,.772,.558,.159,IRON)
     for(const s of sides){
       b(.751*s,1.463,0,.096,1.372,1.15,IRON)
       b(.751*s,1.451,0,.124,1.126,.946,0x3b5465)
       for(const t of sides)c(.748*s,.311,-.218+.665*t,.325,.253,BLACK,0,12,.325,0,R)
       b(.506*s,1.151,.74,.139,2.217,.153,BLACK)
       b(.506*s,.19,1.029,.167,.128,.955,STEEL)
     }
     b(0,1.961,0,1.677,.194,1.192,BRASS)
     b(0,2.136,-.336,.291,.199,.238,a,1.83)
     glow(0,2.241,-.37,a,1.45,.71)
     b(0,.8,.866,1.31,.34,.09,STEEL)
   })
   break
 case 'box':
 case 'salt':
 case 'container':
 case 'trunk':
 case 'case':
   base(2.259,1.547,key==='box'||key==='salt'?'wood':'metal',()=>{
     if(key==='container'){
       plinth(2.187,1.509,1.513,roll([RED,BLUE,0x2a6673,BRASS]))
       many(11,i=>{
         b((i-5)*.198,1.527,0,.054,.06,1.48,IRON)
         b((i-5)*.198,.79,.763,.064,1.283,.026,IRON)
       })
       for(const s of sides)b(s*1.084,.791,.775,.059,1.431,.047,STEEL)
       sign('PA   71',0,1.575,0,1.534,.451,IVORY,BLACK)
     }else if(key==='box'||key==='salt'){
       many(7,i=>b(0,.121,(i-3)*.219,2.231,.212,.178,WOOD))
       for(const s of sides)for(const t of sides){
         many(1+Math.floor(rand()*2),j=>{
           const x=s*.512,z=t*.359,h=.227+j*.578
           if(key==='salt'){
             for(let i=0;i<3;i++){
               b(x,h+.092+i*.194,z,.95,.185,.596,IVORY,0,(i-1)*.047)
               b(x,h+.092+i*.194,z,.209,.192,.613,BLUE,.86)
             }
           }else boxes(x,h,z,roll([BRASS,0xb08157,0x946d58]),.664)
         })
       }
     }else{
       plinth(2.212,.864,1.492,key==='case'?DARK:WOOD)
       trim(0,.87,0,2.168,1.445,.049,STEEL)
       for(const s of sides){
         b(s*.759,.483,0,.091,.85,1.552,key==='case'?STEEL:GOLD)
         b(s*.759,.591,.793,.117,.201,.041,BLACK)
       }
       b(0,.56,.758,.453,.15,.072,STEEL)
       sign(key==='case'?'FRAGILE':'ORPHEUM',0,.881,0,1.117,.325,IVORY)
     }
   })
   break
 case 'tool':
 case 'cart':
 case 'freezer':
 case 'washer':
   base(2.135,1.049,'metal',()=>{
     const washer=key==='washer',tool=key==='tool',cart=key==='cart'
     if(cart){
       for(const s of sides)for(const t of sides){
         c(s*.829,.144,t*.358,.137,.099,BLACK,0,8,.137,R)
         b(s*.879,.641,t*.382,.072,1.172,.081,STEEL)
       }
       b(0,.291,0,1.956,.13,.881,IRON)
       boxes(-.495,.359,0,BRASS,.654)
       boxes(.398,.359,0,IVORY,.556)
       for(const s of sides)many(3,i=>b(0,.543+.287*i,s*.444,1.924,.047,.044,STEEL))
       b(-.907,1.222,0,.067,.063,.979,RED)
     }else{
       plinth(2.087,1.094,1.003,tool?RED:STEEL)
       for(const s of sides){
         const x=s*.498
         if(washer){
           c(x,.608,.538,.378,.112,IRON,0,12,.378,R)
           c(x,.608,.611,.313,.033,0x233b56,0,12,.313,R)
           c(x-.051,.522,.633,.171,.019,BLUE,.89,10,.171,R)
           panel(x,1.114,.222,.797,.372,f)
         }else if(tool){
           many(4,i=>{
             b(x,.313+i*.181,.51,.922,.165,.033,WOOD)
             b(x,.37+i*.181,.543,.639,.027,.021,STEEL)
           })
           many(4,i=>b(x-.228+i*.141,1.121,0,.063,.06,.566,rand()>.55?IRON:GOLD,0,rand()*.5))
         }else{
           b(x,1.131,0,.926,.061,.956,0x538ca6,.91)
           b(x,1.178,.347,.443,.066,.091,STEEL)
           b(x,.469,.534,.916,.41,.031,BLUE)
           many(4,i=>b(x,.346+i*.078,.558,.709,.021,.032,IVORY))
         }
       }
     }
   })
   break
 case 'fence':
 case 'barrier':{
   const fence=key==='fence'
   base(2.6,.526,'metal',()=>{
     b(0,.141,0,2.571,.28,.5,DARK)
     for(const s of sides)b(s*1.176,.819,0,.111,1.592,.12,STEEL)
     if(fence){
       b(0,1.568,0,2.435,.074,.088,STEEL)
       for(let u=-1;u<1;u+=.2)for(const s of sides)line(u-.128*s,.281,0,u+.188*s,1.5,0,.011,STEEL)
     }else{
       b(0,.763,0,2.548,.816,.188,ORANGE)
       many(7,i=>b((i-3)*.343,.762,.119,.168,.767,.041,IVORY,.84,0,0,-.313))
       for(const s of sides)c(s*1.172,1.582,0,.116,.228,ORANGE,1.559)
     }
   })
   break
 }
 case 'mast':
 case 'tower':
 case 'scope':
 case 'dish':{
   const dish=key==='dish',scope=key==='scope',tower=key==='tower'
   base(1.81,1.715,'metal',()=>{
     c(0,.197,0,.876,.397,DARK,0,12)
     c(0,.417,0,.841,.077,STEEL,0,12)
     if(dish){
       c(0,.948,0,.149,1.19,IRON)
       c(0,1.614,0,.178,.421,STEEL,0,16,.901,.518)
       c(0,1.823,.119,.834,.024,0x547281,0,16,.834,.518)
       for(const s of sides)line(.682*s,1.872,.148,0,2.224,.423,.029,BLACK)
       c(0,2.183,.431,.11,.134,GOLD,0,12,.11,.517)
     }else if(scope){
       for(let i=0;i<3;i++)line(Math.sin(i*2.09)*.686,.449,Math.cos(i*2.09)*.686,0,1.551,0,.053,STEEL)
       c(0,1.681,0,.211,1.928,IVORY,0,12,.297,1.042)
       c(0,2.122,.756,.34,.278,DARK,0,12,.34,1.042)
       c(0,2.194,.876,.298,.029,BLUE,1.36,12,.298,1.042)
       b(.254,1.616,.24,.165,.235,.377,IRON)
     }else{
       for(const s of sides)for(const t of sides)line(s*.515,.43,t*.515,s*.219,2.59,t*.219,.044,STEEL)
       for(const t of sides)many(3,i=>line(i%2?.482:-.453,.48+i*.673,t*.37,i%2?-.361:.395,1.148+i*.673,t*.37,.047,RED))
       for(const y of [.892,1.7,2.411])trim(0,y,0,1.112-.219*y,1.112-.219*y,.073,IVORY)
       c(0,2.712,0,.071,1.38,RED)
       c(0,3.41,0,.115,.228,a,2.36)
       hot(0,3.482,0,a,1.54)
       if(tower)for(const s of sides)b(.457*s,2.319,0,.219,1.115,.23,IVORY)
     }
   })
   break
 }
 default:return false
 }
 return true
}
