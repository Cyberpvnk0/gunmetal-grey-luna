// Exterior set dressing. One deterministic stream per scene, isolated from play.
const PI=Math.PI, sin=Math.sin, cos=Math.cos
const ink=0x131c2c, tire=0x111725, steel=0x73849b, iron=0x344154, zinc=0x9aafbe,
      white=0xc4d6e4, night=0x0d1422, brass=0xc18a55, red=0xe92d46,
      amber=0xff882d, ice=0x68e5ff, coral=0xff1955, yellow=0xffbd1d
function stream(seed){
  return (lo=0,hi=1)=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return lo+(hi-lo)*seed/4294967296
  }
}

function scene(api,seed){
  const r=stream(seed)
  function local(x=0,y=0,z=0,rot=0){
    const h=cos(rot),v=sin(rot)
    const X=(u,w)=>x+u*h+w*v,Z=(u,w)=>z+w*h-u*v
    const mat=(m,e)=>e?api.neon(m,e):m
    return {
      r,local,api,
      b:(u,t,w,a,l,d,m,e=0,theta=0,p=0,q=0)=>api.box(X(u,w),t+y,Z(u,w),a,l,d,mat(m,e),rot+theta,p,q),
      c:(u,t,w,a,l,m,e=0,q=0,theta=0,n=10,top=a)=>api.cyl(X(u,w),t+y,Z(u,w),a,l,mat(m,e),n,top,theta+rot,0,q),
      sphere:(u,t,w,a,l,d,m)=>api.ball(X(u,w),t+y,Z(u,w),a,l,d,m,rot),
      tag:(text,u,t,w,a,l,m,bg=null,theta=0,p=-PI/2)=>api.sign(text,X(u,w),t+y,Z(u,w),a,l,m,bg,rot+theta,p),
      lamp:(u,t,w,m,a,l)=>api.light(X(u,w),t+y,Z(u,w),m,a,l),
      glow:(u,t,w,m,a,l)=>api.glow(X(u,w),t+y,Z(u,w),m,a,l),
      bar:(u,t,w,U,T,W,a,m)=>api.rod(X(u,w),t+y,Z(u,w),X(U,W),T+y,Z(U,W),a,m,6),
      stop:(u,w,a,d)=>api.block(X(u,w),Z(u,w),a,d),
      shade:(u,w,a,d,opacity=.64,t=.031)=>api.shadow(X(u,w),Z(u,w),a*.5,d*.5,opacity,t+y,rot)
    }
  }
  return local()
}

// Sloped glass, tapered pillars, wing mirrors, running lights and taxi medallion.
function car(g,x,z,taxi,yaw=0,paint=0x28384d){
  g.api.fragile('car',()=>{
    const {b,c,tag,lamp,glow}=g.local(x,0,z,yaw), body=taxi?0xe8900b:paint, glass=0x17293b
    g.stop(x,z,2.04,4.38)
    g.shade(x,z,3.25,5.83)
    b(0,.29,0,1.72,.22,4.25,tire)
    b(0,.61,0,1.891,.53,3.968,body)
    b(0,.593,0,1.669,.49,4.397,body)
    b(0,.878,-1.497,1.697,.108,1.184,body,0,0,-.049)
    b(0,.88,1.635,1.671,.1,.889,body)
    b(0,.956,.161,1.733,.134,2.341,night)
    b(0,1.172,.186,1.513,.425,1.967,glass)
    b(0,1.161,-.943,1.584,.041,.873,0x28455b,0,0,-.565)
    b(0,1.141,1.314,1.591,.033,.756,0x243d54,0,0,.682)
    b(0,1.331,1.13,1.544,.016,.086,night,0,0,.682)
    for(let j=-1;j<=1;j++)
      b(0,1.161+j*.106,1.358-j*.128,1.41,.012,.012,0x223244)
    b(0,.617,-2.21,.998,.284,.03,tire)
    b(0,.409,-2.189,1.486,.082,.09,ink)
    b(0,.922,-2.068,.151,.032,.088,zinc,0,.052)
    b(0,.479,2.183,1.53,.103,.073,ink)
    b(0,.577,2.235,.441,.169,.051,0xffb33d)
    b(0,.887,2.092,1.667,.05,.131,body,0,0,.105)
    b(0,1.398,.186,1.467,.079,1.638,body)
    b(0,1.343,1.099,.587,.049,.054,0xeb2924,.887)
    for(const s of [-1,1]){
      b(.879*s,.878,.028,.08,.063,2.846,body)
      b(.867*s,.919,.13,.038,.023,2.733,zinc)
      b(.802*s,1.156,.143,.04,.513,2.146,glass,0,0,0,.232*s)
      b(.826*s,1.127,.165,.052,.51,.107,night,0,0,0,.232*s)
      b(.815*s,1.159,-.949,.094,.079,.884,body,0,-.132*s,-.583)
      b(.811*s,1.163,1.291,.143,.092,.828,body,0,.147*s,.701)
      b(.75*s,1.372,.193,.098,.108,1.661,body,0,0,0,.319*s)
      b(.68*s,1.439,.209,.026,.015,1.466,iron)
      b(.975*s,1.022,-.842,.241,.128,.183,body,0,-.242*s)
      b(.986*s,1.012,-.752,.218,.099,.021,night,0,-.242*s)
      b(.882*s,.629,-2.013,.167,.498,.316,body,0,-.486*s)
      b(.882*s,.629,2.013,.167,.498,.316,body,0,.486*s)
      b(.741*s,.902,-1.688,.047,.031,.742,body,0,-.168*s,-.025)
      b(.628*s,.776,-2.19,.426,.137,.092,0xc0f6ff,2.27)
      b(.832*s,.802,-2.076,.147,.094,.277,0xd7ffff,1.637, -.276*s)
      b(.718*s,.727,2.214,.347,.129,.04,0xfc1824,1.963)
      b(.875*s,.728,2.052,.151,.13,.291,0xf82823,1.721,.357*s)
      glow(.718*s,.742,2.272,0xff1623,.763,.424)
      for(const a of [-1,1]){
        const az=a*1.46
        c(.864*s,.35,az,.344,.24,tire,0,PI/2)
        c(.987*s,.35,az,.229,.019,steel,0,PI/2)
        c(.994*s,.35,az,.084,.028,night,0,PI/2)
        b(.954*s,.78,a*.53+.49,.035,.049,.232,zinc)
      }
      b(.947*s,.61,.13,.032,.58,.028,iron)
      if(taxi){
        c(s*.947,.653,-.46,.21,.019,night,0,PI/2)
        for(let j=-4;j<=4;j++)b(s*.806,1.418,j*.151+.219,.076,.031,.078,j%2===0?ink:0xe6c375)
      }
    }
    lamp(0,.73,2.45,0xff152c,2.35,1.4)
    lamp(0,.78,-2.94,0x9ce9ff,3.5,1.7)
    if(taxi){
      b(0,1.491,.16,1.2,.139,.44,night)
      b(0,1.618,.16,1.12,.196,.39,0xffd479,1.09)
      tag('TAXI',0,1.729,.16,.966,.302,0xffc436,night)
    }else{
      b(0,1.448,-.116,1.213,.015,.758,glass)
      b(0,1.468,-.116,1.147,.015,.706,0x234059)
      b(0,1.512,.852,.063,.156,.108,glass,0,0,.301)
    }
  })
}

function litter(g,x,z,radius,n,y=.02){
  const {r,b,c}=g
  for(let i=0;i<n;i++){
    const px=x+r(-radius,radius),pz=z+r(-radius,radius),ang=r(0,PI),size=r(.035,.13)
    if(i===0||r()<.08){
      c(px,y+.059,pz,.059,.164,r()<.45?red:white,0,PI/2,ang)
      c(px,y+.059,pz,.06,.032,zinc,0,PI/2,ang)
    }else if(i===1||r()<.17){
      b(px,y+.008,pz,.24,.01,.34,0x97988e,0,ang)
      for(let j=-1;j<=1;j++)
        b(px+.05*j*sin(ang),y+.016,pz+.05*j*cos(ang),.182,.01,.019,steel,0,ang)
    }else b(px,y+.008,pz,size*1.2,.01,size,r()<.4?0x897261:0x777f8a,0,ang)
  }
}

function refuse(g,x,z){
  const {b,sphere,r}=g
  g.shade(x,z,1.7,2.1)
  for(const s of [-1,0,1]){
    const xx=x+r(-.25,.25),zz=z+s*.42
    g.api.fragile('bag',()=>{
      sphere(xx,.36,zz,.34,.34,.29,s===0?iron:ink)
      b(xx,.67,zz,.117,.121,.12,ink,0,r(0,PI))
    })
  }
  litter(g,x,z,1.4,6,.055)
}

function facade(g,side,z,j){
  const shops=[
    ['MING   SEAFOOD',coral],['K-BAR',ice],['BOWERY   DELI',0xffc256],['DINER   24',0x35ffcd],
    ['J A D E',0x00efac],['PAWN',0xff4e13],['LATE   EDITION',0xcc6aff],['ORIENTAL   TEA',0xff2c32],
    ['CANAL   MARKET',0x2bd1ed],['S O H O',0xf450c9],['PEARL   RIVER',0x71d3ff],['NO   VACANCY',0xfd2245],
    ['GOLD   CITY',amber],['LAUNDRY',0x06eccf]
  ]
  const [name,accent]=shops[j], brick=[0x634048,0x485367,0x6c5756,0x2e3748][j%4]
  const {b,c,sphere,bar,tag,lamp,glow,r}=g.local(side*9.42,0,z,-side*PI/2)
  b(0,2,-3,8,10,6,brick)
  b(0,1.35,.06,7.37,2.63,.08,0x1a273a)
  const lit=j%4!==1
  for(let k=-3;k<=3;k++){
    if(lit)g.api.fragile('window',()=>b(k,1.4,.13,.93,2.33,.044,k===2?0x182334:0x365a72))
    b(k-.49,1.39,.19,.062,2.5,.092,ink)
  }
  if(lit){
    for(const h of [.78,2.16])
      b(-.77,h,.223,5.17,.045,.063,accent,1.55)
    for(let i=0;i<9;i++){
      const h=r(.15,.67)
      b(i*.54-2.96,.81+h*.5,.226,.4,h,.048,[0x512c3d,0x172537,0x99744b][i%3])
    }
    b(2.31,1.07,.26,.04,.48,.075,zinc)
  }else{
    b(0,1.22,.23,7.04,2.42,.054,iron)
    for(let k=1;k<13;k++)b(0,k*.176,.283,7,.04,.06,steel)
  }
  b(0,2.91,.136,7.43,.773,.22,ink)
  b(0,3.33,.266,7.53,.062,.156,accent,1.45)
  tag(name,0,2.94,.278,6.88,.624,accent,night,0,0)
  // Awnings seen from above with a narrow luminous edge.
  if(j%2===0){
    for(let k=-5;k<=5;k++)
      b(k*.635,2.31,.912,.637,.09,1.47,k%2===0?brick:0x2a1725,0,0,.23)
    b(0,2.06,1.61,6.99,.19,.09,ink)
    b(0,2.03,1.669,6.94,.067,.03,accent,2.1)
    tag(name,0,2.389,.93,5.48,.666,accent,null,0,-1.34)
  }
  if(j===0||j===5||j===8||j===11){
    b(2.92,3.1,1.47,.31,1.12,3.18,night)
    b(2.92,3.67,1.47,.324,.063,3.18,accent,1.9)
    tag(({0:'MING',5:'PAWN',8:'CAFE',11:'INN'})[j],2.92+.336*side,3.174,1.58,2.72,.885,accent,night,side*PI/2,-.306)
  }
  lamp(0,2.66,2.4,accent,7.88,1.62)
  glow(0,2.8,1.57,accent,2.96,.46)
  for(const k of [-2.66,-.43,1.9]){
    b(k,4.91,.03,1.59,2.02,.09,night)
    b(k,4.95,.09,1.4,1.76,.052,lit?0xffb063:0x385372,lit?.41:0)
    b(k,4.95,.127,.052,1.77,.09,ink)
    b(k,5,.138,1.51,.073,.055,ink)
    b(k,3.91,.141,1.8,.102,.41,steel)
  }
  b(0,6.31,.135,8,.16,.43,iron)
  b(0,6.86,-3,7.6,.21,5.69,ink)
  b(0,7.01,.091,8,.19,.24,steel)
  for(const k of [3.61,3.821])c(k,3.17,.24,.065,6.34,iron)
  if(j%3===1){
    for(const t of [4.1,5.09])b(-1,t,.975,4.81,.072,.083,iron)
    for(let k=-9;k<=9;k++){
      b(k*.262-1,4.08,.51,.151,.054,1.03,ink)
      b(k*.262-1,4.6,.966,.043,1.05,.046,ink)
    }
    for(let i=0;i<13;i++)
      b(.37+i*.268,4.2+i*.213,.76,.278,.07,.74,iron)
    bar(.23,5.18,.96,3.67,7.936,.96,.054,ink)
  }
  if(j%4===0){
    for(const k of [-2,0,2]){
      c(k,1.88,1.56,.019,.611,night)
      sphere(k,1.57,1.57,.225,.275,.223,g.api.neon(0xff3010,1.48))
      c(k,1.251,1.57,.074,.108,brass)
    }
  }
}

