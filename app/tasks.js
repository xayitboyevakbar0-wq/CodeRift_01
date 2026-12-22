import {matches} from './common.js'
import {inspect,fingerprint,renamed,instruction} from './workbook.js'
// One seed fixes shared names. A second choice changes just the current
// line, so the independent test never invalidates the rest of the file.
const names=['atlas','orbit','nova','pulse','echo','titan','delta','onyx','vega','zenit','luna','orion','pixel','sky','aral','safir']
const words=['Qalqon','Ufq','Tuman','Minora','Yulduz','Tayanch','Chaqmoq','Muz','Qanot','Soya','Nur','Temir','Bulut','Uchqun','Shamol','Osmon']
const colors=['cyan','lime','gold','tomato','aqua','coral','silver','violet']
const random=()=>Math.floor(Math.random()*65536)
function project(i,seed,alt=0){
 const pick=(pool,shift=0)=>pool[(seed+shift+alt)%pool.length]
 const id=names[seed%names.length], a=pick(words), b=pick(words,5), c=pick(words,10)
 const x=pick(names,3),y=pick(names,8),z=pick(names,13)
 const n=2+((seed*7+alt*3)%8),m=n*5,h=60+n*4,k=pick(colors),v=pick(colors,3),j=pick(colors,5)
 const flip=(seed+alt)%2, one=(t,u)=>flip?t:u
 const pair=(tag,text)=>[`“${text}” matnini ${tag} tegi bilan yozing.`,`<${tag}>${text}</${tag}>`]
 const nest=(outer,inner,text)=>[`${outer} ichida ${inner} oching va “${text}” deb yozing.`,`<${outer}><${inner}>${text}</${inner}></${outer}>`]
 const attr=(tag,key,value,text)=>[`${tag} elementi uchun ${key} qiymatini ${value} qiling. Matni “${text}” bo‘lsin.`,`<${tag} ${key}="${value}">${text}</${tag}>`]
 const css=(sel,key,value)=>[`${sel} uchun ${key} xossasini ${value} qiling.`,`${sel} { ${key}: ${value}; }`]
 const list=(t,f,g)=>[`${t} ro‘yxatiga avval “${f}”, keyin “${g}” bandini kiriting.`,`<${t}><li>${f}</li><li>${g}</li></${t}>`]
 const sel='.'+id,hash='#'+id, amount=one('+','-'), op=one('>=','>'), count=one('i++','i += 1')
 const col=one('xp','wins'),order=one('DESC','ASC')
 switch(i){
 case 0:{
  const tags=[['h1','p','strong'],['h2','em','p'],['p','strong','em'],['h1','h2','em']][(seed>>1)%4]
  return tags.map((tag,j)=>pair(tag,[a,b,c][j]))
 }
 case 1:return [nest(one('header','div'),'h2',a),nest(one('section','article'),'p',b),nest('footer',one('small','p'),c)]
 case 2:return [attr('p','id',id,a),[`“${b}” havolasi #${id} ga olib borsin.`,`<a href="#${id}">${b}</a>`],pair('button',c)]
 case 3:return [attr('div','class',x,a),attr(one('p','span'),'id',y,b),attr('button','title',z,c)]
 case 4:return [pair(one('h2','h3'),a),list('ul',b,c),list('ol',c,a)]
 case 5:return [css(sel,'color',k),css(sel,'background',v),css(sel,'border-color',j)]
 case 6:return [css(hash,one('width','height'),h+'px'),css(hash,'padding',n+'px'),css(hash,'margin',m+'px')]
 case 7:return [css(sel, 'display',one('flex','inline-flex')),css(sel,'justify-content',one('center','space-between')),css(sel,'align-items',one('flex-start','center'))]
 case 8:return [[`let bilan ${id} ga ${h} sonini bering.`,`let ${id} = ${h};`],[`const bilan ${y} ga “${b}” matnini bering.`,`const ${y} = "${b}";`],[`${id} ga ${id} ${amount} ${m} natijasini qayta yozing.`,`${id} = ${id} ${amount} ${m};`]]
 case 9:return [[`let bilan hp ni ${m} ga tenglang.`,`let hp = ${m};`],[`hp ${op} ${m} bo‘lsa, figurali qavs ichida hp ga += bilan ${n} qo‘shing.`,`if (hp ${op} ${m}) { hp += ${n}; }`],[`Aks holda else blokida hp ni ${h} ga tenglang.`,`else { hp = ${h}; }`]]
 case 10:return [[`function bilan ${id}(x) yarating. x ${amount} ${n} ni qaytaring.`,`function ${id}(x) { return x ${amount} ${n}; }`],[`${id}(${m}) natijasini const bilan score nomida saqlang.`,`const score = ${id}(${m});`],[`console.log orqali score * ${n} natijasini chiqaring.`,`console.log(score * ${n});`]]
 case 11:return [[`let bilan total ni ${n} dan boshlang.`,`let total = ${n};`],[`for siklini let i = 0 bilan oching. i < ${m} sharti va ${count} qadamini yozib, { bilan tugating.`,`for (let i = 0; i < ${m}; ${count}) {`],[`Sikl ichida total ga += bilan ${n} qo‘shing va siklni yoping.`,`  total += ${n}; }`]]
 case 12:return [[`id qiymati ${id}, alt matni “${a}” bo‘lgan img yarating. Avval src ga ${x}.png yozing, keyin id va alt.`,`<img src="${x}.png" id="${id}" alt="${a}">`],pair('small',b),[`“${c}” matnli havolani ${z}.png fayliga yo‘naltiring.`,`<a href="${z}.png">${c}</a>`]]
 case 13:return [[`id qiymati ${x} bo‘lgan form oching va ichida ${id} uchun “${a}” yorliqli label yozing.`,`<form id="${x}"><label for="${id}">${a}</label>`],[`input kiriting. Avval id ni ${id}, keyin type ni ${one('text','email')} qiling.`,`<input id="${id}" type="${one('text','email')}">`],[`“${c}” tugmasiga submit turini bering va form ni yoping.`,`<button type="submit">${c}</button></form>`]]
 case 14:return [[`table ni ochib, “${a}” matnli caption joylang.`,`<table><caption>${a}</caption>`],nest('tr','th',b),[`tr ichida qiymati ${m} bo‘lgan td yozing, qatorni va jadvalni yoping.`,`<tr><td>${m}</td></tr></table>`]]
 case 15:return [css(sel,'border',`${n}px ${one('solid','dashed')} ${k}`),css(sel,'border-radius',m+'px'),css(sel,'box-sizing',one('border-box','content-box'))]
 case 16:return [css(hash,'font-size',m+'px'),css(hash,'font-weight',one('bold','600')),css(hash,'text-align',one('center','right'))]
 case 17:return [css(sel,'display',one('grid','inline-grid')),css(sel,'grid-template-columns',`repeat(${n}, 1fr)`),css(sel,'gap',m+'px')]
 case 18:return [css(sel,'position',one('absolute','fixed')),css(sel,one('top','bottom'),n+'px'),css(sel,one('left','right'),m+'px')]
 case 19:return [css(sel,'width',h+'%'),[`Kenglik ${m+600}px dan oshmasa ishlaydigan @media blokini oching. max-width ishlating.`,`@media (max-width: ${m+600}px) {`],[`Blokda ${sel} uchun width ni ${h+5}% qiling va ikkala qavsni yoping.`,`  ${sel} { width: ${h+5}%; } }`]]
 case 20:return [[`const bilan ${id} massiviga ${n} va ${m} sonlarini yozing.`,`const ${id} = [${n}, ${m}];`],[`push orqali ${id} oxiriga ${h} ni qo‘shing.`,`${id}.push(${h});`],[`console.log bilan ${id} ning ${n%3+1}-elementini chiqaring.`,`console.log(${id}[${n%3}]);`]]
 case 21:return [[`const bilan ${id} obyektini yarating. name qiymati “${a}”, hp esa ${h} bo‘lsin.`,`const ${id} = { name: "${a}", hp: ${h} };`],[`${id}.hp ni += yordamida ${n} ga oshiring.`,`${id}.hp += ${n};`],[`console.log bilan ${id} ning ${one('hp','name')} xossasini chiqaring.`,`console.log(${id}.${one('hp','name')});`]]
 case 22:return [[`document.querySelector bilan #${x} ni topib const el ga yozing.`,`const el = document.querySelector("#${x}");`],[`el ning textContent qiymatini “${b}” qiling.`,`el.textContent = "${b}";`],[`el ning style.color qiymatini “${k}” qiling.`,`el.style.color = "${k}";`]]
 case 23:return [[`document.querySelector bilan .${x} tugmasini topib const btn ga yozing.`,`const btn = document.querySelector(".${x}");`],[`function orqali ${id}() yarating va ichida btn.textContent ni “${b}” qiling.`,`function ${id}() { btn.textContent = "${b}"; }`],[`btn da addEventListener orqali “${one('click','dblclick')}” hodisasiga ${id} funksiyasini ulang.`,`btn.addEventListener("${one('click','dblclick')}", ${id});`]]
 case 24:return [[`Python’da player ga “${a}” matnini yozing.`,`player = "${a}"`],[`score ga ${n} * ${m} natijasini yozing.`,`score = ${n} * ${m}`],[`print orqali player, “${c}”, score qiymatlarini shu tartibda chiqaring.`,`print(player, "${c}", score)`]]
 case 25:return [[`points ro‘yxatini ${n}, ${m}, ${h} sonlaridan tuzing.`,`points = [${n}, ${m}, ${h}]`],[`points ga append bilan ${m+2} ni qo‘shing.`,`points.append(${m+2})`],[`for bilan har bir p uchun print(p ${amount} ${n}) ni bitta qatorda bajaring.`,`for p in points: print(p ${amount} ${n})`]]
 case 26:return [[`def bilan ${id}(x) oching. x uchun standart qiymat ${n} bo‘lsin.`,`def ${id}(x=${n}):`],[`Funksiya ichida x * ${m} ni qaytaring. Chekinish avtomatik.`,`    return x * ${m}`],[`${id} ga ${h} ni berib, natijani print bilan chiqaring.`,`print(${id}(${h}))`]]
 case 27:return [[`players jadvalidan name va ${col} ustunlarini SELECT orqali tanlang.`,`SELECT name, ${col} FROM players`],[`WHERE bilan xp ${op} ${m} shartini qo‘ying.`,`WHERE xp ${op} ${m}`],[`Natijani ${n} qatorga cheklab, so‘rovni tugating.`,`LIMIT ${n};`]]
 case 28:return [[`players jadvalidan name, xp, wins ustunlarini tanlang. name ga AS bilan ${x} nomini bering.`,`SELECT name AS ${x}, xp, wins FROM players`],[`xp bo‘yicha ${order} tartibida saralang.`,`ORDER BY xp ${order}`],[`${n} ta satr oling, boshidagi ${m} tasini OFFSET bilan tashlab o‘ting.`,`LIMIT ${n} OFFSET ${m};`]]
 case 29:return [[`players jadvalidan team va ${one('SUM','MAX')}(xp) ni tanlang. Natijaga AS yordamida score nomini bering, team ga esa ${x} taxallusini bering.`,`SELECT team AS ${x}, ${one('SUM','MAX')}(xp) AS score FROM players`],[`wins ${op} ${n} shartini qo‘ying, so‘ng team bo‘yicha guruhlang.`,`WHERE wins ${op} ${n} GROUP BY team`],[`score bo‘yicha ${order} tartibida saralab, ${n} ta natija oling.`,`ORDER BY score ${order} LIMIT ${n};`]]
 default:throw RangeError('Unknown level')
 }
}
function row(i,seed,index,alternative=0){
 const [title,answer]=project(i,seed,alternative)[index]
 return {title,answer,mode:i,seed,limit:Math.max(55,Math.round(answer.length*1.75)+22)*1000}
}
export function make(i,seed=random()){
 return {i,steps:project(i,seed).map((_,j)=>row(i,seed,j)),errors:0,at:0,hints:0,used:false,deadline:0,hp:3}
}
export function independentStep(i,index,steps,submitted){
 const prior=steps[index],seed=prior.seed??random()
 const names=inspect(steps,steps.slice(0,index).map(accepted)).names||new Map()
 const blocked=[...new Set([fingerprint(prior,prior.answer),fingerprint(prior,submitted||prior.answer,names)])]
 for(let shift=1;shift<=16;shift++){
  const s=row(i,seed,index,shift)
  if(!steps.some(old=>matches(s.mode,s.answer,old.answer))&&!blocked.includes(fingerprint(s,s.answer)))return {...s,solo:true,blocked}
 }
 // Two-choice questions can have only one other valid outcome.
 return {...row(i,seed,index,1),solo:true,blocked:[blocked[0]]}
}
export const accepted=s=>s.written??s.answer
export function promptFor(m){
 const steps=m.steps.steps,st=steps[m.correct],lines=steps.slice(0,m.correct).map(accepted)
 const names=inspect(steps,lines).names||new Map()
 // A custom name may coincide with a later declaration in the example.
 const declared=st.answer.match(/^(?:const |function |for \(let |for )([a-z]+)\b|^([a-z]+) = /)
 const alias=declared?.[1]??declared?.[2]
 if(alias&&!names.has(alias)&&[...names.values()].includes(alias)){
  let next=alias+'2'
  while([...names.values()].includes(next))next+='2'
  names.set(alias,next)
 }
 return {lines,title:instruction(st,names),sample:st.guided&&!st.solo?renamed(st.answer,names):null}
}
export function judge(s,txt){return !inspect([s],[txt]).error}
export function feedback(s,txt){return inspect([s],[txt]).error||''}
