import ascent from './multiplayer/ascent.mjs'
import {createServer} from 'node:http'
import {createReadStream,existsSync} from 'node:fs'
import {stat} from 'node:fs/promises'
import {resolve,dirname,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {attachArena} from './multiplayer/server.mjs'
import {attachCoop} from './multiplayer/coop.mjs'
const dir=dirname(fileURLToPath(import.meta.url))
const root=existsSync(resolve(dir,'dist/index.html'))?resolve(dir,'dist'):dir
const types={'.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.woff':'font/woff','.woff2':'font/woff2','.json':'application/json','.txt':'text/plain','.ico':'image/x-icon','.ktx2':'image/ktx2'}
const port=Number(process.env.PORT||4196)
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  if(path==='/api/ascent')return ascent(req,res)
  const f=resolve(root,'.'+(path==='/'?'/index.html':path)),type=types[extname(f)]
  if(!type||!f.startsWith(root+sep)||!['HEAD','GET'].includes(req.method)||!(await stat(f)).isFile())throw Error()
  const headers={'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':/\-[a-zA-Z0-9_-]{8,}\./.test(f)?'public, max-age=31536000, immutable':'no-cache'}
  let range
  if(type==='audio/mpeg'){
    const {size}=await stat(f)
    headers['Accept-Ranges']='bytes'
    headers['Content-Length']=size
    const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'')
    if(match&&(match[1]||match[2])){
      const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
      const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
      if(start>end){
        res.writeHead(416,{'Content-Range':'bytes */'+size})
        return res.end()
      }
      range={start,end}
      headers['Content-Range']='bytes '+start+'-'+end+'/'+size
      headers['Content-Length']=end-start+1
    }
  }
  res.writeHead(range?206:200,headers)
  if(req.method==='HEAD')return res.end()
  const stream=createReadStream(f,range)
  res.on('close',()=>stream.destroy())
  stream.on('error',()=>res.destroy())
  stream.pipe(res)
 }catch{res.writeHead(404);res.end('Missing asset')}
})
attachArena(server)
attachCoop(server)
const lan=process.argv.includes('--lan')
server.listen(port,lan?'0.0.0.0':'127.0.0.1',async()=>{
  console.log('GUNMETAL GREY · http://127.0.0.1:'+server.address().port+'/')
  if(lan){
    const {networkInterfaces}=await import('node:os')
    for(const nic of Object.values(networkInterfaces()).flat()){
      if(nic.family==='IPv4'&&!nic.internal)console.log('LAN · http://'+nic.address+':'+server.address().port+'/')
    }
  }
})