function skip(g,x,z){
  g.api.fragile('metal',()=>{
    const {b,shade,stop,c}=g
    stop(x,z,1.4,2.08)
    shade(x,z,2.2,3.1,.7,.056)
    b(x,.73,z,1.28,1.07,2.03,0x16554d)
    b(x,1.256,z,1.4,.104,2.12,ink)
    for(const side of [-1,1]){
      for(const t of [-.84,.84])c(x+.496*side,.14,z+t,.138,.106,ink,0,PI/2)
      b(x+.62*side,.786,z,.073,.841,1.2,0x287672)
      b(x+.66*side,.885,z,.036,.08,.58,white)
    }
    for(let k=-4;k<=4;k++)b(x,1.333,z+k*.216,1.34,.052,.094,iron)
    b(x-.19,1.36,z+.18,.63,.035,.724,brass,0,.16)
    b(x-.19,1.38,z+.18,.098,.015,.724,0xfab871,0,.16)
  })
}

function roadwork(g,x,z){
  g.api.fragile('wood',()=>{
    const {b,stop,shade}=g
    stop(x,z,2.74,.746)
    shade(x,z,3.85,1.31)
    b(x,.215,z,2.71,.404,.73,steel)
    b(x,.615,z,2.65,.456,.426,zinc)
    for(let j=-2;j<=2;j++)b(x+j*.451,.634,z+.22,.236,.339,.023,0xe76827,0,0,.4)
    for(const s of [-1,1]){
      b(x+s,.908,z,.14,.114,.14,night)
      b(x+s,1.003,z,.165,.126,.122,amber,1.87)
    }
  })
}


function streetVendors(g){
  const {b,c,bar,lamp,stop,tag,shade,r}=g
  // Chrome cart, warming tray, bottles, rolls and a lacquered umbrella.
  {
    g.api.fragile('counter',()=>{
      const {b,c,bar,lamp,tag}=g.local(7.718,.05,21.285,-PI/2)
      stop(7.718,21.285,1.124,2.071)
      shade(7.718,21.285,2.365,3.45)
      b(0,.618,0,1.94,.742,.968,g.api.metal(steel))
      b(0,.886,0,2.03,.089,1.065,g.api.metal(zinc))
      b(-.628,1.017,0,.616,.193,.856,iron)
      b(.122,1.013,0,.681,.119,.797,brass)
      b(.118,1.079,0,.61,.057,.692,0xd06c31,.896)
      for(let i=-1;i<=1;i++){
        b(.122+i*.155,1.173,.029,.109,.104,.444,0xc9712e)
        b(.122+i*.155,1.226,.029,.051,.056,.429,0x77221a)
      }
      b(.014,.625,.486,1.812,.447,.063,0x78213c)
      tag('HOT  DOGS',0,.645,.531,1.731,.391,0xffda6f,0x6c1b22,0,-.091)
      for(const s of [-1,1]){
        c(s*.699,.256,.407,.248,.182,night,0,PI/2,PI/2)
        c(s*.699,.256,.513,.146,.036,zinc,0,PI/2,PI/2)
        c(.793,1.142,.155*s,.091,.277,s===1?red:yellow)
        c(.793,1.337,.155*s,.07,.134,white,0,0,0,7,.014)
        bar(.519,.994,.385*s,.519,1.449,.385*s,.023,steel)
        bar(-.309,.994,.385*s,-.309,1.449,.385*s,.023,steel)
        b(.106,1.449,.385*s,.887,.074,.066,0xffd686,1.35)
      }
      c(-.626,1.707,-.186,.039,1.705,zinc)
      c(-.626,2.339,-.186,1.111,.402,0x194377,0,0,0,8,.045)
      for(let i=0;i<8;i++){
        const theta=i*PI/4,mid=theta+PI/8
        bar(-.626,2.553,-.186,-.626+1.102*sin(theta),2.154,-.186+1.102*cos(theta),.012,0xffc451)
        b(-.626+1.013*sin(mid),2.073,-.186+1.013*cos(mid),.852,.151,.034,
          i%2===0?0xdf9e25:0x275289,0,mid)
      }
      c(-.626,2.578,-.186,.079,.107,brass)
      lamp(.194,1.816,.219,0xffc069,3.954,1.604)
    })
  }
  for(const [x,z,paint] of [[-6.642,18.351,0xd22935],[6.734,3.48,0xe74635],[-6.778,-12.227,0xd8ab61],[6.711,-18.14,0xb01428]]){
    shade(x,z,.974,1.043)
    g.api.fragile('metal',()=>{
      c(x,.46,z,.192,.77,paint)
      c(x,.122,z,.264,.132,iron)
      c(x,.847,z,.237,.126,paint)
      c(x,.989,z,.212,.167,paint,0,0,0,8,.057)
      c(x,.553,z,.136,.643,paint,0,PI/2)
      for(const s of [-1,1])c(x+s*.313,.553,z,.153,.098,iron,0,PI/2)
    })
  }
  for(const [x,z] of [[-7.88,3.625],[7.714,-22.876]]){
    g.api.fragile('screen',()=>{
      shade(x,z,1.742,2.723)
      stop(x,z,.795,1.89)
      const p=g.local(x,.043,z,-Math.sign(x)*PI/2)
      for(const s of [-1,1]){
        p.b(s*.447,.539,0,.794,1.088,.664,s<0?0x224d7a:0xa73429)
        p.b(s*.447,1.183,0,.842,.213,.766,s<0?0x2a5683:0xc2312d)
        p.b(s*.447,.738,.367,.613,.55,.066,night)
        p.b(s*.447,.763,.401,.459,.436,.031,white)
        p.b(s*.447,.723,.433,.213,.222,.027,ink)
        p.b(s*.447,.896,.432,.34,.067,.024,ink)
        p.tag(s<0?'POST':'NEWS',s*.447,1.304,0,.712,.358,white,ink)
      }
    })
  }
  // Broken tar seams, curb repairs, scattered leaves and torn handbills.
  for(const side of [-1,1]){
    for(let i=0;i<72;i++){
      const z=r(-26.338,26.338),x=side*r(5.315,6.041)
      b(x,.03,z,r(.032,.13),.017,r(.06,.199),i%4===0?0xbd8044:0x3f3438,0,r(-PI,PI))
    }
    for(let j=0;j<11;j++){
      const x=side*r(1.316,3.015),z=r(-25.43,26.043)
      for(let k=0;k<4;k++)
        b(x+r(-.068,.068),.025,z+k*.256,.037,.009,.299,0x1c212c,0,r(-.492,.492))
    }
  }
}

