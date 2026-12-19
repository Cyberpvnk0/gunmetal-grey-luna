import {scatterProps} from './breakables.js'
import {Builder} from './build.js'
import {build as outdoor} from './streets.js'
import {build as indoor} from './rooms.js'
export function layout(index){
 const b=new Builder(index)
 ;(index%2?indoor:outdoor)(b,index)
 scatterProps(b,50+index,[0xcf3134,0xafe8ff,0x805a40,0xffdc9b,0xfc9c25,0xf73be1,0x7ab443][index])
 return b
}
