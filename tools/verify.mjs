import {resolve,join,relative} from 'node:path'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const source=resolve('dist'),zip=resolve(process.argv[2]||source)
const origin=process.argv[3]||'http://127.0.0.1:4196/'
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
let n=0,bytes=0
for(const file of readdirSync(source,{recursive:true,withFileTypes:true})){
 if(!file.isFile())continue
 const path=join(file.parentPath,file.name),name=relative(source,path)
 assert.equal(hash(path),hash(join(zip,name)),name)
 const body=readFileSync(path)
 n++;bytes+=body.length
 if(/\.(js|svg|css|html|woff2?|txt|mp3|jpe?g)$/.test(name)){
  const res=await fetch(new URL(name.replaceAll('\\','/'),origin))
  assert.ok(res.ok,name)
  assert.equal(Buffer.compare(body,Buffer.from(await res.arrayBuffer())),0,name)
 }
}
console.log('Verified '+n+' files, '+bytes+' bytes including supporting files.')
