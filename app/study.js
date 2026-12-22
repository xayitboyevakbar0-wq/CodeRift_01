import {icon} from './icons.js'
const base=[
 ['Kompyuter va dastur','Kompyuter buyruqlarni bajaradi. Dastur esa shu buyruqlar ketma-ketligi. Masalan, siz F tugmasini bosasiz, o‘yin parvozni boshlaydi.','F tugmasi bosildi  →  parvozni yoqish','Bu misolda kiruvchi ma’lumot qaysi?',['Balandlik oshishi','F tugmasi bosilishi','Qahramon uchishi'],1,'Avval tugma bosiladi. Parvoz shu buyruqning natijasi.'],
 ['Fayl va papka','Matn, rasm va kod fayl ko‘rinishida saqlanadi. Papka fayllarni tartiblaydi. Fayl nomining oxiridagi kengaytma uning turini bildiradi.','loyiha / index.html','HTML sahifasini qaysi faylga yozasiz?',['index.html','logo.png','ovoz.mp3'],0,'HTML matnini .html kengaytmali faylda saqlang. PNG tasvir, MP3 esa audio formati.'],
 ['Muharrir va brauzer','Muharrirda, masalan VS Code’da, kodni yozib saqlaysiz. Brauzer, masalan Chrome, HTML matnini o‘qib sahifa shaklida ko‘rsatadi.','Kodni yozish → Saqlash → Sahifani yangilash','Kodni saqladingiz. Natijani qayerda ko‘rasiz?',['Fayl nomida','Papkada','Brauzerda'],2,'Brauzer fayldagi belgilarni o‘qib sarlavha, tugma va boshqa elementlarni chizadi.'],
 ['Internet va server','Sayt manzilini ochganingizda brauzer serverga so‘rov yuboradi. Server unga kerakli ma’lumot bilan javob beradi. CodeRift umumiy reytingni ham shu usulda oladi.','Brauzer  →  So‘rov  →  Server  →  Javob','Guruhingizdagi o‘yinchilar natijasi qayerda saqlanishi kerak?',['Faqat bitta o‘yinchi ekranida','Serverdagi ma’lumotlar bazasida','Rasm faylida'],1,'Baza ma’lumotni tartibli saqlaydi. Bir nechta o‘yinchi shu bazadagi reytingni ko‘ra oladi.'],
 ['Algoritm','Maqsadga olib boradigan aniq qadamlar ketma-ketligi algoritm deyiladi. Qadamlar tartibi natijani o‘zgartirishi mumkin.','1. Kodni ol  →  2. Tekshir  →  3. Natijani ko‘rsat','Ochkoni faqat to‘g‘ri javobga berish uchun nima qilasiz?',['Avval ochko beraman','Javobni tekshirmay o‘chiraman','Javobni tekshirib, so‘ng ochko beraman'],2,'Tekshiruv natijasiga qarab qaror qabul qilish dasturlashda shart deyiladi.'],
 ['HTML nima qiladi?','HTML sahifada nima borligini belgilaydi. h1 asosiy sarlavha, p xatboshi, button esa bosiladigan tugma yaratadi.','<button>Uchish</button>','Brauzer yuqoridagi kodni qanday ko‘rsatadi?',['Uchish yozuvli tugma','Ko‘k fon','Harakatlanayotgan qahramon'],0,'button elementning turini, ikki teg orasidagi matn uning yozuvini bildiradi.'],
 ['CSS nima qiladi?','CSS elementlar qanday ko‘rinishini belgilaydi. Masalan, color matn rangini o‘zgartiradi. Qoida boshidagi button barcha tugmalarni tanlaydi.','button { color: blue; }','Bu qoida nimani o‘zgartiradi?',['Tugmaning matnini o‘chiradi','Tugma yozuvini ko‘k qiladi','Tugmani harakatlantiradi'],1,'blue — ko‘k rang. Fonni bo‘yash uchun background xossasi ishlatiladi.'],
 ['JavaScript nima qiladi?','JavaScript hisoblaydi va foydalanuvchi harakatiga javob beradi. let orqali qiymat saqlaymiz. Quyida ball 5 dan boshlanadi va unga 3 qo‘shiladi.','let ball = 5;   ball = ball + 3;','Kod oxirida ball nechaga teng?',['3','5','8'],2,'Avval tenglikning o‘ng tomoni hisoblanadi. Yangi qiymat chapdagi nomga yoziladi.'],
 ['Xatoni topish','Dastur kutilganidek ishlamasa, kichik bo‘laklarni alohida tekshiring. HTML elementining ochuvchi va yopuvchi teglari mos kelishi kerak.','<h1>Parvoz</p>','Sarlavhani tuzatish uchun qaysi teg bilan yopamiz?',['</h1>','<p>','</button>'],0,'Ochilishi h1 bo‘lsa, yopilishi /h1 bo‘ladi. Xatoni topish va tuzatish debugging deyiladi.'],
 ['Versiyalarni saqlash','Git yordamida kodga kiritilgan o‘zgarishlarni tarixga yozish mumkin. Saqlangan har bir bosqich commit deb ataladi.','1-versiya · Sarlavha  →  2-versiya · Rang','Yangi o‘zgarishdan keyin xato paydo bo‘ldi. Git nimaga yordam beradi?',['Internetni tezlatadi','Oldingi versiya bilan farqini ko‘rsatadi','Monitorni sozlaydi'],1,'Git tarixidagi ikki versiyani solishtirib, qaysi qator o‘zgarganini ko‘rish mumkin.']
]
export function foundation(app,next,fx){
 let i=0
 const show=()=>{
  const [title,intro,example,question,choices,correct,why]=base[i]
  app.innerHTML=`<div class="study"><div class="panel wrap basics"><div class="studyhead"><button data-do="home" class="minor">${icon('exit')} Chiqish</button><span>IT asoslari</span><span class="xp">${i+1} / ${base.length}</span></div>
  <div class="dots">${base.map((_,j)=>'<i class="'+(j<=i?'lit':'')+'"></i>').join('')}</div>
  <h2>${title}</h2><p>${intro}</p><div class="example"><code></code></div><h3>${question}</h3>
  <div class="quiz">${choices.map((_,j)=>'<button class="minor"><span>'+String.fromCharCode(65+j)+'</span><b></b></button>').join('')}</div>
  <p id="explain" aria-live="polite"></p>
  <div class="studyfoot"><button id="backward" class="minor">${i?'Orqaga':'HTML darsi'}</button><button id="advance" class="mainbtn" disabled>${i===base.length-1?'HTML’ga o‘tish':'Davom etish'} →</button></div></div></div>`
  app.querySelector('code').textContent=example
  const move=app.querySelector('#advance'),desc=app.querySelector('#explain'),options=app.querySelectorAll('.quiz button')
  options.forEach((b,j)=>{
   b.querySelector('b').textContent=choices[j]
   b.onclick=()=>{
    const good=j===correct
    b.classList.add(good?'ok':'bad');b.disabled=true
    desc.textContent=(good?'To‘g‘ri! ':'Yana urinib ko‘ring. ')+why
    fx(good?'cast':'click')
    if(good){options.forEach(o=>o.disabled=true);move.disabled=false;move.focus({preventScroll:true})}
   }
  })
  move.onclick=()=>{if(++i===base.length){fx('win');next()}else show()}
  app.querySelector('#backward').onclick=()=>{if(i===0)next();else{i--;show()}}
  window.scrollTo(0,0)
 }
 show()
}