function canal(api){
  api.bounds(18.3,52,0,23.65,0,-24.4)
  const g=scene(api,711),{b,r,c,lamp,tag,glow}=g
  api.floor(0,0,68,76,0x293448,.76,1)
  for(const side of [-1,1]){
    const curb=side*6.09
    api.floor(side*7.78,0,3.38,75,0x586578,.47,3,.04)
    b(curb,.017,0,.19,.112,65,steel)
    for(let j=-17;j<=17;j++){
      b(side*7.81,.044,j*1.74,3.27,.009,.024,0x283243)
      if(j%4===0){
        b(side*5.78,.019,j*1.74,.358,.034,.698,night)
        for(let k=-3;k<=3;k++)b(side*5.78,.038,j*1.74+k*.09,.39,.039,.032,steel)
      }
    }
    for(let j=0;j<7;j++)facade(g,side,24-j*8,j+(side>0?7:0))
    for(const z of [-19.7,-12.62,-4.84,5.57,13.32,21.54])refuse(g,side*8.95,z)
    for(let j=0;j<12;j++){
      const z=r(-26,26)
      litter(g,side*r(3.98,5.24),z,.96,6)
      api.puddle(side*r(1,5.2),z,r(.51,1.36),r(.92,3.26),.013,r(-.2,.2))
    }
    for(let z=-27;z<31;z+=4.04){
      if(Math.abs(z-20)<3||Math.abs(z+13)<2)continue
      b(side*.116,.014,z,.107,.012,3.92,0xbc8333)
      b(side*3.4,.014,z,.092,.012,1.78,0xb6b9b6)
    }
    for(const z of (side===1?[18.32,-2.21,-21.97]:[23.4,1.91,-16.78])){
      const x=side*6.36
      c(x,2.143,z,.078,4.34,iron)
      c(x,.366,z,.171,.67,night)
      c(x,.757,z,.131,.132,zinc)
      b(x-side*.786,4.275,z,1.66,.093,.124,iron)
      b(x-side*1.668,4.28,z,.733,.184,.36,ink)
      b(x-side*1.668,4.183,z,.708,.04,.34,0xffdfae,2.05)
      lamp(side*4.732,3.34,z,side===1?0xffae6a:0x80ccff,6.7,1.4)
      glow(side*4.732,4.122,z,0xffd69d,2.4,.55)
      if(side===-1){
        b(x-.438,2.857,z,.918,.255,.04,0x165045)
        tag('CANAL ST',x-.438,2.86,z+.023,.893,.22,0xd1e9d8,0x07453e,0,0)
      }
    }
  }

  // Crossings, utility covers, pavement repairs and worn paint.
  for(const z of [20.94,5.21,-14.54]){
    b(0,.021,z+2,11.83,.022,.231,0x9699a0)
    for(let k=-6;k<=6;k++){
      b(k*.927,.022,z,.58,.024,2.21,0x929ca8)
      for(let j=0;j<3;j++)
        b(k*.927+r(-.22,.22),.039,z+r(-1.05,1.05),r(.029,.158),.008,r(.04,.36),iron,0,r(-.21,.21))
    }
  }
  for(let z=-23;z<26;z+=6){
    const x=r(-3.3,3.3)
    c(x,.02,z,.455,.026,ink,0,0,0,20)
    c(x,.036,z,.39,.016,iron,0,0,0,20)
    for(let k=-2;k<=2;k++) b(x,.05,z+.109*k,.612,.012,.032,steel)
  }
  for(const args of [[-4.54,22,true,.061],[4.598,15.39,false,PI-.065],[-4.53,9.74,false,.024],
                     [-4.81,-.85,true,-.041],[4.6,-6,true,PI+.005],[-4.47,-11.56,false,0],
                     [3.2,-19.34,false,PI-.09,0x834252]])car(g,...args)
  for(const [x,z] of [[7.7,9.6],[-7.7,15],[-7.7,-6.1],[7.7,-13.42]])skip(g,x,z)
  for(const [x,z] of [[-1.1,13.82],[2,1.06],[-.65,-6.71],[-1.6,-18.52]])roadwork(g,x,z)
  for(const [x,z] of [[-2,25.27],[2.64,7.21],[1.77,-10.58],[-3,-21]])litter(g,x,z,1.2,8)
  for(const z of [-26.4,26.46]){
    for(let x=-8.1;x<9;x+=3.24)roadwork(g,x,z)
  }
  streetVendors(g)
  car(g,-4.64,-30.24,false,.091,0x4f6688)
  car(g,4.573,-31.44,true,PI-.028)
  for(const side of [-1,1]){
    b(side*9.614,2.741,-32.844,.622,6.791,9.732,iron)
    b(side*9.224,1.775,-32.983,.223,.072,8.171,0x35c0ff,1.189)
    lamp(side*7.546,1.771,-30.671,0x2990bd,5.812,1.541)
  }
  tag("DOYERS  ST",0,.041,-28.794,3.381,.744,0xd4e2ea,0x074739)
  tag('S L O W',2.097,.048,24.949,2.21,1.058,0x738192)
  tag('B U S',-1.8,.046,3.217,2.31,.951,0x788792)
  for(const e of [
    [-1.8,16],[2.85,14,'runner'],[-6.88,11.47],[1.62,9.76],
    [-2.34,6.55,'runner'],[6.9,5],[-1,2.14],[3.06,-1.7],
    [-7.21,-2],[.33,-4.36,'runner'],[-3.44,-7.93],[7,-8.82],
    [1,-10.84,'heavy'],[-2.53,-12.7],[3.45,-14.66,'runner'],[-7.14,-16.13],
    [-4.46,-20.18,'runner'],[1.08,-21.74,'ace'],[6,-22.1]
  ])api.enemy(...e)
  for(const p of [[2.03,19.66,1],[-2.01,10.01,'med'],[6.77,.1,5],[-4,-15.68,'med'],[-6,-22.14,1]])api.pick(...p)
}

function subwayCar(g,side,z,serial){
  const x=side*10.485
  const {b,c,lamp,glow,tag,bar}=g.local(x,0,z,-side*PI/2)
  const metal=g.api.metal(0x92a5bd)
  b(0,1.09,0,17.9,2.38,2.878,metal)
  b(0,2.37,0,17.9,.41,2.723,iron)
  b(0,2.64,0,17.71,.196,2.346,metal)
  for(let i=-4;i<=4;i++)
    b(0,2.754,i*.235,17.39,.043,.058,steel)
  for(const k of [-5,5]){
    b(k,2.821,0,2.46,.16,1.551,iron)
    for(let i=-5;i<=5;i++) b(k+i*.204,2.923,0,.079,.046,1.44,steel)
  }
  for(let j=-2;j<=2;j++)b(0,.472+j*.106,1.439,17.85,.032,.044,steel)
  b(0,1.576,1.439,17.9,1.12,.049,0x0d1b2a)
  b(0,2.092,1.466,17.9,.054,.046,0x00a5bb,.88)
  for(let j=-3;j<=3;j++){
    if(j%2===0){
      b(2.32*j,1.113,1.504,2.03,2.21,.058,night)
      for(const t of [-1,1]){
        const k=2.32*j+t*.482
        b(k,1.112,1.559,.929,2.145,.048,metal)
        b(k,1.482,1.599,.744,1.039,.04,night)
        g.api.fragile('window',()=>b(k,1.506,1.625,.613,.831,.016,0x5d9fb0,.43))
        b(k,.142,1.595,.876,.063,.054,amber)
      }
      lamp(2.32*j,1.92,1.86,0x54eaff,4.6,1.26)
      glow(2.32*j,1.76,1.963,0x6fe6ff,1.62,.35)
    }else {
      for(const t of [-1,1]){
        const k=2.32*j+t*.551
        g.api.fragile('window',()=>b(k,1.553,1.474,1.011,.85,.041,0x92cacc,.62))
        b(k,1.262,1.515,.836,.264,.027,iron)
        b(k+.14,1.55,1.529,.046,.887,.048,steel)
        b(k,1.92,1.537,.938,.047,.04,0xcefdfd,1.06)
      }
    }
  }
  tag(serial,7.94,1.979,1.489,1,.366,white,night,0,0)
  const n=g.local(x,0,z+8.97)
  n.b(0,1.22,0,2.751,2.457,.097,ink)
  n.b(0,1.13,.083,.887,2.234,.1,metal)
  n.b(0,1.58,.158,.656,1.031,.077,night)
  n.b(0,.43,.151,2.69,.601,.088,steel)
  n.b(0,.093,.281,1.778,.13,.344,ink)
  for(const s of [-1,1]){
    n.b(.899*s,1.529,.071,.739,.86,.048,0x375e73)
    n.bar(.685*s,.768,.137,1.093*s,.828,.137,.035,zinc)
    n.c(.921*s,.511,.164,.161,.434,ink)
    n.b(.919*s,.482,.336,.312,.22,.074,0xff394a,2.65)
    n.glow(.919*s,.482,.376,0xff2036,1.456,.8)
  }
  n.lamp(0,.872,.701,0xff1638,4.62,2.04)
  n.tag(' 4 ',0,2.284,.161,.49,.463,0xd5fff4,0x008151,0,0)
}

function bench(g,x,z,side){
  g.api.fragile('wood',()=>{
    const {b,bar}=g.local(x,0,z,side*PI/2)
    g.shade(x,z,1.55,3.97)
    g.stop(x,z,.859,3.04)
    for(let i=-2;i<=2;i++){
      b(0,.476,.127*i,2.908,.087,.104,0xae6541)
      b(0,.846+.105*i,-.327-.012*i,2.908,.092,.079,0x995736)
    }
    for(let t=-1;t<=1;t++){
      const k=1.336*t
      b(k,.219,0,.095,.426,.365,iron)
      b(k,.032,0,.183,.061,.634,ink)
      bar(k,.231,-.235,k,1.072,-.404,.05,ink)
      bar(k,.752,-.315,k,.712,.244,.044,steel)
      bar(k,.718,.244,k,.452,.247,.045,steel)
    }
  })
}

function machine(g,x,z,side,accent){
  g.api.fragile('screen',()=>{
    const {b,tag,lamp,glow}=g.local(x,0,z,side*PI/2)
    g.shade(x,z,1.77,1.89)
    g.stop(x,z,.971,1.208)
    b(0,.947,0,1.183,1.893,.911,ink)
    b(0,1.708,.462,1.071,.231,.055,accent,1.039)
    tag('EXPRESS',0,1.708,.495,.954,.19,white,night,0,0)
    g.api.fragile('window',()=>b(-.123,.976,.465,.763,1.16,.043,0x104458))
    b(.383,1.29,.468,.203,.171,.043,0x00957e,1.55)
    b(.383,.934,.465,.132,.342,.046,steel)
    b(-.105,.235,.453,.758,.162,.061,iron)
    for(let j=0;j<5;j++){
      const y=.48+j*.211
      for(let i=-2;i<=2;i++)b(-.122+i*.145,y+.089,.497,.109,.148,.058,[accent,white,red,amber,ice][(i+j+2)%5],.43)
      b(-.121,y,.554,.793,.036,.028,white,.68)
    }
    lamp(0,1,.766,accent,3.94,1.35)
    glow(0,1.502,.696,accent,1.383,.446)
  })
}


