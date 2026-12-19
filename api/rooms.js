import {createServer} from 'node:http'
import {attachArena} from '../multiplayer/server.mjs'
import {attachCoop} from '../multiplayer/coop.mjs'

// A single HTTP server owns both protocols for the lifetime of this
// function instance. No player data is sent in the HTTP health response.
const server=createServer((request,response)=>{
  response.setHeader('Cache-Control','no-store')
  if(request.method!=='GET'&&request.method!=='HEAD'){
    response.writeHead(405,{Allow:'GET, HEAD'})
    return response.end()
  }
  response.writeHead(200,{'Content-Type':'application/json; charset=utf-8'})
  response.end(JSON.stringify({ok:true,modes:['coop','arena'],rooms:'temporary'}))
})
attachArena(server)
attachCoop(server)

export default server
