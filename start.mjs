import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {POST as squad} from './app/api/squad/route.js'
import {POST as quest} from './app/api/quest/route.js'
const handlers={'/api/squad':squad,'/api/quest':quest}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff':'font/woff','.txt':'text/plain; charset=utf-8','.webmanifest':'application/manifest+json'}
const entries=new Set('air audio handheld examples editor workbook voice intercom batches board tactics common field flight gait icons loadout look models port prediction quest raster rig scene settings squad study tracers weapons world'.split(' ').map(x=>'/app/'+x+'.js'))
for(const name of ['three.mjs','globals.css','squad.css'])entries.add('/app/'+name)
const stop=(status)=>new Response(null,{status})
export async function handle(req){
 const path=new URL(req.url).pathname
 if(Object.hasOwn(handlers,path)){
  if(req.method!=='POST')return stop(405)
  return handlers[path](req)
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return stop(405)
 let file
 if(path==='/'||path==='/index.html')file='index.html'
 else if(entries.has(path))file=path.slice(1)
 else if(/^\/(?:fonts\/)?[a-zA-Z0-9_-]+\.(?:webmanifest|png|webp|svg|woff|txt)$/.test(path)||path==='/sw.js'||path==='/voice-sampler.js')file='public'+path
 else return stop(404)
 try{
  const data=readFileSync(new URL('./'+file,import.meta.url))
  return new Response(req.method==='HEAD'?null:data,{headers:{
   'content-type':types[extname(file)],'cache-control':'no-cache',
   'x-content-type-options':'nosniff','referrer-policy':'same-origin'}})
 }catch{return stop(404)}
}
export function makeServer(){
 return createServer(async(req,res)=>{
  try{
   const buf=[]
   let len=0
   for await(const part of req){
    len+=part.length
    if(len>(req.url==='/api/squad'?49152:4096)){res.writeHead(413);res.end();return}
    buf.push(part)
   }
   const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,
    body:req.method==='POST'?Buffer.concat(buf):undefined})
   const result=await handle(request)
   res.writeHead(result.status,Object.fromEntries(result.headers))
   res.end(Buffer.from(await result.arrayBuffer()))
  }catch(err){
   console.error('CodeRift:',err.message)
   if(!res.headersSent)res.writeHead(500)
   res.end()
  }
 })
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const host=process.env.HOST_RIFT||'127.0.0.1',port=Number(process.env.PORT||3030)
 const server=makeServer()
 server.on('error',e=>{console.error(e.message);process.exitCode=1})
 server.listen(port,host,()=>console.log('CodeRift · http://'+host+':'+port+'/   |   Ctrl+C bilan to‘xtating.'))
}