function stationBackdrop(g){
  const {b,c,tag,lamp,glow,bar,r}=g
  // Ticket hall stairhead. The lower flight continues beyond the playable platform.
  for(const s of [-1,1]){
    b(4.424*s,.414,24.439,8.768,.777,.299,ink)
    b(4.424*s,.849,24.477,8.766,.104,.429,steel)
    b(4.427*s,-.195,28,8.792,.413,7.442,0x364152)
    for(let j=0;j<15;j++){
      b(4.365*s,-.041,24.864+j*.443,8.626,.082,.191,iron)
      b(4.365*s,.022,24.927+j*.443,8.593,.062,.056,steel)
    }
    b(s*7.081,.434,28.251,.211,.848,8.129,ink)
    b(s*7.081,.871,28.251,.157,.036,8.128,0xcbffd9,1.08)
    b(s*7.176,1.29,25.391,.648,2.541,.623,0x2a3e52)
    lamp(s*7.163,2.423,25.497,0x3aebdc,6.422,1.327)
    b(s*13.281,1.339,0,1.663,4.392,71.98,0x27344c)
    b(s*17.989,-.735,0,9.927,1.532,72,ink)
    for(let j=-5;j<=5;j++){
      const z=j*6.36
      b(s*12.497,3.612,z,.744,.066,6.29,iron)
      b(s*13.376,3.571,z,.59,.107,6.261,iron)
      b(s*14.243,-.043,z,.358,.219,6.211,zinc)
      b(s*16.558,.261,z,.916,.371,5.874,iron)
      b(s*15.417,.836,z,.935,1.55,3.72,0x253544)
      b(s*15.417,1.672,z,.833,.056,3.474,0x476772)
      b(s*15.428,1.723,z-.872,.43,.051,.919,0x85d8ff,.565)
      bar(s*13.192,3.747,z+.389,s*13.192,3.747,z+5.296,.076,ink)
      bar(s*12.772,3.75,z+.033,s*12.772,3.75,z+5.991,.084,steel)
    }
    // Narrow stencilled hazard panels and dropped passes.
    for(let i=-4;i<=4;i++){
      b(s*7.763,.026,i*5.41,.238,.024,1.143,0x273144)
      for(let k=-2;k<=2;k++)
        b(s*7.763,.046,i*5.41+k*.204,.264,.013,.101,0xdca744,0,-.25*s)
      const x=s*r(1.284,6.321),z=r(-22,22)
      b(x,.044,z,.181,.01,.091,0xdba840,0,.366)
      b(x,.053,z-.016,.163,.01,.018,night,0,.366)
    }
  }
  b(0,.794,27.869,.278,1.624,7.632,iron)
  b(0,1.602,27.872,.116,.046,7.816,0x5eacc0,.873)
  tag('ATLANTIC   AV',-4.169,.092,25.786,4.41,.772,0x80b9b9,ink)
  tag('BROOKLYN',4.163,.092,25.786,4.431,.766,0xcb9e52,ink)
  for(const s of [-1,1]){
    // Suspended clocks are tied to the existing crossbeams.
    const x=6.832*s,z=s*6.888
    c(x,2.288,z+.418,.454,.194,ink,0,PI/2,PI/2,18)
    c(x,2.288,z+.519,.398,.034,0xcedeeb,.859,PI/2,PI/2,18)
    b(x+.04,2.446,z+.549,.029,.359,.034,ink,0,0,0,-.261)
    b(x+.096,2.363,z+.558,.035,.238,.034,night,0,0,0,-.997)
    for(let j=0;j<12;j++){
      b(x+.331*sin(j*PI/6),2.288+.331*cos(j*PI/6),z+.551,.028,.058,.019,ink,0,0,0,-j*PI/6)
    }
  }
  for(const [x,z] of [[3.961,18.332],[-5.543,-10.839],[4.111,-5.598]]){
    const c=g.local(x,0,z,.29)
    c.shade(0,0,1.22,1.131)
    c.b(0,.267,0,.596,.457,.358,x<0?0x9b442c:0x304b72)
    c.b(0,.286,0,.614,.036,.374,0x17202e)
    for(const k of [-1,1]){
      c.b(.172*k,.569,-.113,.027,.368,.027,zinc)
      c.c(.209*k,.081,.148,.066,.067,tire,0,PI/2)
    }
    c.b(0,.761,-.114,.423,.051,.062,ink)
  }
  for(const s of [-1,1]){
    const z=s===1?14.3:-10.48
    bar(s*17.432,-.114,z-3,s*17.432,1.962,z+3,.231,steel)
    lamp(s*13.613,3.884,z,0x668eb4,6.904,1.542)
    glow(s*13.471,3.525,z,0x4eff9d,2.824,.47)
  }
}

function atlantic(api){
  api.bounds(17.6,48,-4.73,21.74,1.68,-22.4)
  const g=scene(api,2784),{r,b,c,bar,tag,lamp,glow}=g
  api.floor(0,0,17.706,48.4,0x657381,.38,3)
  api.floor(0,0,44,77,0x171f2d,.56,1,-1.23)
  for(let j=-23;j<=23;j++)b(0,.002,j*1.01,17.444,.008,.017,iron)
  for(let j=-8;j<=8;j++)b(j,.003,0,.018,.008,48,iron)
  for(const side of [-1,1]){
    const x=side*8.47
    b(side*8.73,-.563,0,.28,1.128,48.39,iron)
    b(x,.013,0,.635,.031,48.377,0xe9a723)
    b(side*8.126,.011,0,.056,.027,48,night)
    for(let i=-69;i<=69;i++)
      b(x,.034,i*.345,.542,.024,.029,0xf3c64c)
    for(let i=-46;i<=46;i++)
      b(side*10.58,-1.119,i*.668,2.69,.184,.234,0x35343c)
    for(const u of [9.775,11.325]){
      b(side*u,-.968,0,.082,.245,68,iron)
      b(side*u,-.831,0,.15,.061,68,zinc)
    }
    // Tiled retaining wall behind the tracks.
    b(side*12.357,1,0,.382,5,72,0x42516b)
    for(let i=0;i<4;i++)b(side*12.127,.25*i,0,.096,.14,69,ink)
    b(side*12.142,1.669,0,.109,.133,72,amber,.816)
    for(let i=-4;i<=4;i++){
      const z=5.33*i
      b(side*12.091,1.112,z,.171,4.773,.25,ink)
      if((side===1&&i>0)||(side===-1&&i<0)){
        b(side*12.101,2.63,z-2.302,.241,.179,2.734,0xb5edff,1.964)
        lamp(side*11.9,2.24,z-1.948,0xf47834,5.354,1.336)
      }
    }
    for(let i=-3;i<=3;i++){
      const z=6.888*i,px=side*6.82
      g.stop(px,z,.64,.565)
      g.shade(px,z,1.84,1.77)
      b(px,.222,z,.677,.441,.619,ink)
      b(px,1.894,z,.127,3.699,.505,0x173d49)
      for(const f of [-1,1])b(px,1.806,z+f*.212,.48,3.553,.094,0x24565e)
      for(const h of [.489,1.68,2.598,3.411])b(px,h,z,.527,.131,.58,steel)
      b(px-side*.262,1.494,z,.035,1.799,.138,0x13f5dd,1.127)
      b(px,3.577,z,1.499,.115,.496,iron)
      b(px,3.494,z,1.227,.053,.201,0xa5fff8,1.687)
      bar(px,2.575,z,px+side*1.61,3.642,z,.092,ink)
      bar(px,2.667,z,px,3.621,z-1.441,.079,ink)
      if(i%2===0){
        tag('ATLANTIC',px,2.954,z+.296,.493,.442,0xb7d4e7,ink,0,0)
        lamp(px-side*.398,3.169,z,0x6cefea,6.2,1.16)
      }else{
        lamp(px-side*.873,3.016,z,0xffb16a,6.6,1.371)
      }
      glow(px,3.446,z,0xa6f4ff,2.14,.51)
      litter(g,side*r(4,5.2),z,.938,7)
      api.puddle(side*r(1.9,5.26),z-1.94,.88,1.842,.018,.042)
    }
    b(side*7.203,3.779,0,.201,.187,48.32,ink)
    // A surviving pair of station name boards above the platform edge.
    for(const z of [-10.3,10.3]){
      for(const t of [-1.27,1.27])c(side*7.204,3.451,z+t,.021,.623,zinc)
      b(side*7.203,2.9,z,.101,.712,3.919,night)
      tag('ATLANTIC TERMINAL',side*7.132,2.96,z,3.781,.581,0xf2f7ff,night,-side*PI/2,-.046)
      b(side*7.143,3.31,z,.094,.047,3.919,0xf5efbe,1.433)
    }
  }
  subwayCar(g,-1,10.66,'8519')
  subwayCar(g,1,-8.56,'8106')
  subwayCar(g,1,-26.96,'8107')
  // Central stairwells have recessed treads and weathered green balusters.
  for(const [x,z] of [[-.93,10.583],[1.8,-7.34]]){
    g.stop(x,z,3.51,4.531)
    g.shade(x,z,5.39,7.22,.45)
    b(x,.054,z,3.23,.093,4.33,night)
    for(let i=0;i<10;i++)
      b(x,.095,z+i*.411-1.868,3.143,.05,.211,0x171d32+(9-i)*0x050504)
    for(const s of [-1,1]){
      const k=x+s*1.579
      b(k,.221,z,.241,.411,4.436,iron)
      b(k,1.135,z,.133,.114,4.436,0x3e6965)
      b(k,1.096,z,.152,.041,4.431,0x57cabc,.764)
      for(let j=-6;j<=6;j++)c(k,.751,z+j*.351,.039,.835,0x28514d,0,0,0,6)
    }
    b(x,.724,z-2.165,3.419,1.348,.252,0x203942)
    b(x,.567,z+2.165,3.284,1.079,.156,night)
    tag('TRACK  4',x,.709,z+2.259,2.969,.544,0xe2f5ea,night,0,-.038)
    b(x,1.423,z-2.165,3.423,.065,.262,0x87ffc5,1.418)
    lamp(x,1.524,z-1.689,0x34ffbb,4.76,1.217)
  }
  for(const args of [[-3.52,16.7,1],[3.094,14.043,-1],[-4.717,4.581,1],[4.63,3.602,-1],[-3.438,-7.354,1],[4.64,-14.576,-1],[-4.686,-17.81,1]])
    bench(g,...args)
  for(const args of [[6.799,16.743,-1,0xff426c],[-6.73,10.177,1,0xffc161],[6.821,-3.32,-1,ice],[-6.652,-15.224,1,red]])machine(g,...args)
  // Luggage conveyor and inspection plinths.
  for(const [x,z] of [[1.24,19.327],[-.6,-.054],[-.7,-13.683]]){
    g.stop(x,z,3.066,1.39)
    g.shade(x,z,4.513,2.3)
    b(x,.38,z,2.948,.744,1.295,iron)
    for(let k=-5;k<=5;k++)b(x+k*.258,.793,z,.188,.113,1.322,steel)
    for(let i=-1;i<=1;i++){
      const u=x+i*.939,s=[ink,0x8f342a,0x75623c][i+1]
      b(u,.966,z,.748,.322,1.111,s,0,.082*i)
      b(u,1.061,z+.55,.25,.146,.063,tire)
      for(const m of [-1,1])b(u,1.14,z+m*.31,.752,.034,.074,brass,0,.061*i)
    }
  }
  stationBackdrop(g)
  b(0,2.294,-24.271,18.111,4.69,.531,0x596179)
  b(0,3.491,-23.979,17.942,1.035,.21,night)
  tag('ATLANTIC   TERMINAL',0,3.55,-23.859,8.68,.789,white,night,0,0)
  for(const s of [-1,1]){
    b(s*4.39,1.348,-23.963,8.644,2.623,.106,0x29484f)
    for(let i=0;i<11;i++){
      const x=s*(.486+i*.786)
      b(x,1.363,-23.863,.711,2.569,.127,0x406169)
      for(let j=0;j<3;j++){
        b(x,.546+j*.821,-23.789,.652,.752,.041,iron)
        b(x,.553+j*.821,-23.752,.225,.064,.062,zinc)
      }
    }
    lamp(s*4.329,2.605,-22.718,0x9fedfb,6.999,1.465)
  }
  b(1.704,1.344,-23.617,3.03,2.682,.43,ink)
  for(const s of [-1,1]){
    b(1.704+s*.712,1.058,-23.371,1.342,2.111,.087,0x155250)
    b(1.704+s*.711,1.563,-23.311,.831,.631,.069,0x101f2a)
    b(1.704+s*.711,.963,-23.259,.99,.089,.068,zinc)
    b(4.424*s,1.867,-29.572,8.862,4.73,10.426,0x263441)
    for(let j=0;j<12;j++)b(4.424*s,4.269,-24.701-j*.869,8.791,.067,.103,steel)
  }
  tag('EXIT',1.704,2.423,-23.346,1.78,.396,white,0x007951,0,0)
  b(1.704,2.742,-23.614,3.035,.067,.481,0x51ff95,1.845)
  lamp(1.704,2.044,-23.15,0x22f49a,4.883,1.722)
  for(const [x,z] of [[1.176,21.517],[-4,-3.4],[4.361,-19.22]])
    tag('EXPRESS',x,.023,z,2.742,.711,0xcedbbf)
  for(const e of [[-5.689,14.65],[-1.032,15.417,'runner'],[4.447,16.79],[6.087,9.041,'ace'],
      [-3.704,7.695],[2.463,5.533,'runner'],[-.813,3.744,'heavy'],[-5.135,1.781],[5.32,1.41],
      [3.006,-2.365,'runner'],[-2.823,-3.181],[-5.344,-6.495,'ace'],[-.678,-10.531],
      [6.51,-10.831,'runner'],[2.38,-12.941],[-4.97,-13.528,'heavy'],
      [3.67,-17.354,'runner'],[-.733,-17.532,'ace'],[-5.325,-20.63],[2.733,-21.01,'heavy']])api.enemy(...e)
  for(const p of [[-2.22,20.3,3],[4.03,9.173,'med'],[-5.47,-.654,2],[6.2,-8.887,'med'],[-3.323,-16.439,5]])api.pick(...p)
}

