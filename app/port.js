// CodeRift freight terminal. All surfaces are drawn once from a fixed seed.
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
export function port({scene,group,box,plane,texture,paint},map,rand){
 function chips(c,w,h,count,size=3){
  for(let j=0;j<count;j++)rect(c,~~(rand()*w),~~(rand()*h),1+~~(rand()*size),1+~~(rand()*size),rand()<.5?'#16263619':'#fff0b819')
 }
 const floor=texture(1024,1024,(c,w)=>{
  c.scale(.5,.5);w*=2
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const x=i*32,y=j*32,b=123+~~(rand()*12)
   rect(c,x,y,32,32,'rgb('+b+','+(b+5)+','+(b+9)+')')
   rect(c,x,y,32,1,'#24303c42');rect(c,x,y,1,32,'#24303c49')
   rect(c,x+1,y+1,31,1,'#dae6ea55')
  }
  chips(c,w,w,22500,6)
  c.save();c.translate(1024,1024)
  for(let turn=0;turn<4;turn++){
   for(const sign of [-1,1]){
    rect(c,sign*258,260,5,650,'#fbd461')
    rect(c,sign*264,260,2,650,'#84683e')
    for(let z=260;z<913;z+=56)rect(c,sign*282,z,3,25,'#f2eed8')
    rect(c,sign*257,616,sign*636,7,'#f3ebce')
    for(let i=0;i<8;i++)rect(c,sign*(255+i*72),627,sign*32,6,'#faaf29')
    rect(c,sign*420,103,sign*408,5,'#ffd365')
   }
   for(let n=0;n<10;n++)rect(c,-165+34*n,520,19,7,'#fff9d9')
   rect(c,-126,138,252,4,'#fcab30')
   rect(c,-142,114,4,28,'#fff6cf')
   c.rotate(Math.PI/2)
  }
  c.fillStyle='#eeead8';c.textAlign='center';c.font='bold 118px monospace';c.fillText('</>',0,40)
  c.restore()
  // Bake contact shading and directional shadows without shadow-map passes.
  c.translate(1024,1024);c.scale(w/96,w/96)
  for(const {x,z,d,w:half,h} of map.crates){
   const dx=h*.64,dz=-h*.47
   for(let i=1;i<=4;i++)rect(c,x-half-i*.055,z-d-i*.055,half*2+i*.11,d*2+i*.11,'#14213916')
   c.fillStyle='#1e314974';c.beginPath();c.moveTo(x-half,z-d)
   c.lineTo(x-half+dx,z-d+dz);c.lineTo(x+half+dx,z-d+dz);c.lineTo(x+half+dx,z+d+dz);c.lineTo(x+half,z+d);c.lineTo(x-half,z+d);c.fill()
  }
 })
 plane(scene,floor,0,0,0,96,96)
 const steel=paint(0x374757,'flat'),ice=paint(0xccd4ce,'flat'),orange=paint(0xff9828,'flat')
 const windows=texture(256,256,c=>{
  rect(c,0,0,256,256,'#9e4d36')
  for(let y=0;y<32;y++)for(let x=-1;x<13;x++){
   rect(c,x*20+y%2*10,y*8,19,7,['#bc6243','#ac543e','#a95038','#c77150'][~~(rand()*4)])
  }
  for(let i=0;i<5;i++){
   const x=i*50+9
   rect(c,x-3,33,43,77,'#613f38')
   rect(c,x,36,37,70,'#2c4354')
   for(let m=0;m<3;m++)for(let n=0;n<4;n++)
    rect(c,x+2+m*12,38+17*n,10,15,rand()<.22?'#a0ccda':n<2?'#75a9c1':'#55809b')
   rect(c,x-5,108,47,5,'#b4af9f')
  }
  rect(c,0,156,256,7,'#e4bf84');rect(c,0,162,256,4,'#87513e')
  rect(c,0,223,256,33,'#526271');chips(c,256,256,700)
 })
 const highrise=texture(128,256,c=>{
  rect(c,0,0,128,256,'#6f8a9b')
  for(let x=0;x<8;x++)for(let y=0;y<18;y++)
   rect(c,16*x+1,14*y+3,14,9,rand()<.22?'#90abb9':'#456379')
  for(let x=0;x<4;x++)rect(c,x*32,0,2,256,'#a0b3b7')
 })
 const barrier=texture(256,32,c=>{
  rect(c,0,0,256,32,'#626d73')
  for(let i=0;i<8;i++){
   rect(c,i*32,0,30,32,'#b7b7a9');rect(c,i*32,5,30,10,'#3a4248')
   for(let j=0;j<10;j++)rect(c,i*32+5+j,5+j,10,1,'#ffc238')
  }
  rect(c,0,26,256,6,'#606c73');chips(c,256,32,245)
 })
 for(let dir=0;dir<4;dir++){
  const row=group(scene);row.rotation.y=dir*Math.PI/2
  for(let j=-3;j<3;j++)box(row,barrier,j*15.67+7.835,.8,-47,15.67,1.62,1)
  for(let j=-2;j<=2;j++){
   const x=j*24,h=j===0?7:11+~~(rand()*7)
   box(row,windows,x,h/2-1,-60,23.8,h+2,13)
   box(row,steel,x,h-.13,-60,24,.5,13.75)
   box(row,ice,x,h-.61,-60,24,.38,13.4)
   if(j!==0)box(row,steel,x-4,h+1,-60,7,2.5,5)
  }
  for(let j=-4;j<=4;j++){
   const h=18+~~(rand()*31)
   box(row,highrise,23*j,h*.5,-96,20,h,23)
  }
  // A gantry crane over each loading bay.
  const x=dir%2===0?-15:15,s=x<0?1:-1
  box(row,orange,x,12,-55,2.8,24,2.4)
  box(row,steel,x,21.5,-55,4.5,2.2,3.5)
  box(row,orange,x+10*s,23.7,-55,37,2.2,2.6)
  box(row,orange,x,26,-55,2.5,4,2.3)
  box(row,ice,x-6*s,22,-55,5,3,3.2)
  for(let k=0;k<6;k++)box(row,steel,x+(-5+k*6)*s,23.7,-53.67,4.9,.95,.1)
  box(row,steel,x+12*s,25.7,-55,24,.38,.4).rotation.z=-s*.161
  box(row,steel,x+23*s,19.4,-55,.23,7,.23)
  box(row,orange,x+23*s,15.5,-55,1.6,1.45,1.2)
 }
}
export function cargo({scene,box,texture,group,paint},map){
 const dark=paint(0x303a47,'flat'),iron=paint(0xb1bbb9,'flat')
 const containers=['#296d94','#ca5937','#377d72','#cf862b'].map((color,i)=>texture(256,128,c=>{
  rect(c,0,0,256,128,color)
  for(let x=6;x<249;x+=12){
   rect(c,x,6,6,116,'#0f172a44');rect(c,x,6,2,116,'#0f172a3d')
   rect(c,x+6,6,2,116,'#fffbdb45')
  }
  rect(c,0,0,256,5,'#e4f7ff3b');rect(c,0,117,256,11,'#14192154')
  rect(c,16,17,78,39,color);rect(c,16,17,78,39,'#0b132333')
  c.fillStyle='#fff3cf';c.font='bold 25px monospace';c.fillText('CR 0'+(i+1),19,45,70)
  rect(c,203,81,26,24,'#ffe6ae');rect(c,205,84,22,4,'#222c39')
  for(let j=0;j<3;j++)rect(c,205,92+j*4,14,2,'#53525a')
  for(const x of [6,242])for(const y of [6,110])rect(c,x,y,8,7,'#1b2533')
 }))
 const crate=texture(128,128,c=>{
  rect(c,0,0,128,128,'#61432c')
  for(let i=0;i<8;i++){
   rect(c,16*i,0,15,128,i%2?'#b5763e':'#cc8f51')
   rect(c,16*i,0,2,128,'#e2aa64')
  }
  for(let i=0;i<128;i++)for(const x of [i,127-i]){
   rect(c,x-7,i,17,1,'#75401f');rect(c,x-6,i,13,1,'#dfac68')
  }
  for(let j=0;j<4;j++){
   rect(c,0,0,128,12,'#d19653');rect(c,0,0,128,3,'#ffcd83')
   rect(c,4,4,5,5,'#453d34');rect(c,0,12,128,2,'#523827')
   c.translate(128,0);c.rotate(Math.PI/2)
  }
  rect(c,50,50,28,28,'#865939');rect(c,55,55,18,18,'#efbe70')
 })
 for(const [k,b] of map.crates.entries()){
  const {x,z,w,d,h}=b,a=Math.max(w,d),l=Math.min(w,d),g=group(scene,x,0,z)
  if(d>w)g.rotation.y=Math.PI/2
  if(a<1.85){
   const n=a>1.45?2:1
   for(let i=0;i<n;i++)box(g,crate,-a+(2*i+1)*a/n,h/2,0,a*2/n-.018,h,l*2)
  }else{
   box(g,containers[(k+Math.floor(k/5))%4],0,h/2,0,a*2,h,l*2)
   for(const side of [-1,1]){
    box(g,dark,0,side>0?h-.04:.055,0,a*2+.04,.115,l*2+.04)
    box(g,iron,side*(a-.18),h/2,0,.1,h,l*2+.05)
   }
  }
 }
}
