import {examples} from './examples.js'
export const ranks=['Intern I','Intern II','Junior I','Junior II','Middle I','Middle II','Senior I','Senior II','Tech Lead','Staff Engineer','Principal Engineer','CTO','UI Lead','UX Engineer','Web Architect','Design Engineer','UI Architect','Layout Lead','Platform Lead','Web Lead','JS Specialist','App Architect','Frontend Lead','Product Lead','Backend Dev','Backend Lead','System Architect','Data Engineer','Data Lead','Chief Architect']
export const prizes=ranks.map((_,i)=>i===29?800:i>=11?400+(i-11)*20:100+i*20)
export const alias=['Neon','Zero','Luna','Orbit','Pixel','Delta','Atlas','Byte','Orion','Nova','Cyber','Turbo','Echo','Sky']
export const format=i=>String(i).padStart(2,'0')
export const beasts=['Temir ajdar','Tungi ajdar','Bo‘ron ajdari']
export const chapters=[
 [0,'HTML','Sahifa tuzilishi','#52d7ff'],[5,'CSS','Dizayn asoslari','#53e6b0'],[8,'JavaScript','Dasturlash mantig‘i','#ffcc75'],
 [12,'HTML','Interaktiv sahifa','#6bbcff'],[15,'CSS','Moslashuvchan dizayn','#54dbbc'],[20,'JavaScript','Interaktiv dastur','#ffbb6e'],
 [24,'Python','Ma’lumotlar bilan ishlash','#bd9eff'],[27,'SQL','Ma’lumotlar bazasi','#ff92ac']
]
export const chapter=i=>chapters.findLast(([start])=>i>=start)
export const tech=i=>chapter(i)[1]
export const symbols=i=>({
 HTML:['<','>','/','=','"','#'],CSS:['.','#','{','}',':',';','-','%','(',')'],
 JavaScript:['(',')','{','}','[',']',';','=','"','+','<','>'],
 Python:['(',')','[',']',':',',','=','"','+','*'],SQL:['(',')',',',';','>','=']
}[tech(i)])
const topics=[
['Birinchi HTML kodingiz','HTML sahifa tuzilishini bildiradi. h1 asosiy sarlavha, h2 kichikroq sarlavha, p xatboshi. strong muhim matnni, em urg‘uni bildiradi. Matnni ochuvchi va yopuvchi teg orasiga yozing. Yopuvchi tegda / bor.'],
['Ichma-ich elementlar','header sahifa boshi, footer quyi qism, section bo‘lim, article mustaqil yozuv, div esa umumiy konteyner. small izoh yozadi. Avval ichki, keyin tashqi tegni yoping.'],
['Tugma va havola','id sahifadagi joyni nomlaydi. a tegidagi href qiymatiga # va id yozsangiz, havola o‘sha joyga olib boradi. button tugma yaratadi.'],
['Atributlar','class bir nechta elementni guruhlaydi. id bitta elementni belgilaydi. title kursor bilan ko‘rsatiladigan izoh. Atributni ochuvchi teg ichiga yozing. span matn bo‘lagini belgilaydi.'],
['Ro‘yxatlar','ul belgili, ol raqamlangan ro‘yxat yaratadi. Har bir bandni alohida li bilan o‘rang. h2 yoki h3 ro‘yxat sarlavhasini ko‘rsatadi.'],
['Ranglar','CSS element ko‘rinishini o‘zgartiradi. Nuqta klassni tanlaydi. Figurali qavs ichida xossa va qiymatni ikki nuqta ajratadi. color matnga, background fonga, border-color esa mavjud chegaraga rang beradi.'],
['O‘lcham va bo‘shliq','ID selektori # bilan boshlanadi. width kenglik, height balandlik, padding ichki bo‘shliq, margin tashqi bo‘shliqni belgilaydi. px son bilan birga yoziladi.'],
['Flexbox','display qiymati flex yoki inline-flex bo‘lsa, ichki elementlar moslashuvchan joylashadi. justify-content asosiy o‘qni, align-items ko‘ndalang o‘qni boshqaradi. center markazlaydi, space-between oraliqlarni tenglaydi.'],
['O‘zgaruvchilar','JavaScript’da let o‘zgaruvchini, const qayta tayinlanmaydigan qiymatni e’lon qiladi. Sonni tirnoqsiz, matnni tirnoqda yozing. = dan o‘ngdagi qiymat chapdagi nomga saqlanadi.'],
['Shart va muqobil yo‘l','if shartni tekshiradi. > katta, >= katta yoki teng degani. Shart rost bo‘lsa birinchi blok, aks holda else bloki ishlaydi. += qiymatga son qo‘shadi.'],
['Funksiya va natija','function dan keyin nomni, qavs ichida parametrni yozing. return natijani qaytaradi. Funksiyani nomi va qavs orqali chaqiring. console.log natijani chiqaradi.'],
['Takrorlash sikli','for qavsida hisoblagichning boshlang‘ich qiymati, shart va qadam turadi. Ularni nuqtali vergul bilan ajrating. i++ va i += 1 bir qadam oldinga siljitadi. Sikl tanasi figurali qavs ichida yoziladi.'],
['Tasvir va muqobil matn','img tegida src faylni, alt tasvirning matnli tavsifini bildiradi. img yopuvchi teg talab qilmaydi. small bilan izoh qo‘shing, a orqali boshqa tasvirni oching.'],
['Kiritish formasi','form ma’lumot yig‘adi. label dagi for qiymati input ning id qiymatiga mos bo‘lsin. type kiritish turini belgilaydi. input yopilmaydi. submit tugmasi formani yuboradi.'],
['Ma’lumotlar jadvali','table ichida caption sarlavha beradi. tr bitta qator, th ustun sarlavhasi, td esa ma’lumot katagi. Ichki teglarni birinchi yoping.'],
['Chegara va blok modeli','border da qalinlik, chiziq turi va rang ketma-ket yoziladi. border-radius burchaklarni yumaloqlaydi. box-sizing uchun border-box o‘lchamga chegara va ichki bo‘shliqni ham qo‘shadi.'],
['Matn ko‘rinishi','font-size harf o‘lchamini, font-weight qalinlikni, text-align matnning gorizontal joylashuvini belgilaydi. Qalinlik uchun bold yoki son ishlating.'],
['Grid ustunlari','display orqali grid yoki inline-grid ni tanlang. grid-template-columns da repeat(3, 1fr) uchta teng ustun beradi. gap kataklar orasidagi masofani belgilaydi.'],
['Ekrandagi joylashuv','position qiymati fixed bo‘lsa element ekranga, absolute bo‘lsa eng yaqin joylashuv konteyneriga bog‘lanadi. top va bottom vertikal, left va right gorizontal masofadir.'],
['Media so‘rovi','@media ichida max-width sharti ko‘rsatilgan kenglik va undan tor ekranlarga tegishli. Ichiga yangi CSS qoidasini yozing. Ikkala blokni ham yoping.'],
['Massiv va indeks','Kvadrat qavs ichida qiymatlarni vergul bilan ajrating. push yangi element qo‘shadi. Birinchi element indeksi 0, ikkinchisi 1. console.log tanlangan qiymatni chiqaradi.'],
['Obyekt xossalari','Obyekt figurali qavs ichida kalit va qiymatlarni saqlaydi. Ularni ikki nuqta bilan ajrating. Obyekt nomidan keyin nuqta orqali xossani tanlang va += bilan yangilang.'],
['DOM va interfeys','document.querySelector CSS selektori orqali elementni topadi. textContent uning matnini, style.color esa rangini o‘zgartiradi. Kod ishlashi uchun sahifada mos element bo‘lishi kerak.'],
['Tugma hodisasi','Tugmani tanlab, funksiya yarating. addEventListener ichida hodisa nomini tirnoqda va funksiya nomini qavssiz yozing. click bir marta, dblclick ikki marta bosilganda ishlaydi.'],
['Python o‘zgaruvchilari','Python’da o‘zgaruvchi oldiga let yozilmaydi. Matnni tirnoqda yozing. * ko‘paytiradi. print ichida qiymatlarni vergul bilan ajratsangiz, ular oraliq bilan chiqadi.'],
['Ro‘yxat bo‘ylab yurish','Kvadrat qavs ro‘yxat tuzadi. append oxiriga qiymat qo‘shadi. for p in points har bir qiymatni p ga oladi. Bir qatorli siklda ikki nuqtadan keyin amalni yozing.'],
['Python funksiyasi','def funksiyani ochadi. Parametrga = yordamida standart qiymat bering. Ikki nuqtadan keyingi return qatori to‘rt bo‘sh joy ichkaridan boshlanadi. Jangda bu chekinishni muharrir qo‘yadi.'],
['SQL orqali tanlash','players jadvalida name, xp, wins va team ustunlari bor. SELECT ustunlarni, FROM jadvalni belgilaydi. WHERE satrlarni saralaydi. LIMIT natija sonini cheklaydi.'],
['Saralash va sahifalash','AS ustunga vaqtinchalik nom beradi. ORDER BY da ASC o‘sish, DESC kamayish tartibi. LIMIT natijalar sonini, OFFSET o‘tkazib yuboriladigan satrlarni bildiradi.'],
['Jamoalar bo‘yicha hisob','SUM yig‘indini, MAX eng yuqori qiymatni qaytaradi. WHERE dan keyin GROUP BY bilan bir jamoaning satrlarini birlashtiring. ORDER BY da hisoblangan ustun taxallusidan foydalaning.']
]
export const lessons=topics.map(([name,description],i)=>[name,description,examples[i]])
// Compare short exercises as data. Never execute submitted JavaScript, SQL or HTML.
export function matches(i,text,expected){
 const lang=tech(i)
 const norm=a=>a.trim().replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
 if(lang==='HTML'){
  const canon=a=>norm(a).replace(/'([^']*)'/g,'"$1"').replace(/\s*=\s*/g,'=').replace(/\s+>/g,'>').replace(/>\s+/g,'>').replace(/\s+</g,'<').replace(/<\/?[a-zA-Z0-9]+/g,x=>x.toLowerCase()).replace(/\s+/g,' ').replace(/(<(?:img|input)\b[^>]*?)\s*\/>/gi,'$1>')
  return canon(text)===canon(expected)
 }
 if(lang==='CSS'){
  const canon=a=>norm(a).replace(/\s*([{}:;,])\s*/g,'$1').replace(/;}/g,'}').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').replace(/\s+/g,' ')
  return canon(text)===canon(expected)
 }
 const tokens=a=>{
  let s=norm(a).replace(/'([^']*)'/g,'"$1"').replace(/;\s*}/g,'}').replace(/;$/,'')
  if(lang==='SQL')s=s.toLowerCase()
  return s.match(/"[^"]*"|[a-zA-Z_$][\w$]*|\d+|>=|\+\+|\+=|\S/g)
 }
 return JSON.stringify(tokens(text))===JSON.stringify(tokens(expected))
}
