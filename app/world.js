import {settings} from './settings.js'
import {port} from './port.js'
import {field} from './field.js'
import {batchScene} from './batches.js'
import * as T from './three.mjs'
import {software} from './raster.js'
const {max,min,sqrt,PI}=Math
export function world(view,hud,map){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.07,610)
 const geometries=new Map(),materials=new Map(),textures=[],glints=[]
 let seed=228,gl,render
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 try{
  const context=view.getContext('webgl2',{antialias:settings.quality!=='fast',alpha:true,powerPreference:'high-performance'})
  if(context){gl=new T.WebGLRenderer({canvas:view,context,alpha:true,antialias:settings.quality!=='fast'});gl.setClearColor(0,0)}
 }catch{}
 if(!gl)render=software(view)
 const key=new T.DirectionalLight(0xffefd3,2.0),rim=new T.DirectionalLight(0xa8ddff,.8)
 key.position.set(-.48,.86,.4);rim.position.set(.8,.4,-.64)
 scene.add(new T.HemisphereLight(0xfffaff,0x97a6b9,1.68),key,rim,camera)
 scene.fog=new T.FogExp2(0xb0dbff,.0084)
 function paint(color,style='flat'){
  const id=color+style
  if(!materials.has(id))materials.set(id,style==='glow'?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:style==='metal'?38:4,specular:style==='metal'?0x939eb5:0x0b0f13}))
  return materials.get(id)
 }
 function texture(w,h,draw,repeat=1){
  const im=document.createElement('canvas')
  im.width=w;im.height=h;draw(im.getContext('2d'),w,h)
  let t=new T.CanvasTexture(im);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.anisotropy=2;t.repeat.set(repeat,repeat);textures.push(t)
  const m=new T.MeshPhongMaterial({map:t,shininess:5,specular:0x161b22});materials.set(t.uuid,m);return m
 }
 function geom(id,make){if(!geometries.has(id))geometries.set(id,make());return geometries.get(id)}
 function group(p=scene,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
 function mesh(p,g,color,x,y,z,sx,sy,sz){
  const o=new T.Mesh(g,typeof color==='number'?paint(color):color)
  p.add(o);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o
 }
 const cube=geom('b',()=>new T.BoxGeometry())
 function box(p,color,x,y,z,w,h,d){return mesh(p,cube,color,x,y,z,w,h,d)}
 function taper(p,color,x,y,z,w,h,d,ratio=.77,n=8){
  const g=geom('t'+ratio+':'+n,()=>new T.CylinderGeometry(1,ratio,1,n,1,false,PI/n))
  return mesh(p,g,color,x,y,z,w*.5,h,d*.5)
 }
 function flare(model,color,radius){glints.push({model,color,radius});return model}
 function plane(p,color,x,y,z,w,d){const o=mesh(p,geom('plane',()=>new T.PlaneGeometry()),color,x,y,z,w,d,1);o.rotation.x=-PI/2}
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 port({scene,box,plane,group,texture,paint},map?.crates?map:field(4),rand)
 const sky=document.createElement('canvas');sky.width=1024;sky.height=512
 const sc=sky.getContext('2d');sc.scale(.5,.5)
 const bg=sc.createLinearGradient(0,0,0,1024)
 ;[[0,'#1765ab'],[.3,'#4399da'],[.48,'#b2e2ff'],[.54,'#e1f6ff'],[1,'#718ea9']].forEach(([a,b])=>bg.addColorStop(a,b))
 rect(sc,0,0,2048,1024,bg)
 for(let i=0;i<36;i++){
  const x=~~(rand()*250)*8,y=208+~~(rand()*32)*8
  for(let j=0;j<4;j++){
   const cx=x+24*j,h=8+8*~~(rand()*3)
   rect(sc,cx,y-h,32,h,'#f7fdffdf')
   rect(sc,cx,y,32,6,'#c0e5ffdb')
  }
 }
 const skyC=view.previousElementSibling.getContext('2d')
 let cw=0,ch=0,quality=gl?1:.76,lastTune=0,batches,prior='',skyX,skyY,skyW,first=true
 function draw(yaw,pitch,time,ms){
  const w=view.clientWidth||900,h=view.clientHeight||500
  const touch=window.navigator?.maxTouchPoints>0
  const mode=settings.quality,fast=mode==='fast',high=mode==='high'
  const resize=cw!==w||ch!==h||prior!==mode
  const device=min(window.devicePixelRatio||1,gl?1.4:1)
  const cap=gl?(fast?700000:high?2400000:touch?1050000:1650000):(fast?114000:high?425000:270000)
  if(mode!==prior){
   quality=high?1:fast?(gl?.9:1):gl?1:.76
   prior=mode;lastTune=time
  }
  if(time-lastTune>1.1&&mode==='auto'){
   if(ms>(gl?22:27))quality=max(gl?.51:.56,quality-(ms>36?.17:.07))
   else if(ms<(gl?16.9:19))quality=min(1,quality+.06)
   lastTune=time
  }
  const scale=min(device,sqrt(cap/(w*h)))*quality
  const rw=max(2,Math.round(w*scale)),rh=max(2,Math.round(h*scale))
  if(resize||view.width!==rw||view.height!==rh){
   if(gl)gl.setSize(rw,rh,false)
   else {view.width=rw;view.height=rh}
  }
  if(resize){
   cw=w;ch=h;camera.aspect=w/h;camera.updateProjectionMatrix()
   const hd=min(gl&&!fast?(touch?1.1:1.35):1,window.devicePixelRatio||1)
   hud.width=Math.round(w*hd);hud.height=Math.round(h*hd)
   skyC.canvas.width=Math.round(w*min(1,scale));skyC.canvas.height=Math.round(h*min(1,scale))
  }
  const W=skyC.canvas.width,H=skyC.canvas.height
  const wrap=H/Math.tan(camera.fov*PI/360)*PI*.53,sw=wrap*2,sy=H/2-wrap/2+pitch*wrap/PI
  let sx=W/2-sw/2-(yaw%(2*PI))*sw/(2*PI)
  while(sx>0)sx-=sw
  if(resize||skyX!==Math.round(sx)||skyY!==Math.round(sy)||skyW!==Math.round(sw)){
   skyX=Math.round(sx);skyY=Math.round(sy);skyW=Math.round(sw)
   rect(skyC,0,0,W,H,pitch>0?'#1765ab':'#839bb9')
   skyC.imageSmoothingEnabled=false
   const top=max(0,sy),bottom=min(H,sy+wrap)
   for(let j=sx;j<W&&bottom>top;j+=sw){
    const l=max(0,j),r=min(W,j+sw)
    if(r>l)skyC.drawImage(sky,(l-j)*sky.width/sw,(top-sy)*sky.height/wrap,(r-l)*sky.width/sw,(bottom-top)*sky.height/wrap,l,top,r-l,bottom-top)
   }
  }
  if(first){
   // Mesh vertices are rigid inside their articulated parent groups.
   scene.traverse(o=>{if(o.isMesh){o.updateMatrix();o.matrixAutoUpdate=false}})
   first=false
  }
  if(gl){
   batches??=batchScene(scene,camera)
   gl.render(batches.frame(),camera)
  }else render(scene,camera)
 }
 function dispose(){
  for(const x of [...geometries.values(),...materials.values(),...textures])x.dispose()
  batches?.dispose();gl?.dispose()
 }
 return {camera,scene,group,paint,taper,box,texture,plane,dispose,draw,flare,glints}
}