function condenser(g,x,z,y=0){
  if(!y)return g.api.fragile('metal',()=>condenserUnit(g,x,z,0))
  condenserUnit(g,x,z,y)
}
function condenserUnit(g,x,z,y){
  const {b,c,tag}=g.local(x,y,z)
  if(!y){g.stop(x,z,2.255,2.71);g.shade(x,z,3.45,3.92)}
  b(0,.154,0,2.203,.286,2.649,ink)
  b(0,.696,0,2.173,1.033,2.587,steel)
  for(const u of [-1,1]){
    b(u*1.098,.642,0,.079,.686,2.292,iron)
    for(let k=-4;k<=4;k++)b(u*1.129,.644+.069*k,0,.046,.043,2.298,zinc)
    b(u*.88,.724,1.288,.027,.934,.055,iron)
  }
  b(0,.73,1.312,1.478,.657,.037,iron)
  b(0,.75,1.347,1.461,.614,.033,steel)
  b(0,1.264,0,2.255,.116,2.691,zinc)
  b(0,1.328,1.122,1.936,.021,.134,ink)
  b(.727,1.354,1.122,.27,.036,.096,amber,.925)
  c(0,1.339,-.084,1.015,.08,iron,0,0,0,22)
  c(0,1.381,-.084,.918,.042,ink,0,0,0,22)
  for(let k=0;k<5;k++)b(0,1.413,-.084,1.688,.029,.19,steel,0,k*PI/5,.118)
  for(let k=-3;k<=3;k++){
    const len=2*Math.sqrt(.805-(k*.219)**2)
    b(k*.219,1.498,-.084,.024,.021,len,iron)
    b(0,1.498,k*.219-.084,len,.021,.024,iron)
  }
  c(0,1.542,-.084,.17,.084,zinc)
  tag(String(11+Math.floor(Math.abs(x*11+z*13))%73),0,.664,1.37,.459,.302,white,iron,0,0)
}
function garden(g,x,z,w,d){
  const {b,c,r}=g
  g.stop(x,z,w,d)
  g.shade(x,z,w+.93,d+1.093)
  b(x,.286,z,w,.572,d,0x726255)
  b(x,.309,z,w+.023,.051,d+.023,0xffcf86,1.012)
  b(x,.593,z,w-.18,.046,d-.18,tire)
  const along=w>d
  for(let k=0;k<4;k++){
    const u=x+(along?(k-1.5)*w*.221:0),v=z+(along?0:(k-1.5)*d*.221)
    const height=r(.45,1.149)
    for(let j=0;j<8;j++){
      const theta=j*PI/4+r(-.24,.24)
      const h=height*r(.72,1.117)
      c(u+cos(theta)*.177,.613+h*.388,v-sin(theta)*.177,.131,h,[0x176858,0x21665a,0x359477][j%3],0,-r(.168,.761),theta,5,.014)
    }
  }
}
function settee(g,x,z,side){
  const {b}=g.local(x,0,z,side*PI/2)
  g.stop(x,z,1.162,3.53)
  g.shade(x,z,2.342,4.551)
  b(0,.158,0,3.432,.267,1.131,0x381f27)
  b(0,.287,0,3.468,.083,1.178,0xe8ba70)
  b(0,.595,-.489,3.397,.72,.181,0x715362)
  for(const t of [-1,1]){
    b(t*1.644,.528,0,.244,.562,1.143,0xdccab5)
    b(t*1.644,.772,0,.248,.056,1.158,brass)
    b(t*1.231,.74,-.051,.534,.413,.251,t===1?0x582537:0x174b6b,0,-t*.213,-.276,t*.312)
  }
  for(let k=-1;k<=1;k++){
    b(k*1.004,.408,.099,.982,.231,.916,0xe7dace)
    b(k*1.004,.746,-.292,.99,.528,.23,0xeddcd9,0,0,-.099)
    b(k*1.004,.451,.557,.944,.047,.026,0xe1bca6)
  }
}

function cocktail(g,x,z){
  g.api.fragile('wood',()=>{
    const {b,c}=g.local(x,0,z,sin(z*x)*1.9)
    g.stop(x,z,1.104,1.104)
    g.shade(x,z,1.77,1.77)
    c(0,.082,0,.45,.134,ink)
    c(0,.222,0,.174,.444,brass)
    c(0,.423,0,.649,.079,brass,0,0,0,16)
    c(0,.469,0,.617,.032,0x13131c,0,0,0,16)
    for(const [u,v] of [[.212,-.22],[-.167,.343]]){
      g.api.fragile('glass',()=>{
        c(u,.506,v,.077,.021,zinc)
      c(u,.587,v,.014,.161,zinc)
      c(u,.669,v,.028,.105,0x83abbf,0,0,0,8,.089)
      c(u,.731,v,.081,.015,0xa41a37)
        })
    }
    b(.248,.5,.181,.26,.043,.236,0xb4aca5,0,.072)
    c(-.172,.627,-.084,.103,.264,0x143936)
    c(-.172,.817,-.084,.051,.116,0x234541)
    c(-.172,.62,-.084,.107,.076,0xf9cab0)
  })
}
function tower(g,x,z,width,depth,top,style){
  const {b,r,c}=g
  const sub=style%3,clad=[0x1f2841,0x151c30,0x202035][sub]
  b(x,top-15,z,width,30,depth,clad)
  for(const [u,v,a,d] of [[x,z-depth/2,width,.21],[x,z+depth/2,width,.217],[x-width/2,z,.24,depth],[x+width/2,z,.213,depth]])
    b(u,top+.185,v,a,.37,d,iron)
  const n=Math.floor(r(1,4))
  for(let i=0;i<n;i++){
    const u=x+r(-width*.306,width*.306),v=z+r(-depth*.34,depth*.34)
    b(u,top+.384,v,1.42,.76,1.481,iron)
    c(u,top+.786,v,.558,.136,night)
    c(u,top+.847,v,.279,.133,steel)
  }
  if(style%4===0){
    c(x,top+2.11,z,.108,4.22,steel)
    c(x,top+4.244,z,.163,.193,0xff0022,2.231)
    g.glow(x,top+4.277,z,coral,1.776,.7)
    g.bar(x,top+2.245,z,x-2.294,top+.013,z,.031,iron)
    g.bar(x,top+2.245,z,x+2.294,top+.013,z,.031,iron)
  }
  for(let j=1;j<=9;j++){
    const h=top-j*1.588
    b(x,h,z+depth*.501,width,.668,.076,night)
    for(let i=-2;i<=2;i++){
      if(r()>.46)b(x+width*.183*i,h,z+depth*.5+.06,width*.15,.529,.063,
        [0xffba69,0x91b0df,0xffddd9][(style+i+j+3)%3],r(.263,.84))
    }
    b(x-Math.sign(x)*width*.501,h,z,.086,.536,depth*.88,0x6191cb,r(.127,.52))
  }
}
function skyline(g){
  const {b,c,bar,r}=g
  g.api.floor(0,0,168,205,0x0f1d35,.17,0,-23)
  b(0,-2.57,0,22.29,4.94,54.3,night)
  // Midtown roofs below the parapet.
  for(const side of [-1,1]){
    for(let j=0;j<8;j++)
      tower(g,side*r(16,17.84),-27+j*7.54,r(4.44,7.51),6.75,r(-5.966,-1.923),j)
    for(let j=0;j<9;j++)
      tower(g,side*r(23.36,25),-30+j*7.21,r(4.15,6.129),6.683,r(-8.842,4.161),j+1)
  }
  for(let i=-2;i<=2;i++)tower(g,i*7.32,-35,6.872,7.882,r(-4.545,1.31),i+2)
  // A wood-stave rooftop tank, iron feet, service ladder and conical cap.
  for(const [x,z,h] of [[15.294,6.064,-1.439],[-16.14,-17.185,-2.31]]){
    for(const s of [-1,1]){
      for(const u of [-1.314,1.314])b(x+u,h-.43,z+s*1.31,.154,5.333,.135,iron)
      bar(x-1.32,h-1.555,z+s*1.31,x+1.32,h+2.166,z+s*1.31,.061,steel)
    }
    c(x,h+3.851,z,2.047,3.572,0x75533a,0,0,0,18)
    for(let k=0;k<=5;k++)c(x,h+2.21+.637*k,z,2.083,.059,iron,0,0,0,18)
    c(x,h+6.155,z,2.327,1.121,0x586677,0,0,0,18,.135)
    for(const u of [-.296,.296])c(x+u,h+2.471,z+2.079,.053,5.52,iron)
    for(let j=0;j<13;j++)b(x,h+.11+j*.417,z+2.084,.581,.048,.051,steel)
  }
}

