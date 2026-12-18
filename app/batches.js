import * as T from './three.mjs'

// The level is constructed once. Keep all existing transforms and animations,
// but send equal geometry/material pairs to WebGL in a single draw call.
export function batchScene(scene,camera){
 const display=new T.Scene(),frustum=new T.Frustum(),vp=new T.Matrix4()
 const groups=new Map(),lookup=new Map()
 display.fog=scene.fog
 scene.traverse(o=>{
  if(o.isLight)display.add(o.clone())
  if(!o.isMesh)return
  const key=o.geometry.id+':'+o.material.id
  if(!groups.has(key))groups.set(key,{geometry:o.geometry,material:o.material,count:0})
  const group=groups.get(key)
  group.count++
  lookup.set(o,group)
 })
 const list=[...groups.values()]
 for(const g of list){
  const mesh=g.mesh=new T.InstancedMesh(g.geometry,g.material,g.count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
  display.add(mesh)
 }
 function gather(o){
  if(!o.isMesh||!frustum.intersectsObject(o))return
  const mesh=lookup.get(o).mesh
  mesh.setMatrixAt(mesh.count++,o.matrixWorld)
 }
 return {
  frame(){
   scene.updateMatrixWorld()
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const g of list)g.mesh.count=0
   scene.traverseVisible(gather)
   for(const {mesh} of list){
    mesh.visible=mesh.count>0
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
   }
   return display
  },
  dispose(){for(const g of list)g.mesh.dispose()}
 }
}
