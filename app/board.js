import {field,center,teams,colors,active} from './field.js'
import {botStart,axes,defaultLane,lanePoint,laneOf,freePoint,spread} from './tactics.js'
import {icon} from './icons.js'

const labels=['Chap','Markaz','O‘ng']
const sequence=n=>Array.from({length:n},(_,i)=>i)
const unitPin=(x,z,i,picked,hold,alive)=>{
 const fill=picked?'#ffce75':hold?'#6dedba':'#93eaff'
 return `<g data-pawn="${i}" transform="translate(${x} ${z})" opacity="${alive?1:.68}">
 <circle r="2.9" fill="transparent"/>
 ${picked?'<circle r="3.3" fill="none" stroke="#ffce75" stroke-width=".36"/>':''}
 <path d="M0 3.05 -1.22 1.8H-2.3V-1.4Q-2.3-2.55 -1.15-2.55H1.15Q2.3-2.55 2.3-1.4V1.8H1.22Z" fill="${fill}" stroke="#061521" stroke-width=".42"/>
 <text y=".95" font-size="3.5" font-weight="700" fill="#071627">${i+1}</text></g>`
}
const contact=(x,z,c,r=.78)=>`<circle cx="${x}" cy="${z}" r="${r}" stroke="#06121f" stroke-width=".35" fill="${c}"/>`