function cornice(g){
  const {b,c,bar,lamp,glow,r}=g
  const gold=0xd7a56f
  // A lit ribbon of occupied suites on the tier below the roof.
  for(let j=0;j<3;j++){
    const h=-1.36-j*2.574
    b(0,h,27.263,22.177,2.432,.368,0x112338)
    b(0,h-1.219,27.387,22.235,.137,.535,iron)
    for(let k=-6;k<=6;k++){
      const x=k*1.659
      if(r()>.391){
        const tint=r()>.5?0xffb875:0xbaefff
        b(x,h,27.478,1.551,2.198,.086,tint,r(.31,.737))
        b(x,h-.542,27.563,.049,1.022,.081,night)
        b(x+.419,h-.642,27.58,.621,.816,.097,iron)
        b(x+.678,h,27.594,.214,2.123,.052,0x5e514e)
      }
      b(x,h+.197,27.606,1.659,.075,.038,ink)
    }
  }
  b(0,.857,27.017,21.96,.087,.21,gold,1.19)
  b(0,.069,27.148,22.164,.079,.209,gold,.836)
  for(let k=-6;k<=6;k++)b(k*1.672,.473,27.173,.089,.735,.071,gold)
  for(const s of [-1,1]){
    b(s*9.927,-.161,28.317,2.383,.388,2.651,iron)
    b(s*9.927,.032,28.317,2.399,.081,2.672,steel)
    c(s*9.927,.311,28.317,.708,.55,ink)
    c(s*9.927,.603,28.317,.699,.045,0xff2950,1.123)
    lamp(s*9.927,.754,28.317,coral,4.365,1.197)
    glow(s*9.927,.777,28.317,coral,1.861,.65)
    // Art deco pilasters accent the lounge transition.
    for(const z of [7.603,17.939,26.89]){
      b(s*11.147,1.516,z,.392,3.087,.409,ink)
      b(s*10.942,1.563,z,.061,2.879,.101,gold,1.053)
      b(s*11.147,2.741,z,.495,.347,.489,gold,.952)
      glow(s*11.142,2.775,z,0xffbf82,1.508,.62)
    }
    for(const z of [-7.832,-3.153,2.714]){
      b(s*10.637,.293,z,.481,.571,1.639,iron)
      for(let k=-4;k<=4;k++)b(s*10.637,.609,z+k*.152,.497,.069,.064,steel)
      b(s*10.396,.397,z,.035,.119,.577,0xe88837,.864)
    }
    for(const z of [-12.738,-19.775]){
      for(const t of [-1,1]){
        const x=s*8.132+t*.826
        bar(x,.39,z+1.422,x,.163,z+1.859,.091,steel)
        bar(x,.163,z+1.855,x,.166,z+2.359,.093,iron)
        c(x,.113,z+2.329,.109,.232,steel)
        for(const j of [-1,1])b(x+t*.076,.116,z+j*1.539,.319,.208,.237,iron)
      }
    }
  }
}

function meridian(api){
  api.bounds(22,54,0,24.347,0,-25.221)
  const g=scene(api,662),{r,b,c,bar,tag,glow,lamp}=g
  skyline(g)
  cornice(g)
  api.floor(0,0,22.33,54.403,0x485265,.524,3)
  api.floor(0,17.21,22.307,19.584,0x8a604e,.325,4,.008)
  api.floor(0,17.26,6.946,19.547,0x21344b,.59,2,.013)
  for(let j=-8;j<=7;j++){
    b(0,.014,j*1.467-3.869,22.11,.018,.043,ink)
  }
  for(const side of [-1,1]){
    const x=side*11.098
    b(x,.22,0,.321,.516,54.222,iron)
    b(x,1.079,0,.106,.069,54.334,zinc)
    b(x,.691,0,.023,.022,54.331,zinc)
    b(x,.498,0,.272,.05,54.364,0x557ec8,.855)
    for(let j=-10;j<=10;j++){
      b(x,.756,j*2.666,.104,.655,.074,zinc)
      if(j%3===0){
        c(x,1.175,j*2.666,.103,.217,coral,1.973)
        glow(x,1.271,j*2.666,coral,1.733,.5)
        lamp(x,1.19,j*2.666,side===1?0x9672ff:coral,4.119,.89)
      }
    }
    // The champagne promenade.
    for(const u of [3.307,3.426,8.938])b(u*side,.027,17.27,.052,.029,19.37,0xc68d52,1.06)
    for(const z of [22.844,15.419,9.721]){
      settee(g,side*8.411,z,-side)
      cocktail(g,side*6.113,z)
      garden(g,side*10.192,z,.868,3.445)
      c(side*9.335,.235,z-1.32,.211,.376,brass)
      c(side*9.335,.687,z-1.32,.188,.574,0xffb667,1.658)
      c(side*9.335,.997,z-1.32,.241,.059,brass)
      lamp(side*8.891,1.774,z-1.053,0xffae68,5.392,1.567)
      glow(side*9.331,.829,z-1.329,0xffce84,2.092,.54)
    }
    for(const z of [20.01,12.67]){
      garden(g,side*3.39,z,3.77,.924)
      lamp(side*3.377,1.14,z,0x33cdc3,4.743,1.46)
    }
    for(const end of [26.934,-26.979])b(side*5.6,.412,end,11.144,.831,.29,ink)
    // Raised conduits and traction stripes along the service route.
    for(const u of [5.647,9.636]){
      b(side*u,.032,-.612,.109,.028,15.587,0xc99253)
    }
    for(let k=0;k<4;k++)
      b(side*(9.731+k*.326),.036,6.713,.17,.039,1.431,0xf3b42f,0,.416)
    for(let k=0;k<3;k++)bar(side*(10.313-k*.17),.127,6.473,side*(10.313-k*.17),.128,-8.48,.072,steel)
    for(let j=-4;j<=3;j++)b(side*10.153,.169,j*1.889,.682,.099,.128,ink)
    for(const z of [side*3.25+2.177,side*3.25-2.177]){
      condenser(g,side*7.353,z)
      lamp(side*7.464,2.474,z,side>0?0xff8e4e:0x5d98ff,5.113,1.223)
    }
    for(const z of [4.124,-.212,-4.059])
      api.puddle(side*r(1.313,4.62),z,r(.86,1.92),r(1.24,2.741),.041,r(-.346,.343))
    for(const z of [-12.739,-19.772]){
      condenser(g,side*8.132,z)
      lamp(side*7.905,2.073,z,side>0?0xff1173:0x3b8eff,5.742,1.379)
    }
  }
  tag('M E R I D I A N',0,.052,22.928,4.947,.664,0xe2c692)
  tag('  N E W   Y O R K  ',0,.051,23.617,2.683,.324,0xcd9569)
  for(const x of [-2.365,2.365])b(x,.045,23.621,1.075,.019,.024,brass,.939)
  for(const [x,z] of [[-1.553,4.014],[1.547,-2.153],[-2.421,-7.689]]){
    condenser(g,x,z)
    lamp(x,1.742,z+.975,0x35bffa,4.565,.921)
  }
  tag('SERVICE',0,.053,6.872,3.822,.794,0xc9aca7)
  // Inset luminous helipad with approach lights and painted H.
  const cz=-16.422
  api.floor(0,cz,13.168,13.156,0x243447,.56,1,.039)
  for(let i=0;i<60;i++){
    const theta=PI*i/30,dx=sin(theta),dz=cos(theta)
    b(dx*5.559,.056,cz+dz*5.559,.583,.019,.29,0xeecd64,.763,theta)
    if(i%5===0){
      c(dx*5.994,.123,cz+dz*5.994,.135,.224,ink)
      c(dx*5.994,.253,cz+dz*5.994,.113,.087,0x39ff9e,1.568)
      glow(dx*5.994,.303,cz+dz*5.994,0x32ffaf,.971,.678)
      if(i%10===0)lamp(dx*5.994,.743,cz+dz*5.994,0x31ffae,3.86,1.027)
    }
  }
  for(const side of [-1,1]){
    b(side*1.814,.06,cz,.71,.029,5.983,white,.767)
    api.puddle(side*3.379,cz+side*1.591,1.041,2.233,.056,.169)
  }
  b(0,.062,cz,3.124,.028,.786,white,.767)
  tag('MD    09',0,.072,cz+4.176,3.626,.643,0xd9b95d)
  // Penthouse service gate.
  b(0,1.713,-28.419,13.666,4.723,2.851,0x131427)
  for(let j=-16;j<=16;j++)b(j*.401,1.703,-26.947,.084,3.765,.179,iron)
  b(0,1.567,-26.741,3.96,3.353,.722,ink)
  for(const side of [-1,1]){
    b(side*.872,1.369,-26.341,1.702,2.667,.078,0x482435)
    b(side*1.852,1.464,-26.26,.102,2.912,.102,coral,1.89)
    b(side*.268,1.228,-26.204,.051,.81,.129,brass)
    lamp(side*2.082,1.776,-25.901,coral,5.883,1.672)
    glow(side*1.852,2.229,-26.2,coral,3.141,.613)
  }
  b(0,3.433,-26.317,6.312,.866,.211,night)
  tag('E C L I P S E',0,3.399,-26.18,5.84,.692,0xff3672,night,0,-.141)
  for(const e of [[-3.254,17.056,'runner'],[2.806,17.645],[7.024,18.08],[-7.571,13.017,'ace'],
    [1.824,10.744,'runner'],[-4.336,8.438],[5.626,6.658,'heavy'],[-7.406,4.179],[1.784,4.237,'runner'],
    [4.574,.782,'ace'],[-3.763,-1.172],[8.274,-3.914,'runner'],[-4.88,-6.777],
    [3.394,-7.886,'heavy'],[-7.479,-9.995,'runner'],[6.321,-12.431,'ace'],[-3.672,-13.572],
    [-6.216,-17.415,'runner'],[.326,-18.272,'heavy'],[4.857,-20.147],
    [-6.849,-22.847,'ace'],[-1.579,-23.218,'runner'],[7.833,-23.836]]) api.enemy(...e)
  for(const p of [[1.732,21.985,5],[-6.236,11.899,'med'],[-5.463,.684,4],[7.778,-7.652,'med'],[-4.578,-17.365,3],[5.989,-22.448,'med']])
    api.pick(...p)
}

function pallets(g,x,z,stacks=1){
  g.api.fragile('wood',()=>{
    const {b,r,stop,shade}=g
    stop(x,z,1.516,1.483)
    shade(x,z,2.627,2.483)
    for(let i=-1;i<=1;i++)b(x+i*.471,.092,z,.167,.165,1.396,0x815633)
    for(let i=-3;i<=3;i++)b(x,.183,z+i*.201,1.384,.091,.153,0xaf8759)
    for(let j=0;j<stacks;j++){
      for(const k of [-1,1]){
        const angle=r(-.111,.107),u=x+k*.311,y=.47+j*.481
        b(u,y,z,.602,.473,1.089,j%2===0?0x946339:0xb3834e,0,angle)
        b(u,y+.245,z,.084,.021,1.098,0xe4b164,0,angle)
        b(u,y,z+.555,.233,.149,.036,0xdcd6bd,0,angle)
      }
    }
  })
}

