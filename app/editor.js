import {tech,format} from './common.js'
import {htmlParts,tokens,isColor,advice} from './workbook.js'

// Model previews locally. Nothing typed is run as a program, assigned to
// innerHTML, used as a URL, or passed to a stylesheet parser unfiltered.
const tags=new Set('h1 h2 h3 p strong em small div span section article header footer ul ol li table caption tr td th label'.split(' '))
function showHTML(root,lines){
 const stack=[root]
 for(const line of lines){
  const parts=htmlParts(line)
  if(!parts)return false
  for(const {text,name,close,attrs} of parts){
   const parent=stack.at(-1)
   if(text!==undefined){parent.append(text);continue}
   if(close){
    if(stack.length===1||parent.dataset.tag!==name)return false
    stack.pop();continue
   }
   const tag=tags.has(name)?name:({button:'span',input:'span',form:'div',img:'span',a:'span'})[name]
   if(typeof tag!=='string')return false
   const node=document.createElement(tag)
   node.dataset.tag=name
   if(name==='img')node.textContent=attrs.alt?'▧ '+attrs.alt:'▧'
   if(name==='input')node.textContent=attrs.type==='email'?'E-mail':'…'
   parent.append(node)
   if(!['img','input'].includes(name))stack.push(node)
  }
 }
 return stack.length===1||['form','table'].includes(stack.at(-1).dataset.tag)
}
function showCSS(root,lines,i){
 const box=document.createElement('div')
 box.className='paint'
 const group=i===7||i===17
 for(const text of group?['A','B','C']:['CodeRift']){
  const child=document.createElement('span')
  child.textContent=text;box.append(child)
 }
 root.append(box)
 for(const line of lines){
  if(/^\s*@media/.test(line)){
   const q=line.match(/max-width\s*:\s*(\d{1,3})px/)
   if(q)root.append(' ≤ '+q[1]+' px')
   continue
  }
  const match=line.match(/{\s*([a-z-]+)\s*:\s*([^;}]+)\s*;?\s*}/)
  if(!match)return false
  const [,key,raw]=match,value=raw.trim()
  const allowed={
   color:isColor,background:isColor,'border-color':isColor,
   border:v=>/^\dpx (?:solid|dashed) [a-z]+$/.test(v)&&isColor(v.split(' ')[2]),
   'font-weight':v=>/^(bold|600)$/.test(v),'text-align':v=>/^(center|right)$/.test(v),
   'box-sizing':v=>/^(border-box|content-box)$/.test(v),
   display:v=>/^(inline-)?(grid|flex)$/.test(v),
   'justify-content':v=>/^(center|space-between)$/.test(v),
   'align-items':v=>/^(flex-start|center)$/.test(v),
   'grid-template-columns':v=>/^repeat\(\s*\d\s*,\s*1fr\s*\)$/.test(v)
  }
  if(['position','top','bottom','left','right'].includes(key)){
   root.append(' · '+key+' '+value);continue
  }
  const dimension=/^(width|height|gap|padding|margin|border-radius|font-size)$/.test(key)&&/^\d{1,2}(px|%)$/.test(value)
  if(dimension||(Object.hasOwn(allowed,key)&&allowed[key](value)))box.style.setProperty(key,value)
  else return false
 }
 return true
}
export function simulation(i,lines){
 const [a=[],b=[],c=[]]=lines.map(l=>tokens(l,tech(i)))
 const nums=t=>t.filter(x=>/^\d+$/.test(x)).map(Number)
 const str=t=>t.find(x=>x.startsWith('"'))?.slice(1,-1)
 const [x,y,z]=nums(a),[p,q]=nums(b),[n,m]=nums(c)
 const adjust=(value,t,by)=>value+(t.includes('-')?-by:by)
 if(lines.length<3){
  if(i===8||i===9||i===11)return a[1]+' = '+x+(i===8&&str(b)?' · '+b[1]+' = '+str(b):'')
  if(i===20||i===25)return '['+[...nums(a),...nums(b)].join(', ')+']'
  if(i===21)return str(a)+' · HP '+(x+(p||0))
  if([22,23].includes(i)&&str(b))return str(b)
  if(i===24)return str(a)+(p?' · '+p*q:'')
  return lines.join(' ')
 }
 switch(i){
 case 8:return a[1]+' = '+adjust(x,c,n)+' · '+b[1]+' = '+str(b)
 case 9:return a[1]+' = '+((b.includes('>=')?x>=p:x>p)?x+q:n)
 case 10:return adjust(p,a,x)*n
 case 11:return a[1]+' = '+(x+q*n)
 case 20:return [x,y,p][n]
 case 21:return c.includes('hp')?x+p:str(a)
 case 22:return str(b)+' · '+str(c)
 case 23:return (str(c)==='click'?'Bir':'Ikki')+' marta bosilganda “'+str(b)+'” chiqadi.'
 case 24:return [str(a),str(c),p*q].join(' ')
 case 25:return [x,y,z,p].map(v=>adjust(v,c,n)).join(' · ')
 case 26:return p*n
 case 27:return 'XP '+b[2]+' '+p+' · Eng ko‘pi '+n+' qator'
 case 28:return 'XP '+(b.includes('asc')?'o‘sadi':'kamayadi')+' · '+(m+1)+'–'+(m+n)+'-o‘rinlar'
 case 29:return 'Jamoalar · '+(a.includes('sum')?'Jami':'Eng katta')+' XP · '+c[3].toUpperCase()+' · '+n+' qator'
 }
}
function preview(out,i,lines){
 out.replaceChildren()
 if(!lines.some(s=>s.trim()))return
 const title=document.createElement('small'),root=document.createElement('div')
 title.textContent=tech(i)==='SQL'?'So‘rov':'Natija'
 out.append(title,root)
 if(tech(i)==='HTML'||tech(i)==='CSS'){
  if(!(tech(i)==='HTML'?showHTML(root,lines):showCSS(root,lines,i)))root.textContent='Kodni tugating…'
 }else{
  let text
  try{text=String(simulation(i,lines))}catch{}
  root.textContent=!text||/undefined|NaN/.test(text)?'Kodni tugating…':text
 }
}
export function mountEditor(form,level,lines,id,out,completed=false){
 const area=form.querySelector('.codeRows')
 const fields=lines.map((value,j)=>{
  const row=document.createElement('label'),number=document.createElement('span'),input=document.createElement('input')
  number.textContent=format(j+1)
  input.value=value
  input.setAttribute('aria-label',(j+1)+'-qator kodi')
  input.autocapitalize='off';input.autocomplete='off';input.spellcheck=false
  input.setAttribute('autocorrect','off')
  input.required=true;input.maxLength=155
  if(j===lines.length-1){
   input.id=id;input.placeholder='Kodni yozing…'
   if(!completed)row.className='currentLine'
  }
  row.append(number,input);area.append(row)
  return input
 })
 const values=()=>fields.map(a=>a.value)
 let current=fields.at(-1)
 function refresh(){
  const list=values()
  while(list.length&&!list.at(-1).trim())list.pop()
  preview(out,level,list)
  const status=form.querySelector('[role=status]')
  if(status)status.textContent=''
 }
 fields.forEach((field,index)=>{
  field.onfocus=()=>{current=field}
  field.oninput=refresh
  field.onkeydown=e=>{
   if(e.isComposing)return
   const next=e.key==='ArrowUp'?index-1:e.key==='ArrowDown'||e.key==='Enter'?index+1:-1
   if(fields[next]){e.preventDefault();fields[next].focus()}
  }
 })
 form.querySelector('.codeTip').textContent=advice(level)
 form.querySelectorAll('.keys button').forEach(button=>{
  button.onpointerdown=e=>e.preventDefault()
  button.onclick=e=>{
   e.stopPropagation()
   const ch=button.dataset.char??button.dataset.symbol
   if(current.value.length-current.selectionEnd+current.selectionStart+ch.length<=155)
    current.setRangeText(ch,current.selectionStart,current.selectionEnd,'end')
   current.focus();refresh()
  }
 })
 refresh()
 return {values,fields,focus(index){fields[index]?.focus()},get index(){return fields.indexOf(current)}}
}