export function makeBoard(sheet,initial,choose,save){
 const t=initial.seat>>2,map=field(initial.n),start=botStart(map.n,t)
 let target=initial.mine.orders?.find(a=>a&&a[2]>=0)?.[2]??choose,snap=initial,guard=true,selected=new Set(),drag=null,slots=[]
 let items=initial.mine.orders?.slice()||Array(9).fill(null)
 const unit=i=>snap.units[start+i]
 const available=()=>sequence(9).filter(i=>i<6||unit(i)[4]>0||snap.bases[t].buff[0]>snap.tick)
 const enemies=()=>sequence(map.n).filter(i=>i!==t&&active(snap.bases[i]))
 const area=()=>axes(map.n,t,target)
 const pin=i=>items[i]||lanePoint(map,t,target,defaultLane(i),i<6?i%2:2)
 const counts=()=>slots.reduce((v,i)=>{
  v[items[i]?laneOf(area(),...items[i]):defaultLane(i)]++
  return v
 },[0,0,0])
 sheet.hidden=false
 sheet.innerHTML=`<section id="boardPanel" role="dialog" aria-modal="true" aria-labelledby="battleTitle">
  <div class="boardHead"><div class="boardMark">${icon('map',24)}</div><div><small>PIYODA &nbsp; / &nbsp; ${teams[t].toUpperCase()}</small><h2 id="battleTitle">Otryad xaritasi</h2></div>
   <button data-q="close" aria-label="Xaritani yopish">${icon('close',21)}</button></div>
  <div class="boardBody">
   <div class="boardArea">
    <svg id="orderMap" viewBox="-50 -50 100 100" aria-label="Askarlar va manzillar xaritasi" role="img">
     <defs>
      <pattern id="boardGrid" x="-50" y="-50" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5V0H5" stroke="#395771" stroke-width=".17" fill="none"/></pattern>
      <linearGradient id="floorInk" x2=".25" y2="1"><stop stop-color="#152d42"/><stop offset="1" stop-color="#091625"/></linearGradient>
      <clipPath id="insideBoard"><rect x="-46" y="-46" width="92" height="92" rx="1"/></clipPath>
     </defs>
     <rect x="-50" y="-50" width="100" height="100" fill="url(#floorInk)"/>
     <rect x="-46" y="-46" width="92" height="92" fill="url(#boardGrid)" stroke="#42607c" stroke-width=".25" rx="1"/>
     ${sequence(9).map(i=>`<g fill="#809eb9" font-size="1.8"><text x="${(i-4)*10}" y="-47.2">${'ABCDEFGHI'[i]}</text><text x="-48" y="${(i-4)*10+.6}">${i+1}</text></g>`).join('')}
     <g id="corridors" clip-path="url(#insideBoard)"></g>
     ${map.crates.map(b=>`<rect x="${b.x-b.w}" y="${b.z-b.d}" width="${b.w*2}" height="${b.d*2}" rx=".28" fill="#3c5569" stroke="#66839b" stroke-width=".19"/>`).join('')}
     <g id="outposts"></g><g id="travelLines"></g><g id="livePins"></g><g id="orderPins"></g>
    </svg>
    <div class="boardLegend"><span>● Hozirgi joy</span><span>▣ Manzil</span><span>◆ Siz</span></div>
   </div>
   <div class="boardTools">
    <div class="boardRow"><h3>Askarlar <span id="liveCount"></span></h3><button id="selectTroop" class="boardLink">Barchasi</button></div>
    <div id="troopList"></div>
    <div id="boardTip" role="status"></div>
    <div class="boardModes"><button id="holdHere">${icon('shield',15)}Joyni tutish</button><button id="goVia">${icon('swords',15)}Hujum</button></div>
    <div class="boardRow lanesHead"><h3>Hujum yo‘llari</h3><select id="enemyPick" aria-label="Raqib bazasi"></select></div>
    <div class="boardLanes">${labels.map((label,i)=>`<div><small>${label}</small><div><button data-count="${i}" data-step="-1" aria-label="${label} kamaytirish">−</button><b id="laneNum${i}"></b><button data-count="${i}" data-step="1" aria-label="${label} oshirish">+</button></div></div>`).join('')}</div>
    <div class="boardActions"><button id="boardAuto">Avto</button><button id="boardSend">${icon('check',18)}Buyruq berish</button></div>
   </div>
  </div>
 </section>`
 const el=id=>sheet.querySelector('#'+id),svg=el('orderMap')
 let message=''
 function updateOptions(){
  const e=enemies()
  if(!e.includes(target))target=e[0]??(t+1)%map.n
  el('enemyPick').innerHTML=e.map(i=>`<option value="${i}">${teams[i]}</option>`).join('')
  el('enemyPick').value=String(target)
 }
 function background(){
  const a=area()
  el('corridors').innerHTML=[-18,0,18].map((side,i)=>{
   const x=a.x+side*a.rx,z=a.z+side*a.rz
   const px=x-a.fx*14,pz=z-a.fz*14
   return `<g transform="translate(${px} ${pz})">
     <rect x="-5.2" y="-1.95" width="10.4" height="3.9" rx="1.8" fill="#071526" opacity=".88"/>
     <text y=".77" fill="#a6dcf4" font-size="2.3" font-weight="700">${labels[i]}</text>
    </g><path d="M${x-a.fx*27} ${z-a.fz*27}l${a.fx*54} ${a.fz*54}" stroke="#77d2fb" stroke-width="12" opacity=".046"/>
    <path d="M${x-a.fx*27} ${z-a.fz*27}l${a.fx*54} ${a.fz*54}" stroke="#76c3e0" stroke-dasharray="1 1" stroke-width=".19" opacity=".6"/>`
  }).join('')
 }
 function render(){
  const sum=counts()
  for(let i=0;i<3;i++)el('laneNum'+i).textContent=sum[i]
  sheet.querySelectorAll('[data-count]').forEach(b=>b.disabled=+b.dataset.step<0?!sum[b.dataset.count]:sum[b.dataset.count]===slots.length)
  el('holdHere').setAttribute('aria-pressed',guard)
  el('goVia').setAttribute('aria-pressed',!guard)
  el('selectTroop').textContent=slots.length===selected.size?'Bekor qilish':'Barchasi'
  el('boardTip').textContent=message||(selected.size?selected.size+' askar tanlandi. Xaritada joyni bosing.':'Raqamni suring yoki askarni tanlab, xaritani bosing.')
  for(const b of el('troopList').children){
   const i=+b.dataset.pawn
   b.setAttribute('aria-pressed',selected.has(i))
   b.classList.toggle('out',!unit(i)[4])
  }
  el('orderPins').innerHTML=slots.map(i=>{
   const [x,z]=pin(i)
   return unitPin(x,z,i,selected.has(i),items[i]?.[2]===-1,!!unit(i)[4])
  }).join('')
 }
 function live(){
  let dots='',lines=''
  for(const i of slots){
   const u=unit(i)
   if(!u[4])continue
   const [x,z]=pin(i)
   const col=selected.has(i)?'#ffce75':items[i]?.[2]===-1?'#6dedba':'#7be3ff'
   lines+=`<path d="M${u[0]} ${u[2]}L${x} ${z}" fill="none" stroke="${col}" stroke-dasharray="1.15 .86" stroke-width=".29" opacity=".72"/>`
   dots+=contact(u[0],u[2],col,1.04)
  }
  for(let i=0;i<snap.units.length;i++){
   const u=snap.units[i]
   if(!u[4]||u[8]!==t||i>=start&&i<start+9||i===snap.seat)continue
   dots+=contact(u[0],u[2],colors[t],.7)
  }
  const p=snap.me
  if(p.hp)dots+=`<rect x="-1.1" y="-1.1" width="2.2" height="2.2" fill="white" transform="translate(${p.x} ${p.z}) rotate(45)"/>`
  el('livePins').innerHTML=dots;el('travelLines').innerHTML=lines
  el('liveCount').textContent=slots.filter(i=>unit(i)[4]).length+'/'+slots.length
  el('outposts').innerHTML=map.bases.map((row,i)=>{
   const a=center(map.n,i,0,-5.8),col=active(snap.bases[i])?colors[i]:'#627487'
   const x=Math.max(-39,Math.min(39,a.x)),z=Math.max(-43,Math.min(43,a.z))
   return row.map((b,j)=>`<rect x="${b.x-b.w}" y="${b.z-b.d}" width="${b.w*2}" height="${b.d*2}" rx=".5" stroke="${col}" stroke-width=".31" fill="${col}" fill-opacity="${snap.bases[i].hp[j]?.39:.04}"/>`).join('')+
    `<text x="${x}" y="${z+.6}" font-size="2.5" font-weight="700" fill="${col}">${i===t?'BAZAMIZ':teams[i].toUpperCase()}</text>`
  }).join('')
 }
 function redraw(){render();live()}
 function update(v){
  if(!el('boardPanel'))return
  const old=enemies().join()
  snap=v
  if(enemies().join()!==old){updateOptions();background()}
  const next=available()
  if(next.join()!==slots.join()){
   slots=next
   selected=new Set([...selected].filter(i=>slots.includes(i)))
   el('troopList').innerHTML=slots.map(i=>`<button data-pawn="${i}" aria-label="${i+1}-askar" title="${i+1}-askar">${i+1}</button>`).join('')
  }
  redraw()
 }
 function place(x,z,ids){
  if(!ids.length){message='Avval bir yoki bir nechta askarni tanlang.';render();return}
  const taken=[]
  ids.forEach((i,j)=>{
   let point=freePoint(map,x,z)
   // A group dropped by a wall should fan out into available spaces.
   for(let k=0;j&&k<96;k++){
    const a=k*2.4,r=5.65*Math.sqrt(k)
    point=freePoint(map,x+r*Math.cos(a),z+r*Math.sin(a))
    if(taken.every(([X,Z])=>Math.hypot(X-point[0],Z-point[1])>5.2))break
   }
   taken.push(point)
   items[i]=[...point,guard?-1:target]
  })
  message=ids.length+' askar · '+(guard?'Joyni tutadi':'Shu yo‘ldan hujum qiladi')
  selected.clear()
  redraw()
 }
 function assign(v){
  for(const [i,order] of spread(map,t,target,slots,v))items[i]=order
  selected.clear();guard=false
  message='Chap '+v[0]+'  ·  Markaz '+v[1]+'  ·  O‘ng '+v[2]
  redraw()
 }
 function pick(i){
  if(selected.has(i))selected.delete(i);else selected.add(i)
  message='';redraw()
 }
 function coords(e){
  const a=svg.getBoundingClientRect()
  if(svg.closest?.('#front.turned'))return [(e.clientY-a.top)*100/a.height-50,(a.left+a.width-e.clientX)*100/a.width-50]
  return [(e.clientX-a.left)*100/a.width-50,(e.clientY-a.top)*100/a.height-50]
 }
 const body=el('boardPanel')
 body.onpointerdown=e=>{
  if(drag||e.button!==0)return
  const pin=e.target.closest('[data-pawn]')
  if(!pin&&!svg.contains(e.target))return
  e.preventDefault()
  const i=pin?Number(pin.dataset.pawn):-1
  drag={i,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
  body.setPointerCapture(e.pointerId)
 }
 body.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true
  if(drag.moved&&drag.i>=0){
   const [x,z]=coords(e)
   const node=svg.querySelector('[data-pawn="'+drag.i+'"]')
   node?.setAttribute('transform',`translate(${x} ${z})`)
  }
 }
 body.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const {i,moved}=drag;drag=null
  if(!moved&&i>=0)return pick(i)
  const [x,z]=coords(e)
  if(Math.abs(x)>50||Math.abs(z)>50)return redraw()
  place(x,z,i<0?[...selected]:selected.has(i)?[i,...[...selected].filter(k=>k!==i)]:[i])
 }
 body.onlostpointercapture=body.onpointercancel=()=>{if(drag){drag=null;redraw()}}
 el('troopList').onclick=e=>{
  const b=e.target.closest('[data-pawn]')
  if(b&&e.detail===0)pick(+b.dataset.pawn)
 }
 el('selectTroop').onclick=()=>{selected=new Set(selected.size===slots.length?[]:slots);message='';redraw()}
 el('holdHere').onclick=()=>{guard=true;message='Askarlar belgilangan joyga borib, uni himoya qiladi.';render()}
 el('goVia').onclick=()=>{guard=false;message='Askarlar manzil orqali raqib bazasiga boradi.';render()}
 el('enemyPick').onchange=e=>{
  const before=counts()
  target=+e.target.value;background();assign(before)
 }
 for(const b of sheet.querySelectorAll('[data-count]'))b.onclick=()=>{
  const v=counts(),k=+b.dataset.count,d=+b.dataset.step
  const rest=[0,1,2].filter(i=>i!==k).sort((i,j)=>d*(v[j]-v[i]))
  if(d>0&&!v[rest[0]]||d<0&&!v[k])return
  v[k]+=d;v[rest[0]]-=d;assign(v)
 }
 el('boardAuto').onclick=()=>{
  items=Array(9).fill(null);selected.clear();message='Botlar yo‘lni o‘zi tanlaydi.';redraw()
 }
 el('boardSend').onclick=()=>save(items)
 updateOptions();background();update(snap)
 el('selectTroop').focus({preventScroll:true})
 return {update(v){if(!drag)update(v)}}
}