function fence(g,x,z,w,h=1.975){
  const {b,bar,c}=g
  g.stop(x,z,w,.163)
  for(const t of [.141,h*.877])bar(x-.5*w,t,z,x+.5*w,t,z,.037,iron)
  for(const u of [-.5,0,.5]){
    c(x+u*w,.535*h,z,.063,h*1.071,steel)
    c(x+u*w,h*1.08,z,.089,.082,iron)
  }
  for(let t=-w/2-h;t<w/2;t+=.338){
    const start=Math.max(-w*.5,t),end=Math.min(w*.5,t+h*.874)
    for(const reverse of [-1,1]){
      const k=reverse===1?.072:h*.952
      if(end>start)bar(x+start,k+reverse*(start-t),z,x+end,k+reverse*(end-t),z,.013,steel)
    }
  }
  b(x+w*.29,h*.609,z+.069,.683,.412,.039,0xdf7b30)
  g.tag('PRIVATE',x+w*.29,h*.609,z+.098,.61,.276,0xf9c589,night,0,-.06)
}
function cargoLift(g,x,z){
  const {b,bar,c,lamp,glow}=g.local(x,0,z)
  g.stop(x,z,1.492,2.66)
  g.shade(x,z,2.256,3.865)
  b(0,.455,.053,1.314,.637,1.846,0xe79424)
  b(0,.737,.685,1.398,.489,.644,0xe79424)
  b(0,.803,.018,.741,.179,.754,night)
  b(0,1.022,.327,.713,.554,.176,ink,0,.068,-.122)
  b(0,1.983,.106,1.357,.071,1.485,0xe9a82f)
  b(0,2.027,.106,1.221,.041,1.326,0x453226)
  for(let i=-3;i<=3;i++)b(i*.166,2.067,.083,.068,.049,1.369,brass)
  for(const s of [-1,1]){
    for(const h of [-.604,.644]){
      c(s*.683,.31,h,.298,.204,tire,0,PI/2)
      c(s*.791,.31,h,.179,.022,brass,0,PI/2)
      b(s*.548,1.321,h,.086,1.319,.089,ink)
    }
    b(s*.482,1.151,-1.009,.147,2.204,.142,ink)
    b(s*.503,.51,-1.459,.18,.071,.843,steel)
    b(s*.46,1.71,-.713,.173,.191,.094,0xe8feff,1.522)
  }
  b(0,1.586,-1.006,1.1,.186,.099,iron)
  bar(-.542,.989,-.992,.531,.989,-.992,.06,steel)
  c(-.518,2.121,.589,.092,.161,amber,1.883)
  glow(-.518,2.192,.589,amber,.934,.578)
  lamp(-.622,1.846,.603,amber,3.656,1.261)
}

function serviceRow(g,side,z,id){
  const {b,c,tag,lamp,glow,bar,r}=g.local(side*10.081,0,z,-side*PI/2)
  const brick=[0x63302d,0x364657,0x564545,0x34343e][id%4]
  const accent=[0xfa3812,0xffbd66,0x2acbcc,0xf42c36][id%4]
  b(0,2.035,-3.601,9,9.873,7.21,brick)
  // Uneven courses, small inset windows, lintels and exposed pipework.
  for(let j=1;j<19;j++)
    b(r(-1.942,1.872),j*.282,.019,r(1.27,5.232),.028,.034,0x342d39)
  for(const k of [-3.055,-.272,2.837]){
    for(const y of [4.251,6.165]){
      b(k,y,.093,1.755,1.397,.101,night)
      b(k,y,.153,1.526,1.133,.044,r()>.57?0xff9c52:0x162235,r(.611,1.066))
      b(k,y,.193,.07,1.12,.059,ink)
      b(k,y,.198,1.541,.053,.06,ink)
      b(k,y-.701,.141,1.891,.13,.353,steel)
    }
  }
  b(0,6.995,-3.578,8.827,.12,6.94,ink)
  b(0,7.115,-.002,9,.211,.242,iron)
  b(0,3.124,.147,8.994,.164,.394,iron)
  for(const k of [-4.122,4.159])c(k,3.272,.311,.078,6.543,steel)
  for(const k of [-1.966,-2.423]){
    b(k,1.526,.237,.36,.746,.358,steel)
    c(k,2.285,.272,.037,1.313,zinc)
    b(k,1.572,.458,.174,.222,.051,ink)
  }
  if(id%2===1){
    b(.847,1.301,.092,4.71,2.522,.131,ink)
    for(let i=1;i<14;i++)b(.847,.175*i,.178,4.451,.162,.164,steel)
    b(.866,2.672,.152,4.963,.318,.491,ink)
    b(.847,2.66,.409,4.596,.056,.051,accent,1.384)
  }else{
    b(.651,1.328,.117,1.786,2.666,.136,night)
    b(.651,1.209,.192,1.557,2.365,.09,0x1a3042)
    b(.158,1.043,.265,.106,.321,.094,zinc)
    b(.721,1.868,.278,.636,.462,.083,0x16394b)
    b(.647,2.741,.551,2.356,.168,.993,iron)
    b(.647,2.711,1.058,2.314,.085,.062,accent,1.715)
    tag('DELIVERY',.65,2.855,.554,1.943,.522,white,ink,0,-PI/2)
  }
  lamp(.214,2.721,1.368,accent,6.77,1.678)
  glow(.214,2.677,1.096,accent,2.176,.511)
  if(id%3!==1){
    // The stair flights run in alternate directions over stacked landings.
    for(const y of [3.607,5.513]){
      b(-.142,y-.06,.592,7.695,.107,1.077,iron)
      b(-.142,y+.721,1.035,7.715,.056,.061,steel)
      for(let k=-9;k<=9;k++)b(k*.409,y+.352,1.046,.046,.747,.036,ink)
      const dir=y<4?1:-1
      for(let i=0;i<11;i++)
        b(dir*(3.537-i*.298),y-.123-i*.169,1.122,.336,.079,.84,ink)
      bar(dir*3.668,y+.691,1.478,dir*.245,y-1.244,1.478,.045,steel)
      bar(dir*3.668,y-.088,1.478,dir*.245,y-2.038,1.478,.054,iron)
    }
  }
  b(-3.258,2.203,.682,.169,1.476,1.413,ink)
  tag(['BAR','99','EXIT','61'][id%4],-3.258+side*.201,2.227,.81,1.322,.871,accent,ink,side*PI/2,-.179)
}

function wing(g,side,edge,start,end,accent,label){
  const {b,c,tag,lamp,glow}=g
  const w=10.047-side*edge, x=edge+side*w/2,d=end-start,z=(start+end)*.5
  g.stop(x,z,w,d)
  b(x,.486,z,w,.974,d,0x293143)
  // Leave a low parapet on the camera side so the upper lane stays readable.
  b(x,1.57,z+.79,w,1.321,d-1.592,0x463a42)
  b(x,2.238,z+.817,w,.122,d-1.622,0x2e3042)
  for(let j=-4;j<=4;j++)b(x+w*.096*j,2.316,z+.82,.048,.039,d-1.662,iron)
  b(x,1.093,start+.109,w,.261,.225,steel)
  b(x,1.025,start+1.085,w,.141,1.376,0x222637)
  for(const k of [-.39,.39]){
    b(x+k*w,1.141,end,.241,2.273,.031,iron)
    b(x+k*w,1.97,end+.045,1.453,.156,.114,accent,1.863)
    lamp(x+k*w,1.876,end+.332,accent,5.739,1.236)
    glow(x+k*w,1.866,end+.104,accent,1.719,.573)
  }
  b(x,1.089,end,4.861,2.147,.091,night)
  for(let k=0;k<9;k++)b(x,.231+.179*k,end+.061,4.578,.156,.117,iron)
  tag(label,x,1.903,end+.102,4.193,.355,accent,night,0,-.123)
  for(let k=0;k<4;k++){
    const xx=edge+side*.181
    b(xx,.233+k*.457,z,.369,.078,d-.326,iron)
  }
  b(edge,1.686,z+.684,.368,.691,d-1.823,ink)
  b(edge-side*.166,1.76,z+.694,.108,.084,d-1.827,accent,1.731)
  lamp(edge-side*.598,1.715,z+.689,accent,5.884,1.464)
  for(const off of [-.309,.313])condenser(g,x+w*off,z+.486,2.311)
  for(let i=0;i<3;i++)g.bar(x-1.392,2.408,z+i*.233,x+1.411,2.408,z+i*.233,.084,steel)
  // Diameter changes and panel seams keep the compressor decks legible from above.
  const run=(d-2.443)*.5
  b(x,2.551,z+.521,1.148,.458,2*run,iron)
  b(x,2.782,z+.521,1.147,.027,2*run,steel)
  for(let i=-3;i<=3;i++)b(x,2.808,z+.521+i*run*.295,1.229,.048,.054,iron)
  for(const s of [-1,1]){
    b(x+s*.746,2.421,z+.531,.223,.176,2*run,0x31394c)
    b(x+s*.746,2.53,z+.531,.128,.059,2*run,steel)
    b(x+s*1.343,2.344,end-.69,1.542,.086,.774,ink)
    for(let i=-2;i<=2;i++)b(x+s*1.343+i*.277,2.405,end-.69,.142,.067,.666,iron)
  }
  for(let i=-4;i<=4;i++)b(x+i*.939,2.453,end-.127,.18,.094,.152,iron)
  lamp(x,3.257,z+.651,0x5c8fdc,5.465,.944)
  if(side<0&&end>0){
    // The west shed carries a gravity tank over the service yard.
    for(const i of [-1,1]){
      for(const k of [-1,1])b(x+k*1.111,2.933,z+i*1.162,.148,1.351,.167,iron)
      g.bar(x-1.111,2.31,z+i*1.162,x+1.111,3.477,z+i*1.162,.051,steel)
    }
    c(x,4.728,z,1.537,2.438,0x935a43,0,0,0,16)
    for(let i=0;i<5;i++)c(x,3.681+i*.537,z,1.558,.064,iron,0,0,0,16)
    c(x,6.331,z,1.719,.815,0x526479,0,0,0,16,.093)
    c(x,6.771,z,.137,.098,iron)
    for(const k of [-1,1])c(x+k*.217,4.096,z+1.625,.041,3.852,steel)
    for(let j=0;j<9;j++)b(x,2.527+j*.393,z+1.637,.468,.055,.056,steel)
    lamp(x+1.409,5.554,z+1.512,0xff7533,4.215,1.123)
  }else if(side>0&&end<0){
    // Antenna and aviation light visible from the west lane.
    for(let k=0;k<3;k++){
      const theta=k*2*PI/3
      g.bar(x+1.425*cos(theta),2.33,z+1.417*sin(theta),x,5.79,z,.05,iron)
    }
    c(x,4.718,z,.109,4.412,iron)
    for(let k=0;k<3;k++){
      b(x,5.113+k*.516,z,2.051-k*.308,.086,.062,zinc,0,.598)
      b(x,5.113+k*.516,z,2.051-k*.308,.086,.062,iron,0,2.169)
    }
    c(x,6.981,z,.123,.154,red,2.132)
    glow(x,7.019,z,red,2.038,.784)
    lamp(x,4.377,z,0xff3063,4.741,.846)
  }
  c(x,3.093,z+.19,.274,.898,steel)
  c(x,3.582,z+.19,.351,.124,ink)
  b(x,2.344,start+1.646,w,.126,.117,iron)
  b(x,2.455,start+1.671,w,.093,.124,accent,1.152)
}

