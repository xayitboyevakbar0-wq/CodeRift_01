import {tech,matches} from './common.js'

// A lesson is a small grammar, never an executable program. Keep user data
// separate from markup, property names and the operations being assessed.
const blank=s=>!s.replace(/[\s\u200b-\u200d\ufeff]/gu,'')
const fail=error=>({error})
const wrong='Vazifadagi belgilar, sonlar va ularning tartibini tekshiring.'
const identifier=/^[A-Za-z_]\w{0,39}$/
const reserved=new Set(('abstract arguments await boolean break byte case catch char class const continue debugger default delete do double else enum eval export extends false final finally float for function goto if implements import in instanceof int interface let long native new null package private protected public return short static super switch synchronized this throw throws transient true try typeof var void volatile while with yield console document undefined '+
 'False None True and as assert async def del elif except from global is lambda nonlocal not or pass raise print '+
 'select where group order limit by offset asc desc table sum max join distinct on having insert create update union values into index primary key').split(' '))
const allowedColor=/^(?:#[0-9a-f]{3}(?:[0-9a-f]{3})?|cyan|lime|gold|tomato|aqua|coral|silver|violet|red|green|blue|black|white|pink|orange|yellow|purple|gray|grey|navy|teal|brown|indigo|turquoise|crimson|skyblue|hotpink|magenta|olive|maroon|salmon|transparent)$/i
export const isColor=s=>allowedColor.test(s)
const neat=s=>s.trim().replace(/[“”]/g,'"')
export function htmlParts(text){
 let rest=neat(text),parts=[]
 while(rest){
  if(rest[0]!=='<'){
   const raw=rest.match(/^[^<]+/)[0]
   if(!blank(raw))parts.push({text:raw.trim()})
   rest=rest.slice(raw.length);continue
  }
  const tag=/^<(\/?)([a-z][a-z\d]*)/i.exec(rest)
  if(!tag)return null
  const name=tag[2].toLowerCase(),close=!!tag[1],attrs=Object.create(null)
  rest=rest.slice(tag[0].length)
  while(!/^\s*\/?>/.test(rest)){
   const a=/^\s+([a-z]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|‘([^’]*)’)/i.exec(rest)
   if(close||!a||a[1].toLowerCase() in attrs)return null
   attrs[a[1].toLowerCase()]=a[2]??a[3]??a[4]
   rest=rest.slice(a[0].length)
  }
  if(/^\s*\//.test(rest)&&(close||!['img','input'].includes(name)))return null
  rest=rest.replace(/^\s*\/?>/,'')
  parts.push({name,close,attrs})
 }
 return parts
}
function html(actual,answer){
 const got=htmlParts(actual),want=htmlParts(answer),values=[]
 if(!got)return fail('Teg qavslari va atribut qo‘shtirnoqlarini tekshiring.')
 for(let j=0;j<want.length;j++){
  const w=want[j],g=got[j]
  if(w.text!==undefined){
   if(!g?.text)return fail('Teg ichiga matn yozing. Bo‘sh joyning o‘zi yetarli emas.')
   if(/^\d+$/.test(w.text)&&g.text!==w.text)return fail('Jadvaldagi sonni tekshiring.')
   values.push(g.text);continue
  }
  if(g?.name!==w.name||g.close!==w.close)return fail(w.close?'Tegni </'+w.name+'> bilan yoping.':'Bu yerda <'+w.name+'> tegi kerak.')
  for(const [key,val] of Object.entries(w.attrs)){
   const value=g.attrs[key]
   if(key==='alt'){
    if(!value||blank(value))return fail('alt ichiga rasm tavsifini yozing.')
    values.push(value)
   }else if(value!==val)return fail(key+' atributi qiymatini tekshiring.')
  }
  if(Object.keys(g.attrs).length!==Object.keys(w.attrs).length)return fail('Faqat so‘ralgan atributlarni yozing.')
 }
 if(got.length!==want.length)return fail('Oxiridagi ortiqcha teg yoki matnni olib tashlang.')
 return {values}
}
function bind(ctx,from,to){
 if(ctx.has(from))return ctx.get(from)===to?null:'Avvalgi qatorda tanlagan '+ctx.get(from)+' nomini ishlating.'
 if([...ctx.values()].includes(to))return 'Bu nom ishlatilgan. Boshqa nom tanlang.'
 ctx.set(from,to)
 return null
}
function css(actual,answer,ctx){
 let pattern=answer
 const sel=answer.trim().match(/^([#.])([\w-]+)/)
 if(sel){
  const a=actual.trim().match(/^([#.])([a-zA-Z_][\w-]{0,39})/)
  if(!a||a[1]!==sel[1])return fail('Selektorni '+sel[1]+' bilan boshlang.')
  const err=bind(ctx,sel[0],a[0])
  if(err)return fail(err)
  pattern=pattern.replace(sel[0],a[0])
 }
 if(!actual.includes(':'))return fail('Xossa va qiymat orasiga ikki nuqta qo‘ying.')
 const color=pattern.match(/(?:color|background): ([a-z]+);/)
 let values=[]
 if(color){
  const value=actual.match(/:\s*([#\w-]+)\s*;?\s*}/)?.[1]
  if(!value||!isColor(value))return fail('Rang nomini yoki #RRGGBB shaklidagi rangni yozing.')
  pattern=pattern.replace(': '+color[1]+';',': '+value+';');values=[value.toLowerCase()]
 }
 return matches(5,actual,pattern)?{values}:fail('CSS xossasi, qiymati va figurali qavslarni tekshiring.')
}
export function tokens(line,lang){
 let s=neat(line)
 if(lang==='SQL')s=s.toLowerCase()
 const t=s.match(/"[^"\\]*"|'[^'\\]*'|‘[^’]*’|[a-zA-Z_$][\w$]*|\d+|>=|\+\+|\+=|\S/gu)||[]
 if(t.at(-1)===';')t.pop()
 return t.filter((x,j)=>!(x===';'&&t[j+1]==='}')).map(x=>/^['‘]/.test(x)&&x.length>=2?'"'+x.slice(1,-1)+'"':x)
}
function program(actual,answer,lang,ctx,level){
 const a=tokens(actual,lang),b=tokens(answer,lang),values=[]
 if(b.length!==a.length)return fail(b.some(t=>t.startsWith('"'))?'Matnni tirnoqqa oling va qolgan belgilarni tekshiring.':wrong)
 for(let j=0;j<b.length;j++){
  const x=b[j],y=a[j],p=b[j-1]
  if(x.startsWith('"')&&/^[A-Z]/.test(x[1])){
   if(!/^".+"$/u.test(y)||blank(y.slice(1,-1)))return fail('Tirnoq ichiga bo‘sh bo‘lmagan matn yozing.')
   values.push(y.slice(1,-1));continue
  }
  const declare=lang==='JavaScript'&&['function','let','const'].includes(p)||
   lang==='Python'&&(p==='def'||p==='for'||j===0&&b[1]==='=')||lang==='SQL'&&p==='as'
  if(declare){
   if(!identifier.test(y)||reserved.has(y)||(y==='x'&&[10,26].includes(level)))return fail('Nomni harf yoki _ bilan boshlang. Band nom yoki maxsus so‘zdan foydalanmang.')
   const err=bind(ctx,x,y)
   if(err)return fail(err)
   if(lang==='SQL')values.push(y)
  }else if(ctx.has(x)&&p!=='.'&&b[j+1]!==':'){
   if(ctx.get(x)!==y)return fail('Oldingi qatordagi '+ctx.get(x)+' nomidan foydalaning.')
  }else if(x!==y)return fail(x.startsWith('"')?'Tirnoq ichidagi maxsus qiymatni tekshiring.':wrong)
 }
 return {values}
}
export function inspect(steps,lines){
 const names=new Map()
 for(let j=0;j<lines.length;j++){
  const s=steps[j],line=lines[j],lang=tech(s.mode)
  let result
  if(!line||blank(line))result=fail('Qatorni to‘ldiring.')
  else if(line.length>155||/[\r\n\u0000-\u0008]/.test(line))result=fail('Bitta qatorda 155 tagacha belgi yozing.')
  else if(lang==='HTML')result=html(line,s.answer)
  else if(lang==='CSS')result=css(line,s.answer,names)
  else result=program(line,s.answer,lang,names,s.mode)
  if(!result.error&&s.solo&&!s.blocked&&!matches(s.mode,line,renamed(s.answer,names)))
   result=fail('Avval boshlangan mustaqil sinovdagi aniq qiymatni yozing.')
  if(!result.error&&s.solo&&s.blocked?.includes(signature(line,lang,result.values)))
   result=fail('Mustaqil sinov uchun namunani o‘zgartiring. Yangi matn, nom yoki qiymat tanlang.')
  if(result.error)return {error:(j+1)+'-qator. '+result.error,index:j}
 }
 return {names}
}
// Ignore spacing, quote style, identifier renames and letter case on replay.
export function signature(line,lang,values){
 const text=values.length?JSON.stringify(values):lang==='HTML'?JSON.stringify(htmlParts(line)):tokens(line,lang).join(' ')
 return text.toLowerCase().replace(/\s+/g,'')
}
export function fingerprint(s,line,names=new Map()){
 const lang=tech(s.mode)
 const r=lang==='HTML'?html(line,s.answer):lang==='CSS'?css(line,s.answer,new Map()):program(line,s.answer,lang,new Map(names),s.mode)
 return signature(line,lang,r.values||[])
}
export function renamed(text,names){
 return text.replace(/[#.]?[a-zA-Z_]\w*/g,t=>names.get(t)??t)
}
export function instruction(step,names){
 const lang=tech(step.mode)
 let title=renamed(step.title,names)
 if(step.solo&&!step.blocked)return title
 if(lang==='HTML'||lang==='JavaScript'||lang==='Python'){
  title=title.replace(/“[A-Z][^”]*”/g,'o‘zingiz tanlagan matn')
  if(lang==='HTML'){
   const tag=step.answer.match(/^<(\w+)>[^<]+<\//)?.[1]
   if(tag&&step.mode!==14)return tag+' tegi ichiga istalgan matnni yozing.'
   if(/^<[uo]l>/.test(step.answer))return step.answer.slice(1,3)+' ro‘yxatiga o‘zingiz tanlagan ikkita li bandini yozing.'
   title=title.replace('matn matnini','matnni').replace('matn matnli','matnli')
   .replace('o‘zingiz tanlagan matn deb yozing','istalgan matnni yozing')
   .replace('Matni o‘zingiz tanlagan matn bo‘lsin','Matnni o‘zingiz tanlang')
   .replace('o‘zingiz tanlagan matn havolasi','Istalgan matnli havola')
   .replace('o‘zingiz tanlagan matn tugmasiga','Istalgan yozuvli tugmaga')
   .replace(/^o‘zingiz/,'O‘zingiz')
  }
 }
 if(lang==='CSS'&&/(?:color|background): [a-z]+;/.test(step.answer))title=title.replace(/xossasini \w+ qiling/,'xossasiga rang nomini yoki HEX kodini yozing')
 return title.replace('matn matnini','matnni')
}
export function advice(i){
 switch(tech(i)){
 case 'HTML':return 'Matn erkin. So‘ralgan teg, atribut va sonlarni saqlang.'
 case 'CSS':return 'Selektor nomi erkin. Barcha qatorlarda bir xil nom ishlating.'+(i===5?' Rangni ham tanlashingiz mumkin.':'')
 case 'SQL':return i===27?'SQL buyruqlarini kichik harflarda ham yozishingiz mumkin.':'AS dan keyingi nomni o‘zingiz tanlashingiz mumkin.'
 default:return 'Nomlarni o‘zingiz tanlashingiz mumkin. Keyingi qatorlarda ham shu nomlarni ishlating.'
 }
}
