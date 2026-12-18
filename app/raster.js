// Portable depth buffer for browsers where WebGL is turned off.
// All meshes and the projection matrix are shared with the WebGL renderer.
import * as T from './three.mjs'
const {min,max,ceil,floor,abs}=Math
export function software(canvas){
 const c=canvas.getContext('2d'),cache=new Map(),mat=new T.Matrix4(),mv=new T.Matrix4(),nm=new T.Matrix3(),fr=new T.Frustum(),v=new T.Vector3(),light=v.clone(),n=v.clone()
 let w,h,img,depth,data,f,tex,R,G,B
 const nodes=[],cut=[{},{}],q=[],near=.07
 function edge(a,b,p){
  const t=(near-a.d)/(b.d-a.d)
  p.d=near;p.x=a.x+t*(b.x-a.x);p.y=a.y+t*(b.y-a.y);p.u=a.u+t*(b.u-a.u);p.v=a.v+t*(b.v-a.v)
  p.b=a.b+t*(b.b-a.b);p.s=a.s+t*(b.s-a.s);project(p)
 }
 function project(p){
  let z=p.z=1/p.d
  p.X=w*.5+p.x*z*f;p.Y=h*.5-p.y*z*f;p.U=p.u*z;p.V=p.v*z
 }
 function clip(a,b,c){
  if(min(a.d,b.d,c.d)>=near)return tri(a,b,c)
  if(max(a.d,b.d,c.d)<near)return
  let k=0,l=0,j=c
  for(let i=0;i<3;i++){
   let p=i===0?a:i===1?b:c
   if((p.d>=near)!==(j.d>=near)){edge(j,p,cut[k]);q[l++]=cut[k++]}
   if(p.d>=near)q[l++]=p
   j=p
  }
  tri(q[0],q[1],q[2]);if(l===4)tri(q[0],q[2],q[3])
 }
 function tri(a,b,c){
  const x1=a.X,x2=b.X,x3=c.X,y1=a.Y,y2=b.Y,y3=c.Y
  const det=(x2-x1)*(y3-y1)-(y2-y1)*(x3-x1)
  if(det>=-.001||min(x1,x2,x3)>w||max(x1,x2,x3)<0)return
  const top=max(0,ceil(min(y1,y2,y3))),end=min(h-1,floor(max(y1,y2,y3)))
  if(top>end)return
  const ax=(y2-y3)/det,bx=(y3-y1)/det,ay=(x3-x2)/det,by=(x1-x3)/det
  const flat=a.b===b.b&&b.b===c.b&&a.s===0&&b.s===0&&c.s===0
  const du=a.U-c.U,dv=b.U-c.U,eu=a.V-c.V,ev=b.V-c.V,dz=a.z-c.z,ez=b.z-c.z
  const dzx=ax*dz+bx*ez,dux=ax*du+bx*dv,dvx=ax*eu+bx*ev
  const t12=(x2-x1)/(y2-y1),t23=(x3-x2)/(y3-y2),t31=(x1-x3)/(y1-y3)
  for(let y=top;y<=end;y++){
   let left=1e12,right=-1e12,x
   if((y>=y1)!==(y>=y2))left=right=x1+(y-y1)*t12
   if((y>=y2)!==(y>=y3)){x=x2+(y-y2)*t23;left=min(left,x);right=max(right,x)}
   if((y>=y3)!==(y>=y1)){x=x3+(y-y3)*t31;left=min(left,x);right=max(right,x)}
   const first=max(0,ceil(left-1e-6)),last=min(w-1,floor(right+1e-6))
   if(last<first)continue
   let u=(first-x3)*ax+(y-y3)*ay,bv=(first-x3)*bx+(y-y3)*by
   let iz=c.z+u*dz+bv*ez,tu=c.U+u*du+bv*dv,tv=c.V+u*eu+bv*ev
   for(let j=y*w+first,l=y*w+last;j<=l;j++,iz+=dzx,tu+=dux,tv+=dvx,u+=ax,bv+=bx){
    if(iz<=depth[j])continue
    let r=R,g=G,b2=B
    if(tex){
     const px=((floor(tu/iz)&tex.mx)+(floor(tv/iz)&tex.my)*tex.w)*4
     r*=tex.p[px]/255;g*=tex.p[px+1]/255;b2*=tex.p[px+2]/255
    }
    depth[j]=iz
    if(flat){
     const fog=1/(1+iz*iz*22500),m=(1-fog)*c.b,k=j*4
     data[k]=r*m+fog*164;data[k+1]=g*m+fog*201;data[k+2]=b2*m+fog*234;data[k+3]=255;continue
    }
    const dif=c.b+(a.b-c.b)*u+(b.b-c.b)*bv,spec=c.s+(a.s-c.s)*u+(b.s-c.s)*bv
    const fog=1/(1+iz*iz*22500),m=(1-fog)*dif,shine=(1-fog)*spec,k=j*4
    data[k]=r*m+shine+fog*164;data[k+1]=g*m+shine*1.035+fog*201;data[k+2]=b2*m+shine*1.17+fog*234;data[k+3]=255
   }
  }
 }
 function draw(o){
  if(!o.isMesh||!fr.intersectsObject(o))return
  let g=o.geometry,m=o.material,xyz=g.attributes.position.array,uv=g.attributes.uv.array,norm=g.attributes.normal.array
  mv.multiplyMatrices(mat,o.matrixWorld);nm.getNormalMatrix(mv)
  const e=mv.elements,rgb=m.color.getHex()
  R=rgb>>16;G=rgb>>8&255;B=rgb&255;tex=null
  if(m.map){
   const t=m.map
   if(!cache.has(t)){
    const {width,height}=t.image
    cache.set(t,{w:width,mx:width-1,my:height-1,p:t.image.getContext('2d').getImageData(0,0,width,height).data})
   }
   tex=cache.get(t)
  }
  // A box has six flat faces with independent vertices. Cull the back
  // faces before projection and compute one lighting value per visible face.
  if(g.type==='BoxGeometry'&&m.shininess!==38){
   const ix=g.index.array,lit=!m.isMeshBasicMaterial
   for(let face=0;face<6;face++){
    const k=face*12
    n.fromArray(norm,k).applyMatrix3(nm).normalize()
    const x0=xyz[k],y0=xyz[k+1],z0=xyz[k+2]
    if(n.x*(e[0]*x0+e[4]*y0+e[8]*z0+e[12])+n.y*(e[1]*x0+e[5]*y0+e[9]*z0+e[13])+n.z*(e[2]*x0+e[6]*y0+e[10]*z0+e[14])>=0)continue
    const brightness=lit?.7+.49*max(n.dot(light),0)+.14*n.y:1
    for(let j=k,i=face*4;j<k+12;j+=3,i++){
     const p=nodes[i]||(nodes[i]={}),x=xyz[j],y=xyz[j+1],z=xyz[j+2]
     p.x=e[0]*x+e[4]*y+e[8]*z+e[12];p.y=e[1]*x+e[5]*y+e[9]*z+e[13];p.d=-(e[2]*x+e[6]*y+e[10]*z+e[14])
     p.u=tex?uv[i*2]*tex.w*m.map.repeat.x:0;p.v=tex?(1-uv[i*2+1])*(tex.my+1)*m.map.repeat.y:0
     p.b=brightness;p.s=0
     if(p.d>=near)project(p)
    }
    const j=face*6
    clip(nodes[ix[j]],nodes[ix[j+1]],nodes[ix[j+2]])
    clip(nodes[ix[j+3]],nodes[ix[j+4]],nodes[ix[j+5]])
   }
   return
  }
  for(let j=0,i=0;j<xyz.length;j+=3,i++){
   const p=nodes[i]||(nodes[i]={}),x=xyz[j],y=xyz[j+1],z=xyz[j+2]
   p.x=e[0]*x+e[4]*y+e[8]*z+e[12];p.y=e[1]*x+e[5]*y+e[9]*z+e[13];p.d=-(e[2]*x+e[6]*y+e[10]*z+e[14])
   p.u=tex?uv[i*2]*tex.w*m.map.repeat.x:0;p.v=tex?(1-uv[i*2+1])*(tex.my+1)*m.map.repeat.y:0
   p.b=1;p.s=0
   if(!m.isMeshBasicMaterial){
    n.fromArray(norm,j).applyMatrix3(nm).normalize()
    let dot=n.dot(light)
    p.b=.7+.49*max(dot,0)+.14*n.y
    if(m.shininess>=30){
     v.set(-p.x,-p.y,p.d).normalize()
     let rim=max(0,1-abs(n.dot(v)))
     p.b+=.11*n.y+.16*dot
     p.s=155*max(0,n.dot(v.add(light).normalize()))**22+rim**4*92+max(0,n.y-.72)*88
    }
   }
   if(p.d>=near)project(p)
  }
  let ix=g.index.array
  for(let j=0;j<ix.length;j+=3)clip(nodes[ix[j]],nodes[ix[j+1]],nodes[ix[j+2]])
 }
 return (scene,camera)=>{
  if(canvas.width!==w||canvas.height!==h){w=canvas.width;h=canvas.height;img=c.createImageData(w,h);data=img.data;depth=new Float32Array(w*h)}
  data.fill(0);depth.fill(0);scene.updateMatrixWorld();camera.updateMatrixWorld()
  fr.setFromProjectionMatrix(mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  mat.copy(camera.matrixWorldInverse);light.set(-.48,.86,.4).transformDirection(mat)
  f=h*.5*camera.projectionMatrix.elements[5]
  scene.traverseVisible(draw);c.putImageData(img,0,0)
 }
}