function utilityLines(g){
  const {b,c,bar,lamp,r}=g
  // Sagging service lines, porcelain insulators and crossarms sit above two narrow lanes.
  for(const [start,end,z] of [[-9.742,-1.657,18.699],[1.492,9.786,6.428],[-9.738,-1.946,-7.712]]){
    for(const x of [start,end]){
      c(x,3.465,z,.061,2.487,iron)
      bar(x,4.611,z-.322,x,4.611,z+.841,.041,steel)
      for(const dz of [0,.208,.564])c(x,4.761,z+dz,.057,.221,zinc)
    }
    for(const dz of [0,.208,.564]){
      const h=t=>4.765-Math.sin(t*PI)*(1.14-dz)
      for(let k=0;k<6;k++)
        bar(start+(end-start)*k/6,h(k/6),z+dz,start+(end-start)*(k+1)/6,h((k+1)/6),z+dz,.013,ink)
    }
  }
  // Plant rooms on otherwise plain roofs. The adjacent streets extend past both gates.
  g.api.floor(0,0,66,97,0x16283b,.179,1,-2.41)
  for(const side of [-1,1]){
    b(side*13.619,1.932,28.762,7.081,9.222,3.51,0x383842)
    b(side*10.159,2.167,28.678,.369,8.964,3.76,iron)
    b(side*14.624,2.741,-30.12,9.357,6.275,6.347,0x273044)
    b(side*19.818,2.661,0,6.764,6.454,67.322,ink)
    for(let j=0;j<6;j++){
      const z=22.5-9*j
      const x=side*13.64
      b(x,7.082,z+1.963,6.026,.169,.183,iron)
      b(x,7.08,z+1.708,6.06,.164,.079,steel)
      b(x,7.23,z-1.11,2.243,.427,3.499,iron)
      b(x,7.456,z-1.11,2.115,.071,3.372,0x214054)
      for(let k=-3;k<=3;k++)b(x,7.527,z-1.11+k*.465,2.141,.064,.083,steel)
      for(const k of [-1,1])b(x+k*.476,7.538,z-1.101,.084,.061,3.361,iron)
      for(let k=0;k<3;k++){
        c(x+side*1.713,7.468,z-1.109+k*.66,.233,.843,iron)
        c(x+side*1.713,7.922,z-1.109+k*.66,.267,.11,steel)
      }
      if((j+side)%2===0) lamp(x-side*1.041,7.922,z+1.113,0x6aa1e8,6.072,1.145)
      b(side*18.192,6.061,z,1.357,.415,5.419,iron)
      b(side*18.192,6.285,z,1.19,.025,4.84,0x224059)
    }
  }
  b(0,4.074,-30.667,21.452,3.531,5.916,ink)
  b(0,5.878,-30.371,20.455,.246,5.387,iron)
  for(const x of [-6.729,2.831,8.691]){
    b(x,6.243,-30.684,3.064,.761,3.626,steel)
    c(x,6.776,-30.684,1.273,.151,ink)
    c(x,6.843,-30.684,.315,.137,iron)
  }
  for(let k=-4;k<=4;k++)
    b(k*1.63,.013,30.618,.901,.014,2.611,steel)
  car(g,-7.315,30.27,false,.017,0x275368)
  for(const x of [-7,-3,4.1,7.31]){
    litter(g,x,29.489,1.672,6)
    g.api.puddle(x,29.253,1.252,1.807,.027,.209)
  }
  for(const [x,z] of [[-8.636,.7],[6.812,1.086],[-4.536,-8.105],[4.193,11.389],[6.866,13.822],[-2.697,18.214]]){
    for(let j=0;j<7;j++)
      b(x+r(-.671,.671),.058,z+r(-.767,.767),r(.041,.19),.024,r(.027,.174),j%2===0?0xafa89d:0x8a6446,0,r(-.556,.64))
  }
}

function doyers(api){
  api.bounds(19.8,54,-5.277,24.643,5.489,-25.354)
  const g=scene(api,4421),{r,b,c,bar,lamp,glow,tag}=g
  api.floor(0,0,23.109,66,0x3e424a,.717,1)
  utilityLines(g)
  // Four offset wings create doglegs, opening the lane into a tiled garage.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++)serviceRow(g,side,22.5-j*9,j+(side===1?6:0))
    for(let j=0;j<4;j++){
      const z=19.5-j*12.89
      b(side*9.549,.037,z,.718,.091,12.871,iron)
      b(side*9.127,.038,z,.13,.067,12.815,0x503721)
    }
  }
  wing(g,1,-1.821,16.731,28.212,0x7c2acb,'PRIVATE')
  wing(g,-1,1.615,1.233,10.495,0xf42d2a,'DOYERS  04')
  wing(g,1,-2.155,-14.667,-5.712,0x30bdbc,'PARKING')
  wing(g,-1,.725,-28.317,-21.742,0xf63875,'COLD STORE')
  for(const x of [-5.7,5.7]){
    const f=x>0?1:-1
    for(let z=-23.689;z<=25;z+=4.097){
      if((f===1&&((z>16.7)||(z<-5.71&&z>-14.68)))||(f===-1&&((z>1.23&&z<10.49)||z<-21.75)))continue
      api.puddle(x+r(-1.635,1.441),z,r(1.2,1.97),r(1.631,2.969),.037,r(-.398,.541))
      litter(g,x+r(-1.822,1.854),z-1.747,1.12,10,.042)
    }
  }
  for(const [x,z] of [[-8.841,18.117],[-8.744,23.422],[-8.717,11.183],[2.061,3.98],[8.773,10.197],
      [8.699,-4.118],[-8.885,-8.676],[-2.711,-13.857],[8.449,-16.123],[1.104,-24.176]])
    refuse(g,x,z)
  for(const [x,z] of [[-2.945,19.441],[-7.921,15.381],[7.958,4.657],[-7.883,-9.999],[7.491,-20.921]])skip(g,x,z)
  for(const [x,z,n] of [[-7.951,21.114,2],[-3.08,15.761,3],[3.012,15.598,1],[5.13,8.339,2],
    [-1.449,.103,2],[-6.332,-.571,1],[-3.46,-9.672,2],[-6.764,-17.26,1],[3.203,-16.086,3],[2.193,-22.762,2]])
    pallets(g,x,z,n)
  for(const x of [-5.213,4.327]){
    b(x,.061,27.514,9.396,.151,.566,ink)
    fence(g,x,27.416,9.154,1.567)
  }
  fence(g,-7.521,11.161,4.652)
  fence(g,7.688,11.967,4.285)
  fence(g,-7.931,-5.918,3.793)
  fence(g,-2.583,-15.186,5)
  fence(g,8.003,-18.107,3.542)
  for(const [x,z,side] of [[-.411,13.069,1],[.791,-2.989,-1],[-.547,-18.761,1]]){
    const h=g.local(x,0,z,-side*PI/2)
    for(const s of [-1,1]){
      h.b(.476*s,.044,-.065,.148,.021,1.377,0xdaa057,1.076,s*.785)
      h.b(.476*s,.044,1.046,.148,.021,1.377,0xdaa057,1.076,s*.785)
    }
  }
  for(const [x,z] of [[-5.681,19.25],[5.788,5.141],[-5.886,-11.328],[4.902,-19.731]]){
    b(x,.023,z,.744,.039,.49,night)
    for(let j=-4;j<=4;j++)b(x+j*.081,.052,z,.029,.049,.455,steel)
  }
  // Maintenance line and wet parking bay.
  api.floor(0,-2.261,19.917,6.736,0x657387,.581,3,.018)
  for(let i=-4;i<=4;i++){
    b(i*2.058,.05,-3.215,.072,.035,4.126,0xc19048)
    b(i*2.058+.37,.05,-1.171,.772,.035,.114,0xd89648)
  }
  for(let i=-3;i<=3;i++)
    b(i*2.628,.047,.686,1.68,.046,.082,0xd7b16b)
  car(g,6.233,-2.914,false,PI+.027,0x6c2235)
  car(g,-7.676,-3.337,false,PI-.076,0x173956)
  cargoLift(g,-1.218,-3.74)
  cargoLift(g,1.043,-16.841)
  for(const [x,z] of [[-3.403,12.439],[3.817,-4.415],[-4.744,-19.319]]){
    g.api.fragile('metal',()=>{
      const {b,c,lamp,glow}=g.local(x,0,z)
      g.shade(x,z,1.311,1.357)
      g.stop(x,z,.657,.657)
      c(0,.46,0,.316,.944,0x8d2f20)
      for(let k=0;k<=3;k++)c(0,k*.283+.081,0,.339,.055,ink)
      c(0,.956,0,.304,.052,0xff9021,1.477)
      for(let k=-1;k<=1;k++)
        b(k*.166,1.046,0,.112,.531,.112,0xff6209,1.486,0,.113,k*.588)
      lamp(0,1.329,0,0xff731a,4.511,1.829)
      glow(0,1.273,0,0xff5619,1.968,.704)
    })
  }
  // Recessed folding entrance to the next chapter.
  b(0,2.761,-28.161,22,6.363,2.312,0x462431)
  for(let k=1;k<8;k++)b(5.373,.537*k,-26.946,10,.081,.103,ink)
  b(5.489,1.482,-26.786,3.454,3.073,.411,ink)
  for(const s of [-1,1]){
    b(5.483+s*.757,1.377,-26.502,1.46,2.717,.222,0x692537)
    b(5.483+s*.687,1.778,-26.342,.637,.67,.092,0xe87e43,.963)
    b(5.483+s*.241,1.016,-26.312,.094,.551,.069,brass)
    lamp(5.481+s*1.866,2.322,-25.965,0xff3128,5.054,1.826)
    glow(5.481+s*1.866,2.322,-25.965,0xff3128,2.239,.665)
  }
  b(5.489,3.211,-26.586,5.951,.893,.56,ink)
  tag('FIVE  LANTERNS',5.49,3.232,-26.224,5.357,.695,0xff7654,night,0,-.094)
  for(let i=-2;i<=2;i++){
    g.sphere(5.49+i,2.667,-26.246,.169,.224,.158,api.neon(0xff4125,1.36))
    c(5.49+i,2.444,-26.246,.052,.072,brass)
  }
  tag('NO PARKING',-5.895,.059,22.775,3.943,.662,0xc7a276)
  tag('CLEAR',5.658,.056,2.869,2.413,.634,0xb0a498)
  for(const e of [[-5.832,17.423],[-2.991,13.806,'runner'],[1.87,11.832],
    [5.703,13.633,'ace'],[3.11,8.796],[7.354,7.674,'runner'],[3.49,3.391,'heavy'],
    [7.12,1.585],[1.248,-.132,'runner'],[-3.051,-3.899],[-4.274,.374,'runner'],
    [-4.397,-6.508],[-7.818,-7.904,'ace'],[-5.343,-12.614],
    [-7.584,-15.739,'runner'],[-2.915,-17.744],[1.731,-19.336,'runner'],[5.394,-15.773],
    [4.072,-21.268,'heavy'],[6.786,-23.75,'ace']])api.enemy(...e)
  for(const p of [[-4.721,21.518,1],[1.139,14.281,'med'],[5.478,2.076,2],[-5.917,-4.234,'med'],[-6.993,-19.315,4],[4.62,-19.13,'med']])api.pick(...p)
}export function build(b,level){
  if(level===6)return doyers(b)
  if(level===2)return atlantic(b)
  if(level===4)return meridian(b)
  return canal(b)
}
