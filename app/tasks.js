import {matches} from './common.js'
const choose=a=>a[Math.floor(Math.random()*a.length)], num=()=>Math.ceil(Math.random()*7)+2
function mission(i,k){
 const t=choose(['Olmos','Sehr','Qalqon','Nur','Quvvat','Muz','Olov','Yashin','Soya','Zirh','Qoya','Osmon'])
 const id=choose(['orb','ice','nova','mana','blade','moon','sun','storm','rift','light'])
 const n=num()*5, color=choose(['gold','cyan','red','blue','lime','purple','violet'])
 const z=k%2
 switch(i){
 case 0:{let tag=z?'p':'h1';return ['“'+t+'” matnini '+(z?'xatboshi (p)':'asosiy sarlavha (h1)')+' qilib yozing.','<'+tag+'>'+t+'</'+tag+'>','Matn ikki teg orasida turadi. Ikkinchi tegni </'+tag+'> bilan yoping.']}
 case 1:{let a=z?'section':'div',b=k===0?'p':'h2';return [a+' ichida '+b+' oching va “'+t+'” deb yozing.','<'+a+'><'+b+'>'+t+'</'+b+'></'+a+'>','Avval '+b+', keyin '+a+' yopiladi.']}
 case 2:return z?['“'+t+'” matnli havolani #'+id+' ga bog‘lang.','<a href="#'+id+'">'+t+'</a>','href qiymatiga # belgisi ham kiradi.']:['“'+t+'” yozuvi bilan oddiy tugma yarating.','<button>'+t+'</button>','Ochuvchi teg <button>.']
 case 3:{let a=z?'id':'class',b=k===2?'button':z?'p':'div';return [b+' elementining '+a+' qiymati “'+id+'”, matni “'+t+'” bo‘lsin.','<'+b+' '+a+'="'+id+'">'+t+'</'+b+'>','Atributni ochuvchi tegga yozing.']}
 case 4:{let a=z?'ol':'ul';return [(z?'Raqamli':'Belgili')+' ro‘yxat tuzing. Avval “'+t+'”, keyin “Havo”.','<'+a+'><li>'+t+'</li><li>Havo</li></'+a+'>','Har ikki bandni alohida li ichida yozing.']}
 case 5:{let a=z?'background':'color';return ['.'+id+' uchun '+a+' qiymatini '+color+' qiling.','.'+id+' { '+a+': '+color+'; }','Klass nomidan oldin nuqta yozing.']}
 case 6:{let a=['width','padding','margin'][k];return ['#'+id+' uchun '+a+' qiymati '+n+'px bo‘lsin.','#'+id+' { '+a+': '+n+'px; }','Raqam va px orasida bo‘sh joy yo‘q.']}
 case 7:{let a=z?'align-items':'justify-content';return ['.'+id+' ni flex qiling va '+(z?'ko‘ndalang':'asosiy')+' o‘qda markazlang.','.'+id+' { display: flex; '+a+': center; }','display: flex; dan keyin '+a+' xossasini yozing.']}
 case 8:return z?['const orqali '+id+' ga “'+t+'” matnini bering.','const '+id+' = "'+t+'";','Matnni qo‘shtirnoqqa oling.']:['let yordamida '+id+' nomli o‘zgaruvchiga '+n+' sonini bering.','let '+id+' = '+n+';','Sonni qo‘shtirnoqsiz yozing.']
 case 9:{let a=['<','>=','>'][k],b=['heal','block','hit'][k];return ['hp '+n+' dan '+['kichik','katta yoki unga teng','katta'][k]+' bo‘lsa '+b+'() chaqirilsin. if va {} ishlating.','if (hp '+a+' '+n+') { '+b+'(); }','if (hp '+a+' '+n+') bilan boshlang.']}
 case 10:{let a=['*','+','-'][k];return ['function bilan '+id+'(x) yarating. '+('x '+a+' '+n)+' ni qaytaring.','function '+id+'(x) { return x '+a+' '+n+'; }','Funksiyaning ichida return bo‘lishi kerak.']}
 case 11:if(k===0){const count=num();return ['for sikli bilan hit() ni '+count+' marta chaqiring. let i = 0 dan boshlang, i++ ishlating.','for (let i = 0; i < '+count+'; i++) { hit(); }','Sikl sharti i < '+count+' bo‘ladi.']}return mission([0,0,5,10][k],0)
 }
}
export function make(i){
 const steps=[]
 for(let k=0;k<(i===11?4:3);k++){
 let data
 do{data=mission(i,k)}while(steps.some(s=>s.answer===data[1]))
 const [title,answer,hint]=data
 steps.push({title,answer,hint,mode:i===11?[11,0,5,10][k]:i,limit:Math.max(55,Math.round(answer.length*1.75)+22)*1000})
 }
 return {i,steps,at:0,errors:0,hints:0,used:false,deadline:0,hp:3}
}
// Keep the same syntax and question type, with a new word, identifier or value.
export function independentStep(level,index,steps){
 const avoid=new Set(steps.map(s=>s.answer))
 let data
 do{data=mission(level,index)}while(avoid.has(data[1]))
 const [title,answer]=data
 return {title,answer,mode:steps[index].mode,solo:true}
}
export function judge(s,txt){return matches(s.mode,txt,s.answer)}
export function feedback(s,txt){
 if(s.mode<5){
 if(!txt.trim().startsWith('<'))return 'Tegni < belgisi bilan boshlang.'
 if(!txt.includes('</'))return 'Yopuvchi teg yetishmayapti.'
 if(!txt.includes(s.answer.split('>')[1].split('<')[0]))return 'Matnni tekshiring. Katta va kichik harflar muhim.'
 }else if(s.mode<8&&!txt.includes(':'))return 'Xossa va qiymat orasida : belgisi kerak.'
 else if(s.mode>=8&&s.answer.includes('(')&&!txt.includes('('))return 'Qavslarni tekshiring.'
 return s.hint
}
