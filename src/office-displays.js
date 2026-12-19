import * as T from 'three'
import {random} from './build.js'

// One continuous view behind the mullions. Distant lights stay at city scale
// in both the overhead camera and the reverse angles of a conversation.
function manhattan(c){
 const r=random(3907),w=2048,h=768
 const sky=c.createLinearGradient(0,0,0,h)
 for(const [at,col] of [[0,'#030719'],[.39,'#162e56'],[.62,'#885676'],[.78,'#32466a'],[1,'#071227']])sky.addColorStop(at,col)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 const bulb=(x,y,size,color)=>{
   const g=c.createRadialGradient(x,y,0,x,y,size)
   g.addColorStop(0,color);g.addColorStop(1,'transparent')
   c.fillStyle=g;c.fillRect(x-size,y-size,2*size,2*size)
 }
 bulb(1220,469,390,'#fb986974')
 for(let i=0;i<3;i++){
   for(let x=-5;x<w;){
     const width=10+i*8+Math.floor(r()*(22+i*27))
     const y=499+i*79-r()**2*(113+i*52)
     const col=['#404262','#222f51','#0c1b34'][i]
     c.fillStyle=col;c.fillRect(x,y,width,h-y)
     c.fillRect(x+width*.21,y-6,width*.48,7)
     if(r()<.17){
       c.fillRect(x+width*.4,y-23,1,23)
       bulb(x+width*.4,y-23,5,'#ff5164')
     }
     const step=4+i*2
     for(let j=y+6;j<h;j+=step){
       if(r()<.2)continue
       for(let k=x+3;k<x+width-3;k+=step){
         if(r()<.4)continue
         c.globalAlpha=.1+r()*.69
         c.fillStyle=r()<.34?'#ffcd98':'#a1d5ff'
         c.fillRect(k,j,step*.5,step*.4)
       }
     }
     c.globalAlpha=1;x+=width+1
   }
 }
 // Setback crown and mast.
 for(const [x,y] of [[878,374],[1267,424],[506,401],[1618,340]]){
   for(let i=0;i<4;i++){
     const a=11+i*7,b=y+i*23
     c.fillStyle='#17223e';c.fillRect(x-a,b,a*2,685-b)
     c.fillStyle='#fcd098';c.fillRect(x-a,b,a*2,2)
     for(let j=0;j<3;j++)for(let k=4;k<2*a;k+=6)c.fillRect(x-a+k,b+5+j*6,2,4)
   }
   c.fillStyle='#c6c4df';c.fillRect(x-1,y-51,2,51)
   bulb(x,y-51,9,'#ff3b3b')
   bulb(x,y,41,'#ffbb7755')
   for(let j=y+93;j<680;j+=8)for(let k=-29;k<=29;k+=7)if(r()>.39){
     c.fillStyle=r()>.55?'#97c3eb':'#d6a787';c.fillRect(x+k,j,3,4)
   }
 }
 for(let i=0;i<680;i++)bulb(r()*w,620+r()*153,2+r()*7,r()<.5?'#ffc384aa':'#7595ffad')
}
function blueprint(c,{next,prep,name,layout},side){
 const r=random(721+37*next+prep+side)
 c.fillStyle='#091b30';c.fillRect(0,0,1024,512)
 for(let i=0;i<1024;i+=16){
   c.fillStyle=i%64?'#122d45':'#20415a';c.fillRect(i,0,1,512);c.fillRect(0,i,1024,1)
 }
 c.fillStyle='#9feaff';c.font='bold 26px monospace'
 c.fillText(side?'HALE    /    CASE FILES':name.toUpperCase(),38,45)
 c.fillStyle='#47b6d1';c.fillRect(38,63,938,2)
 c.save();c.translate(360,286)
 if(side){
   for(let i=0;i<6;i++){
     const x=(i%3-1)*202,y=(i<3?-156:12)
     c.fillStyle='#283747';c.fillRect(x-93,y,186,144)
     c.fillStyle=i===next%6?'#fead66':'#80c4dd'
     c.beginPath();c.ellipse(x,y+49,30,39,0,0,Math.PI*2);c.fill()
     c.beginPath();c.ellipse(x,y+129,68,38,0,Math.PI,2*Math.PI);c.fill()
     c.fillRect(x-90,y+136,180,2)
   }
 }else{
   const {rows,door,entry}=layout,w=604/rows.length
   c.strokeStyle='#80c7d9';c.lineWidth=4;c.strokeRect(-302,-155,604,310)
   for(const [i,row] of rows.entries())for(const [j,ch] of [...row].entries()){
     if(ch==='.')continue
     const x=-302+i*w,y=-155+j*62
     c.fillStyle='-+|'.includes(ch)?'#9de5ea':'#235476'
     if(ch==='-'||ch==='+')c.fillRect(x+w*.44,y,6,62)
     else if(ch==='|')c.fillRect(x,y+27,w,6)
     else {c.fillRect(x+6,y+10,w-12,42);c.strokeRect(x+6,y+10,w-12,42)}
   }
   c.fillStyle='#ff9d56'
   for(const [x,y] of [[-302,entry],[302,door]])c.fillRect(x-12,y*62-12,24,24)
 }
 c.restore()
 c.fillStyle='#96deef';c.font='bold 20px monospace';c.fillText(side?'REGISTRY':'OPERATION  '+String(next+1).padStart(2,'0'),740,118)
 for(let i=0;i<12;i++){
   c.fillStyle=i===next?'#ff8959':i<next?'#88f4e7':'#447ea1'
   c.fillRect(740,146+i*26,9,10)
   for(let j=0;j<4;j++)c.fillRect(765+j*53,148+i*26,14+31*r(),6)
 }
}
export function officeDisplays(group,data){
 const textures=[]
 function plane(w,h,width,height,x,y,z,pitch,draw){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
   draw(canvas.getContext('2d'))
   const map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.push(map)
   const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}))
   panel.position.set(x,y,z);panel.rotation.x=pitch
   group.add(panel)
 }
 plane(2048,768,29,12,0,2.1,-7.25,0,manhattan)
 plane(1024,512,4.04,2.02,0,1.026,1.32,-Math.PI/2,c=>blueprint(c,data,0))
 plane(1024,512,3.54,1.77,5.82,2,-5.53,-.23,c=>blueprint(c,data,1))
 return ()=>textures.forEach(t=>t.dispose())
}
