import {randomBytes,createHash} from 'node:crypto'
import {dayKey,dailySeed,weekKey,operators,skins,careerLevel,freshProfile,rewardProfile} from './ascent-data.mjs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
const cache=new Map()
const safe=s=>String(s||'').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,20)||'Hale'
const reject=()=>{throw Object.assign(new Error('Invalid request'),{status:400})}
async function record(key,change){
 const path='ascent/v1/'+key+'.json'
 if(!process.env.BLOB_READ_WRITE_TOKEN){
   if(process.env.VERCEL)throw Error('No storage')
   const dir=join(homedir(),'.black-tie','ascent'),file=join(dir,key+'.json')
   if(!process.env.NODE_TEST_CONTEXT&&!cache.has(key)){
     try{cache.set(key,JSON.parse(readFileSync(file,'utf8')))}catch(err){if(err.code!=='ENOENT')throw err}
   }
   const data=structuredClone(cache.get(key)||{})
   if(change){
     change(data)
     if(!process.env.NODE_TEST_CONTEXT){
       mkdirSync(dir,{recursive:true,mode:0o700})
       writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600})
       renameSync(file+'.tmp',file)
     }
     cache.set(key,data)
   }
   return data
 }
 const {get,put}=await import('@vercel/blob')
 for(let i=0;i<5;i++){
   const file=await get(path,{access:'private',useCache:false})
   const data=file?await new Response(file.stream).json():{}
   if(!change)return data
   change(data)
   try{
     await put(path,JSON.stringify(data),{access:'private',addRandomSuffix:false,contentType:'application/json',
      ...(file?{allowOverwrite:true,ifMatch:file.blob.etag}:{})})
     return data
   }catch(err){if(i===4)throw err;await new Promise(r=>setTimeout(r,100*(i+1)))}
 }
}
export async function request(q){
 const day=dayKey(),week=weekKey(day)
 if(q.action==='board')return {rows:(await record('board')).rows||[]}
 if(!/^[a-f0-9]{48}$/.test(q.key))reject()
 const owner=createHash('sha256').update(q.key).digest('hex'),id=owner.slice(0,16)
 let row,credit=0
 const account=await record(owner,q.action==='read'?null:a=>{
   const p=a.profile??=freshProfile()
   if(q.action==='name'){p.name=safe(q.name);return}
   if(q.action==='start'){
     if(!['ranked','crew','daily','casual'].includes(q.mode)||!Number.isInteger(q.operator)||!(operators[q.operator]?.level<=careerLevel(p.xp))||
     !Number.isInteger(q.skin)||!skins[q.skin]||!(skins[q.skin][1]<=careerLevel(p.xp)||q.skin===7&&p.medals.includes(100)))reject()
     a.run={ticket:randomBytes(24).toString('hex'),mode:q.mode,operator:q.operator,seed:q.mode==='daily'?dailySeed(day):randomBytes(4).readUInt32BE(),day,start:Date.now(),next:1,kills:0,clean:0,seconds:0}
     return
   }
   const r=a.run,x=q.result
   if(q.action!=='report'||!r||r.ticket!==q.ticket||!x||x.floor!==r.next||r.closed||
      ![x.seconds,x.kills,x.score,x.melee,x.elemental,x.bosses].every(n=>Number.isSafeInteger(n)&&n>=0)||
      x.kills>180||x.melee>x.kills||x.elemental>x.kills||x.bosses>1||x.seconds>86400||
      x.score>(r.kills+x.kills)*15000||x.clears!==0&&x.clears!==1||x.clears&&(!x.kills||Date.now()-r.start<900*r.next))reject()
   const floor=x.floor-1+x.clears,clean=Number(!!x.clean&&!!x.clears)
   r.kills+=x.kills;r.clean+=clean;r.seconds+=x.seconds
   credit=rewardProfile(p,{...x,floor,clean,dry:Number(!!x.dry&&!!x.clears),runs:Number(r.next===1)},day)
   r.next++;r.closed=!x.clears
   if(r.mode!=='casual'&&floor>0){
    row={id,name:p.name,mode:r.mode,operator:r.operator,day:r.day,week:weekKey(r.day),floor,kills:r.kills,
     clean:r.clean,score:x.score,seconds:Math.max(r.seconds,Math.floor((Date.now()-r.start)/1000)),build:Array.isArray(q.build)?q.build.slice(0,16).map(safe):[],live:!r.closed,at:Date.now()}
   }
 })
 if(row)await record('board',b=>{
   const next=[row,...(b.rows||[]).filter(o=>o.mode!=='daily'||o.day===day)],keep=new Set()
   for(const mode of ['ranked','crew','daily']){
     const pool=next.filter(o=>o.mode===mode)
     for(const metric of ['floor','kills','clean','score','speed','week','live','operator']){
       const list=pool.filter(o=>metric==='speed'?o.floor===50:metric==='week'?o.week===week:metric==='live'?o.at>Date.now()-600000:true)
       const key=o=>metric==='speed'?-o.seconds:metric==='live'?o.at:o[metric==='operator'||metric==='week'?'floor':metric]
       const seen=new Set()
       for(const o of list.sort((a,b)=>key(b)-key(a)||b.at-a.at)){
         const k=o.id+(metric==='operator'?o.operator:'')
         if(seen.has(k))continue
         seen.add(k);keep.add(o)
         if(seen.size>=100)break
       }
     }
   }
   b.rows=[...keep]
 })
 return {id,exists:!!account.profile,profile:account.profile||freshProfile(),credit,...(q.action==='start'?{ticket:account.run.ticket,seed:account.run.seed}:{})}
}
export default async function handler(req,res){
 res.setHeader('Content-Type','application/json')
 res.setHeader('Cache-Control','no-store')
 try{
   if(req.method!=='POST'||Number(req.headers['content-length'])>8192)reject()
   let q=req.body
   if(!q){let s='';for await(const c of req){s+=c;if(s.length>8192)reject()}q=s}
   if(typeof q==='string')q=JSON.parse(q)
   res.end(JSON.stringify(await request(q)))
 }catch(e){res.statusCode=e.status||503;res.end('{}')}
}
